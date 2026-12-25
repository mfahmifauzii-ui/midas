// Image: the canvas draws the picture (the placeholder to start) at antd's 200 by 200; in Play the mask covers it on hover, a click opens the preview over the
// window, the toolbar zooms and turns it, Escape closes the preview and leaves Play open, and a click on the mask closes it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { ARTIFACTS, ensureDevServers, openImportedFile, launchBrowser, settle } from './harness.mjs';
import { isolatedStage, templateAlone } from './parity-helpers.mjs';

test('Image: picture, hover mask and preview', async t => {
    const stop = await ensureDevServers();
    t.after(stop);
    mkdirSync(ARTIFACTS, { recursive: true });
    const browser = await launchBrowser();
    t.after(() => browser.close());
    const { page, errors } = await openImportedFile(browser, isolatedStage({ name: 'image.midas' }));
    const id = await templateAlone(page, 'antd-image', { name: 'Image' });
    await settle(page, 4);
    // A picture made in the page, chosen in the Behavior tab's file row as a designer uploads one.
    await page.locator('#inspector-tab-behavior').click();
    const png = await page.evaluate(() => { const c = document.createElement('canvas'); c.width = 160; c.height = 100; const g = c.getContext('2d'); g.fillStyle = '#3366ff'; g.fillRect(0, 0, 160, 100); g.fillStyle = '#ffcc00'; g.fillRect(20, 20, 60, 60); return c.toDataURL('image/png').split(',')[1]; });
    const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.locator('[data-bp-action="image-pick"]').click()]);
    await chooser.setFiles({ name: 'picture.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') });
    await page.waitForFunction(id => !!window.midas.doc.get(id)?.fills?.some(f => f.type === 'image'), id, { timeout: 10000 });
    await settle(page, 4);
    const node = await page.evaluate(id => { const n = window.midas.doc.get(id); return { w: n.w, h: n.h }; }, id);
    assert.deepEqual(node, { w: 200, h: 200 }, 'antd\'s 200 by 200');

    await page.evaluate(id => window.midas.select([id]), id);
    await page.locator('#play').click();
    await page.waitForSelector('.play-overlay .play-stage');
    await settle(page, 8);
    const root = page.locator(`.play-overlay [data-node-id="${id}"]`).first();
    const hovered = () => root.evaluate(r => r.hasAttribute('data-hovered'));
    await page.mouse.move(2, 2);
    await settle(page, 2);
    assert.equal(await hovered(), false);
    await root.hover();
    await settle(page, 4);
    assert.equal(await hovered(), true, 'the mask shows on hover');
    const mask = await root.evaluate(r => { const m = r.querySelector('.antd-image-maskBox').getBoundingClientRect(), b = r.getBoundingClientRect(); return [Math.round(m.width - b.width), Math.round(m.height - b.height)]; });
    assert.deepEqual(mask, [0, 0], 'the mask covers the picture');
    await page.waitForTimeout(400);
    await root.screenshot({ path: `${ARTIFACTS}/image-hover.png` });

    await root.click();
    await settle(page, 4);
    const layer = page.locator('.play-overlay [data-image-preview-layer]');
    assert.equal(await layer.count(), 1, 'a click opens the preview');
    await layer.locator('[data-preview-action="zoomIn"]').click();
    await layer.locator('[data-preview-action="rotateRight"]').click();
    await layer.locator('[data-preview-action="flipX"]').click();
    await page.waitForTimeout(400);
    assert.equal(await layer.locator('img').evaluate(i => i.style.transform), 'scale(-1.5, 1.5) rotate(90deg)');
    await page.screenshot({ path: `${ARTIFACTS}/image-preview.png` });
    await page.keyboard.press('Escape');
    await settle(page, 2);
    assert.equal(await layer.count(), 0, 'Escape closes the preview');
    assert.ok(await page.locator('.play-overlay .play-stage').count() > 0, 'and Play stays open');
    await root.click();
    await settle(page, 4);
    await page.mouse.click(5, 300);
    await settle(page, 2);
    assert.equal(await layer.count(), 0, 'a click on the mask closes it');
    assert.deepEqual(errors, [], 'console errors');
});
