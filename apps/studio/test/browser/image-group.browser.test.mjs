// Image Group in Play: a click on the second of three pictures opens the preview on it; the arrows and the arrow keys step through the group, no further than the
// first or the last, and the count says which one shows.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { ARTIFACTS, ensureDevServers, openImportedFile, launchBrowser, settle } from './harness.mjs';
import { isolatedStage, templateAlone } from './parity-helpers.mjs';

test('Image Group: one preview steps through the group', async t => {
    const stop = await ensureDevServers();
    t.after(stop);
    mkdirSync(ARTIFACTS, { recursive: true });
    const browser = await launchBrowser();
    t.after(() => browser.close());
    const { page, errors } = await openImportedFile(browser, isolatedStage({ name: 'image-group.midas' }));
    await templateAlone(page, 'antd-image', { name: 'Image' });
    const id = await templateAlone(page, 'antd-image-group', { name: 'Image Group' });
    await settle(page, 4);
    const images = await page.evaluate(id => { const d = window.midas.doc; return d.children(d.descendants(id).find(n => n.propBind?.slot === 'items').id).map(n => n.id); }, id);
    assert.equal(images.length, 3, 'three Images to start');
    // Each picture a colour of its own, chosen in the Behavior tab's file row.
    const colours = ['#ff0000', '#00aa00', '#0000ff'];
    for (const [i, image] of images.entries()) {
        await page.evaluate(n => window.midas.select([n]), image);
        await page.locator('#inspector-tab-behavior').click();
        const png = await page.evaluate(c => { const k = document.createElement('canvas'); k.width = k.height = 40; const g = k.getContext('2d'); g.fillStyle = c; g.fillRect(0, 0, 40, 40); return k.toDataURL('image/png').split(',')[1]; }, colours[i]);
        const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.locator('[data-bp-action="image-pick"]').click()]);
        await chooser.setFiles({ name: `p${i}.png`, mimeType: 'image/png', buffer: Buffer.from(png, 'base64') });
        await page.waitForFunction(n => !!window.midas.doc.get(n)?.fills?.some(f => f.type === 'image'), image, { timeout: 10000 });
        await settle(page, 2);
    }

    await page.evaluate(id => window.midas.select([id]), id);
    await page.locator('#play').click();
    await page.waitForSelector('.play-overlay .play-stage');
    await settle(page, 8);
    await page.locator(`.play-overlay [data-node-id="${images[1]}"]`).first().click();
    await settle(page, 4);
    const layer = page.locator('.play-overlay [data-image-preview-layer]');
    assert.equal(await layer.count(), 1, 'the click opens the preview');
    // The picture shown: its centre pixel, read from a canvas of the same image.
    const shown = () => layer.locator('img').evaluate(async img => { await img.decode(); const c = document.createElement('canvas'); c.width = c.height = 1; const g = c.getContext('2d'); g.drawImage(img, 20, 20, 1, 1, 0, 0, 1, 1); const [r, gr, b] = g.getImageData(0, 0, 1, 1).data; return [r, gr, b]; });
    const countText = () => layer.locator('div').filter({ hasText: '/' }).first().textContent();
    assert.deepEqual(await shown(), [0, 170, 0], 'the second picture');
    assert.equal(await countText(), '2 / 3');
    await page.screenshot({ path: `${ARTIFACTS}/image-group-preview.png` });
    await layer.locator('[data-preview-action="next"]').click();
    assert.deepEqual(await shown(), [0, 0, 255], 'next shows the third');
    await layer.locator('[data-preview-action="next"]').click();
    assert.equal(await countText(), '3 / 3', 'no further than the last');
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowLeft');
    assert.deepEqual(await shown(), [255, 0, 0], 'the arrow keys go back to the first, no further');
    assert.equal(await countText(), '1 / 3');
    assert.deepEqual(errors, [], 'console errors');
});
