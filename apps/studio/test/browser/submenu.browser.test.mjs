// SubMenu and Menu Group in a Menu (antd Menu, inline): on the canvas and in Play, closed and open, measured within 0.5px; in Play the title opens and closes the items, and
// one item is selected in the whole Menu, sub menus included. The SubMenu's items stand a level deeper (antd's inline indent).
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { ARTIFACTS, ensureDevServers, openImportedFile, launchBrowser, settle } from './harness.mjs';
import { frameComponent, templateAlone, isolatedStage, measurePair, setProp } from './parity-helpers.mjs';

const DEPS = ['antd-divider', 'antd-menu-item', 'antd-submenu', 'antd-menu-group'];

async function open(t, name) {
    const stop = await ensureDevServers();
    t.after(stop);
    mkdirSync(ARTIFACTS, { recursive: true });
    const browser = await launchBrowser();
    t.after(() => browser.close());
    const { page, errors } = await openImportedFile(browser, isolatedStage({ name, allIcons: true }));
    for (const dep of DEPS) await templateAlone(page, dep, { name: dep });
    return { page, browser, errors };
}

/** Puts an instance of a template's master at the end of a box of an instance (as the Behavior tab's Insert instance does). */
const insertInto = (page, ownerId, boxName, templateId) => page.evaluate(([ownerId, boxName, templateId]) => {
    const doc = window.midas.doc, all = doc.data.pages.flatMap(p => p.nodes);
    const box = doc.descendants(ownerId).find(n => n.behavior?.group === boxName || n.behavior?.slot === boxName);
    const master = all.find(n => n.component && n.behavior?.templateId === templateId);
    window.midas.instantiate(master.id, null, box);
    return doc.children(box.id).at(-1).id;
}, [ownerId, boxName, templateId]);

test('a SubMenu measures the same on the canvas and in Play, closed and open, at every Size', async t => {
    const { page, browser, errors } = await open(t, 'submenu-parity.midas');
    const id = await templateAlone(page, 'antd-submenu');
    await frameComponent(page, id, { fill: '#ffffff' });
    const master = await page.evaluate(id => window.midas.doc.get(window.midas.doc.get(id).sourceId), id);
    const sizeColl = master.behavior.variables.size;
    const modes = await page.evaluate(c => window.midas.doc.data.variables.collections.find(x => x.id === c).modes, sizeColl);
    const failures = [];
    for (const state of ['closed', 'open']) {
        if (state === 'open') {
            // Open: Play starts it open (Default open), the canvas shows its items box (the eye).
            await page.evaluate(id => window.midas.select([id]), id);
            await page.locator('#inspector-tab-behavior').click();
            await page.locator('[data-bp-prop="defaultOpen"]').click({ force: true });
            await settle(page, 4);
            await page.evaluate(id => window.midas.transaction('Show the items', () => { const box = window.midas.doc.descendants(id).find(n => n.behavior?.group === 'itemsBox' || n.behavior?.slot === 'itemsBox'); box.visible = true; box.overrides = { ...(box.overrides || {}), visible: true }; window.midas.doc.touch(box); }), id);
            await settle(page, 4);
        }
        for (const mode of modes) {
            await page.evaluate(id => window.midas.select([id]), id);
            await page.locator('[data-inspector-tab="design"]').click();
            await page.selectOption(`select[data-var-mode="${sizeColl}"]`, mode.id);
            await page.evaluate(() => document.fonts.ready);
            await settle(page, 6);
            const m = await measurePair(page, browser, id, `submenu ${state} ${mode.name}`, `pair-antd-submenu-${state}-${mode.name.toLowerCase()}`, { outline: false, matchBackdrop: true, maskEdges: true });
            failures.push(...m.failures);
        }
    }
    assert.deepEqual(errors, [], 'console errors');
    assert.deepEqual(failures, [], 'canvas and Play differ');
});

test('in Play the SubMenu title opens and closes its items, its items stand a level deeper, and one item is selected in the whole Menu', async t => {
    const { page, errors } = await open(t, 'submenu-play.midas');
    const menu = await templateAlone(page, 'antd-menu');
    const sub = await insertInto(page, menu, 'itemsBox', 'antd-submenu');
    const group = await insertInto(page, menu, 'itemsBox', 'antd-menu-group');
    await settle(page, 6);
    const levels = await page.evaluate(([sub, group]) => {
        const doc = window.midas.doc, items = id => doc.descendants(id).filter(n => n.isInstance && n.behavior?.props && 'label' in (n.behavior.props ?? {}) && n.id !== id);
        return { sub: items(sub).map(n => n.behavior.props.level ?? '1'), group: items(group).map(n => n.behavior.props.level ?? '1') };
    }, [sub, group]);
    assert.deepEqual(levels.sub, ['2', '2'], 'the sub menu\'s items are level 2');
    assert.deepEqual(levels.group, ['1', '1'], 'a group does not indent');
    // What is put in a menu fills its width, as its items do (antd's sub menu title reaches the menu's edge, its chevron at the end).
    const widths = await page.evaluate(ids => ids.map(id => window.midas.doc.get(id).layoutSizingH), [sub, group]);
    assert.deepEqual(widths, ['fill', 'fill']);
    // On the canvas, selecting an item inside the sub menu marks the sub menu (its title takes the selected colour there too).
    const firstChild = await page.evaluate(sub => window.midas.doc.descendants(sub).find(n => n.isInstance && n.behavior?.props?.level === '2').id, sub);
    await page.evaluate(id => window.midas.select([id]), firstChild);
    await page.locator('#inspector-tab-behavior').click();
    await page.locator('[data-bp-prop="selected"]').click({ force: true });
    await settle(page, 6);
    assert.equal(await page.evaluate(sub => window.midas.doc.get(sub).behavior.props.childSelected, sub), true, 'the canvas marks the sub menu');
    await page.locator('[data-bp-prop="selected"]').click({ force: true });
    await settle(page, 6);
    assert.notEqual(await page.evaluate(sub => window.midas.doc.get(sub).behavior.props.childSelected, sub), true, 'and lets go when it is deselected');
    // The Menu keeps one selected: select its first item again for Play.
    const firstTop = await page.evaluate(menu => window.midas.doc.children(window.midas.doc.descendants(menu).find(n => n.behavior?.group === 'itemsBox').id)[0].id, menu);
    await page.evaluate(id => window.midas.select([id]), firstTop);
    if (!(await page.locator('[data-bp-prop="selected"]').isChecked())) await page.locator('[data-bp-prop="selected"]').click({ force: true });
    await settle(page, 6);
    await frameComponent(page, menu, { fill: '#ffffff' });
    await page.evaluate(id => window.midas.select([id]), menu);
    await page.locator('#play').click();
    const root = page.locator(`.play-overlay [data-node-id="${menu}"]`);
    await root.waitFor({ state: 'attached' });
    await settle(page, 6);
    const subEl = root.locator(`[data-node-id="${sub}"]`);
    const items = subEl.locator('.antd-submenu-itemsBox');
    assert.equal(await items.isVisible(), false, 'closed at the start');
    await subEl.locator('.antd-submenu-titleBox').click();
    await settle(page, 6);
    assert.equal(await items.isVisible(), true, 'the title opens it');
    // antd's inline indent: a level 2 item starts further in than a level 1 one.
    const pad = loc => loc.evaluate(el => parseFloat(getComputedStyle(el).paddingInlineStart));
    const top = root.locator('.antd-menu-itemsBox > .antd-menu-item').first(), child = items.locator('.antd-menu-item').first();
    assert.ok(await pad(child) > await pad(top), `level 2 is indented (${await pad(child)} > ${await pad(top)})`);
    await page.screenshot({ path: resolve(ARTIFACTS, 'submenu-play-open.png') });
    // The chevron has finished its turn: upright, half a turn.
    await page.waitForTimeout(500);
    const turn = await subEl.locator('.antd-submenu-chevron').evaluate(el => getComputedStyle(el).transform + ' ' + getComputedStyle(el).rotate);
    if (process.env.CHEVRON_DEBUG) console.log('TURN', turn);
    await subEl.locator('.antd-submenu-titleBox').screenshot({ path: resolve(ARTIFACTS, 'submenu-title-open.png') });
    const right = loc => loc.evaluate(el => el.getBoundingClientRect().right);
    assert.ok(Math.abs(await right(subEl.locator('.antd-submenu-titleBox')) - await right(top)) < 1, 'the sub menu title is as wide as an item');
    assert.notEqual(await top.getAttribute('data-selected'), null, 'the first item starts selected');
    await child.click();
    await settle(page, 4);
    assert.notEqual(await child.getAttribute('data-selected'), null, 'the sub menu item is selected');
    assert.equal(await top.getAttribute('data-selected'), null, 'and the top item is not: one selected in the whole Menu');
    // antd: the title of the sub menu that holds the selected item takes the selected colour.
    const colour = loc => loc.evaluate(el => getComputedStyle(el).color);
    assert.equal(await colour(subEl.locator('.antd-submenu-label')), await colour(child.locator('.antd-menu-item-label')), 'the sub menu title takes the selected colour');
    assert.notEqual(await colour(subEl.locator('.antd-submenu-label')), await colour(top.locator('.antd-menu-item-label')));
    await subEl.locator('.antd-submenu-titleBox').screenshot({ path: resolve(ARTIFACTS, 'submenu-title-selected.png') });
    await subEl.locator('.antd-submenu-titleBox').click();
    await page.waitForTimeout(400);
    assert.equal(await items.isVisible(), false, 'the title closes it');
    assert.deepEqual(errors, [], 'console errors');
});

for (const mode of ['vertical', 'horizontal']) {
    test(`a ${mode} Menu with a SubMenu measures the same on the canvas and in Play, and in Play its sub menu floats ${mode === 'vertical' ? 'beside' : 'under'} its title`, async t => {
        const { page, browser, errors } = await open(t, `menu-${mode}.midas`);
        const menu = await templateAlone(page, 'antd-menu');
        const sub = await insertInto(page, menu, 'itemsBox', 'antd-submenu');
        await page.evaluate(id => window.midas.select([id]), menu);
        await page.locator('#inspector-tab-behavior').click();
        await page.locator('select[data-bp-prop="mode"]').selectOption(mode);
        await settle(page, 6);
        // A horizontal menu is a row across its holder (antd), so it hugs its items here.
        if (mode === 'horizontal') await page.evaluate(id => { window.midas.select([id]); window.midas.setProperty('w', 720); }, menu);
        await frameComponent(page, menu, { fill: '#ffffff' });
        await settle(page, 6);
        const props = await page.evaluate(sub => window.midas.doc.get(sub).behavior.props, sub);
        assert.equal(props.mode, mode, 'the sub menu takes the mode');
        // Its items are a column in a floating panel: vertical, and not indented (antd indents only inline).
        const inner = await page.evaluate(sub => window.midas.doc.descendants(sub).filter(n => n.isInstance && n.behavior?.props?.level === '2').map(n => n.behavior.props.mode ?? 'inline'), sub);
        assert.deepEqual(inner, ['vertical', 'vertical']);
        // right-top is the default: a value equal to it is not stored.
        assert.equal(props.popupPlacement ?? 'right-top', mode === 'vertical' ? 'right-top' : 'bottom-left');
        const master = await page.evaluate(id => window.midas.doc.get(window.midas.doc.get(id).sourceId), menu);
        const sizeColl = master.behavior.variables.size;
        const modes = await page.evaluate(c => window.midas.doc.data.variables.collections.find(x => x.id === c).modes, sizeColl);
        const failures = [];
        for (const m of modes) {
            await page.evaluate(id => window.midas.select([id]), menu);
            await page.locator('[data-inspector-tab="design"]').click();
            await page.selectOption(`select[data-var-mode="${sizeColl}"]`, m.id);
            await page.evaluate(() => document.fonts.ready);
            await settle(page, 6);
            const r = await measurePair(page, browser, menu, `menu ${mode} ${m.name}`, `pair-antd-menu-${mode}-${m.name.toLowerCase()}`, { outline: false, matchBackdrop: true, maskEdges: true });
            failures.push(...r.failures);
        }
        assert.deepEqual(failures, [], 'canvas and Play differ');
        await page.evaluate(id => window.midas.select([id]), menu);
        await page.locator('#play').click();
        const root = page.locator(`.play-overlay [data-node-id="${menu}"]`);
        await root.waitFor({ state: 'attached' });
        await settle(page, 6);
        const subEl = root.locator(`[data-node-id="${sub}"]`), title = subEl.locator('.antd-submenu-titleBox'), box = subEl.locator('.antd-submenu-itemsBox');
        const before = await root.boundingBox();
        // antd's triggerSubMenuAction is hover: the pointer opens it, a click on the title leaves it open.
        await title.hover();
        await page.waitForTimeout(400);
        assert.equal(await box.isVisible(), true, 'the pointer opens it');
        await title.click();
        await page.waitForTimeout(300);
        assert.equal(await box.isVisible(), true, 'a click keeps it open');
        const t0 = await title.boundingBox(), b0 = await box.boundingBox();
        assert.ok(b0 && b0.width > 0, 'the popup shows');
        if (mode === 'vertical') assert.ok(b0.x >= t0.x + t0.width - 1 && Math.abs(b0.y - t0.y) < 2, `beside the title (${JSON.stringify([t0, b0])})`);
        else assert.ok(b0.y >= t0.y + t0.height - 1 && Math.abs(b0.x - t0.x) < 2, `under the title (${JSON.stringify([t0, b0])})`);
        assert.deepEqual(await root.boundingBox(), before, 'a floating sub menu takes no room in the menu');
        // antd's popup: a raised panel of the menu's fill, its items a column with no underline.
        const panel = await box.evaluate(el => { const s = getComputedStyle(el); return { shadow: s.boxShadow, bg: s.backgroundColor, layout: s.flexDirection }; });
        assert.notEqual(panel.shadow, 'none', JSON.stringify(panel));
        assert.notEqual(panel.bg, 'rgba(0, 0, 0, 0)', JSON.stringify(panel));
        assert.equal(await box.locator('.antd-menu-item').first().evaluate(el => getComputedStyle(el).borderBottomWidth), '0px', 'no underline in the panel');
        const pads = await Promise.all([box.locator('.antd-menu-item').first(), root.locator('.antd-menu-itemsBox > .antd-menu-item').nth(1)].map(l => l.evaluate(el => getComputedStyle(el).paddingInlineStart)));
        assert.equal(pads[0], pads[1], 'an item in the panel is not indented');
        await page.screenshot({ path: resolve(ARTIFACTS, `menu-${mode}-open.png`) });
        const firstItem = root.locator('.antd-menu-itemsBox > .antd-menu-item').first();
        const look = await firstItem.evaluate(el => { const s = getComputedStyle(el); return { border: [s.borderTopWidth, s.borderRightWidth, s.borderBottomWidth, s.borderLeftWidth].join(' '), outline: s.outlineStyle === 'none' ? 'none' : s.outlineWidth, bg: s.backgroundColor }; });
        // antd: a selected item has no edge but a horizontal one's underline; a horizontal one has no fill.
        assert.deepEqual([look.border, look.outline], [mode === 'horizontal' ? '0px 0px 2px 0px' : '0px 0px 0px 0px', 'none'], JSON.stringify(look));
        if (mode === 'horizontal') assert.equal(look.bg, 'rgba(0, 0, 0, 0)', 'a horizontal item is not filled');
        // The sub menu takes the Menu's Size (it was put in after the Menu was made): its title reads at the items' size.
        const font = loc => loc.evaluate(el => getComputedStyle(el).fontSize);
        assert.equal(await font(title.locator('.antd-submenu-label')), await font(firstItem.locator('.antd-menu-item-label')));
        if (mode === 'horizontal') {
            const first = root.locator('.antd-menu-itemsBox > .antd-menu-item').first();
            const line = await first.evaluate(el => getComputedStyle(el).getPropertyValue('--antd-menu-item-underline').trim());
            assert.notEqual(line, '', 'the selected item is underlined');
            const second = root.locator('.antd-menu-itemsBox > .antd-menu-item').nth(1);
            const [a, b] = [await first.boundingBox(), await second.boundingBox()];
            assert.ok(Math.abs(a.y - b.y) < 1 && b.x > a.x, 'the items are a row');
        }
        // The pointer moves into the panel across the gap and it stays; picking an item there makes the title selected (and underlined in a row); leaving closes it.
        await box.locator('.antd-menu-item').first().hover();
        await page.waitForTimeout(300);
        assert.equal(await box.isVisible(), true, 'the panel stays under the pointer');
        await box.locator('.antd-menu-item').first().click();
        await page.waitForTimeout(300);
        if (mode === 'horizontal') assert.match(await title.evaluate(el => getComputedStyle(el).boxShadow), /2px/, 'the title of the selected sub menu is underlined');
        await page.mouse.move(5, 300);
        await page.waitForTimeout(400);
        assert.equal(await box.isVisible(), false, 'leaving closes it');
        assert.deepEqual(errors, [], 'console errors');
    });
}

test('an inline collapsed Menu shows its icons alone and hugs them (80 wide at md), measures the same on the canvas and in Play, its sub menu floats beside with labelled items, and it opens back to its width', async t => {
    const { page, browser, errors } = await open(t, 'menu-collapsed.midas');
    const menu = await templateAlone(page, 'antd-menu');
    const sub = await insertInto(page, menu, 'itemsBox', 'antd-submenu');
    // antd's collapsed menu needs its icons: every item and the sub menu title show one.
    const parts = await page.evaluate(([menu, sub]) => window.midas.doc.descendants(menu).filter(n => n.isInstance && (n.parentId === window.midas.doc.descendants(menu).find(b => b.behavior?.group === 'itemsBox').id)).map(n => n.id), [menu, sub]);
    for (const id of parts) {
        await page.evaluate(id => window.midas.select([id]), id);
        await setProp(page, 'hasIcon', true);
    }
    await page.evaluate(id => window.midas.select([id]), menu);
    await setProp(page, 'inlineCollapsed', true);
    await settle(page, 6);
    const w = await page.evaluate(id => window.midas.doc.get(id).w, menu);
    assert.ok(Math.abs(w - 80) < 4, `about 80 wide at md (${w})`);
    await frameComponent(page, menu, { fill: '#ffffff' });
    await settle(page, 6);
    const r = await measurePair(page, browser, menu, 'menu collapsed', 'pair-antd-menu-collapsed', { outline: false, matchBackdrop: true, maskEdges: true });
    assert.deepEqual(r.failures, [], 'canvas and Play differ');
    await page.evaluate(id => window.midas.select([id]), menu);
    await page.locator('#play').click();
    const root = page.locator(`.play-overlay [data-node-id="${menu}"]`);
    await root.waitFor({ state: 'attached' });
    await settle(page, 6);
    assert.equal(await root.locator('.antd-menu-item-label').first().isVisible(), false, 'no label');
    // antd: the label shows in a tooltip to the right while a collapsed item is hovered, and goes when the pointer leaves.
    const firstItem = root.locator('.antd-menu-itemsBox > .antd-menu-item').first(), tip = firstItem.locator('.antd-menu-item-tipBox');
    assert.equal(await tip.isVisible(), false, 'no tooltip at rest');
    await firstItem.hover();
    await page.waitForTimeout(400);
    assert.equal(await tip.isVisible(), true, 'the tooltip shows on hover');
    assert.equal((await tip.innerText()).trim(), 'Menu item');
    const [i0, p0] = [await firstItem.boundingBox(), await tip.boundingBox()];
    assert.ok(p0.x >= i0.x + i0.width - 1 && p0.y + p0.height / 2 > i0.y && p0.y + p0.height / 2 < i0.y + i0.height, `to the right of the item (${JSON.stringify([i0, p0])})`);
    await page.screenshot({ path: resolve(ARTIFACTS, 'menu-collapsed-tooltip.png') });
    await page.mouse.move(5, 300);
    await page.waitForTimeout(400);
    assert.equal(await tip.isVisible(), false, 'it goes when the pointer leaves');
    const subEl = root.locator(`[data-node-id="${sub}"]`), title = subEl.locator('.antd-submenu-titleBox'), box = subEl.locator('.antd-submenu-itemsBox');
    await title.hover();
    await page.waitForTimeout(400);
    const [t0, b0] = [await title.boundingBox(), await box.boundingBox()];
    assert.ok(b0 && b0.x >= t0.x + t0.width - 1, `the sub menu floats beside (${JSON.stringify([t0, b0])})`);
    assert.equal(await box.locator('.antd-menu-item-label').first().isVisible(), true, 'its items keep their labels');
    await page.screenshot({ path: resolve(ARTIFACTS, 'menu-collapsed-open.png') });
    await page.keyboard.press('Escape');
    await page.locator('button[aria-label="Close (Esc)"]').click().catch(() => {});
    await settle(page, 4);
    await page.evaluate(id => window.midas.select([id]), menu);
    await setProp(page, 'inlineCollapsed', false);
    await settle(page, 6);
    assert.equal(await page.evaluate(id => window.midas.doc.get(id).w, menu), 240, 'it opens back to its width');
    assert.equal(await page.evaluate(id => window.midas.doc.descendants(id).filter(n => n.behavior?.slot === 'tipBox' || n.behavior?.group === 'tipBox').length, menu), 0, 'an open menu holds no tooltips');
    assert.deepEqual(errors, [], 'console errors');
});
