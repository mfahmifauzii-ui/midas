// Editing style with the Design panel: fills (add, hide, reorder, recolour, gradient, blend, remove), a stroke paint, effects, the
// independent corners and undo back to the file. These writes go through the document (docs/rust-plan.md, 3b). The final layers are
// written to .artifacts/style-edit.json.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { ARTIFACTS, ensureDevServers, openImportedFile, launchBrowser, settle } from './harness.mjs';

const solid = color => ({ type: 'solid', color, opacity: 1, visible: true });
const layer = (id, props) => ({ id, type: 'rect', name: id, parentId: null, x: 0, y: 0, w: 120, h: 80, fills: [solid('#8fbcf0')], ...props });
const FILE = {
    format: 'midas', version: 1, name: 'Style edit', pageId: 'p1', assets: {}, variables: { collections: [], items: [] },
    pages: [{ id: 'p1', name: 'Page 1', nodes: [layer('a', {}), layer('b', { x: 200, radius: 6 })] }]
};

const layers = page => page.evaluate(() => window.midas.doc.nodes.map(n => structuredClone({
    name: n.name, fills: n.fills, effects: n.effects, radius: n.radius, radii: n.radii, stroke: n.stroke, strokeWidth: n.strokeWidth,
    strokeFill: n.strokeFill, strokeOpacity: n.strokeOpacity, strokeVisible: n.strokeVisible
})));
const select = (page, ids) => page.evaluate(ids => window.midas.select(ids), ids).then(() => settle(page, 3));
const click = async (page, selector) => { await page.locator(selector).first().click(); await settle(page, 3); };
async function type(page, selector, value) {
    const input = page.locator(selector).first();
    await input.fill(value);
    await input.press('Enter');
    await settle(page, 3);
}

test('Design panel edits of fills, strokes, effects and corners, and undo back to the file', async t => {
    const stop = await ensureDevServers();
    t.after(stop);
    const browser = await launchBrowser();
    t.after(() => browser.close());
    mkdirSync(ARTIFACTS, { recursive: true });
    const file = resolve(ARTIFACTS, 'style-edit.midas');
    writeFileSync(file, JSON.stringify(FILE));
    const { page, errors } = await openImportedFile(browser, file, { dpr: 1 });
    const start = await layers(page);
    const at = async name => (await layers(page)).find(n => n.name === name);

    await select(page, ['a']);
    await click(page, '[data-action="addFill"]');
    await click(page, '[data-fill-toggle="0"]');
    let a = await at('a');
    assert.deepEqual([a.fills.length, a.fills[0].visible], [2, false]);
    await click(page, '[data-fill-toggle="0"]');
    await type(page, '[data-fill-idx="0"][data-fill-key="opacity"]', '30');
    await type(page, '[data-fill-hex="0"]', 'FF0000');
    a = await at('a');
    assert.deepEqual([a.fills[0].color, a.fills[0].opacity], ['#ff0000', .3]);

    // Drag the first row's grip onto the second: the order swaps.
    const grip = await page.locator('[data-fill-grip="0"]').boundingBox(), row = await page.locator('[data-fill-row="1"]').boundingBox();
    await page.mouse.move(grip.x + grip.width / 2, grip.y + grip.height / 2);
    await page.mouse.down();
    await page.mouse.move(row.x + row.width / 2, row.y + row.height / 2, { steps: 4 });
    await page.mouse.up();
    await settle(page, 3);
    assert.equal((await at('a')).fills[1].color, '#ff0000');

    // The picker of the top fill: a gradient, then a blend mode.
    await click(page, '[data-fill-row="0"] .fr-sw');
    await click(page, '[data-pk-type="linear"]');
    await click(page, '[data-pk-blend-open]');
    await click(page, '[data-pk-blend="multiply"]');
    a = await at('a');
    assert.deepEqual([a.fills[0].type, a.fills[0].blend], ['linear', 'multiply']);

    // Its stops: add one, recolour and move it, reverse, turn, drag a stop along the bar, remove one.
    await click(page, '[data-pk-add-stop]');
    assert.equal((await at('a')).fills[0].stops.length, 3);
    await type(page, '[data-pk-stop-hex="1"]', '00FF00');
    await type(page, '[data-pk-stop-pos="1"]', '40');
    await type(page, '[data-pk-stop-alpha="1"]', '60');
    await click(page, '[data-pk-reverse]');
    await click(page, '[data-pk-rotate]');
    const handle = await page.locator('[data-pk-gh="1"]').boundingBox(), bar = await page.locator('[data-pk-gbar]').boundingBox();
    await page.mouse.move(handle.x + handle.width / 2, handle.y + handle.height / 2);
    await page.mouse.down();
    await page.mouse.move(bar.x + bar.width * .8, bar.y + bar.height / 2, { steps: 4 });
    await page.mouse.up();
    await settle(page, 3);
    await click(page, '[data-pk-remove-stop="2"]');
    a = await at('a');
    assert.equal(a.fills[0].stops.length, 2);
    await page.keyboard.press('Escape');
    await settle(page, 3);
    await select(page, ['a']);
    await click(page, '[data-fill-remove="1"]');
    assert.equal((await at('a')).fills.length, 1);

    await click(page, '[data-fx-add]');
    await click(page, '[data-fx-new="drop"]');
    await type(page, '[data-fx-idx="0"][data-fx-key="blur"]', '12');
    await type(page, '[data-fx-idx="0"][data-fx-key="x"]', '3');
    await click(page, '[data-fxw-close]');
    await click(page, '[data-fx-toggle="0"]');
    a = await at('a');
    assert.deepEqual([a.effects[0].blur, a.effects[0].x, a.effects[0].visible], [12, 3, false]);

    await select(page, ['b']);
    await click(page, '[data-action="toggleStroke"]');
    await click(page, '[data-st-visible]');
    assert.equal((await at('b')).strokeVisible, false);
    await click(page, '[data-st-visible]');
    await click(page, '[data-stroke-open]');
    await click(page, '[data-pk-type="linear"]');
    assert.equal((await at('b')).strokeFill.type, 'linear');
    await page.keyboard.press('Escape');
    await settle(page, 3);

    await select(page, ['b']);
    await click(page, '[data-corners-toggle]');
    await type(page, '#inspector input[data-prop="rTL"]', '20');
    assert.deepEqual((await at('b')).radii, [20, 6, 6, 6]);
    await click(page, '[data-fx-add]');
    await click(page, '[data-fx-new="layerBlur"]');
    await click(page, '[data-fxw-close]');
    await click(page, '[data-fx-remove="0"]');
    assert.deepEqual((await at('b')).effects, []);

    writeFileSync(resolve(ARTIFACTS, 'style-edit.json'), JSON.stringify(await layers(page), null, 1));

    const steps = await page.evaluate(() => {
        let n = 0;
        while (window.midas.history.undoStack.length && n < 60) { window.midas.actions.undo(); n++; }
        return n;
    });
    await settle(page, 3);
    assert.ok(steps >= 10, `${steps} steps were undone`);
    assert.deepEqual(await layers(page), start, 'undo gives the file back');
    assert.deepEqual(errors, []);
});
