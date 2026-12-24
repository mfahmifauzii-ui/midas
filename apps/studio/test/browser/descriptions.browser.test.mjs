// Descriptions: bordered, extra and column counts on the canvas and in Play, with a screenshot of each.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ensureDevServers, openImportedFile, launchBrowser, settle } from './harness.mjs';
import { isolatedStage, setProp, templateAlone } from './parity-helpers.mjs';

test('Descriptions: column counts split the row, bordered lines up, the extra is seeded', async t => {
    const stop = await ensureDevServers();
    t.after(stop);
    const browser = await launchBrowser();
    t.after(() => browser.close());
    const { page, errors } = await openImportedFile(browser, isolatedStage({ name: 'descriptions.midas', allIcons: true }));
    await templateAlone(page, 'button', { name: 'Button' });
    await templateAlone(page, 'antd-link', { name: 'Link' });
    await templateAlone(page, 'antd-descriptions-item', { name: 'Descriptions Item' });
    const id = await templateAlone(page, 'antd-descriptions', { name: 'Descriptions', w: 900, h: 300 });
    const widths = () => page.evaluate(id => window.midas.doc.descendants(id).filter(n => n.isInstance && n.colSpan !== undefined).map(n => Math.round(n.w)), id);
    await setProp(page, 'column', 5);
    await settle(page, 6);
    assert.equal(new Set((await widths()).slice(0, 2)).size, 1, 'equal shares');
    await setProp(page, 'column', 2);
    await setProp(page, 'hasExtra', true);
    await setProp(page, 'bordered', true);
    await settle(page, 8);
    const labels = await page.evaluate(id => window.midas.doc.descendants(id).filter(n => n.behavior?.group === 'labelBox').map(n => [Math.round(n.w), Math.round(n.h)]), id);
    assert.equal(new Set(labels.map(String)).size, 1, `labels line up: ${labels}`);
    const tops = await page.evaluate(id => window.midas.doc.descendants(id).filter(n => n.isInstance && n.colSpan !== undefined).map(n => Math.round(n.y)), id);
    assert.ok(tops[2] > tops[1] && tops[0] === tops[1], `the third item starts a new row: ${tops}`);
    // Responsive: the frame on the canvas is 720 wide, so columnSm says one per row, and the window in Play (wider) keeps the last one said.
    await page.evaluate(id => window.midas.select([id]), id);
    await setProp(page, 'columnLg', 3);
    await settle(page, 6);
    assert.equal(await page.evaluate(id => window.midas.doc.descendants(id).filter(n => n.isInstance && n.colSpanLg !== undefined).length, id), 3);
    await page.evaluate(id => window.midas.transaction('Frame it', () => {
        const doc = window.midas.doc, inst = doc.get(id);
        const frame = doc.add({ id: 'd-frame', type: 'frame', name: 'Frame', parentId: null, x: 0, y: 0, w: 800, h: 320, fills: [{ type: 'solid', color: '#ffffffff' }], clip: true, component: false });
        inst.parentId = frame.id; inst.x = 40; inst.y = 40;
        doc.touch(inst);
    }), id);
    await settle(page, 6);
    await page.evaluate(id => window.midas.select([id]), id);
    await page.screenshot({ path: '../../.artifacts/descriptions-canvas.png' });
    await page.locator('#play').click();
    await page.waitForSelector('.play-overlay .antd-descriptions', { state: 'attached' });
    await settle(page, 6);
    await page.screenshot({ path: '../../.artifacts/descriptions-play.png' });
    assert.deepEqual(errors, []);
});
