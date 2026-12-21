// Table sorting: the Sortable switch on the Table puts a sort indicator layer on every header cell, and takes it off again from the layer tree (not hidden).
// Cells added with Col and rows added with Plus follow the switch: header cells have the indicator, body cells never do. In Play a click on a header cell
// cycles its column none, asc, desc, reordering the body rows; one column is sorted at a time.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { ARTIFACTS, ensureDevServers, openImportedFile, launchBrowser, settle } from './harness.mjs';
import { createFromPanel, isolatedStage, setProp } from './parity-helpers.mjs';

/** The Sortable switch of the Table's Behavior panel, set to `on`. A DOM click flips the checkbox; a force click on it did not. */
async function setSortable(page, on) {
    const box = page.locator('input[data-bp-prop="sortable"]').first();
    if ((await box.isChecked()) !== on) await box.evaluate(el => el.click());
    await settle(page, 6);
}

/**
 * The layer tree of a Table: for the head row and each body row, the number of sort indicator layers in each of its cells. A layer is found by its managed
 * slot (`sortBox`), so a layer removed from the tree is gone, not hidden.
 */
const layerTree = (page, id) => page.evaluate(id => {
    const d = window.midas.doc;
    const boxOf = slot => d.descendants(id).find(n => n.propBind?.slot === slot);
    const cellsOf = row => d.children(d.descendants(row.id).find(n => n.propBind?.slot === 'cells').id);
    const indicators = cell => d.descendants(cell.id).filter(k => k.propBind?.slot === 'sortBox' || k.behavior?.slot === 'sortBox').length;
    const rowsOf = slot => d.children(boxOf(slot).id);
    return { head: rowsOf('head').map(r => cellsOf(r).map(indicators)), rows: rowsOf('rows').map(r => cellsOf(r).map(indicators)) };
}, id);

/**
 * The CellValue of the second column in each body row, in row order (a body cell holds one: its Row's Cell values). Their values are what Play sorts by.
 */
const secondColumnValues = (page, id) => page.evaluate(id => {
    const d = window.midas.doc;
    const boxOf = slot => d.descendants(id).find(n => n.propBind?.slot === slot);
    const cellsOf = row => d.children(d.descendants(row.id).find(n => n.propBind?.slot === 'cells').id);
    return d.children(boxOf('rows').id).map(row => d.descendants(cellsOf(row)[1].id).find(n => window.midas.componentById(n.sourceId)?.behavior?.templateId === 'antd-cell-value')?.id);
}, id);

/** Asserts the layer tree: each header cell has one indicator when `sortable`, none otherwise; body cells never have one; every row has a cell per column. */
function assertLayerTree(tree, sortable, message) {
    assert.equal(tree.head.length, 1, `${message}: one header row`);
    const columns = tree.head[0].length;
    assert.deepEqual(tree.head[0], tree.head[0].map(() => (sortable ? 1 : 0)), `${message}: header cells`);
    for (const cells of tree.rows) {
        assert.equal(cells.length, columns, `${message}: every body row has a cell per column`);
        assert.deepEqual(cells, cells.map(() => 0), `${message}: body cells have no indicator`);
    }
}

test('the Sortable switch adds and removes the indicator layers; Col and Plus follow it; Play sorts a column', async t => {
    const stop = await ensureDevServers();
    t.after(stop);
    mkdirSync(ARTIFACTS, { recursive: true });
    const browser = await launchBrowser();
    t.after(() => browser.close());
    const { page } = await openImportedFile(browser, isolatedStage({ name: 'table-sort.midas' }));

    const id = await createFromPanel(page, 'antd-table');
    await settle(page, 4);
    await page.evaluate(id => window.midas.select([id]), id);
    await page.locator('#inspector-tab-behavior').click({ force: true });

    // The switch on: one indicator layer per header cell (three to start), none in the body.
    await setSortable(page, true);
    assertLayerTree(await layerTree(page, id), true, 'Sortable on');

    // Numbers in the second column, so a sort has an order to show: three body rows (Plus adds the third) holding 20, 5 and 12. As text they would sort 12, 20, 5, as
    // numbers 5, 12, 20, and the canvas order is neither. Each value is typed in the CellValue's own Behavior row, as a designer does.
    await page.locator('[data-bp-action="slot-add"][data-bp-slot="rows"]').first().evaluate(el => el.click());
    await settle(page, 6);
    const values = ['20', '5', '12'];
    const cellValueIds = await secondColumnValues(page, id);
    assert.equal(cellValueIds.length, 3, 'three body rows');
    for (const [i, valueId] of cellValueIds.entries()) {
        assert.ok(valueId, `body row ${i + 1}: its second cell holds a CellValue`);
        await page.evaluate(valueId => window.midas.select([valueId]), valueId);
        await setProp(page, 'value', values[i]);
        await settle(page, 4);
    }
    await page.evaluate(id => window.midas.select([id]), id);
    await page.locator('#inspector-tab-behavior').click({ force: true });

    // Play: the indicators are there; a click on the second column sorts it asc, then desc, then back to the canvas order.
    // Within the Table alone: Play draws every frame of the file (the Design System's own Tables too).
    const bodyTexts = () => page.evaluate(id => [...document.querySelectorAll(`.play-overlay [data-node-id="${id}"] [role="row"]`)].filter(r => !r.querySelector('[data-header]')).map(r => [...r.querySelectorAll('[role="cell"]')].map(c => c.textContent.trim())), id);
    await page.locator('#play').click();
    await page.waitForSelector('.play-overlay .play-stage');
    await settle(page, 8);
    const headerCount = await page.evaluate(id => document.querySelectorAll(`.play-overlay [data-node-id="${id}"] [role="cell"][data-header]`).length, id);
    assert.equal(await page.evaluate(id => document.querySelectorAll(`.play-overlay [data-node-id="${id}"] .antd-table-cell-sortBox`).length, id), headerCount, 'Play: one indicator per header cell');
    const before = await bodyTexts();
    assert.deepEqual(before.map(r => r[1]), values, 'Play: the canvas order of the second column');
    const qty = page.locator(`.play-overlay [data-node-id="${id}"] [role="cell"][data-header]`).nth(1).locator('.antd-table-cell-sortBox');
    await qty.click();
    await settle(page, 4);
    const asc = (await bodyTexts()).map(r => Number(r[1]));
    assert.deepEqual(asc, [5, 12, 20], 'Play: ascending by the second column, as numbers');
    await page.locator(`.play-overlay [data-node-id="${id}"]`).first().screenshot({ path: `${ARTIFACTS}/table-play-asc.png` });
    await qty.click();
    await settle(page, 4);
    const desc = (await bodyTexts()).map(r => Number(r[1]));
    assert.deepEqual(desc, [20, 12, 5], 'Play: descending by the second column');
    await page.locator(`.play-overlay [data-node-id="${id}"]`).first().screenshot({ path: `${ARTIFACTS}/table-play-desc.png` });
    await qty.click();
    await settle(page, 4);
    assert.deepEqual(await bodyTexts(), before, 'Play: a third click returns to the canvas order');
    await page.locator('.play-overlay button[aria-label="Close (Esc)"]').click({ force: true });
    await settle(page, 6);

    // The switch off: the indicator layers leave the tree; on again they come back.
    await page.evaluate(id => window.midas.select([id]), id);
    await page.locator('#inspector-tab-behavior').click({ force: true });
    await setSortable(page, false);
    assertLayerTree(await layerTree(page, id), false, 'Sortable off');
    await setSortable(page, true);
    assertLayerTree(await layerTree(page, id), true, 'Sortable on again');

    // Col: one new cell in the header and in every body row; with Sortable on, the new header cell takes the indicator.
    await page.locator('[data-bp-action="column-add"]').first().evaluate(el => el.click());
    await settle(page, 6);
    assert.equal((await layerTree(page, id)).head[0].length, 4, 'Col: four header cells');
    assertLayerTree(await layerTree(page, id), true, 'Col added with Sortable on');

    // Four columns: the switch off takes every indicator; on again, four come back.
    await setSortable(page, false);
    assertLayerTree(await layerTree(page, id), false, 'Sortable off with four columns');
    await setSortable(page, true);
    assertLayerTree(await layerTree(page, id), true, 'Sortable on with four columns');

    // Plus on the body rows: the new row has no indicator; the header keeps its own, and the switch still reaches all of them.
    await page.locator('[data-bp-action="slot-add"][data-bp-slot="rows"]').first().evaluate(el => el.click());
    await settle(page, 6);
    assert.equal((await layerTree(page, id)).rows.length, 4, 'Plus: four body rows');
    assertLayerTree(await layerTree(page, id), true, 'Plus with Sortable on');
    await setSortable(page, false);
    assertLayerTree(await layerTree(page, id), false, 'Sortable off with a later row');
    await setSortable(page, true);
    assertLayerTree(await layerTree(page, id), true, 'Sortable on with a later row');

    // The Design panel with the Table selected, for the review (the canvas is behind it).
    await page.locator('[data-inspector-tab="design"]').click({ force: true });
    await settle(page, 6);
    await page.screenshot({ path: `${ARTIFACTS}/table-canvas-design-panel.png` });
});
