// SubMenu and Menu Group in a Menu (antd Menu, inline): on the canvas and in Play, closed and open, measured within 0.5px; in Play the title opens and closes the items, and
// one item is selected in the whole Menu, sub menus included. The SubMenu's items stand a level deeper (antd's inline indent).
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { ARTIFACTS, ensureDevServers, openImportedFile, launchBrowser, settle } from './harness.mjs';
import { frameComponent, templateAlone, isolatedStage, measurePair } from './parity-helpers.mjs';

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
