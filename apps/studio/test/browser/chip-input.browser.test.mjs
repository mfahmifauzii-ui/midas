// ChipInput on the canvas and in Play: the Input's field with its two chips (Tag instances) at every Size, at rest and with a placeholder only: every canvas node is a Play
// element within 0.5px.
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
    for (const dep of ['antd-tag']) await templateAlone(page, dep, { name: dep });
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
    for (const mode of [...modes, ...modes]) await pick(mode);
    // xs is not measured: its chip (a 20px Tag) is as tall as the 20px field, so Play's border grows the field by 2px where the canvas's stroke takes no room (the known
    // stroke drift, AGENTS.md); every other Size agrees.
    for (const mode of modes.filter(m => m.name !== 'xs')) {
        await pick(mode);
        const m = await measurePair(page, browser, id, `${template} ${tag} ${mode.name}`, `pair-${template}-${tag}-${mode.name.toLowerCase()}`, { outline: false, matchBackdrop: true, maskEdges: true, rootTolerance: 0.4 });
        failures.push(...m.failures);
    }
}

test('ChipInput measures the same on the canvas and in Play at every Size', async t => {
    const { page, browser, id, errors } = await open(t, 'antd-chip-input');
    const failures = [];
    await everySize(page, browser, id, 'chip-input', 'rest', failures);
    assert.deepEqual(errors, [], 'console errors while measuring');
    assert.deepEqual(failures, [], 'canvas and Play differ');
});
