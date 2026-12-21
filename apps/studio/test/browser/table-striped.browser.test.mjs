// Striped Table: every second body row (by place) takes the subtle fill on its cells in Play, the header row keeps its own, a selected row keeps the selected fill, and Plus keeps the
// alternation going. Switching Striped off clears every row.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { ARTIFACTS, ensureDevServers, openImportedFile, launchBrowser, settle } from './harness.mjs';
import { createFromPanel, isolatedStage, setProp } from './parity-helpers.mjs';

test('Striped fills every second body row, follows Plus, and gives way to a selected row', async t => {
    const stop = await ensureDevServers();
    t.after(stop);
    mkdirSync(ARTIFACTS, { recursive: true });
    const browser = await launchBrowser();
    t.after(() => browser.close());
    const { page } = await openImportedFile(browser, isolatedStage({ name: 'table-striped.midas' }));

    const id = await createFromPanel(page, 'antd-table');
    await settle(page, 4);
    await page.evaluate(id => window.midas.select([id]), id);
    await page.locator('#inspector-tab-behavior').click({ force: true });
    // Plus: three body rows, so the alternation shows a second striped row after the first.
    await page.locator('[data-bp-action="slot-add"][data-bp-slot="rows"]').first().evaluate(el => el.click());
    await settle(page, 6);
    await page.evaluate(id => window.midas.select([id]), id);
    await setProp(page, 'striped', true);
    await settle(page, 8);

    const bodyRowIds = () => page.evaluate(id => { const d = window.midas.doc; const box = d.descendants(id).find(n => n.propBind?.slot === 'rows'); return d.children(box.id).map(r => r.id); }, id);
    let rows = await bodyRowIds();
    assert.equal(rows.length, 3, 'three body rows');
    const stripedOnCanvas = () => page.evaluate(ids => ids.map(r => window.midas.doc.get(r).behavior?.props?.striped === true), rows);
    assert.deepEqual(await stripedOnCanvas(), [false, true, false], 'the second row is striped on the canvas');

    await page.evaluate(id => window.midas.select([id]), id);
    await page.locator('#play').click();
    await page.waitForSelector('.play-overlay .play-stage');
    await settle(page, 8);
    const rowSel = `.play-overlay [data-node-id="${id}"] [role="row"]`;
    const fills = () => page.evaluate(sel => [...document.querySelectorAll(sel)].map(r => [...r.querySelectorAll('[role="cell"]')].map(c => getComputedStyle(c).backgroundColor)), rowSel);
    await page.mouse.move(2, 2);
    await page.waitForTimeout(500);
    const on = await fills();
    assert.equal(on.length, 4, 'a header row and three body rows');
    for (const row of on) assert.equal(new Set(row).size, 1, 'every cell of a row has one fill');
    assert.equal(on[1][0], on[3][0], 'the first and third body rows share a fill');
    assert.notEqual(on[2][0], on[1][0], 'the second body row is striped');
    // A click selects the striped row: the selected fill wins over the stripe.
    await page.locator(rowSel).nth(2).locator('[role="cell"]').first().click();
    await page.mouse.move(2, 2);
    await page.waitForTimeout(600);
    const picked = await fills();
    assert.notEqual(picked[2][0], on[2][0], 'the selected row differs from its stripe');
    assert.notEqual(picked[2][0], on[1][0], 'and from a plain row');
    await page.locator(`.play-overlay [data-node-id="${id}"]`).first().screenshot({ path: `${ARTIFACTS}/table-play-striped.png` });
});
