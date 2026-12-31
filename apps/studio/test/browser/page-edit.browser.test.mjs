// Pages and ruler guides with a real pointer and keyboard: add, rename, duplicate and delete a page, pull a guide off a ruler, move
// it, drop it back on the ruler, and undo. These writes go through the document (docs/rust-plan.md, 3b).
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { ARTIFACTS, ensureDevServers, openImportedFile, launchBrowser, settle } from './harness.mjs';

const FILE = {
    format: 'midas', version: 1, name: 'Page edit', pageId: 'p1', assets: {}, variables: { collections: [], items: [] },
    pages: [{ id: 'p1', name: 'Page 1', nodes: [{ id: 'f', type: 'frame', name: 'f', parentId: null, x: 0, y: 0, w: 300, h: 200 }] }]
};

test('pages and guides', async t => {
    const stop = await ensureDevServers();
    t.after(stop);
    const browser = await launchBrowser();
    t.after(() => browser.close());
    mkdirSync(ARTIFACTS, { recursive: true });
    const file = resolve(ARTIFACTS, 'page-edit.midas');
    writeFileSync(file, JSON.stringify(FILE));
    const { page, errors } = await openImportedFile(browser, file, { dpr: 1 });
    const pages = () => page.evaluate(() => window.midas.doc.data.pages.map(p => p.name));
    const open = () => page.evaluate(() => window.midas.doc.page.name);
    const guides = () => page.evaluate(() => (window.midas.doc.page.guides || []).map(g => [g.axis, Math.round(g.value), g.frameId ?? null]));
    const press = async key => { await page.keyboard.press(key); await settle(page, 3); };
    const menu = async (name, label) => {
        await page.locator('[data-page]', { hasText: name }).first().click({ button: 'right' });
        await page.getByText(label).first().click();
        await settle(page, 3);
    };

    await page.locator('#add-page').click();
    await settle(page, 3);
    await page.keyboard.press('Control+a');
    await page.keyboard.type('Login');
    await press('Enter');
    assert.deepEqual(await pages(), ['Page 1', 'Login']);
    assert.equal(await open(), 'Login');
    await menu('Page 1', 'Duplicate page');
    assert.deepEqual(await pages(), ['Page 1', 'Page 1 copy', 'Login']);
    await menu('Login', 'Delete page');
    assert.deepEqual(await pages(), ['Page 1', 'Page 1 copy']);
    await press('Control+z');
    assert.deepEqual(await pages(), ['Page 1', 'Page 1 copy', 'Login']);

    await page.locator('[data-page]', { hasText: 'Page 1' }).first().click();
    await settle(page, 3);
    await page.evaluate(() => {
        const { camera } = window.midas.state;
        camera.zoom = 1;
        camera.x = 200;
        camera.y = 150;
        window.midas.render();
    });
    await page.locator('#main-menu').click();
    await page.getByText('Show rulers').click();
    await settle(page, 3);
    const stage = await page.locator('#scene').boundingBox();
    const at = (x, y) => [stage.x + x, stage.y + y];
    const drag = async (from, to) => {
        await page.mouse.move(...from);
        await page.mouse.down();
        for (let i = 1; i <= 6; i++) await page.mouse.move(from[0] + (to[0] - from[0]) * i / 6, from[1] + (to[1] - from[1]) * i / 6);
        await settle(page, 2);
        await page.mouse.up();
        await settle(page, 3);
    };
    await drag(at(8, 300), at(250, 300));
    assert.deepEqual(await guides(), [['x', 50, await page.evaluate(() => window.midas.doc.nodes[0].id)]]);
    await drag(at(250, 300), at(700, 300));
    assert.deepEqual(await guides(), [['x', 500, null]]);
    await drag(at(700, 300), at(8, 300));
    assert.deepEqual(await guides(), []);
    await press('Control+z');
    assert.deepEqual(await guides(), [['x', 500, null]]);

    assert.deepEqual(errors, [], 'no console errors');
});
