// Editing geometry with a real pointer and keyboard: drag, nudge, resize (one and several layers), rotate, draw, align, distribute,
// flip, panel values, and undo back to the file. These writes go through the document (docs/rust-plan.md, 3b). The final layers are written to
// .artifacts/geometry-edit.json.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { ARTIFACTS, ensureDevServers, openImportedFile, launchBrowser, screenRect, settle } from './harness.mjs';

const layer = (id, props) => ({ id, type: 'rect', name: id, parentId: null, x: 0, y: 0, w: 80, h: 40, fills: [{ type: 'solid', color: '#8fbcf0ff', opacity: 1, visible: true }], ...props });
const FILE = {
    format: 'midas', version: 1, name: 'Geometry edit', pageId: 'p1', assets: {}, variables: { collections: [], items: [] },
    pages: [{ id: 'p1', name: 'Page 1', nodes: [
        layer('frame', { type: 'frame', w: 240, h: 160, clip: true }),
        layer('child', { parentId: 'frame', x: 180, y: 20, w: 40, h: 40, constraintH: 'right', constraintV: 'stretch' }),
        layer('a', { x: 320, y: 0 }),
        layer('b', { x: 440, y: 120, w: 60, h: 60 })
    ] }]
};

const layers = page => page.evaluate(() => window.midas.doc.nodes.map(n => ({
    name: n.name, x: +n.x.toFixed(2), y: +n.y.toFixed(2), w: +n.w.toFixed(2), h: +n.h.toFixed(2), rotation: +(n.rotation || 0).toFixed(2),
    flipX: !!n.flipX, sizing: [n.layoutSizingH ?? null, n.layoutSizingV ?? null]
})));

async function drag(page, from, to) {
    await page.mouse.move(...from);
    await settle(page, 2);
    await page.mouse.down();
    await page.mouse.move((from[0] + to[0]) / 2, (from[1] + to[1]) / 2);
    await page.mouse.move(...to);
    await page.mouse.up();
    await settle(page, 3);
}
const select = (page, ids) => page.evaluate(ids => window.midas.select(ids), ids).then(() => settle(page, 3));
const centre = async (page, id) => { const r = await screenRect(page, id); return [r.x + r.w / 2, r.y + r.h / 2]; };

test('pointer and keyboard edits of geometry, and undo back to the file', async t => {
    const stop = await ensureDevServers();
    t.after(stop);
    const browser = await launchBrowser();
    t.after(() => browser.close());
    mkdirSync(ARTIFACTS, { recursive: true });
    const file = resolve(ARTIFACTS, 'geometry-edit.midas');
    writeFileSync(file, JSON.stringify(FILE));
    const { page, errors } = await openImportedFile(browser, file, { dpr: 1 });
    await page.evaluate(() => {
        const { camera } = window.midas.state;
        camera.zoom = 1;
        camera.x = 150;
        camera.y = 150;
        window.midas.render();
    });
    await settle(page, 3);
    const start = await layers(page);

    await select(page, ['b']);
    const b = await centre(page, 'b');
    await drag(page, b, [b[0] + 40, b[1] + 30]);
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Shift+ArrowDown');
    await settle(page, 3);
    const moved = (await layers(page)).find(n => n.name === 'b');
    assert.ok(moved.x > 440 && moved.y > 150, `b moved: ${JSON.stringify(moved)}`);

    await select(page, ['frame']);
    let r = await screenRect(page, 'frame');
    await drag(page, [r.x + r.w, r.y + r.h], [r.x + r.w + 60, r.y + r.h + 40]);
    let now = await layers(page);
    assert.deepEqual([now[0].w, now[0].h], [300, 200], 'the frame was resized by its corner');
    assert.deepEqual([now[1].x, now[1].h], [240, 80], 'the child follows its constraints');

    await select(page, ['a']);
    r = await screenRect(page, 'a');
    await drag(page, [r.x + r.w + 9, r.y - 9], [r.x + r.w + 9, r.y + r.h + 9]);
    now = await layers(page);
    assert.notEqual(now[2].rotation, 0, 'a turned');

    await page.locator('[data-rotate90]').click();
    await page.locator('[data-flip="x"]').click();
    await settle(page, 3);

    await select(page, ['a', 'b']);
    r = await screenRect(page, 'b');
    const corner = await page.evaluate(() => {
        const canvas = document.getElementById('scene').getBoundingClientRect(), { camera } = window.midas.state;
        const box = window.midas.doc.bounds(['a', 'b']);
        return [canvas.x + (box.x + box.w) * camera.zoom + camera.x, canvas.y + (box.y + box.h) * camera.zoom + camera.y];
    });
    await drag(page, corner, [corner[0] + 50, corner[1] + 50]);
    await page.locator('[data-align="top"]').click();
    await select(page, ['frame', 'a', 'b']);
    await page.evaluate(() => window.midas.actions.distributeH());
    await settle(page, 3);

    await select(page, ['child']);
    for (const [prop, value] of [['x', '12'], ['y', '14'], ['w', '50'], ['h', '60'], ['rotation', '15']]) {
        await page.locator(`#inspector input[data-prop="${prop}"]`).first().fill(value);
        await page.locator(`#inspector input[data-prop="${prop}"]`).first().press('Enter');
        await settle(page, 3);
    }
    const typed = (await layers(page)).find(n => n.name === 'child');
    assert.deepEqual([typed.x, typed.y, typed.w, typed.h, typed.rotation, typed.sizing], [12, 14, 50, 60, 15, ['fixed', 'fixed']]);

    await select(page, []);
    await page.keyboard.press('r');
    await drag(page, [300, 560], [420, 640]);
    now = await layers(page);
    assert.equal(now.length, 5, 'a rectangle was drawn');
    assert.deepEqual([now[4].w, now[4].h], [120, 80]);
    await page.keyboard.press('l');
    await drag(page, [500, 560], [560, 640]);
    now = await layers(page);
    assert.deepEqual([now[5].w, now[5].rotation], [100, 53.13], 'a line was drawn');

    writeFileSync(resolve(ARTIFACTS, 'geometry-edit.json'), JSON.stringify(await layers(page), null, 1));

    const steps = await page.evaluate(() => {
        let n = 0;
        while (window.midas.history.undoStack.length && n < 60) { window.midas.actions.undo(); n++; }
        return n;
    });
    await settle(page, 3);
    assert.ok(steps >= 8, `${steps} steps were undone`);
    assert.deepEqual(await layers(page), start, 'undo gives the file back');
    assert.deepEqual(errors, []);
});
