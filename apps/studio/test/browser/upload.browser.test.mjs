// Upload and Upload Item on the canvas and in Play: an Upload with its Button trigger and with its drop area (Dragger) at every Size, and an Upload Item at every Size, done,
// uploading (its turning arc and its Progress), in error and in its picture list type: every canvas node is a Play element within 0.5px. Then a pick in Play.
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
    for (const dep of template === 'antd-upload' ? ['button', 'antd-progress', 'antd-upload-item'] : ['antd-progress']) await templateAlone(page, dep, { name: dep });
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

test('Upload measures the same on the canvas and in Play at every Size, with its Button and with its drop area', async t => {
    const { page, browser, id, errors } = await open(t, 'antd-upload');
    const failures = [];
    await everySize(page, browser, id, 'upload', 'select', failures);
    await page.evaluate(id => window.midas.select([id]), id);
    await setProp(page, 'type', 'drag');
    await settle(page, 6);
    await everySize(page, browser, id, 'upload', 'drag', failures);
    await page.evaluate(id => window.midas.select([id]), id);
    await setProp(page, 'type', 'select');
    await setProp(page, 'listType', 'picture-card');
    await settle(page, 6);
    await everySize(page, browser, id, 'upload', 'card', failures);
    await page.evaluate(id => window.midas.select([id]), id);
    await setProp(page, 'listType', 'picture-circle');
    await settle(page, 6);
    await everySize(page, browser, id, 'upload', 'circle', failures);
    assert.deepEqual(errors, [], 'console errors while measuring');
    assert.deepEqual(failures, [], 'canvas and Play differ');
});

test('Upload Item measures the same on the canvas and in Play at every Size: done, uploading, error and as a picture', async t => {
    const { page, browser, id, errors } = await open(t, 'antd-upload-item');
    const failures = [];
    for (const [tag, props] of [['done', {}], ['uploading', { status: 'uploading' }], ['error', { status: 'error' }], ['picture', { status: 'done', listType: 'picture' }], ['download', { listType: 'text', showDownloadIcon: true }], ['card', { listType: 'picture-card' }], ['circle', { listType: 'picture-circle' }]]) {
        await page.evaluate(id => window.midas.select([id]), id);
        for (const [name, value] of Object.entries(props)) await setProp(page, name, value);
        await settle(page, 4);
        await everySize(page, browser, id, 'upload-item', tag, failures);
    }
    assert.deepEqual(errors, [], 'console errors while measuring');
    assert.deepEqual(failures, [], 'canvas and Play differ');
});

test('in Play a drop on the drop area adds the files to the list, Max count keeps the last, and the bin takes one out', async t => {
    const { page, id, errors } = await open(t, 'antd-upload');
    await setProp(page, 'type', 'drag');
    await setProp(page, 'multiple', true);
    await setProp(page, 'maxCount', 2);
    await settle(page, 6);
    await page.locator('#play').click();
    await page.waitForSelector('.play-overlay .play-stage');
    await settle(page, 8);
    const root = `.play-overlay [data-node-id="${id}"]`;
    const names = () => page.evaluate(sel => [...document.querySelectorAll(`${sel} [data-upload] > *`)].filter(e => getComputedStyle(e).display !== 'none').map(e => e.textContent.trim()), root);
    assert.deepEqual(await names(), ['document.pdf']);
    await page.locator(`${root} [data-upload-area]`).first().evaluate(area => {
        const data = new DataTransfer();
        for (const name of ['a.pdf', 'b.pdf', 'c.pdf']) data.items.add(new File(['x'], name));
        area.dispatchEvent(new DragEvent('drop', { dataTransfer: data, bubbles: true, cancelable: true }));
    });
    await settle(page, 4);
    assert.deepEqual(await names(), ['b.pdf', 'c.pdf'], 'Max count keeps the last two');
    await page.locator(`${root} [data-upload] > *`).first().locator('.antd-upload-item-removeBox').click();
    await page.waitForTimeout(500);
    assert.deepEqual(await names(), ['c.pdf'], 'the bin takes the file out');
    await page.locator(`${root}`).first().screenshot({ path: `${ARTIFACTS}/upload-play.png` });
    assert.deepEqual(errors, [], 'console errors');
});

test('in Play a card shows its actions while the pointer is over it, and its eye opens the picture large', async t => {
    const { page, id, errors } = await open(t, 'antd-upload-item');
    await setProp(page, 'listType', 'picture-card');
    await setProp(page, 'showDownloadIcon', true);
    // A picture for the card: the placeholder the file holds as an asset.
    await page.evaluate(id => window.midas.transaction('Picture', () => {
        const doc = window.midas.doc, inst = doc.get(id);
        const asset = 'probe-thumb';
        doc.data.assets = { ...(doc.data.assets ?? {}), [asset]: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAYAAABytg0kAAAAFklEQVR4nGP8z8Dwn4GBgYGJAQoAABgAAf8BIn2tAAAAAElFTkSuQmCC' };
        inst.behavior = { ...inst.behavior, props: { ...inst.behavior.props, thumbUrl: asset } };
        doc.touch(inst);
    }), id);
    await settle(page, 6);
    await page.locator('#play').click();
    await page.waitForSelector('.play-overlay .play-stage');
    await settle(page, 8);
    const root = page.locator(`.play-overlay [data-node-id="${id}"]`);
    const mask = root.locator('.antd-upload-item-maskBox');
    const clear = c => c === 'rgba(0, 0, 0, 0)' || c === 'transparent';
    assert.ok(clear(await mask.evaluate(m => getComputedStyle(m).backgroundColor)), 'the mask is clear at rest');
    await root.hover();
    await settle(page, 12);
    assert.ok(!clear(await mask.evaluate(m => getComputedStyle(m).backgroundColor)), 'the pointer over the card shows the mask');
    for (const action of ['previewBox', 'cardDownloadBox', 'cardRemoveBox']) assert.ok(await root.locator(`.antd-upload-item-${action}`).isVisible(), `${action} is on the mask`);
    await root.locator('.antd-upload-item-previewBox').click();
    await settle(page, 4);
    assert.equal(await page.locator('.play-overlay [data-image-preview-layer]').count(), 1, 'the eye opens the preview');
    await page.keyboard.press('Escape');
    assert.deepEqual(errors, [], 'console errors');
});
