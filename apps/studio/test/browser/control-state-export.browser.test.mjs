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
const IDS = ['input', 'inputnumber', 'checkbox', 'radio', 'switch', 'antd-slider'];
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
import { Checkbox } from './Checkbox.tsx';
import { Radio } from './Radio.tsx';
import { Switch } from './Switch.tsx';
import { Slider } from './Slider.tsx';
window.log = [];
const say = (...a) => window.log.push(a);
createRoot(document.getElementById('app')).render(<div style={{ padding: 40, display: 'grid', gap: 12, width: 300 }}>
  <Input id="text" defaultValue="ab" allowClear showCount onChange={e => say('text', e.target.value)} />
  <Input id="fixed" value="stays" />
  <Checkbox id="check" label="Agree" onChange={e => say('check', e.target.checked)} />
  <Checkbox id="off" label="Off" disabled onChange={() => say('off')} />
  <Radio id="radio" label="One" onChange={e => say('radio', e.target.checked)} />
  <Switch id="switch" defaultChecked onChange={v => say('switch', v)} />
  <InputNumber id="num" defaultValue="2" min={0} max={3} onChange={v => say('num', v)} />
  <InputNumber id="money" defaultValue="1500" formatter={v => '$' + v} parser={t => t.replace('$', '')} changeOnWheel onChange={v => say('money', v)} />
  <InputNumber id="comma" defaultValue="1.5" decimalSeparator="," changeOnBlur={false} onChange={v => say('comma', v)} />
  <Slider id="slide" defaultValue={20} onChange={v => say('slide', v)} onChangeComplete={v => say('done', v)} />
  <Slider id="range" range defaultValue={[20, 60]} onChange={v => say('range', v)} />
</div>);
`);
    const bundle = await build({ entryPoints: [resolve(DIR, 'entry.jsx')], bundle: true, write: false, format: 'iife', platform: 'browser', jsx: 'automatic', loader: { '.jsx': 'jsx', '.tsx': 'tsx', '.ts': 'ts', '.css': 'empty' }, define: { 'process.env.NODE_ENV': '"production"' }, absWorkingDir: ROOT });
    browser = await launchBrowser();
    page = await browser.newPage({ viewport: { width: 500, height: 700 } });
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

test('Checkbox, Radio and Switch hold checked through clicks and Space; a disabled one stays', async () => {
    const checked = id => page.locator(`#${id}`).getAttribute('aria-checked');
    await page.locator('#check').click();
    assert.equal(await checked('check'), 'true');
    await page.locator('#check').press(' ');
    assert.equal(await checked('check'), 'false');
    assert.deepEqual(await log(), [['check', true], ['check', false]]);
    await page.locator('#off').click({ force: true });
    assert.equal(await checked('off'), 'false');
    await page.locator('#radio').click();
    await page.locator('#radio').click();
    assert.equal(await checked('radio'), 'true');
    assert.deepEqual(await log(), [['radio', true]]);
    assert.equal(await checked('switch'), 'true');
    await page.locator('#switch').click();
    assert.equal(await checked('switch'), 'false');
    await page.locator('#switch').press(' ');
    assert.equal(await checked('switch'), 'true');
    assert.deepEqual(await log(), [['switch', false], ['switch', true]]);
    assert.deepEqual(page.errors, []);
});

test('Slider takes a press, a drag and the keys, one value or a range', async () => {
    const box = await page.locator('#slide').boundingBox();
    const y = box.y + box.height / 2;
    await page.mouse.click(box.x + box.width / 2, y);
    assert.deepEqual(await log(), [['slide', 50], ['done', 50]]);
    await page.mouse.move(box.x + box.width / 2, y);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width + 40, y);
    await page.mouse.up();
    assert.deepEqual(await log(), [['slide', 100], ['done', 100]]);
    await page.locator('#slide').press('ArrowLeft');
    assert.deepEqual(await log(), [['slide', 99], ['done', 99]]);
    const range = await page.locator('#range').boundingBox();
    await page.mouse.click(range.x + range.width * 0.9, range.y + range.height / 2);
    const [[, value]] = await log();
    assert.equal(value[0], 20);
    assert.ok(value[1] > 85 && value[1] < 95, `end ${value[1]}`);
    await page.locator('#range').press('Shift+ArrowRight');
    const after = await log();
    assert.equal(after[0]?.[1][0], 21, JSON.stringify(after));
    assert.deepEqual(page.errors, []);
});

test('InputNumber formatter, parser, decimalSeparator, wheel and changeOnBlur', async () => {
    const field = id => page.locator(`#${id}`).locator('xpath=descendant-or-self::input');
    assert.equal(await field('money').inputValue(), '$1500');
    await field('money').fill('$20');
    await field('money').press('Enter');
    assert.equal(await field('money').inputValue(), '$20');
    await field('money').hover();
    await page.mouse.wheel(0, -100);
    await page.waitForFunction(el => el.value === '$21', await field('money').elementHandle());
    assert.equal(await field('comma').inputValue(), '1,5');
    await field('comma').fill('2,5');
    await field('comma').blur();
    assert.equal(await field('comma').inputValue(), '1,5');
    await field('comma').fill('2,5');
    await field('comma').press('Enter');
    assert.equal(await field('comma').inputValue(), '2.5'.replace('.', ','));
});
