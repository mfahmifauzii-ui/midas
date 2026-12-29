// Dropdown Menu (antd Dropdown with a menu) in the studio: a new one holds a Button trigger and three Menu Items; in Play the menu opens on hover (antd's default),
// on a click or a right click as `trigger` says, at its placement, and closes on a pick, an outside click and Escape. A SubMenu in it floats beside its title, a danger
// item is red, a picked item does not stay selected (antd's selectable is off), and a disabled one opens nothing. Read from the document and the Play DOM.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { ARTIFACTS, ensureDevServers, openImportedFile, launchBrowser, settle } from './harness.mjs';
import { frameComponent, templateAlone, isolatedStage, measurePair, setProp } from './parity-helpers.mjs';

const DEPS = ['button', 'icon-button', 'antd-divider', 'antd-menu-item', 'antd-submenu', 'antd-menu-group'];

/** Puts an instance of a template's master at the end of a box of an instance (as the Behavior tab's Insert instance does). */
const insertInto = (page, ownerId, boxName, templateId) => page.evaluate(([ownerId, boxName, templateId]) => {
    const doc = window.midas.doc, all = doc.data.pages.flatMap(p => p.nodes);
    const box = doc.descendants(ownerId).find(n => n.behavior?.group === boxName || n.behavior?.slot === boxName);
    const master = all.find(n => n.component && n.behavior?.templateId === templateId);
    window.midas.instantiate(master.id, null, box);
    return doc.children(box.id).at(-1).id;
}, [ownerId, boxName, templateId]);

test('Dropdown Menu: hover, click and right click open the menu at its placement; a pick, an outside click and Escape close it; sub menus float, danger is red, nothing stays selected', async t => {
    const stop = await ensureDevServers();
    t.after(stop);
    mkdirSync(ARTIFACTS, { recursive: true });
    const browser = await launchBrowser();
    t.after(() => browser.close());
    const { page, errors } = await openImportedFile(browser, isolatedStage({ name: 'dropdown-menu.midas', allIcons: true }));
    for (const dep of DEPS) await templateAlone(page, dep, { name: dep });
    const id = await templateAlone(page, 'antd-dropdown-menu');
    const sub = await insertInto(page, id, 'menuBox', 'antd-submenu');
    await settle(page, 6);

    // The canvas: a Button in the trigger, three Menu Items and the SubMenu in the menu, which starts hidden; everything in it is a vertical menu.
    const held = await page.evaluate(([id, sub]) => {
        const doc = window.midas.doc;
        const name = n => doc.data.pages.flatMap(p => p.nodes).find(m => m.id === n.sourceId)?.behavior?.templateId;
        const all = doc.descendants(id), box = all.find(n => n.behavior?.group === 'menuBox' || n.behavior?.slot === 'menuBox');
        return { trigger: all.filter(n => n.isInstance && name(n) === 'button').length, items: doc.children(box.id).filter(n => name(n) === 'antd-menu-item').length, hidden: box.visible === false, subMode: doc.get(sub).behavior.props.mode };
    }, [id, sub]);
    assert.deepEqual(held, { trigger: 1, items: 3, hidden: true, subMode: 'vertical' });
    // A danger item (antd's menu item danger) and the closed menu measured on the canvas and in Play.
    const second = await page.evaluate(id => { const doc = window.midas.doc, box = doc.descendants(id).find(n => n.behavior?.group === 'menuBox' || n.behavior?.slot === 'menuBox'); return doc.children(box.id)[1].id; }, id);
    await page.evaluate(id => window.midas.select([id]), second);
    await setProp(page, 'danger', true);
    await frameComponent(page, id, { fill: '#ffffff' });
    await settle(page, 6);
    const r = await measurePair(page, browser, id, 'dropdown closed', 'pair-antd-dropdown-menu-closed', { outline: false, matchBackdrop: true, maskEdges: true });
    assert.deepEqual(r.failures, [], 'canvas and Play differ');

    const play = async () => {
        await page.evaluate(id => window.midas.select([id]), id);
        await page.locator('#play').click();
        await page.waitForSelector(`.play-overlay [data-node-id="${id}"] [data-popup]`, { state: 'attached' });
        await settle(page, 6);
    };
    // Play's bar (and its Close button) shows while the pointer is at its top edge.
    const close = async () => { await page.mouse.move(400, 4); await settle(page, 4); await page.locator('button[aria-label="Close (Esc)"]').click(); await settle(page, 4); };
    const root = `.play-overlay [data-node-id="${id}"]`;
    const shown = () => page.evaluate(async sel => { await Promise.all(document.getAnimations().filter(a => a.effect?.getComputedTiming().iterations !== Infinity).map(a => a.finished.catch(() => {}))); const box = document.querySelector(sel + ' [data-popup]'); return !!box && getComputedStyle(box).display !== 'none' && box.getBoundingClientRect().height > 0; }, root);
    const boxes = () => page.evaluate(sel => { const b = document.querySelector(sel + ' [data-popup]').getBoundingClientRect(), t = document.querySelector(sel + ' .antd-dropdown-menu-trigger').getBoundingClientRect(); return { b: { x: b.x, y: b.y, w: b.width, h: b.height }, t: { x: t.x, y: t.y, w: t.width, h: t.height } }; }, root);
    const trigger = page.locator(`${root} .antd-dropdown-menu-trigger`);

    // Hover (the default): the pointer opens it under the trigger at its left edge, and it stays while the pointer crosses into the menu.
    await play();
    assert.equal(await shown(), false, 'hidden until the trigger opens it');
    await trigger.hover();
    await settle(page, 6);
    assert.equal(await shown(), true, 'the pointer opens it');
    let { b, t: tr } = await boxes();
    assert.ok(b.y >= tr.y + tr.h - 1 && Math.abs(b.x - tr.x) < 1, `bottom-left of the trigger (${JSON.stringify([tr, b])})`);
    // The danger item is red; the SubMenu floats beside its title on hover, its items labelled.
    const danger = page.locator(`${root} [data-popup] > .antd-menu-item`).nth(1);
    const colour = await danger.locator('.antd-menu-item-label').evaluate(el => getComputedStyle(el).color);
    const plain = await page.locator(`${root} [data-popup] > .antd-menu-item`).first().locator('.antd-menu-item-label').evaluate(el => getComputedStyle(el).color);
    assert.notEqual(colour, plain, 'the danger item has its own colour');
    const subTitle = page.locator(`${root} [data-node-id="${sub}"] .antd-submenu-titleBox`), subBox = page.locator(`${root} [data-node-id="${sub}"] .antd-submenu-itemsBox`);
    await subTitle.hover();
    await settle(page, 6);
    const [st, sb] = [await subTitle.boundingBox(), await subBox.boundingBox()];
    assert.ok(sb && sb.x >= st.x + st.width - 1, `the sub menu floats beside its title (${JSON.stringify([st, sb])})`);
    await page.screenshot({ path: resolve(ARTIFACTS, 'dropdown-menu-open.png') });
    // A pick closes it and the item does not stay selected.
    const first = page.locator(`${root} [data-popup] > .antd-menu-item`).first();
    await first.hover();
    await first.click();
    await settle(page, 6);
    assert.equal(await first.evaluate(el => el.hasAttribute('data-selected')), false, 'not selectable: a picked item does not stay selected');
    await page.mouse.move(5, 300);
    await settle(page, 6);
    assert.equal(await shown(), false, 'leaving closes it');
    await close();

    // Click, at the top: the pointer alone does not open it; a click does, above the trigger; an outside click and Escape close it.
    await page.evaluate(id => window.midas.select([id]), id);
    await setProp(page, 'trigger', 'click');
    await setProp(page, 'placement', 'top');
    await settle(page, 4);
    await play();
    await trigger.hover();
    await settle(page, 6);
    assert.equal(await shown(), false, 'hover does not open a click dropdown');
    await trigger.click();
    await settle(page, 6);
    assert.equal(await shown(), true, 'a click opens it');
    ({ b, t: tr } = await boxes());
    assert.ok(b.y + b.h <= tr.y + 1 && Math.abs(b.x + b.w / 2 - (tr.x + tr.w / 2)) < 1, `centred above the trigger (${JSON.stringify([tr, b])})`);
    await page.mouse.click(5, 300);
    await settle(page, 6);
    assert.equal(await shown(), false, 'an outside click closes it');
    await trigger.click();
    await settle(page, 6);
    await page.keyboard.press('Escape');
    await settle(page, 6);
    assert.equal(await shown(), false, 'Escape closes it');
    await close();

    // Right click (antd contextMenu), then disabled: nothing opens it, and its Button is disabled.
    await page.evaluate(id => window.midas.select([id]), id);
    await setProp(page, 'trigger', 'contextMenu');
    await settle(page, 4);
    await play();
    await trigger.click();
    await settle(page, 6);
    assert.equal(await shown(), false, 'a click does not open a right-click dropdown');
    await trigger.click({ button: 'right' });
    await settle(page, 6);
    assert.equal(await shown(), true, 'a right click opens it');
    await page.keyboard.press('Escape');
    await settle(page, 6);
    await close();
    await page.evaluate(id => window.midas.select([id]), id);
    await setProp(page, 'trigger', 'click');
    await setProp(page, 'disabled', true);
    await settle(page, 4);
    assert.equal(await page.evaluate(id => { const doc = window.midas.doc; return doc.descendants(id).find(n => n.isInstance && doc.data.pages.flatMap(p => p.nodes).find(m => m.id === n.sourceId)?.behavior?.templateId === 'button').behavior.props.disabled; }, id), true, 'its Button is disabled');
    await play();
    await trigger.click({ force: true });
    await settle(page, 6);
    assert.equal(await shown(), false, 'a disabled dropdown opens nothing');
    await close();
    assert.deepEqual(errors, [], 'no page errors');
});

test('Breadcrumb Item with a menu: hidden at rest, the pointer over it shows the Menu Items under it', async t => {
    const stop = await ensureDevServers();
    t.after(stop);
    const browser = await launchBrowser();
    t.after(() => browser.close());
    const { page, errors } = await openImportedFile(browser, isolatedStage({ name: 'crumb-menu.midas', allIcons: true }));
    await templateAlone(page, 'antd-menu-item', { name: 'antd-menu-item' });
    const id = await templateAlone(page, 'antd-breadcrumb-item');
    await page.evaluate(id => window.midas.select([id]), id);
    await setProp(page, 'hasMenu', true);
    await settle(page, 6);
    await frameComponent(page, id, { fill: '#ffffff', room: 200 });
    await page.evaluate(id => window.midas.select([id]), id);
    await page.locator('#play').click();
    const root = `.play-overlay [data-node-id="${id}"]`;
    await page.waitForSelector(`${root} [data-popup]`, { state: 'attached' });
    await settle(page, 6);
    const items = page.locator(`${root} [data-popup] > .antd-menu-item`);
    assert.equal(await items.count(), 2);
    assert.equal(await items.first().isVisible(), false, 'hidden at rest');
    await page.locator(`${root} .antd-breadcrumb-item-label`).hover();
    await settle(page, 6);
    assert.equal(await items.first().isVisible(), true, 'the pointer opens it');
    const [menu, crumb] = [await items.first().boundingBox(), await page.locator(root).boundingBox()];
    assert.ok(menu.y >= crumb.y + crumb.height - 1, 'under the crumb');
    await page.screenshot({ path: `${ARTIFACTS}/breadcrumb-menu-play.png` });
    assert.deepEqual(errors, []);
});
