// Steps in Play (2026-12-25): with Clickable (antd's onChange) a click on a step makes it the current one: the ones before finish (a check in place of the number), it is in
// process, the ones after wait; navigation steps draw an arrow to the next one and underline the current one.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ensureDevServers, openImportedFile, launchBrowser, settle } from './harness.mjs';
import { isolatedStage, setProp, templateAlone } from './parity-helpers.mjs';

test('a clickable Steps takes the step clicked as the current one in Play; navigation steps have arrows and the current one underlined', async t => {
    const stop = await ensureDevServers();
    t.after(stop);
    const browser = await launchBrowser();
    t.after(() => browser.close());
    const { page, errors } = await openImportedFile(browser, isolatedStage({ name: 'steps-click.midas', allIcons: true }));
    await templateAlone(page, 'antd-step', { name: 'antd-step' });
    const id = await templateAlone(page, 'antd-steps', { name: 'Steps' });
    await page.evaluate(id => window.midas.transaction('Frame', () => {
        const doc = window.midas.doc, inst = doc.get(id);
        const frame = doc.add({ id: 'steps-frame', type: 'frame', name: 'Frame', parentId: null, x: 0, y: 0, w: 960, h: 360, fills: [], clip: true, component: false, visible: true });
        inst.parentId = frame.id; inst.x = 180; inst.y = 150; doc.refresh(); doc.touch(inst);
    }), id);
    await page.evaluate(id => window.midas.select([id]), id);
    await setProp(page, 'clickable', true);
    await setProp(page, 'type', 'navigation');
    await settle(page, 4);
    const own = await page.evaluate(id => window.midas.doc.descendants(id).filter(n => n.isInstance && n.behavior?.templateId === undefined && n.behavior?.props).map(n => [n.behavior.props.status ?? 'wait', n.behavior.props.nav ?? false, n.behavior.props.first ?? false]), id);
    assert.deepEqual(own, [['process', true, true], ['wait', true, false], ['wait', true, false]], 'the steps take navigation and their first flag');

    await page.evaluate(id => window.midas.select([id]), id);
    await page.locator('#play').click();
    await page.waitForSelector('.play-overlay');
    await settle(page, 6);
    const steps = page.locator(`.play-overlay [data-node-id="${id}"] .antd-step`);
    const status = () => steps.evaluateAll(els => els.map(e => e.getAttribute('data-status')));
    assert.deepEqual(await status(), ['process', 'wait', 'wait']);
    const arrows = await steps.evaluateAll(els => els.map(e => getComputedStyle(e.querySelector('.antd-step-navArrow') ?? e).display !== 'none' && !!e.querySelector('.antd-step-navArrow')));
    assert.deepEqual(arrows, [true, true, false], 'an arrow after each step but the last');
    const underline = () => steps.evaluateAll(els => els.map(e => parseFloat(getComputedStyle(e).getPropertyValue('--antd-step-nav-line-width')) || 0));
    assert.ok((await underline())[0] > 0 && (await underline())[1] === 0, 'the current step is underlined');

    await steps.nth(2).click();
    await settle(page, 2);
    assert.deepEqual(await status(), ['finish', 'finish', 'process'], 'the third is current');
    const marks = await steps.evaluateAll(els => els.map(e => [getComputedStyle(e.querySelector('.antd-step-number')).display !== 'none', getComputedStyle(e.querySelector('.antd-step-check')).display !== 'none']));
    assert.deepEqual(marks, [[false, true], [false, true], [true, false]], 'finished steps show the check, the current one its number');
    assert.ok((await underline())[2] > 0 && (await underline())[0] === 0, 'the underline moved');
    await steps.nth(0).click();
    await settle(page, 2);
    assert.deepEqual(await status(), ['process', 'wait', 'wait']);
    assert.ok(await steps.nth(1).evaluate(e => getComputedStyle(e.querySelector('.antd-step-number')).display !== 'none'), 'a step back to wait shows its number again');
    assert.deepEqual(errors, []);
});
