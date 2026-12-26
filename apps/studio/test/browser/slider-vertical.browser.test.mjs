// A vertical Slider in Play (antd's vertical): the fill grows up from the bottom, a drag up the rail sets the value, and the keys step it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ensureDevServers, openImportedFile, launchBrowser, settle } from './harness.mjs';
import { isolatedStage, setProp, templateAlone } from './parity-helpers.mjs';

test('vertical Slider in Play: the fill grows up from the bottom, a drag up reaches max, a drag down min, and the arrows step', async t => {
    const stop = await ensureDevServers();
    t.after(stop);
    const browser = await launchBrowser();
    t.after(() => browser.close());
    const { page, errors } = await openImportedFile(browser, isolatedStage({ name: 'slider-vertical.midas' }));
    const id = await templateAlone(page, 'antd-slider', { name: 'Slider' });
    await settle(page, 4);
    await page.evaluate(id => window.midas.select([id]), id);
    await setProp(page, 'vertical', true);
    await setProp(page, 'value', 25);
    await page.evaluate(id => window.midas.transaction('Frame', () => {
        const doc = window.midas.doc, inst = doc.get(id);
        const frame = doc.add({ id: `slider-frame-${id}`, type: 'frame', name: 'Frame', parentId: null, x: 0, y: 0, w: 200, h: 360, fills: [], clip: true, component: false });
        inst.parentId = frame.id; inst.x = 80; inst.y = 60; doc.touch(inst);
    }), id);
    await settle(page, 6);
    await page.evaluate(id => window.midas.select([id]), id);
    await page.locator('#play').click();
    await page.waitForSelector('.play-overlay [data-slider][data-slider-vertical]');
    await settle(page, 6);

    const geometry = () => page.evaluate(() => {
        const root = document.querySelector('.play-overlay [data-slider]'), parts = root.getAttribute('data-slider-parts').split(',');
        const rail = root.querySelector(`.${root.getAttribute('data-slider-rail')}`).getBoundingClientRect();
        const fill = root.querySelector(`.${parts[2]}`).getBoundingClientRect(), th = root.querySelector(`.${parts[3]}`).getBoundingClientRect();
        return { top: rail.top, bottom: rail.bottom, height: rail.height, x: rail.left + rail.width / 2, fillTop: fill.top, fillBottom: fill.bottom, fillHeight: fill.height, thumbTop: th.top, thumbBottom: th.bottom, thumbCentre: th.top + th.height / 2, value: Number(root.getAttribute('data-slider-value')) };
    });
    const g0 = await geometry();
    const thumb = g0.thumbBottom - g0.thumbTop;
    // A quarter of the room the thumb leaves, from the bottom: the fill sits on the rail's bottom edge, the thumb on top of it.
    assert.ok(Math.abs(g0.height - 240) <= 1, `the rail is 240 tall (${g0.height})`);
    assert.ok(Math.abs(g0.fillBottom - g0.bottom) <= 1, 'the fill starts at the bottom');
    assert.ok(Math.abs(g0.fillHeight - (g0.height - thumb) * 0.25) <= 1, `the fill is a quarter of the room (${g0.fillHeight.toFixed(2)})`);
    assert.ok(Math.abs(g0.thumbBottom - g0.fillTop) <= 1, 'the thumb stands on the fill');

    // Hovering the thumb shows its value bubble (antd's tooltip).
    await page.mouse.move(g0.x, g0.thumbCentre);
    await settle(page, 2);
    const tip = () => page.evaluate(() => { const el = document.querySelector('.play-overlay [data-slider] .antd-slider-thumbV > .antd-slider-tip'); return el ? { shown: getComputedStyle(el).display !== 'none', text: el.textContent } : null; });
    assert.deepEqual(await tip(), { shown: true, text: '25' }, 'the hovered thumb shows its value');
    await page.mouse.down();
    await page.mouse.move(g0.x, g0.top - 60, { steps: 6 });
    await settle(page, 2);
    assert.equal((await geometry()).value, 100, 'a drag up reaches max');
    assert.deepEqual(await tip(), { shown: true, text: '100' }, 'the bubble stays up and follows while dragging');
    await page.mouse.move(g0.x, g0.bottom + 60, { steps: 6 });
    await settle(page, 2);
    assert.equal((await geometry()).value, 0, 'a drag down reaches min');
    await page.mouse.up();
    await page.keyboard.press('ArrowUp');
    await settle(page, 2);
    assert.equal((await geometry()).value, 1, 'ArrowUp steps up');
    assert.deepEqual(errors, []);
});
