// CellValue on the canvas and in Play at every Size, in each Kind: text, one Tag, and a Rating: every canvas node is a Play element within 0.5px. The Tags and the Rating
// are the seeds of their slots, so their templates are built first.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { ARTIFACTS, ensureDevServers, openImportedFile, launchBrowser, settle } from './harness.mjs';
import { frameComponent, templateAlone, isolatedStage, measurePair, setProp } from './parity-helpers.mjs';

async function open(t) {
    const stop = await ensureDevServers();
    t.after(stop);
    mkdirSync(ARTIFACTS, { recursive: true });
    const browser = await launchBrowser();
    t.after(() => browser.close());
    const { page, errors } = await openImportedFile(browser, isolatedStage({ name: 'cell-value.midas' }));
    for (const dep of ['antd-tag', 'antd-rating-star', 'antd-rating']) await templateAlone(page, dep, { name: dep });
    const iconButton = await templateAlone(page, 'icon-button', { name: 'icon-button' });
    const iconButtonMaster = await page.evaluate(id => window.midas.doc.get(id).sourceId, iconButton);
    const id = await templateAlone(page, 'antd-cell-value');
    await frameComponent(page, id);
    await page.evaluate(id => window.midas.select([id]), id);
    await page.evaluate(() => Promise.all(['400', '500', '600', '700'].map(w => document.fonts.load(`${w} 14px Inter`))));
    await settle(page, 4);
    return { page, browser, id, errors, iconButtonMaster };
}

async function everySize(page, browser, id, kind, failures) {
    const master = await page.evaluate(id => window.midas.doc.get(window.midas.doc.get(id).sourceId), id);
    const sizeColl = master.behavior.variables.size;
    const modes = await page.evaluate(sizeColl => window.midas.doc.data.variables.collections.find(x => x.id === sizeColl).modes, sizeColl);
    const pick = async mode => {
        await page.locator('[data-inspector-tab="design"]').click();
        await page.selectOption(`select[data-var-mode="${sizeColl}"]`, mode.id);
        await page.evaluate(() => document.fonts.ready);
        await settle(page, 6);
    };
    // The canvas keeps the text widths it measured before the fonts arrived until its Size changes: visit every Size once before measuring.
    for (const mode of [...modes, ...modes]) await pick(mode);
    for (const mode of modes) {
        await pick(mode);
        const m = await measurePair(page, browser, id, `cell-value ${kind} ${mode.name}`, `pair-cell-value-${kind}-${mode.name.toLowerCase()}`, { outline: false, matchBackdrop: true, maskEdges: true });
        failures.push(...m.failures);
    }
}

test('CellValue measures the same on the canvas and in Play at every Size, in every Kind', async t => {
    const { page, browser, id, errors, iconButtonMaster } = await open(t);
    const failures = [];
    for (const kind of ['text', 'badge', 'rating', 'action']) {
        await page.evaluate(id => window.midas.select([id]), id);
        await setProp(page, 'kind', kind);
        await settle(page, 6);
        // The action slot starts empty: an Icon Button goes in, as the Table's action column does.
        if (kind === 'action') {
            const slot = await page.evaluate(id => window.midas.doc.descendants(id).find(n => n.propBind?.slot === 'actions')?.id, id);
            assert.ok(slot, 'the CellValue has an action slot');
            await page.evaluate(([master, slot]) => window.midas.instantiate(master, null, window.midas.doc.get(slot), { keepSelection: true }), [iconButtonMaster, slot]);
            await settle(page, 6);
        }
        await everySize(page, browser, id, kind, failures);
    }
    assert.deepEqual(errors, [], 'console errors while measuring');
    assert.deepEqual(failures, [], 'canvas and Play differ');
});
