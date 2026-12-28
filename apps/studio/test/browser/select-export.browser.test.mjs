// The exported Select, compiled with esbuild and run in Chromium: fieldNames reads the host's own keys, and labelInValue takes and gives { value, label }.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { build } from 'esbuild';
import { ARTIFACTS, ROOT, launchBrowser } from './harness.mjs';
import { generateComponent, componentNameOf } from '../../../../packages/builder-core/src/behavior-engine/codegen.js';
import { TEMPLATES } from '../../../../packages/builder-core/src/behavior-engine/registry.js';
import { modelFor } from '../../../../packages/builder-core/test/helpers/box-template.js';

const DIR = resolve(ARTIFACTS, 'select-export');
const IDS = ['antd-autocomplete', 'antd-select', 'antd-select-option', 'antd-tag'];
const models = Object.fromEntries(IDS.map(id => [id, modelFor(TEMPLATES.get(id))]));
const variables = { collections: IDS.flatMap(id => models[id].variables.collections), items: IDS.flatMap(id => models[id].variables.items) };

function exportOf(id) {
    const t = TEMPLATES.get(id), m = models[id];
    const out = generateComponent(t, m.binding, variables, componentNameOf(t), m.frame, x => m.created.filter(n => n.parentId === x), { composed: x => models[x]?.binding });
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
import { Select } from './Select.tsx';
import { Autocomplete } from './Autocomplete.tsx';
const options = [{ id: 'a', name: 'Apple' }, { id: 'b', name: 'Banana' }];
window.changes = [];
createRoot(document.getElementById('app')).render(<div style={{ padding: 40, width: 300 }}>
  <Select id="named" options={options} fieldNames={{ value: 'id', label: 'name' }} labelInValue defaultValue={{ value: 'b' }} onChange={v => window.changes.push(JSON.stringify(v))} />
  <Select id="drawn" options={[{ value: 'a', label: 'Apple', short: 'A' }]} optionLabelProp="short" labelRender={o => <b>[{o.label}]</b>} defaultValue="a" />
  <Autocomplete id="ac" options={[{ value: 'Apple' }, { value: 'Apricot', disabled: true }, { value: 'Banana' }, { value: 'Grape' }]} notFoundContent="Nothing" onSelect={v => window.changes.push('select ' + v)} />
</div>);
`);
    const bundle = await build({ entryPoints: [resolve(DIR, 'entry.jsx')], bundle: true, write: false, format: 'iife', platform: 'browser', jsx: 'automatic', loader: { '.jsx': 'jsx', '.tsx': 'tsx', '.ts': 'ts', '.css': 'empty' }, define: { 'process.env.NODE_ENV': '"production"' }, absWorkingDir: ROOT });
    browser = await launchBrowser();
    page = await browser.newPage({ viewport: { width: 600, height: 600 } });
    page.errors = [];
    page.on('pageerror', e => page.errors.push(e.message));
    await page.setContent('<!doctype html><html><body style="margin:0;font-family:Inter,sans-serif"><div id="app"></div></body></html>');
    await page.addStyleTag({ content: css });
    await page.addScriptTag({ content: bundle.outputFiles[0].text });
    await page.waitForSelector('#named');
});

test('fieldNames and labelInValue', async () => {
    const text = () => page.locator('#named .antd-select-triggerText').first().textContent();
    assert.equal((await text()).trim(), 'Banana');
    await page.locator('#named .antd-select-trigger').click();
    await page.locator('#named .antd-select-option').filter({ hasText: 'Apple' }).click();
    assert.equal((await text()).trim(), 'Apple');
    assert.deepEqual(await page.evaluate(() => window.changes), ['{"value":"a","label":"Apple"}']);
    assert.equal((await page.locator('#drawn .antd-select-triggerText').first().textContent()).trim(), '[A]');
    assert.deepEqual(page.errors, []);
});

test('Autocomplete: typing filters the list, the arrows skip a disabled option, Enter picks, Escape closes', async () => {
    const field = page.locator('#ac input');
    const list = () => page.locator('#ac .antd-autocomplete-optionsBox .antd-select-option').allTextContents();
    await page.evaluate(() => window.changes.splice(0));
    await field.click();
    assert.equal(await page.locator('#ac[data-open]').count(), 1);
    await field.pressSequentially('ap');
    assert.deepEqual((await list()).map(t => t.trim()), ['Apple', 'Apricot', 'Grape']);
    await field.press('ArrowDown');
    assert.equal((await page.locator('#ac [data-cursor]').textContent()).trim(), 'Grape', 'the disabled one is passed over');
    await field.press('Enter');
    assert.equal(await field.inputValue(), 'Grape');
    assert.equal(await page.locator('#ac[data-open]').count(), 0);
    await field.fill('zzz');
    assert.deepEqual((await list()).map(t => t.trim()), ['Nothing']);
    await field.press('Escape');
    assert.equal(await page.locator('#ac[data-open]').count(), 0);
    await field.fill('ban');
    await page.locator('#ac .antd-select-option').filter({ hasText: 'Banana' }).click();
    assert.equal(await field.inputValue(), 'Banana');
    assert.deepEqual(await page.evaluate(() => window.changes), ['select Grape', 'select Banana']);
    assert.deepEqual(page.errors, []);
});
