// Dragging a vector's anchor with a real pointer, and undo. The write goes through the document (docs/rust-plan.md, 3b).
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { ARTIFACTS, ensureDevServers, openImportedFile, launchBrowser, screenRect, settle } from './harness.mjs';

const FILE = {
    format: 'midas', version: 1, name: 'Vector edit', pageId: 'p1', assets: {}, variables: { collections: [], items: [] },
    pages: [{ id: 'p1', name: 'Page 1', nodes: [{ id: 'v', type: 'path', name: 'v', parentId: null, x: 0, y: 0, w: 100, h: 100, pathW: 100, pathH: 100, closed: false, stroke: '#000000', strokeWidth: 2, points: [{ x: 0, y: 0 }, { x: 100, y: 100 }] }] }]
};

test('an anchor is dragged and undone', async t => {
    const stop = await ensureDevServers();
    t.after(stop);
    const browser = await launchBrowser();
    t.after(() => browser.close());
    mkdirSync(ARTIFACTS, { recursive: true });
    const file = resolve(ARTIFACTS, 'vector-edit.midas');
    writeFileSync(file, JSON.stringify(FILE));
    const { page, errors } = await openImportedFile(browser, file, { dpr: 1 });
    await page.evaluate(() => {
        const { camera } = window.midas.state;
        camera.zoom = 2;
        camera.x = 300;
        camera.y = 200;
        window.midas.render();
    });
    await settle(page, 3);
    const box = () => page.evaluate(() => { const n = window.midas.doc.nodes[0]; return [n.x, n.y, n.w, n.h, n.points.map(p => [p.x, p.y])].map(v => (typeof v === 'number' ? Math.round(v) : v)); });
    const start = await box();
    const r = await screenRect(page, await page.evaluate(() => window.midas.doc.nodes[0].id));
    // The first double click selects the vector, the second enters path edit.
    await page.mouse.dblclick(r.x + r.w / 2, r.y + r.h / 2);
    await settle(page, 3);
    await page.mouse.dblclick(r.x + r.w / 2, r.y + r.h / 2);
    await settle(page, 3);
    await page.mouse.move(r.x + r.w, r.y + r.h);
    await page.mouse.down();
    for (let i = 1; i <= 5; i++) await page.mouse.move(r.x + r.w + i * 20, r.y + r.h + i * 10);
    await settle(page, 2);
    await page.mouse.up();
    await settle(page, 3);
    assert.deepEqual(await box(), [0, 0, 150, 125, [[0, 0], [150, 125]]]);
    await page.keyboard.press('Control+z');
    await settle(page, 3);
    assert.deepEqual(await box(), start);
    assert.deepEqual(errors, [], 'no console errors');
});
