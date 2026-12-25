// The exported TreeSelect with antd's treeData, compiled with esbuild and run in Chromium with its stylesheets: the nested data is drawn as the nodes in order, each indented
// by the Level of its depth with a chevron when it has children, and a pick writes the node's title into the trigger. The TreeSelect and its nodes share one set of
// variables, as in a file (the engine tests' models keep each template's own).
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { build } from 'esbuild';
import { ARTIFACTS, ROOT, launchBrowser } from './harness.mjs';
import { generateComponent, componentNameOf } from '../../../../packages/builder-core/src/behavior-engine/codegen.js';
import { TEMPLATES } from '../../../../packages/builder-core/src/behavior-engine/registry.js';
import { modelFor } from '../../../../packages/builder-core/test/helpers/box-template.js';

const DIR = resolve(ARTIFACTS, 'tree-select-export');
const IDS = ['antd-tree-select', 'antd-tree-node', 'antd-tag', 'checkbox'];
const models = Object.fromEntries(IDS.map(id => [id, modelFor(TEMPLATES.get(id))]));
const variables = { collections: IDS.flatMap(id => models[id].variables.collections), items: IDS.flatMap(id => models[id].variables.items) };

function exportOf(id) {
    const t = TEMPLATES.get(id), m = models[id];
    const out = generateComponent(t, m.binding, variables, componentNameOf(t), m.frame, x => m.created.filter(n => n.parentId === x), { composed: x => models[x]?.binding });
    assert.deepEqual(out.problems, []);
    return out.files;
}

test('the exported TreeSelect draws treeData as indented nodes and picks a node', async t => {
    mkdirSync(DIR, { recursive: true });
    const files = Object.assign({}, ...IDS.map(exportOf));
    const css = Object.entries(files).filter(([f]) => f.endsWith('.css')).map(([, text]) => text).join('\n');
    for (const [file, text] of Object.entries(files)) writeFileSync(resolve(DIR, file), file.endsWith('.css') ? '' : text);
    writeFileSync(resolve(DIR, 'entry.jsx'), `import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { TreeSelect } from './TreeSelect.tsx';
function App() {
  const [treeData, setTreeData] = useState([
    { value: 'fruit', title: 'Fruit', children: [{ value: 'apple', title: 'Apple' }, { value: 'pear', title: 'Pear', children: [{ value: 'nashi', title: 'Nashi' }] }] },
    { value: 'car', title: 'Car' },
    { value: 'lazy', title: 'Lazy', isLeaf: false },
  ]);
  // antd's loadData: the host fetches a node's children and puts them in its data.
  const loadData = node => new Promise(done => setTimeout(() => { setTreeData(data => data.map(n => (n.value === node.value ? { ...n, children: [{ value: 'loaded', title: 'Loaded' }] } : n))); done(); }, 50));
  return <div style={{ padding: 40, width: 320 }}><TreeSelect id="ts" treeData={treeData} loadData={loadData} /></div>;
}
createRoot(document.getElementById('app')).render(<App />);
`);
    const bundle = await build({ entryPoints: [resolve(DIR, 'entry.jsx')], bundle: true, write: false, format: 'iife', platform: 'browser', jsx: 'automatic', loader: { '.jsx': 'jsx', '.tsx': 'tsx', '.ts': 'ts', '.css': 'empty' }, define: { 'process.env.NODE_ENV': '"production"' }, absWorkingDir: ROOT });
    const browser = await launchBrowser();
    t.after(() => browser.close());
    const page = await browser.newPage({ viewport: { width: 800, height: 600 } });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.setContent('<!doctype html><html><body style="margin:0;font-family:Inter,sans-serif"><div id="app"></div></body></html>');
    await page.addStyleTag({ content: css });
    await page.addScriptTag({ content: bundle.outputFiles[0].text });
    await page.waitForSelector('#ts');

    await page.locator('#ts .antd-tree-select-trigger').click();
    const nodes = page.locator('.antd-tree-select-optionsBox > .antd-tree-node');
    assert.deepEqual(await nodes.allTextContents(), ['Fruit', 'Apple', 'Pear', 'Nashi', 'Car', 'Lazy'], 'the nodes in order, every node with children open');
    const inset = await nodes.evaluateAll(list => list.map(n => parseFloat(getComputedStyle(n).paddingLeft)));
    assert.ok(inset[1] > inset[0] && inset[3] > inset[2] && inset[2] === inset[1] && inset[4] === inset[0], `each depth is indented further: ${inset}`);
    const chevrons = await nodes.evaluateAll(list => list.map(n => { const c = n.querySelector('.antd-tree-node-chevron'); return !!c && getComputedStyle(c).display !== 'none'; }));
    assert.deepEqual(chevrons, [true, false, true, false, false, true], 'a node with children, or that is no leaf, has its chevron');
    await page.screenshot({ path: `${ARTIFACTS}/tree-select-export.png` });
    // The chevron folds a node, and its click picks nothing.
    await nodes.nth(0).locator('.antd-tree-node-chevron').click();
    assert.deepEqual(await nodes.allTextContents(), ['Fruit', 'Car', 'Lazy'], 'Fruit folds its nodes away');
    assert.equal((await page.locator('#ts .antd-tree-select-triggerText').textContent()).trim(), 'Select', 'the chevron picks nothing');
    // A node that is no leaf asks the host for its children when it opens.
    await nodes.nth(2).locator('.antd-tree-node-chevron').click();
    await page.waitForFunction(() => [...document.querySelectorAll('.antd-tree-select-optionsBox > .antd-tree-node')].some(n => n.textContent === 'Loaded'));
    assert.deepEqual(await nodes.allTextContents(), ['Fruit', 'Car', 'Lazy', 'Loaded'], 'its loaded children show under it');
    await nodes.nth(0).locator('.antd-tree-node-chevron').click();
    await nodes.nth(3).click();
    assert.equal((await page.locator('#ts .antd-tree-select-triggerText').textContent()).trim(), 'Nashi', 'a pick writes its title');
    assert.deepEqual(errors, [], 'page errors');
});
