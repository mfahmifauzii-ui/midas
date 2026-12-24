// FormItem on the canvas and in Play: a created FormItem with an Input in its control slot, measured at every Size mode, within 0.5px
// (the same comparison as tabs-parity). The Input is dropped into the control holder, as the Design tab does.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { ARTIFACTS, ensureDevServers, openImportedFile, launchBrowser, settle } from './harness.mjs';
import { frameComponent, templateAlone, isolatedStage, measurePair, setProp } from './parity-helpers.mjs';

// The stage without testing.midas's own components and variables: its Input variables hold colours of their own, so the Input and the
// FormItem would not be on the same ones, as they are in a file the product made. The icons stay.
function cleanStage(file) {
    const data = JSON.parse(readFileSync(file, 'utf8'));
    const components = data.pages.find(p => p.name === 'Components');
    const icons = new Set(components.nodes.filter(n => n.name.startsWith('Icon/')).map(n => n.id));
    components.nodes = components.nodes.filter(n => icons.has(n.id) || icons.has(n.parentId));
    data.variables = { collections: [], items: [] };
    writeFileSync(file, JSON.stringify(data));
    return file;
}

test('a created FormItem with an Input measures the same on the canvas and in Play at every Size, within 0.5px', async t => {
    const stop = await ensureDevServers();
    t.after(stop);
    mkdirSync(ARTIFACTS, { recursive: true });
    const browser = await launchBrowser();
    t.after(() => browser.close());
    const { page, errors } = await openImportedFile(browser, cleanStage(isolatedStage({ allIcons: true, name: 'antd-formitem-parity.midas' })));

    // The stage's own Input master holds literal colours of its own: the Input here is the generated one, on the same variables as the FormItem.
    const demo = await templateAlone(page, 'input', { name: 'input' });
    const inputMaster = await page.evaluate(id => window.midas.doc.get(id).sourceId, demo);
    const id = await templateAlone(page, 'formitem', { name: 'formitem' });
    // Drop an Input into the control holder of this FormItem (the slot's frame in the instance).
    await page.evaluate(({ id, inputMaster }) => {
        const doc = window.midas.doc;
        const holder = doc.descendants(id).find(n => n.propBind?.slot === 'control' || n.behavior?.slot === 'control');
        window.midas.instantiate(inputMaster, null, holder);
    }, { id, inputMaster });
    // A filled value: an empty Input's placeholder has no Play element (AGENTS.md, open drift), so the value is set and the placeholder hides on both sides.
    await frameComponent(page, id);
    await page.evaluate(id => window.midas.select([id]), id);
    await settle(page, 4);
    const inputId = await page.evaluate(({ id, inputMaster }) => window.midas.doc.descendants(id).find(n => n.sourceId === inputMaster && n.isInstance)?.id ?? null, { id, inputMaster });
    assert.ok(inputId, 'the FormItem holds an Input instance');
    await page.evaluate(inputId => window.midas.select([inputId]), inputId);
    await setProp(page, 'value', 'Filled value');
    await setProp(page, 'hasSuffix', true);
    await setProp(page, 'suffixKind', 'icon');
    await page.evaluate(id => window.midas.select([id]), id);
    await settle(page, 4);

    const master = await page.evaluate(id => window.midas.doc.get(window.midas.doc.get(id).sourceId), id);
    const sizeColl = master.behavior.variables.size;
    const modes = await page.evaluate(sizeColl => window.midas.doc.data.variables.collections.find(x => x.id === sizeColl).modes, sizeColl);

    const failures = [];
    for (const mode of modes) {
        await page.locator('[data-inspector-tab="design"]').click();
        await page.selectOption(`select[data-var-mode="${sizeColl}"]`, mode.id);
        await page.evaluate(() => document.fonts.ready);
        await settle(page, 6);
        const label = `antd-formitem ${mode.name}`;
        const pair = `pair-antd-formitem-${mode.name.toLowerCase()}`;
        const m = await measurePair(page, browser, id, label, pair, { outline: false, matchBackdrop: true });
        failures.push(...m.failures);
    }
    // Horizontal with a required mark, a tooltip icon, the feedback icon, the message and the extra text, in the error status: the Input takes the status.
    for (const [prop, value] of [['layout', 'horizontal'], ['required', true], ['help', 'Required field'], ['extra', 'As on your passport'], ['validateStatus', 'error'], ['labelWidth', 120], ['labelAlign', 'right'], ['tooltip', 'What we use it for'], ['hasFeedback', true]]) {
        await setProp(page, prop, value);
        await settle(page, 4);
    }
    const status = await page.evaluate(({ id, inputId }) => {
        const doc = window.midas.doc, all = doc.data.pages.flatMap(p => p.nodes), input = doc.get(inputId), coll = doc.get(input.sourceId).behavior.variables.status;
        return doc.data.variables.collections.find(c => c.id === coll).modes.find(m => m.id === input.varModes?.[coll])?.name;
    }, { id, inputId });
    assert.equal(status?.toLowerCase(), 'error', 'the Input took the status');
    // In the error status the field's border, its status icon and the message are one colour (the `error` role).
    await page.evaluate(id => window.midas.select([id]), id);
    await page.locator('#play').click();
    await page.waitForSelector('.play-overlay .formitem-helpText');
    await settle(page, 6);
    const reds = await page.evaluate(() => {
        const css = (sel, prop) => getComputedStyle(document.querySelector(`.play-overlay ${sel}`))[prop];
        return { border: css('.input', 'borderTopColor'), icon: css('.input-feedbackError', 'color'), help: css('.formitem-helpText', 'color'), mark: css('.formitem-requiredMark', 'color') };
    });
    await page.keyboard.press('Escape');
    await page.waitForSelector('.play-overlay', { state: 'detached' });
    assert.deepEqual(reds, { border: reds.help, icon: reds.help, help: reds.help, mark: reds.help }, 'one error colour');
    // The horizontal item is 800 wide: centre it again in a frame wide enough not to clip it.
    await page.evaluate(id => window.midas.transaction('Centre', () => { const doc = window.midas.doc, item = doc.get(id), frame = doc.get(item.parentId); frame.w = 1400; item.x = 300; doc.touch(frame); doc.touch(item); }), id);
    await page.evaluate(() => document.fonts.ready);
    await settle(page, 6);
    // Every icon in the field sits in its middle (the suffix and the status icon), not against its top.
    const offCentre = await page.evaluate(inputId => {
        const doc = window.midas.doc, input = doc.get(inputId);
        return doc.children(inputId).filter(n => n.visible !== false && /suffixIcon|feedback/.test(n.behavior?.slot ?? n.name)).map(n => [n.behavior?.slot ?? n.name, n.y + n.h / 2 - input.h / 2]);
    }, inputId);
    assert.equal(offCentre.length, 2, 'the suffix and the status icon');
    assert.deepEqual(offCentre.filter(([, off]) => Math.abs(off) > 0.5), [], 'icons off the vertical middle');
    failures.push(...(await measurePair(page, browser, id, 'antd-formitem horizontal', 'pair-antd-formitem-horizontal', { outline: false, matchBackdrop: true })).failures);
    assert.deepEqual(errors, [], 'console errors while measuring');
    assert.deepEqual(failures, [], 'canvas and Play differ');
});
