// A selected Table Row: its Selected prop reaches every cell of the row, and in Play those cells take the selected fill while the other rows and the header keep theirs.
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
    const fills = await page.evaluate(id => [...document.querySelectorAll(`.play-overlay [data-node-id="${id}"] [role="row"]`)].map(r => ({ header: !!r.querySelector('[data-header]'), selected: [...r.querySelectorAll('[role="cell"]')].map(c => c.hasAttribute('data-selected')), fills: [...r.querySelectorAll('[role="cell"]')].map(c => getComputedStyle(c).backgroundColor) })), id);
    const [head, first, second] = fills;
    assert.ok(head.header && first.selected.every(Boolean) && second.selected.every(v => !v), 'only the first body row is selected');
    assert.ok(first.fills.every(f => f !== second.fills[0]), `the selected cells differ from an unselected row's: ${first.fills} / ${second.fills}`);
    assert.ok(new Set(first.fills).size === 1, 'every cell of the selected row has the same fill');
    await page.locator(`.play-overlay [data-node-id="${id}"]`).first().screenshot({ path: `${ARTIFACTS}/table-play-selected.png` });
});
