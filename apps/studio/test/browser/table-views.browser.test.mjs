// Table views: loading, empty and error each put one instance (Spin, Empty, Alert of the error Type) under the rows, centred across the table; the rows stay; the default view shows none.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { ARTIFACTS, ensureDevServers, openImportedFile, launchBrowser, settle } from './harness.mjs';
import { createFromPanel, isolatedStage, setProp } from './parity-helpers.mjs';

test('the Table views show a Spin, an Empty or an error Alert under the rows, centred, and keep the rows', async t => {
    const stop = await ensureDevServers();
    t.after(stop);
    mkdirSync(ARTIFACTS, { recursive: true });
    const browser = await launchBrowser();
    t.after(() => browser.close());
    const { page } = await openImportedFile(browser, isolatedStage({ name: 'table-views.midas' }));

    const id = await createFromPanel(page, 'antd-table');
    await settle(page, 4);
    const tpl = n => window.midas.componentById(n.sourceId)?.behavior?.templateId;
    const inTable = () => page.evaluate(([id, names]) => { const d = window.midas.doc; const t = n => window.midas.componentById(n.sourceId)?.behavior?.templateId; const all = d.descendants(id); return { views: names.map(x => all.filter(n => n.isInstance && t(n) === x).length), rows: all.filter(n => n.isInstance && t(n) === 'antd-table-row').length }; }, [id, ['antd-spin', 'antd-empty', 'antd-alert']]);
    await page.evaluate(id => window.midas.select([id]), id);
    const base = await inTable();
    assert.deepEqual(base.views, [0, 0, 0], 'the default view shows none');
    for (const [view, at] of [['loading', 0], ['empty', 1], ['error', 2]]) {
        await page.evaluate(id => window.midas.select([id]), id);
        await setProp(page, 'view', view);
        await settle(page, 8);
        const now = await inTable();
        assert.deepEqual(now.views, [0, 1, 2].map(i => (i === at ? 1 : 0)), `${view}: only its own view`);
        assert.equal(now.rows, base.rows, `${view}: the rows stay`);
    }
    // The error Alert is of the error Type.
    const type = await page.evaluate(id => { const d = window.midas.doc; const a = d.descendants(id).find(n => n.isInstance && window.midas.componentById(n.sourceId)?.behavior?.templateId === 'antd-alert'); const m = window.midas.componentById(a.sourceId); const coll = window.midas.doc.data.variables.collections.find(c => c.id === m.behavior.variables.type); return coll.modes.find(x => x.id === a.varModes?.[coll.id])?.name; }, id);
    assert.equal(type, 'error', 'the error view is an Alert of the error Type');

    await page.evaluate(id => window.midas.select([id]), id);
    await page.locator('#play').click();
    await page.waitForSelector('.play-overlay .play-stage');
    await settle(page, 8);
    const centre = await page.evaluate(id => { const r = document.querySelector(`.play-overlay [data-node-id="${id}"]`); const a = r.querySelector('.antd-alert'); const rb = r.getBoundingClientRect(), ab = a.getBoundingClientRect(); return { table: rb.left + rb.width / 2, view: ab.left + ab.width / 2 }; }, id);
    assert.ok(Math.abs(centre.table - centre.view) <= 2, `the view is centred across the table (${centre.view} vs ${centre.table})`);
    await page.locator(`.play-overlay [data-node-id="${id}"]`).first().screenshot({ path: `${ARTIFACTS}/table-play-error-view.png` });
});
