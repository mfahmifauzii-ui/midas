// Statistic Timer in Play (2026-12-25): a countdown starts at its value in seconds, in its format, and ticks down; a countup ticks up.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ensureDevServers, openImportedFile, launchBrowser, settle } from './harness.mjs';
import { isolatedStage, setProp, templateAlone } from './parity-helpers.mjs';

test('a Statistic countdown ticks down in Play from its value, in its format', async t => {
    const stop = await ensureDevServers();
    t.after(stop);
    const browser = await launchBrowser();
    t.after(() => browser.close());
    const { page, errors } = await openImportedFile(browser, isolatedStage({ name: 'statistic-timer.midas', allIcons: true }));
    const id = await templateAlone(page, 'antd-statistic', { name: 'Statistic' });
    await page.evaluate(id => window.midas.transaction('Frame', () => {
        const doc = window.midas.doc, inst = doc.get(id);
        const frame = doc.add({ id: 'stat-frame', type: 'frame', name: 'Frame', parentId: null, x: 0, y: 0, w: 960, h: 360, fills: [], clip: true, component: false, visible: true });
        inst.parentId = frame.id; inst.x = 300; inst.y = 120; doc.refresh(); doc.touch(inst);
    }), id);
    await page.evaluate(id => window.midas.select([id]), id);
    await setProp(page, 'timer', 'countdown');
    await setProp(page, 'value', '125');
    await setProp(page, 'format', 'mm:ss');
    await settle(page, 4);
    const canvasText = await page.evaluate(id => window.midas.doc.descendants(id).find(n => n.type === 'text' && n.name === 'value')?.text, id);
    assert.equal(canvasText, '02:05', 'the canvas draws the start');
    await page.evaluate(id => window.midas.select([id]), id);
    await page.locator('#play').click();
    await page.waitForSelector('.play-overlay');
    const value = page.locator(`.play-overlay [data-node-id="${id}"] .antd-statistic-value`);
    assert.equal(await value.getAttribute('data-timer'), 'countdown');
    const first = (await value.textContent()).trim();
    assert.match(first, /^02:0[45]$/);
    await page.waitForTimeout(2300);
    const later = (await value.textContent()).trim();
    assert.match(later, /^02:0[23]$/, `ticked down from ${first} to ${later}`);
    assert.deepEqual(errors, []);
});
