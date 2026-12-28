// The exported containers drawn from data, as antd's `items`: compiled with esbuild and run in Chromium, each is used with real clicks.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { build } from 'esbuild';
import { ARTIFACTS, ROOT, launchBrowser } from './harness.mjs';
import { generateComponent, componentNameOf } from '../../../../packages/builder-core/src/behavior-engine/codegen.js';
import { TEMPLATES } from '../../../../packages/builder-core/src/behavior-engine/registry.js';
import { modelFor } from '../../../../packages/builder-core/test/helpers/box-template.js';

const DIR = resolve(ARTIFACTS, 'container-data-export');
const IDS = ['antd-tab', 'antd-tab-pane', 'antd-tabs', 'antd-collapse-panel', 'antd-collapse', 'antd-menu-item', 'antd-submenu', 'antd-menu', 'antd-rate-star', 'antd-rate', 'antd-pagination-item', 'antd-pagination'];
const models = Object.fromEntries(IDS.map(id => [id, modelFor(TEMPLATES.get(id))]));
const variables = { collections: IDS.flatMap(id => models[id].variables.collections), items: IDS.flatMap(id => models[id].variables.items) };

function exportOf(id) {
    const t = TEMPLATES.get(id), m = models[id];
    const out = generateComponent(m.template, m.binding, variables, componentNameOf(t), m.frame, x => m.created.filter(n => n.parentId === x), { composed: other => models[other]?.binding });
    assert.deepEqual(out.problems, [], id);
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
import { Tabs } from './Tabs.tsx';
import { Collapse } from './Collapse.tsx';
import { Menu } from './Menu.tsx';
import { Rate } from './Rate.tsx';
import { Pagination } from './Pagination.tsx';
window.log = [];
const say = (...a) => window.log.push(a);
createRoot(document.getElementById('app')).render(<div style={{ padding: 40, display: 'grid', gap: 12, width: 400 }}>
  <Tabs id="tabs" items={[{ key: 'a', label: 'One', children: 'first pane' }, { key: 'b', label: 'Two', children: 'second pane' }, { key: 'c', label: 'Off', disabled: true, children: 'never' }]} onChange={k => say('tabs', k)} />
  <Collapse id="folds" defaultActiveKey="x" items={[{ key: 'x', label: 'Head X', children: 'body X' }, { key: 'y', label: 'Head Y', children: 'body Y' }]} onChange={k => say('folds', k)} />
  <Menu id="menu" items={[{ key: 'm1', label: 'Alpha' }, { key: 'm2', label: 'Beta' }, { key: 's', label: 'More', children: [{ key: 'm3', label: 'Gamma' }] }]} onClick={i => say('click', i.key)} onSelect={i => say('select', i.selectedKeys)} />
  <Rate id="rate" defaultValue={1} count={5} onChange={v => say('rate', v)} />
  <Pagination id="pager" total={200} defaultCurrent={2} onChange={(p, size) => say('page', p, size)} />
</div>);
`);
    const bundle = await build({ entryPoints: [resolve(DIR, 'entry.jsx')], bundle: true, write: false, format: 'iife', platform: 'browser', jsx: 'automatic', loader: { '.jsx': 'jsx', '.tsx': 'tsx', '.ts': 'ts', '.css': 'empty' }, define: { 'process.env.NODE_ENV': '"production"' }, absWorkingDir: ROOT });
    browser = await launchBrowser();
    page = await browser.newPage({ viewport: { width: 500, height: 1000 } });
    page.errors = [];
    page.on('pageerror', e => page.errors.push(e.message));
    await page.setContent('<!doctype html><html><body style="margin:0;font-family:Inter,sans-serif"><div id="app"></div></body></html>');
    await page.addStyleTag({ content: css });
    await page.addScriptTag({ content: bundle.outputFiles[0].text });
    await page.waitForSelector('#tabs');
});

const log = () => page.evaluate(() => window.log.splice(0));
const shown = text => page.getByText(text, { exact: true }).isVisible();
// A closing panel fades before it leaves (the popup motion).
const gone = text => page.getByText(text, { exact: true }).waitFor({ state: 'hidden', timeout: 5000 });

test('Tabs from items: the first is active, a click shows the other pane, a disabled tab stays', async () => {
    assert.equal(await shown('first pane'), true);
    assert.equal(await shown('second pane'), false);
    await page.locator('#tabs [role="tab"]', { hasText: 'Two' }).click();
    assert.equal(await shown('second pane'), true);
    assert.equal(await shown('first pane'), false);
    await page.locator('#tabs [role="tab"]', { hasText: 'Off' }).click({ force: true });
    assert.deepEqual(await log(), [['tabs', 'b']]);
    assert.deepEqual(page.errors, []);
});

test('Collapse from items: activeKey opens panels, a click adds and removes them', async () => {
    assert.equal(await shown('body X'), true);
    assert.equal(await shown('body Y'), false);
    await page.getByText('Head Y', { exact: true }).click();
    assert.equal(await shown('body Y'), true);
    await page.getByText('Head X', { exact: true }).click();
    await gone('body X');
    assert.deepEqual(await log(), [['folds', ['x', 'y']], ['folds', ['y']]]);
    assert.deepEqual(page.errors, []);
});

test('Menu from items: a click selects one item, a child list is a sub menu', async () => {
    await log();
    const item = text => page.locator('#menu [role="menuitem"]', { hasText: text }).last();
    await item('Beta').click();
    assert.equal(await item('Beta').getAttribute('aria-selected'), 'true');
    await item('Alpha').click();
    assert.equal(await item('Beta').getAttribute('aria-selected'), 'false');
    assert.deepEqual(await log(), [['click', 'm2'], ['select', ['m2']], ['click', 'm1'], ['select', ['m1']]]);
    await page.getByText('More', { exact: true }).click();
    await item('Gamma').click();
    assert.equal(await item('Gamma').getAttribute('aria-selected'), 'true');
    assert.deepEqual(await log(), [['click', 'm3'], ['select', ['m3']]]);
    assert.deepEqual(page.errors, []);
});

test('Rate draws its stars and holds the value; a second click clears it', async () => {
    await log();
    const stars = page.locator('#rate [class*="antd-rate-star "], #rate .antd-rate-star');
    assert.equal(await stars.count(), 5);
    const box = await stars.nth(3).boundingBox();
    await page.mouse.click(box.x + box.width * 0.8, box.y + box.height / 2);
    await page.mouse.click(box.x + box.width * 0.8, box.y + box.height / 2);
    assert.deepEqual(await log(), [['rate', 4], ['rate', 0]]);
    assert.deepEqual(page.errors, []);
});

test('Pagination draws its pages and moves by a number and the arrows', async () => {
    const item = label => page.locator('#pager .antd-pagination-item', { hasText: new RegExp(`^${label}$`) });
    assert.equal(await item(2).getAttribute('data-active'), 'true');
    await item(3).click();
    await page.locator('#pager .antd-pagination-btnNext').click();
    assert.equal(await item(4).getAttribute('data-active'), 'true');
    assert.deepEqual(await log(), [['page', 3, 10], ['page', 4, 10]]);
    assert.deepEqual(page.errors, []);
});
