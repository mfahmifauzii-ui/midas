// List: its Items box starts with one List Item, the Plus row adds one more, and Separator puts a Divider between two items. The items leave only from
// the Slots section (its minus): the minus takes its Divider with it, and the canvas refuses to delete an item.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { ARTIFACTS, ensureDevServers, openImportedFile, launchBrowser, settle } from './harness.mjs';
import { createFromPanel, frameComponent, isolatedStage, setProp } from './parity-helpers.mjs';

test('List starts with two List Items and a Divider, Plus adds one with its Divider, Separator toggles the Dividers, and the minus removes an item with its Divider', async t => {
    const stop = await ensureDevServers();
    t.after(stop);
    mkdirSync(ARTIFACTS, { recursive: true });
    const browser = await launchBrowser();
    t.after(() => browser.close());
    const { page } = await openImportedFile(browser, isolatedStage({ name: 'list.midas' }));

    const id = await createFromPanel(page, 'list');
    await settle(page, 4);
    // The template of each child of the Items box: the List Items, and the Dividers the Separator puts between them.
    const rows = () => page.evaluate(id => {
        const doc = window.midas.doc;
        const box = doc.descendants(id).find(n => n.propBind?.slot === 'items');
        return doc.children(box.id).map(c => window.midas.componentById(c.sourceId)?.behavior?.templateId);
    }, id);
    assert.deepEqual(await rows(), ['antd-list-item', 'antd-divider', 'antd-list-item'], 'a new List starts with two List Items, and the Separator (on) puts a Divider between them');

    await page.evaluate(id => window.midas.select([id]), id);
    await page.locator('#inspector-tab-behavior').click();
    await page.locator('[data-bp-action="slot-add"]').click();
    await settle(page, 4);
    assert.deepEqual(await rows(), ['antd-list-item', 'antd-divider', 'antd-list-item', 'antd-divider', 'antd-list-item'], 'Plus adds a List Item and its Divider');

    await page.locator('[data-bp-prop="separator"]').first().click({ force: true });
    await settle(page, 6);
    assert.deepEqual(await rows(), ['antd-list-item', 'antd-list-item', 'antd-list-item'], 'Separator off removes the Dividers');
    await page.locator('[data-bp-prop="separator"]').first().click({ force: true });
    await settle(page, 6);
    assert.deepEqual(await rows(), ['antd-list-item', 'antd-divider', 'antd-list-item', 'antd-divider', 'antd-list-item'], 'Separator on puts one Divider between each pair');

    await page.locator('[data-bp-action="slot-add"]').click();
    await settle(page, 4);
    assert.deepEqual(await rows(), ['antd-list-item', 'antd-divider', 'antd-list-item', 'antd-divider', 'antd-list-item', 'antd-divider', 'antd-list-item'], 'the Divider follows the new item');

    // Play: the List with its Dividers, at its own place in the Design System page, for the review.
    await page.evaluate(id => window.midas.select([id]), id);
    await page.locator('#play').click();
    await page.waitForSelector('.play-overlay .play-stage');
    await settle(page, 8);
    const listInPlay = page.locator(`.play-overlay [data-node-id="${id}"]`);
    await listInPlay.scrollIntoViewIfNeeded();
    await settle(page, 4);
    await listInPlay.screenshot({ path: `${ARTIFACTS}/list-play-separator.png` });
    await page.locator('[aria-label="Close (Esc)"]').click();
    await settle(page, 4);

    // The minus of the second item removes it: three items, a Divider between each pair.
    await page.evaluate(id => window.midas.select([id]), id);
    await page.locator('#inspector-tab-behavior').click();
    await page.locator('[data-bp-action="slot-remove"]').nth(1).click();
    await settle(page, 4);
    assert.deepEqual(await rows(), ['antd-list-item', 'antd-divider', 'antd-list-item', 'antd-divider', 'antd-list-item'], 'the minus takes the item; the Dividers follow the rest');

    // The canvas does not delete an item: Delete on a List Item is refused, and the item stays.
    const itemId = await page.evaluate(id => window.midas.doc.children(window.midas.doc.descendants(id).find(n => n.propBind?.slot === 'items').id).find(c => c.sourceId)?.id, id);
    await page.evaluate(itemId => window.midas.select([itemId]), itemId);
    await page.keyboard.press('Delete');
    await settle(page, 4);
    assert.deepEqual(await rows(), ['antd-list-item', 'antd-divider', 'antd-list-item', 'antd-divider', 'antd-list-item'], 'Delete on the canvas leaves the item');

    await page.evaluate(id => window.midas.select([id]), id);
    await page.locator('#inspector-tab-behavior').click();
    await page.locator('[data-bp-prop="separator"]').first().click({ force: true });
    await settle(page, 6);
    assert.deepEqual(await rows(), ['antd-list-item', 'antd-list-item', 'antd-list-item'], 'Separator off takes the Dividers away');
});

test('a List grid lays the items out in columns on the canvas as in Play, per breakpoint too', async t => {
    const stop = await ensureDevServers();
    t.after(stop);
    const browser = await launchBrowser();
    t.after(() => browser.close());
    const { page } = await openImportedFile(browser, isolatedStage({ name: 'list-grid.midas' }));
    const id = await createFromPanel(page, 'list');
    await settle(page, 4);
    // The breakpoints read the top-level frame's width: a wide one, as the component's page only hugs the List.
    await frameComponent(page, id);
    await page.evaluate(id => window.midas.select([id]), id);
    await page.locator('#inspector-tab-behavior').click();
    await page.locator('[data-bp-action="slot-add"]').click();
    await settle(page, 4);
    const boxes = () => page.evaluate(id => {
        const doc = window.midas.doc;
        const box = doc.descendants(id).find(n => n.propBind?.slot === 'items');
        return { layout: box.layout, items: doc.children(box.id).filter(c => c.visible !== false).map(c => ({ id: c.id, x: c.x, y: c.y, w: c.w, h: c.h, span: c.colSpan })), w: box.w };
    }, id);

    await setProp(page, 'columns', '2');
    await settle(page, 8);
    let now = await boxes();
    assert.equal(now.layout, 'horizontal');
    assert.equal(now.items.length, 3, 'the Dividers go');
    assert.deepEqual(now.items.map(i => i.span), [12, 12, 12]);
    assert.equal(now.items[0].y, now.items[1].y, 'two to a row');
    assert.ok(now.items[2].y > now.items[0].y);
    assert.ok(Math.abs(now.items[0].w + now.items[1].w + (now.items[1].x - now.items[0].x - now.items[0].w) - now.w) < 0.5, 'they share the row');

    await page.locator('#play').click();
    await page.waitForSelector('.play-overlay .play-stage');
    await settle(page, 8);
    const played = await page.evaluate(ids => ids.map(id => { const el = document.querySelector(`.play-overlay [data-node-id="${id}"]`); return { x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth }; }), now.items.map(i => i.id));
    await page.locator(`.play-overlay [data-node-id="${id}"]`).screenshot({ path: `${ARTIFACTS}/list-grid-play.png` });
    for (const [i, item] of now.items.entries()) {
        assert.ok(Math.abs(played[i].w - item.w) <= 1, `item ${i} width: Play ${played[i].w}, canvas ${item.w}`);
        assert.ok(Math.abs((played[i].x - played[0].x) - (item.x - now.items[0].x)) <= 1, `item ${i} x`);
        assert.ok(Math.abs((played[i].y - played[0].y) - (item.y - now.items[0].y)) <= 1, `item ${i} y`);
    }
    await page.locator('[aria-label="Close (Esc)"]').click();
    await settle(page, 4);

    await page.evaluate(id => window.midas.select([id]), id);
    await setProp(page, 'columns', 'none');
    await settle(page, 8);
    now = await boxes();
    assert.equal(now.layout, 'vertical');
    assert.equal(now.items.length, 5, 'the Dividers come back');
    // The breakpoints read the width of the top-level frame that holds the List (960 wide here, past md): the last one that holds wins.
    await setProp(page, 'columnsXs', '2');
    await setProp(page, 'columnsMd', '3');
    await settle(page, 8);
    now = await boxes();
    assert.equal(now.layout, 'horizontal');
    assert.equal(now.items.length, 3, 'the Dividers go');
    assert.equal(new Set(now.items.map(i => i.y)).size, 1, 'md says three to a row, over xs');
    assert.deepEqual(page.errors ?? [], []);
});
