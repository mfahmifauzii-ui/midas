// Rate in Play (2026-12-25): Allow half draws a half star (its first half clipped and filled), a point on the left half of a star previews and gives its half, and a star
// shows its tooltip above itself while the pointer is over it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ensureDevServers, openImportedFile, launchBrowser, settle } from './harness.mjs';
import { isolatedStage, setProp, templateAlone } from './parity-helpers.mjs';

test('a Rate with Allow half draws, previews and takes half stars in Play, and shows each star its tooltip', async t => {
    const stop = await ensureDevServers();
    t.after(stop);
    const browser = await launchBrowser();
    t.after(() => browser.close());
    const { page, errors } = await openImportedFile(browser, isolatedStage({ name: 'rate-half.midas', allIcons: true }));
    await templateAlone(page, 'antd-rate-star', { name: 'antd-rate-star' });
    const id = await templateAlone(page, 'antd-rate', { name: 'Rate' });
    await page.evaluate(id => window.midas.transaction('Frame', () => {
        const doc = window.midas.doc, inst = doc.get(id);
        const frame = doc.add({ id: 'rate-frame', type: 'frame', name: 'Frame', parentId: null, x: 0, y: 0, w: 960, h: 360, fills: [], clip: true, component: false, visible: true });
        inst.parentId = frame.id; inst.x = 300; inst.y = 150; doc.refresh(); doc.touch(inst);
    }), id);
    await page.evaluate(id => window.midas.select([id]), id);
    await setProp(page, 'allowHalf', true);
    await setProp(page, 'value', 2.5);
    await setProp(page, 'tooltips', 'terrible, bad, normal, good, wonderful');
    await settle(page, 4);
    const props = await page.evaluate(id => window.midas.doc.descendants(id).filter(n => n.isInstance && n.behavior?.props).map(n => n.behavior.props), id);
    assert.deepEqual(props.map(p => (p.filled ? 'F' : p.half ? 'h' : 'e')).join(''), 'FFhee', 'the canvas stars');
    assert.deepEqual(props.map(p => p.tooltip), ['terrible', 'bad', 'normal', 'good', 'wonderful']);

    await page.evaluate(id => window.midas.select([id]), id);
    await page.locator('#play').click();
    await page.waitForSelector('.play-overlay');
    await settle(page, 6);
    const stars = page.locator(`.play-overlay [data-node-id="${id}"] .antd-rate-star`);
    const state = () => stars.evaluateAll(els => els.map(e => (e.hasAttribute('data-filled') ? 'F' : e.hasAttribute('data-half') ? 'h' : 'e')).join(''));
    assert.equal(await state(), 'FFhee');
    // The half star: its first half is the filled colour and clipped to half the star, the second the empty colour.
    const halves = await stars.nth(2).evaluate(star => ['.antd-rate-star-firstHalf', '.antd-rate-star-secondHalf'].map(sel => {
        const half = star.querySelector(sel), icon = half.firstElementChild;
        return { colour: getComputedStyle(icon).color, overflow: getComputedStyle(half).overflow, share: half.getBoundingClientRect().width / star.querySelector('.antd-rate-star-starBox').getBoundingClientRect().width };
    }));
    assert.notEqual(halves[0].colour, halves[1].colour);
    assert.deepEqual(halves.map(h => [h.overflow, Math.round(h.share * 100)]), [['clip', 50], ['clip', 50]]);

    const box = await stars.nth(3).boundingBox();
    await page.mouse.move(box.x + box.width * 0.25, box.y + box.height / 2);
    await settle(page, 6);
    assert.deepEqual(await stars.evaluateAll(els => els.map(e => (e.hasAttribute('data-fill-preview') ? 'P' : e.hasAttribute('data-fill-preview-half') ? 'p' : '-')).join('')), 'PPPp-', 'the left half previews 3.5');
    const tip = page.locator(`.play-overlay [data-node-id="${id}"] .antd-rate-star-tip`).nth(3);
    assert.equal((await tip.textContent()).trim(), 'good');
    assert.ok(await tip.isVisible(), 'the star shows its tooltip while the pointer is over it');
    const tipBox = await tip.boundingBox();
    assert.ok(tipBox.y + tipBox.height <= box.y, 'above the star');
    await page.mouse.click(box.x + box.width * 0.25, box.y + box.height / 2);
    assert.equal(await state(), 'FFFhe', 'a click on the left half gives 3.5');
    await page.mouse.click(box.x + box.width * 0.75, box.y + box.height / 2);
    assert.equal(await state(), 'FFFFe', 'the right half gives the whole star');
    // antd's keyboard: the stars take the focus and the arrows move the value a half at a time.
    await page.locator(`.play-overlay [data-node-id="${id}"] .antd-rate-starsBox`).focus();
    await page.keyboard.press('ArrowLeft');
    assert.equal(await state(), 'FFFhe', 'the left arrow takes a half off');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    assert.equal(await state(), 'FFFFh', 'the right arrow adds a half');
    assert.deepEqual(errors, []);
});
