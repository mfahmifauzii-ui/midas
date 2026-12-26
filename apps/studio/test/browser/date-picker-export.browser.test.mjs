// The exported Date Picker with antd's presets, compiled with esbuild and run in Chromium with its stylesheets: a Picker Presets column in its popup, a click on a preset hands
// its date (or its range) to onChange and closes the popup. The picker and its presets share one set of variables, as in a file.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { build } from 'esbuild';
import { ARTIFACTS, ROOT, launchBrowser } from './harness.mjs';
import { generateComponent, componentNameOf } from '../../../../packages/builder-core/src/behavior-engine/codegen.js';
import { TEMPLATES } from '../../../../packages/builder-core/src/behavior-engine/registry.js';
import { modelFor } from '../../../../packages/builder-core/test/helpers/box-template.js';

const DIR = resolve(ARTIFACTS, 'date-picker-export');
const IDS = ['antd-date-picker', 'antd-picker-presets', 'antd-picker-preset'];
const models = Object.fromEntries(IDS.map(id => [id, modelFor(TEMPLATES.get(id))]));
const variables = { collections: IDS.flatMap(id => models[id].variables.collections), items: IDS.flatMap(id => models[id].variables.items) };

function exportOf(id) {
    const t = TEMPLATES.get(id), m = models[id];
    const out = generateComponent(t, m.binding, variables, componentNameOf(t), m.frame, x => m.created.filter(n => n.parentId === x));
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
    writeFileSync(resolve(DIR, 'entry.jsx'), `import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { DatePicker } from './DatePicker.tsx';
import { PickerPresets } from './PickerPresets.tsx';
import { PickerPreset } from './PickerPreset.tsx';
window.changes = [];
function App() {
  const [value, setValue] = useState('');
  return <div style={{ padding: 40 }}>
    <DatePicker id="dp" value={value} onChange={v => { window.changes.push(v); setValue(v); }}>
      <PickerPresets><PickerPreset label="Today" datePreset="today" /><PickerPreset label="Last 7 days" datePreset="-7..today" /><PickerPreset label="Off" datePreset="-2" disabled /></PickerPresets>
    </DatePicker>
  </div>;
}
createRoot(document.getElementById('app')).render(<App />);
`);
    const bundle = await build({ entryPoints: [resolve(DIR, 'entry.jsx')], bundle: true, write: false, format: 'iife', platform: 'browser', jsx: 'automatic', loader: { '.jsx': 'jsx', '.tsx': 'tsx', '.ts': 'ts', '.css': 'empty' }, define: { 'process.env.NODE_ENV': '"production"' }, absWorkingDir: ROOT });
    browser = await launchBrowser();
    page = await browser.newPage({ viewport: { width: 700, height: 600 } });
    page.errors = [];
    page.on('pageerror', e => page.errors.push(e.message));
    await page.setContent('<!doctype html><html><body style="margin:0;font-family:Inter,sans-serif"><div id="app"></div></body></html>');
    await page.addStyleTag({ content: css });
    await page.addScriptTag({ content: bundle.outputFiles[0].text });
    await page.waitForSelector('#dp');
});

const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const trigger = () => page.locator('#dp .antd-date-picker-trigger');
const preset = label => page.locator('#dp [data-date-preset]').filter({ hasText: label });
const text = async () => (await page.locator('#dp .antd-date-picker-triggerText').textContent()).trim();
const changes = () => page.evaluate(() => window.changes.splice(0));

test('a preset hands its date to onChange and closes the popup; a range gives start – end; a disabled one does nothing', async () => {
    const today = new Date(), weekAgo = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 7);
    await trigger().click();
    assert.equal(await page.locator('#dp[data-open]').count(), 1);
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${ARTIFACTS}/date-picker-export-presets.png` });
    await preset('Today').click();
    assert.deepEqual(await changes(), [iso(today)]);
    assert.equal(await text(), iso(today));
    assert.equal(await page.locator('#dp[data-open]').count(), 0, 'a preset closes the popup');
    await trigger().click();
    await preset('Last 7 days').click();
    assert.deepEqual(await changes(), [`${iso(weekAgo)} – ${iso(today)}`]);
    await trigger().click();
    await preset('Off').click({ force: true });
    assert.deepEqual(await changes(), [], 'a disabled preset picks nothing');
    assert.equal(await page.locator('#dp[data-open]').count(), 1);
    assert.deepEqual(page.errors, []);
});
