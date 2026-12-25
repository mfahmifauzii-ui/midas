// The exported Drawer, compiled with esbuild and run in Chromium with its stylesheet: at the right it keeps its Width, at the top and the bottom it spans its container (antd).
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { build } from 'esbuild';
import { ARTIFACTS, ROOT, launchBrowser } from './harness.mjs';
import { generateComponent, componentNameOf } from '../../../../packages/builder-core/src/behavior-engine/codegen.js';
import { TEMPLATES } from '../../../../packages/builder-core/src/behavior-engine/registry.js';
import { modelFor } from '../../../../packages/builder-core/test/helpers/box-template.js';

const DIR = resolve(ARTIFACTS, 'drawer-export');

test('the exported Drawer spans its container at the top and the bottom, and keeps its Width at the side', async t => {
    mkdirSync(DIR, { recursive: true });
    const files = {};
    for (const id of ['antd-drawer', 'button']) {
        const tpl = TEMPLATES.get(id), m = modelFor(tpl);
        const out = generateComponent(tpl, m.binding, m.variables, componentNameOf(tpl), m.frame, x => m.created.filter(n => n.parentId === x));
        assert.deepEqual(out.problems, []);
        Object.assign(files, out.files);
    }
    const css = Object.entries(files).filter(([f]) => f.endsWith('.css')).map(([, text]) => text).join('\n');
    for (const [file, text] of Object.entries(files)) writeFileSync(resolve(DIR, file), file.endsWith('.css') ? '' : text);
    writeFileSync(resolve(DIR, 'entry.jsx'), `import React from 'react';
import { createRoot } from 'react-dom/client';
import { Drawer } from './Drawer.tsx';
createRoot(document.getElementById('app')).render(<div style={{ width: 700 }}>
  <Drawer id="right" placement="right" width="md" footer={false} />
  <Drawer id="top" placement="top" width="sm" footer={false} />
  <Drawer id="bottom" placement="bottom" width="lg" footer={false} />
</div>);
`);
    const bundle = await build({ entryPoints: [resolve(DIR, 'entry.jsx')], bundle: true, write: false, format: 'iife', platform: 'browser', jsx: 'automatic', loader: { '.jsx': 'jsx', '.tsx': 'tsx', '.ts': 'ts', '.css': 'empty' }, define: { 'process.env.NODE_ENV': '"production"' }, absWorkingDir: ROOT });
    const browser = await launchBrowser();
    t.after(() => browser.close());
    const page = await browser.newPage({ viewport: { width: 900, height: 1400 } });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.setContent('<!doctype html><html><body style="margin:0"><div id="app"></div></body></html>');
    await page.addStyleTag({ content: css });
    await page.addScriptTag({ content: bundle.outputFiles[0].text });
    await page.waitForSelector('#bottom');
    const box = id => page.locator(`#${id}`).evaluate(e => { const r = e.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; });
    assert.equal((await box('right'))[0], 400, 'a side panel keeps its Width');
    assert.deepEqual(await box('top'), [700, 320], 'a top panel spans its container, the Width is its height');
    assert.deepEqual(await box('bottom'), [700, 480]);
    assert.deepEqual(errors, [], 'page errors');
});
