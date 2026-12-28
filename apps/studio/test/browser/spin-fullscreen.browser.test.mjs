// antd's Spin fullscreen: the mask covers the screen (the window in the export, the prototype frame in Play), above the page, with a white indicator in its middle.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { build } from 'esbuild';
import { ARTIFACTS, ROOT, ensureDevServers, openImportedFile, launchBrowser, settle } from './harness.mjs';
import { frameComponent, isolatedStage, setProp, templateAlone } from './parity-helpers.mjs';
import { generateComponent, componentNameOf } from '../../../../packages/builder-core/src/behavior-engine/codegen.js';
import { TEMPLATES } from '../../../../packages/builder-core/src/behavior-engine/registry.js';
import { modelFor } from '../../../../packages/builder-core/test/helpers/box-template.js';

const DIR = resolve(ARTIFACTS, 'spin-fullscreen');

/** The root's box, the window's size, whether the root is what the window's corner shows, and where the indicator's middle is. */
const measure = root => root.evaluate(el => {
    const screen = el.closest('.play-frame')?.getBoundingClientRect() ?? { x: 0, y: 0, width: window.innerWidth, height: window.innerHeight };
    const r = el.getBoundingClientRect(), dot = el.querySelector('div').getBoundingClientRect();
    return { box: [r.x, r.y, r.width, r.height].map(Math.round), screen: [screen.x, screen.y, screen.width, screen.height].map(Math.round), onTop: el.contains(document.elementFromPoint(screen.x + 5, screen.y + screen.height - 5)), middle: [dot.x + dot.width / 2 - screen.x - screen.width / 2, dot.y + dot.height / 2 - screen.y - screen.height / 2], dots: [...el.querySelectorAll('div')].map(d => getComputedStyle(d).backgroundColor).filter(c => c !== 'rgba(0, 0, 0, 0)') };
});
const covers = m => {
    assert.deepEqual(m.box, m.screen, 'the mask covers the screen');
    assert.equal(m.onTop, true, 'it is above the page');
    assert.ok(Math.abs(m.middle[0]) <= 1 && Math.abs(m.middle[1]) <= 20, `the indicator is in the middle (${m.middle})`);
    assert.deepEqual([...new Set(m.dots)], ['rgb(255, 255, 255)'], 'a white indicator');
};

test('the exported Spin fullscreen covers the screen', async t => {
    mkdirSync(DIR, { recursive: true });
    const tpl = TEMPLATES.get('antd-spin'), m = modelFor(tpl);
    const out = generateComponent(tpl, m.binding, m.variables, componentNameOf(tpl), m.frame, x => m.created.filter(n => n.parentId === x));
    assert.deepEqual(out.problems, []);
    const css = Object.entries(out.files).filter(([f]) => f.endsWith('.css')).map(([, text]) => text).join('\n');
    for (const [file, text] of Object.entries(out.files)) writeFileSync(resolve(DIR, file), file.endsWith('.css') ? '' : text);
    writeFileSync(resolve(DIR, 'entry.jsx'), `import React from 'react';
import { createRoot } from 'react-dom/client';
import { Spin } from './Spin.tsx';
createRoot(document.getElementById('app')).render(<div style={{ padding: 40 }}><p>Page text</p><Spin id="spin" fullscreen tip="Loading" /></div>);
`);
    const bundle = await build({ entryPoints: [resolve(DIR, 'entry.jsx')], bundle: true, write: false, format: 'iife', platform: 'browser', jsx: 'automatic', loader: { '.jsx': 'jsx', '.tsx': 'tsx', '.ts': 'ts', '.css': 'empty' }, define: { 'process.env.NODE_ENV': '"production"' }, absWorkingDir: ROOT });
    const browser = await launchBrowser();
    t.after(() => browser.close());
    const page = await browser.newPage({ viewport: { width: 900, height: 600 } });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.setContent('<!doctype html><html><body style="margin:0"><div id="app"></div></body></html>');
    await page.addStyleTag({ content: css });
    await page.addScriptTag({ content: bundle.outputFiles[0].text });
    await page.waitForSelector('#spin');
    await page.screenshot({ path: resolve(DIR, 'export.png') });
    covers(await measure(page.locator('#spin')));
    assert.deepEqual(errors, [], 'page errors');
});

test('Spin fullscreen in Play covers the screen', async t => {
    const stop = await ensureDevServers();
    t.after(stop);
    const browser = await launchBrowser();
    t.after(() => browser.close());
    const { page, errors } = await openImportedFile(browser, isolatedStage({ name: 'play-spin-fullscreen.midas', allIcons: true }));
    const id = await templateAlone(page, 'antd-spin');
    await settle(page, 4);
    await page.evaluate(n => window.midas.select([n]), id);
    await setProp(page, 'fullscreen', true);
    await frameComponent(page, id, { fill: '#ffffff' });
    await page.evaluate(n => window.midas.select([n]), id);
    await page.locator('#play').click();
    const root = `.play-overlay [data-node-id="${id}"]`;
    await page.waitForSelector(root, { state: 'attached' });
    await settle(page, 6);
    await page.screenshot({ path: resolve(DIR, 'play.png') });
    covers(await measure(page.locator(root)));
    assert.deepEqual(errors, [], 'console errors');
});
