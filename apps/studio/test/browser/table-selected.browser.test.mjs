// A selected Table Row: its Selected prop reaches every cell of the row, and in Play those cells take the selected fill while the other rows and the header keep theirs.
// A click on a body row in Play selects it and a second click clears it; the header row stands down.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { ARTIFACTS, ensureDevServers, openImportedFile, launchBrowser, settle } from './harness.mjs';
import { createFromPanel, isolatedStage, setProp } from './parity-helpers.mjs';

test('a selected body row draws its cells in the selected fill in Play, and the header row has no Selected', async t => {
    const stop = await ensureDevServers();
    t.after(stop);
    mkdirSync(ARTIFACTS, { recursive: true });
    const browser = await launchBrowser();
    t.after(() => browser.close());
    const { page } = await openImportedFile(browser, isolatedStage({ name: 'table-selected.midas' }));

    const id = await createFromPanel(page, 'antd-table');
    await settle(page, 4);
    const rows = await page.evaluate(id => {
        const d = window.midas.doc;
        const boxOf = slot => d.descendants(id).find(n => n.propBind?.slot === slot);
        return { head: d.children(boxOf('head').id)[0].id, body: d.children(boxOf('rows').id).map(r => r.id) };
    }, id);
    assert.equal(rows.body.length, 2, 'two body rows');

    // The header row does not offer Selected; a body row does.
    await page.evaluate(row => window.midas.select([row]), rows.head);
    await page.locator('#inspector-tab-behavior').click({ force: true });
    assert.equal(await page.locator('[data-bp-prop="selected"]').count(), 0, 'the header row has no Selected');
    await page.evaluate(row => window.midas.select([row]), rows.body[0]);
    await setProp(page, 'selected', true);
    await settle(page, 6);

    await page.evaluate(id => window.midas.select([id]), id);
    await page.locator('#play').click();
    await page.waitForSelector('.play-overlay .play-stage');
    await settle(page, 8);
    const fills = await page.evaluate(id => [...document.querySelectorAll(`.play-overlay [data-node-id="${id}"] [role="row"]`)].map(r => ({ header: !!r.querySelector('[data-header]'), selected: r.hasAttribute('data-selected'), fills: [...r.querySelectorAll('[role="cell"]')].map(c => getComputedStyle(c).backgroundColor) })), id);
    const [head, first, second] = fills;
    assert.ok(head.header && first.selected && !second.selected, 'only the first body row is selected');
    assert.ok(first.fills.every(f => f !== second.fills[0]), `the selected cells differ from an unselected row's: ${first.fills} / ${second.fills}`);
    assert.ok(new Set(first.fills).size === 1, 'every cell of the selected row has the same fill');
    await page.locator(`.play-overlay [data-node-id="${id}"]`).first().screenshot({ path: `${ARTIFACTS}/table-play-selected.png` });
});

test('a click on a body row selects it in Play, a second click clears it, and the header row ignores clicks', async t => {
    const stop = await ensureDevServers();
    t.after(stop);
    mkdirSync(ARTIFACTS, { recursive: true });
    const browser = await launchBrowser();
    t.after(() => browser.close());
    const { page } = await openImportedFile(browser, isolatedStage({ name: 'table-click-select.midas' }));

    const id = await createFromPanel(page, 'antd-table');
    await settle(page, 4);
    await page.evaluate(id => window.midas.select([id]), id);
    await page.locator('#play').click();
    await page.waitForSelector('.play-overlay .play-stage');
    await settle(page, 8);
    const rowSel = `.play-overlay [data-node-id="${id}"] [role="row"]`;
    const state = () => page.evaluate(sel => [...document.querySelectorAll(sel)].map(r => ({ header: !!r.querySelector('[data-header]'), selected: r.hasAttribute('data-selected'), aria: r.getAttribute('aria-selected'), fills: [...r.querySelectorAll('[role="cell"]')].map(c => getComputedStyle(c).backgroundColor) })), rowSel);
    const rest = await state();
    assert.equal(rest.length, 3, 'a header row and two body rows');
    // The header row first: a click changes nothing.
    await page.locator(rowSel).nth(0).locator('[role="cell"]').first().click();
    await settle(page, 4);
    assert.deepEqual((await state())[0], rest[0], 'the header row is not selected by a click');
    // A body row: its cells take the selected fill, the other row keeps its own.
    await page.locator(rowSel).nth(1).locator('[role="cell"]').nth(1).click();
    await page.waitForTimeout(600);
    const on = await state();
    assert.ok(on[1].selected && on[1].aria === 'true', 'the clicked row is selected');
    assert.ok(!on[2].selected, 'the other row is not');
    assert.ok(on[1].fills.every(f => f !== rest[1].fills[0]) && new Set(on[1].fills).size === 1, `its cells take one selected fill: ${rest[1].fills} -> ${on[1].fills}`);
    assert.deepEqual(on[2].fills, rest[2].fills, 'the other row keeps its fills');
    // A second click clears it.
    await page.locator(rowSel).nth(1).locator('[role="cell"]').nth(1).click();
    // The pointer leaves the row, so no hover fill is read as the resting one.
    await page.mouse.move(2, 2);
    // The fill is a transition (Motion): read it once it has run.
    await page.waitForTimeout(600);
    const off = await state();
    assert.ok(!off[1].selected, 'a second click clears the selection');
    assert.deepEqual(off[1].fills, rest[1].fills, 'the fills are back');
});

test('Selectable gives every row a checkbox that follows its row, and the header checkbox selects every row', async t => {
    const stop = await ensureDevServers();
    t.after(stop);
    mkdirSync(ARTIFACTS, { recursive: true });
    const browser = await launchBrowser();
    t.after(() => browser.close());
    const { page } = await openImportedFile(browser, isolatedStage({ name: 'table-checkbox.midas' }));

    const id = await createFromPanel(page, 'antd-table');
    await settle(page, 4);
    await page.evaluate(id => window.midas.select([id]), id);
    await setProp(page, 'selectable', true);
    await settle(page, 8);
    // A selection cell leads every row: a Table Cell in its selection form holding a Checkbox.
    const shape = await page.evaluate(id => {
        const d = window.midas.doc, tpl = n => window.midas.componentById(n.sourceId)?.behavior?.templateId;
        const rows = d.descendants(id).filter(n => n.isInstance && tpl(n) === 'antd-table-row');
        return rows.map(r => ({ cells: d.descendants(r.id).filter(n => n.isInstance && tpl(n) === 'antd-table-cell').length, boxes: d.descendants(r.id).filter(n => n.isInstance && tpl(n) === 'checkbox').length }));
    }, id);
    assert.equal(shape.length, 3, 'a header row and two body rows');
    for (const row of shape) assert.deepEqual([row.cells, row.boxes], [4, 1], 'three cells and the selection cell, with one checkbox');

    await page.evaluate(id => window.midas.select([id]), id);
    await page.locator('#play').click();
    await page.waitForSelector('.play-overlay .play-stage');
    await settle(page, 8);
    const rowSel = `.play-overlay [data-node-id="${id}"] [role="row"]`;
    const state = () => page.evaluate(sel => [...document.querySelectorAll(sel)].map(r => { const box = r.querySelector('[data-selection] [data-toggle]'); return { header: r.hasAttribute('data-header'), selected: r.hasAttribute('data-selected'), checked: box?.hasAttribute('data-checked') ?? null, mixed: box?.hasAttribute('data-indeterminate') ?? null }; }), rowSel);
    const box = n => page.locator(rowSel).nth(n).locator('[data-selection] [data-toggle]');
    const rest = await state();
    assert.ok(rest.every(r => r.checked === false && !r.selected), 'nothing is selected at the start');

    // The checkbox of a body row selects the row; the header shows mixed.
    await box(1).click();
    await settle(page, 6);
    let now = await state();
    assert.deepEqual([now[1].selected, now[1].checked, now[2].selected, now[0].mixed, now[0].checked], [true, true, false, true, false], 'the row follows its checkbox, the header is mixed');
    // A click on the other row selects it and checks its box; the header is checked.
    await page.locator(rowSel).nth(2).locator('[role="cell"]').nth(2).click();
    await settle(page, 6);
    now = await state();
    assert.deepEqual([now[2].selected, now[2].checked, now[0].checked, now[0].mixed], [true, true, true, false], 'the row click checks its box, the header is checked');
    // The header checkbox clears every row, then selects every row.
    await box(0).click();
    await settle(page, 6);
    now = await state();
    assert.ok(now.slice(1).every(r => !r.selected && r.checked === false), 'the header checkbox, now on, was clicked off: every row is clear');
    await box(0).click();
    await settle(page, 6);
    now = await state();
    assert.ok(now.slice(1).every(r => r.selected && r.checked === true), 'the header checkbox selects every row');
    await page.locator(`.play-overlay [data-node-id="${id}"]`).first().screenshot({ path: `${ARTIFACTS}/table-play-checkbox.png` });
});
