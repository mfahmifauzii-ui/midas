// FileUpload and File Card on the canvas and in Play: a FileUpload (the drop area with its icon, title and supporting text) at every Size, then with a hint and the Error
// state, and a File Card at every Size, with its Progress while it uploads: every canvas node is a Play element within 0.5px.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { ARTIFACTS, ensureDevServers, openImportedFile, launchBrowser, settle } from './harness.mjs';
import { frameComponent, templateAlone, isolatedStage, measurePair, setProp } from './parity-helpers.mjs';

async function open(t, template) {
    const stop = await ensureDevServers();
    t.after(stop);
    mkdirSync(ARTIFACTS, { recursive: true });
    const browser = await launchBrowser();
    t.after(() => browser.close());
    const { page, errors } = await openImportedFile(browser, isolatedStage({ name: `${template}.midas` }));
    for (const dep of template === 'antd-file-upload' ? ['antd-progress', 'antd-file-card'] : ['antd-progress']) await templateAlone(page, dep, { name: dep });
    const id = await templateAlone(page, template);
    await frameComponent(page, id);
    await page.evaluate(id => window.midas.select([id]), id);
    await page.evaluate(() => Promise.all(['400', '500', '600', '700'].map(w => document.fonts.load(`${w} 14px Inter`))));
    await settle(page, 4);
    return { page, browser, id, errors };
}

async function everySize(page, browser, id, template, tag, failures) {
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
    for (const mode of modes) await pick(mode);
    for (const mode of modes) {
        await pick(mode);
        const m = await measurePair(page, browser, id, `${template} ${tag} ${mode.name}`, `pair-${template}-${tag}-${mode.name.toLowerCase()}`, { outline: false, matchBackdrop: true, maskEdges: true, rootTolerance: 0.4 });
        failures.push(...m.failures);
    }
}

test('FileUpload measures the same on the canvas and in Play at every Size, at rest and with a hint and Error', async t => {
    const { page, browser, id, errors } = await open(t, 'antd-file-upload');
    const failures = [];
    await everySize(page, browser, id, 'file-upload', 'rest', failures);
    await page.evaluate(id => window.midas.select([id]), id);
    await setProp(page, 'error', true);
    await setProp(page, 'hint', 'File is required');
    await settle(page, 4);
    await everySize(page, browser, id, 'file-upload', 'error', failures);
    assert.deepEqual(errors, [], 'console errors while measuring');
    assert.deepEqual(failures, [], 'canvas and Play differ');
});

test('File Card measures the same on the canvas and in Play at every Size, at rest and uploading', async t => {
    const { page, browser, id, errors } = await open(t, 'antd-file-card');
    const failures = [];
    await everySize(page, browser, id, 'file-card', 'rest', failures);
    await page.evaluate(id => window.midas.select([id]), id);
    await setProp(page, 'uploading', true);
    await settle(page, 4);
    await everySize(page, browser, id, 'file-card', 'uploading', failures);
    assert.deepEqual(errors, [], 'console errors while measuring');
    assert.deepEqual(failures, [], 'canvas and Play differ');
});
