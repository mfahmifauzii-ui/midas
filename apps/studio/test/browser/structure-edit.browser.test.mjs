// Editing structure with a real pointer and keyboard: reorder, duplicate, copy and paste, group, ungroup, frame, unframe, auto
// layout, a drag into and out of a frame, a drag that reorders in auto layout, delete, and undo back to the file. These writes go
// through the document (docs/rust-plan.md, 3b). The layers after each step are written to .artifacts/structure-edit.json, with
// names for ids, so two builds can be compared.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { ARTIFACTS, ensureDevServers, openImportedFile, launchBrowser, screenRect, settle } from './harness.mjs';

const layer = (id, props) => ({ id, type: 'rect', name: id, parentId: null, x: 0, y: 0, w: 60, h: 40, fills: [{ type: 'solid', color: '#8fbcf0ff', opacity: 1, visible: true }], ...props });
const FILE = {
    format: 'midas', version: 1, name: 'Structure edit', pageId: 'p1', assets: {}, variables: { collections: [], items: [] },
    pages: [{ id: 'p1', name: 'Page 1', nodes: [
        layer('frame', { type: 'frame', x: 0, y: 200, w: 300, h: 200, clip: true }),
        layer('a', { x: 0, y: 0 }),
        layer('b', { x: 100, y: 0 }),
        layer('c', { x: 200, y: 0 })
    ] }]
};

/** The layers in page order, each with its parent's name and place. */
const layers = page => page.evaluate(() => {
    const names = new Map(window.midas.doc.nodes.map(n => [n.id, n.name]));
    return window.midas.doc.nodes.map(n => [n.name, names.get(n.parentId) ?? null, Math.round(n.x), Math.round(n.y), n.layout && n.layout !== 'none' ? n.layout : null]);
});
const id = (page, name) => page.evaluate(name => window.midas.doc.nodes.find(n => n.name === name).id, name);
const select = async (page, ...names) => {
    const ids = await Promise.all(names.map(n => id(page, n)));
    await page.evaluate(ids => window.midas.select(ids), ids);
    await settle(page, 3);
};
const press = async (page, key) => { await page.keyboard.press(key); await settle(page, 3); };
const centre = async (page, name) => { const r = await screenRect(page, await id(page, name)); return [r.x + r.w / 2, r.y + r.h / 2]; };
async function drag(page, from, to) {
    await page.mouse.move(...from);
    await settle(page, 2);
    await page.mouse.down();
    for (let i = 1; i <= 6; i++) await page.mouse.move(from[0] + (to[0] - from[0]) * i / 6, from[1] + (to[1] - from[1]) * i / 6);
    await settle(page, 2);
    await page.mouse.up();
    await settle(page, 3);
}

test('structure edits, and undo back to the file', async t => {
    const stop = await ensureDevServers();
    t.after(stop);
    const browser = await launchBrowser();
    t.after(() => browser.close());
    mkdirSync(ARTIFACTS, { recursive: true });
    const file = resolve(ARTIFACTS, 'structure-edit.midas');
    writeFileSync(file, JSON.stringify(FILE));
    const { page, errors } = await openImportedFile(browser, file, { dpr: 1 });
    await page.evaluate(() => {
        const { camera } = window.midas.state;
        camera.zoom = 1;
        camera.x = 200;
        camera.y = 150;
        window.midas.render();
    });
    await settle(page, 3);
    const start = await layers(page), log = [];
    const names = async () => (await layers(page)).map(l => l[0]);
    const step = async label => log.push([label, await layers(page)]);

    await select(page, 'a');
    await press(page, 'Shift+]');
    assert.deepEqual(await names(), ['frame', 'b', 'c', 'a']);
    await press(page, 'Shift+[');
    assert.deepEqual(await names(), ['a', 'frame', 'b', 'c']);
    await press(page, ']');
    assert.deepEqual(await names(), ['frame', 'a', 'b', 'c']);
    await press(page, '[');
    await step('order');

    await press(page, 'Control+d');
    await step('duplicate');
    await press(page, 'Delete');
    await select(page, 'b');
    await press(page, 'Control+c');
    await press(page, 'Control+v');
    await step('paste');
    await press(page, 'Delete');

    await select(page, 'b', 'c');
    await press(page, 'Control+g');
    await step('group');
    await press(page, 'Control+Shift+G');
    await step('ungroup');
    await select(page, 'b', 'c');
    await press(page, 'Control+Alt+g');
    await step('frame selection');
    await press(page, 'Control+Shift+G');
    await step('unframe');

    await select(page, 'a');
    await drag(page, await centre(page, 'a'), await centre(page, 'frame'));
    assert.equal((await layers(page)).find(l => l[0] === 'a')[1], 'frame');
    await step('drop into frame');
    await select(page, 'b');
    await drag(page, await centre(page, 'b'), await centre(page, 'frame').then(([x, y]) => [x + 90, y + 40]));
    assert.equal((await layers(page)).find(l => l[0] === 'b')[1], 'frame');

    await select(page, 'frame');
    await press(page, 'Shift+A');
    assert.ok((await layers(page)).find(l => l[0] === 'frame')[4], 'the frame has auto layout');
    await step('auto layout');
    const order = async () => (await layers(page)).filter(l => l[1] === 'frame').map(l => l[0]);
    const before = await order();
    const horizontal = await page.evaluate(() => window.midas.doc.nodes.find(n => n.name === 'frame').layout === 'horizontal');
    // The arrow comes before the drag: after a drag the index of a frame's children keeps the old order until the next refresh.
    await select(page, before[1]);
    await press(page, horizontal ? 'ArrowLeft' : 'ArrowUp');
    assert.deepEqual(await order(), [before[1], before[0]]);
    await step('arrow reorder');
    await press(page, horizontal ? 'ArrowRight' : 'ArrowDown');
    assert.deepEqual(await order(), before);
    await select(page, before[0]);
    const to = await centre(page, before[1]), from = await centre(page, before[0]);
    await drag(page, from, [to[0] + (horizontal ? 20 : 0), to[1] + (horizontal ? 0 : 15)]);
    assert.deepEqual(await order(), [before[1], before[0]]);
    await step('drag reorder');
    await select(page, before[0]);
    await drag(page, await centre(page, before[0]), [500, 120]);
    assert.equal((await layers(page)).find(l => l[0] === before[0])[1], null);
    await step('drag out');
    await select(page, 'frame');
    await press(page, 'Alt+Shift+A');
    await step('remove auto layout');

    writeFileSync(resolve(ARTIFACTS, 'structure-edit.json'), JSON.stringify(log));

    const steps = await page.evaluate(() => {
        let n = 0;
        while (window.midas.history.undoStack.length && n < 60) { window.midas.actions.undo(); n++; }
        return n;
    });
    await settle(page, 3);
    assert.ok(steps >= 15, `${steps} steps were undone`);
    assert.deepEqual(await layers(page), start, 'undo gives the file back');
    assert.deepEqual(errors, []);
});
