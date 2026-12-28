// The exported Cascader with antd's options, compiled with esbuild and run in Chromium with its stylesheets: a choice opens its children in the next column and a leaf is the
// value; showSearch lists the matching paths in one column; multiple puts a checkbox in each option, checks a parent's options with it, shows the checked as chips (SHOW_PARENT
// or SHOW_CHILD), and a chip's close clears its path. The Cascader, its options, the Checkbox and the Tag share one set of variables, as in a file.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { build } from 'esbuild';
import { ARTIFACTS, ROOT, launchBrowser } from './harness.mjs';
import { generateComponent, componentNameOf } from '../../../../packages/builder-core/src/behavior-engine/codegen.js';
import { TEMPLATES } from '../../../../packages/builder-core/src/behavior-engine/registry.js';
import { modelFor } from '../../../../packages/builder-core/test/helpers/box-template.js';

const DIR = resolve(ARTIFACTS, 'cascader-export');
const IDS = ['antd-cascader', 'antd-cascader-option', 'antd-tag', 'checkbox'];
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
import { Cascader } from './Cascader.tsx';
const options = [
  { value: 'asia', label: 'Asia', children: [{ value: 'china', label: 'China' }, { value: 'japan', label: 'Japan', children: [{ value: 'tokyo', label: 'Tokyo' }, { value: 'osaka', label: 'Osaka' }] }] },
  { value: 'europe', label: 'Europe', children: [{ value: 'france', label: 'France' }] },
];
window.changes = [];
const log = v => window.changes.push(JSON.stringify(v));
createRoot(document.getElementById('app')).render(<div style={{ padding: 40, display: 'flex', gap: 40, flexDirection: 'column', width: 600 }}>
  <Cascader id="named" fieldNames={{ value: 'id', label: 'name', children: 'items' }} options={[{ id: 'z', name: 'Zone', items: [{ id: 'z1', name: 'First' }] }, { id: 'lazy', name: 'Lazy', isLeaf: false }]} onChange={log} loadData={p => window.changes.push('load ' + p.join('/'))} />
  <Cascader id="single" options={options} onChange={log} />
  <Cascader id="hover" options={options} expandTrigger="hover" onChange={log} />
  <Cascader id="search" options={options} showSearch onChange={log} />
  <Cascader id="many" options={options} multiple onChange={log} />
  <Cascader id="opened" options={options} defaultOpen onChange={log} />
  <Cascader id="child" options={options} multiple showCheckedStrategy="child" onChange={log} />
</div>);
`);
    const bundle = await build({ entryPoints: [resolve(DIR, 'entry.jsx')], bundle: true, write: false, format: 'iife', platform: 'browser', jsx: 'automatic', loader: { '.jsx': 'jsx', '.tsx': 'tsx', '.ts': 'ts', '.css': 'empty' }, define: { 'process.env.NODE_ENV': '"production"' }, absWorkingDir: ROOT });
    browser = await launchBrowser();
    page = await browser.newPage({ viewport: { width: 900, height: 900 } });
    page.errors = [];
    page.on('pageerror', e => page.errors.push(e.message));
    await page.setContent('<!doctype html><html><body style="margin:0;font-family:Inter,sans-serif"><div id="app"></div></body></html>');
    await page.addStyleTag({ content: css });
    await page.addScriptTag({ content: bundle.outputFiles[0].text });
    await page.waitForSelector('#single');
});

const shown = locator => locator.evaluateAll(list => list.filter(n => getComputedStyle(n).display !== 'none').map(n => n.textContent.trim()));
const options = id => page.locator(`#${id} .antd-cascader-optionsBox > .antd-cascader-column > .antd-cascader-option`);
const option = (id, label) => options(id).filter({ hasText: new RegExp(`^${label}$`) });
const trigger = id => page.locator(`#${id} .antd-cascader-trigger`);
const text = id => page.locator(`#${id} .antd-cascader-triggerText`).first();
const changes = () => page.evaluate(() => window.changes.splice(0));

test('defaultOpen starts with the popup open', async () => {
    assert.ok(await page.locator('#opened[data-open]').count(), 'open at first');
    assert.equal(await page.locator('#single[data-open]').count(), 0);
});

test('a choice opens its children in the next column; a leaf is the value and closes the list', async () => {
    await trigger('single').click();
    assert.deepEqual(await shown(options('single')), ['Asia', 'Europe']);
    await option('single', 'Asia').click();
    assert.deepEqual(await shown(options('single')), ['Asia', 'Europe', 'China', 'Japan']);
    const [a, j] = [await option('single', 'Asia').boundingBox(), await option('single', 'Japan').boundingBox()];
    assert.ok(j.x >= a.x + a.width - 1, `Japan sits in the next column (${j.x} vs ${a.x + a.width})`);
    await option('single', 'Japan').click();
    await option('single', 'Tokyo').click();
    assert.equal(await page.locator('#single[data-open]').count(), 0, 'a leaf closes the list');
    assert.equal((await text('single').textContent()).trim(), 'Asia / Japan / Tokyo');
    assert.deepEqual(await changes(), ['["asia","japan","tokyo"]']);
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${ARTIFACTS}/cascader-export-single.png` });
});

test('showSearch: typing lists the matching paths in one column, a pick is the whole path', async () => {
    await trigger('search').click();
    const field = page.locator('#search [data-popup-query]');
    await field.pressSequentially('osa');
    assert.deepEqual(await shown(options('search')), ['Asia / Japan / Osaka']);
    await field.fill('zz');
    assert.deepEqual(await shown(options('search')), ['Not Found']);
    await field.fill('fra');
    await option('search', 'Europe / France').click();
    assert.equal((await text('search').textContent()).trim(), 'Europe / France');
    assert.deepEqual(await changes(), ['["europe","france"]']);
});

test('multiple: a checkbox checks the options under it, the chips show what is checked, a chip closes its path; SHOW_CHILD shows the leaves', async () => {
    await trigger('many').click();
    const check = label => option('many', label).locator('.checkbox').first();
    await check('Asia').click();
    assert.deepEqual(await changes(), ['[["asia"]]'], 'a checked parent stands for its children');
    const chips = id => shown(page.locator(`#${id} .antd-cascader-chipsBox .antd-tag`));
    assert.deepEqual(await chips('many'), ['Asia']);
    await option('many', 'Asia').click();
    await option('many', 'Japan').click();
    assert.equal(await check('Tokyo').evaluate(b => b.hasAttribute('data-checked')), true, 'its options are checked');
    await check('Osaka').click();
    assert.equal(await check('Japan').evaluate(b => b.hasAttribute('data-indeterminate')), true, 'a parent with some children checked is mixed');
    assert.deepEqual(await chips('many'), ['China', 'Tokyo']);
    await page.screenshot({ path: `${ARTIFACTS}/cascader-export-multiple.png` });
    await page.locator('#many .antd-cascader-chipsBox .antd-tag').filter({ hasText: 'China' }).locator('.antd-tag-closer').click();
    assert.deepEqual(await chips('many'), ['Tokyo'], 'a chip closes its path');
    assert.equal(await page.locator('#many[data-open]').count(), 1, 'the list stays open');
    await changes();
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('#many[data-open]').count(), 0, 'Escape closes the list');
    await trigger('child').click();
    await option('child', 'Asia').locator('.checkbox').first().click();
    assert.deepEqual(await chips('child'), ['China', 'Tokyo', 'Osaka']);
    assert.deepEqual(page.errors, [], 'page errors');
});

test("expandTrigger hover (antd): the pointer on a parent opens its children and picks nothing", async () => {
    await changes();
    await trigger('hover').click();
    await option('hover', 'Asia').hover();
    assert.deepEqual(await shown(options('hover')), ['Asia', 'Europe', 'China', 'Japan']);
    assert.deepEqual(await changes(), []);
});

test('fieldNames reads the host\'s own keys; an option that is no leaf asks for its children', async () => {
    await changes();
    await page.locator('#named .antd-cascader-trigger').click();
    const option = text => page.locator('#named .antd-cascader-option').filter({ hasText: text });
    await option('Lazy').click();
    assert.deepEqual(await changes(), ['load lazy']);
    await option('Zone').click();
    await option('First').click();
    assert.deepEqual(await changes(), ['["z","z1"]']);
    assert.deepEqual(page.errors, []);
});
