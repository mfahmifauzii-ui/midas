// Expandable Table rows: Expandable gives every row the expand column and each body row its expanded area; Expanded shows the area on the canvas and opens it
// when Play starts, and a click on the expand column opens or closes it in Play without selecting the row.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { ARTIFACTS, ensureDevServers, openImportedFile, launchBrowser, settle } from './harness.mjs';
import { createFromPanel, isolatedStage, setProp } from './parity-helpers.mjs';

test('expandable rows: the expand column, the area under a row on the canvas and its click in Play', async t => {
    const stop = await ensureDevServers();
    t.after(stop);
    mkdirSync(ARTIFACTS, { recursive: true });
    const browser = await launchBrowser();
    t.after(() => browser.close());
    const { page, errors } = await openImportedFile(browser, isolatedStage({ name: 'table-expand.midas' }));

    const id = await createFromPanel(page, 'antd-table');
    await settle(page, 4);
    await page.evaluate(id => window.midas.select([id]), id);
    await page.locator('#inspector-tab-behavior').click({ force: true });
    await setProp(page, 'expandable', true);
    await settle(page, 8);

    const rowsOf = () => page.evaluate(id => {
        const d = window.midas.doc;
        const rowsIn = slot => d.children(d.descendants(id).find(n => n.propBind?.slot === slot).id);
        const of = r => { const all = d.descendants(r.id); const box = key => all.find(n => n.behavior?.slot === key || n.behavior?.group === key); return { id: r.id, expand: !!box('expandBox'), area: box('expandedBox') ? box('expandedBox').visible !== false : null }; };
        return { head: rowsIn('head').map(of), body: rowsIn('rows').map(of) };
    }, id);
    let rows = await rowsOf();
    assert.deepEqual(rows.head.map(r => [r.expand, r.area]), [[true, null]], 'the header row has the expand column and no area');
    assert.deepEqual(rows.body.map(r => [r.expand, r.area]), [[true, false], [true, false]], 'each body row has the column and a hidden area');

    // Expanded on the first body row shows its area on the canvas.
    await page.evaluate(r => window.midas.select([r]), rows.body[0].id);
    await settle(page, 4);
    await setProp(page, 'expanded', true);
    await settle(page, 8);
    rows = await rowsOf();
    assert.deepEqual(rows.body.map(r => r.area), [true, false], 'the first area shows on the canvas');
    await page.screenshot({ path: `${ARTIFACTS}/table-expand-canvas.png` });

    await page.evaluate(id => window.midas.select([id]), id);
    await page.locator('#play').click();
    await page.waitForSelector('.play-overlay .play-stage');
    await settle(page, 8);
    const rowSel = `.play-overlay [data-node-id="${id}"] .antd-table-row`;
    const state = () => page.evaluate(sel => [...document.querySelectorAll(sel)].filter(r => r.querySelector('.antd-table-row-expandedBox')).map(r => ({
        open: getComputedStyle(r.querySelector('.antd-table-row-expandedBox')).display !== 'none',
        selected: r.hasAttribute('data-selected'),
    })), rowSel);
    assert.deepEqual((await state()).map(s => s.open), [true, false], 'Play starts with the first row open');
    // A click on the second row's expand column opens its area and does not select it.
    const expandOf = n => page.locator(rowSel).filter({ has: page.locator('.antd-table-row-expandedBox') }).nth(n).locator('.antd-table-row-expandBox');
    await expandOf(1).click();
    await page.waitForTimeout(500);
    assert.deepEqual(await state(), [{ open: true, selected: false }, { open: true, selected: false }], 'the second row opens, nothing is selected');
    await page.locator(`.play-overlay [data-node-id="${id}"]`).first().screenshot({ path: `${ARTIFACTS}/table-expand-play.png` });
    await expandOf(0).click();
    await page.waitForTimeout(500);
    assert.deepEqual((await state()).map(s => s.open), [false, true], 'a second click closes the first');
    assert.deepEqual(errors, [], 'console errors');
});
