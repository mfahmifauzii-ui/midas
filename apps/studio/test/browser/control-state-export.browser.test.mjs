// The exported form controls hold their own state, as antd's do: compiled with esbuild and run in Chromium, each is used with real clicks and keys.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { build } from 'esbuild';
import { ARTIFACTS, ROOT, launchBrowser } from './harness.mjs';
import { generateComponent, componentNameOf } from '../../../../packages/builder-core/src/behavior-engine/codegen.js';
import { TEMPLATES } from '../../../../packages/builder-core/src/behavior-engine/registry.js';
import { modelFor } from '../../../../packages/builder-core/test/helpers/box-template.js';

const DIR = resolve(ARTIFACTS, 'control-state-export');
const IDS = ['input', 'inputnumber'];
const models = Object.fromEntries(IDS.map(id => [id, modelFor(TEMPLATES.get(id))]));

function exportOf(id) {
    const t = TEMPLATES.get(id), m = models[id];
    const out = generateComponent(t, m.binding, m.variables, componentNameOf(t), m.frame, x => m.created.filter(n => n.parentId === x));
    assert.deepEqual(out.problems, []);
    return out.files;
}

let page, browser;
test.after(() => browser?.close());
test.before(async () => {
    mkdirSync(DIR, { recursive: true });
    const files = Object.assign({}, ...IDS.map(exportOf));
    const css = Object.entries(files).filter(([f]) => f.endsWith('.css')).map(([, text]) => text).join('\n');
    for (const [file, text] of Object.entries(files)) writeFileSync(resolve(DIR, file), file.endsWith('.css') ? '' : text);
    writeFileSync(resolve(DIR, 'entry.jsx'), `import React from 'react';
import { createRoot } from 'react-dom/client';
import { Input } from './Input.tsx';
import { InputNumber } from './InputNumber.tsx';
window.log = [];
const say = (...a) => window.log.push(a);
createRoot(document.getElementById('app')).render(<div style={{ padding: 40, display: 'grid', gap: 12, width: 300 }}>
  <Input id="text" defaultValue="ab" allowClear showCount onChange={e => say('text', e.target.value)} />
  <Input id="fixed" value="stays" />
  <InputNumber id="num" defaultValue="2" min={0} max={3} onChange={v => say('num', v)} />
</div>);
`);
    const bundle = await build({ entryPoints: [resolve(DIR, 'entry.jsx')], bundle: true, write: false, format: 'iife', platform: 'browser', jsx: 'automatic', loader: { '.jsx': 'jsx', '.tsx': 'tsx', '.ts': 'ts', '.css': 'empty' }, define: { 'process.env.NODE_ENV': '"production"' }, absWorkingDir: ROOT });
    browser = await launchBrowser();
    page = await browser.newPage({ viewport: { width: 500, height: 500 } });
    page.errors = [];
    page.on('pageerror', e => page.errors.push(e.message));
    await page.setContent('<!doctype html><html><body style="margin:0;font-family:Inter,sans-serif"><div id="app"></div></body></html>');
    await page.addStyleTag({ content: css });
    await page.addScriptTag({ content: bundle.outputFiles[0].text });
    await page.waitForSelector('#text');
});

const log = () => page.evaluate(() => window.log.splice(0));

test('Input holds what is typed and clears it; a given value stays the host\'s', async () => {
    const field = page.locator('#text input');
    await field.press('End');
    await field.pressSequentially('c');
    assert.equal(await field.inputValue(), 'abc');
    assert.deepEqual(await log(), [['text', 'abc']]);
    await page.locator('#text .input-clear').click();
    assert.equal(await field.inputValue(), '');
    assert.deepEqual(await log(), [['text', '']]);
    await page.locator('#fixed input').pressSequentially('x');
    assert.equal(await page.locator('#fixed input').inputValue(), 'stays');
    assert.deepEqual(page.errors, []);
});

test('InputNumber steps and commits within its limits', async () => {
    const field = page.locator('#num input');
    await page.locator('#num').hover();
    await page.locator('#num .inputnumber-stepUpBox').click();
    assert.equal(await field.inputValue(), '3');
    assert.deepEqual(await log(), [['num', 3]]);
    await field.fill('1');
    await field.blur();
    assert.deepEqual(await log(), [['num', 1]]);
    await field.press('ArrowDown');
    assert.equal(await field.inputValue(), '0');
    assert.deepEqual(await log(), [['num', 0]]);
    assert.deepEqual(page.errors, []);
});
