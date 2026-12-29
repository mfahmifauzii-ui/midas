// The last antd props of the exported components, compiled with esbuild and used in Chromium with real clicks.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { build } from 'esbuild';
import { ARTIFACTS, ROOT, launchBrowser } from './harness.mjs';
import { generateComponent, componentNameOf } from '../../../../packages/builder-core/src/behavior-engine/codegen.js';
import { TEMPLATES } from '../../../../packages/builder-core/src/behavior-engine/registry.js';
import { modelFor } from '../../../../packages/builder-core/test/helpers/box-template.js';

const DIR = resolve(ARTIFACTS, 'gap-export');
const IDS = ['checkbox', 'radio', 'antd-tab', 'antd-tab-pane', 'antd-tabs', 'antd-divider', 'antd-menu-item', 'antd-menu-group', 'antd-submenu', 'antd-menu', 'antd-select-option', 'antd-select', 'antd-pagination-item', 'antd-pagination', 'antd-cell-value', 'antd-table-cell', 'antd-table-row', 'antd-table', 'antd-spin', 'antd-empty', 'button', 'input', 'formitem', 'antd-form'];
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
    // The Menu's Theme and Size modes, by name.
    const modeOf = (prop, name) => variables.collections.find(c => c.id === models['antd-menu'].binding.variables[prop]).modes.find(m => m.name.toLowerCase() === name).id;
    writeFileSync(resolve(DIR, 'entry.jsx'), `const DARK = '${modeOf('menuTheme', 'dark')}', LARGE = '${modeOf('size', 'lg')}';
import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Checkbox } from './Checkbox.tsx';
import { Radio } from './Radio.tsx';
import { Tabs } from './Tabs.tsx';
import { Menu } from './Menu.tsx';
import { Pagination } from './Pagination.tsx';
import { Table } from './Table.tsx';
import { Form, useForm, FormList } from './Form.tsx';
import { FormItem } from './FormItem.tsx';
import { Input } from './Input.tsx';
import { Button } from './Button.tsx';

window.log = [];
const say = (...a) => window.log.push(a);
const people = [{ key: 'a', name: 'Ann', city: 'Solo' }, { key: 'b', name: 'Bob', city: 'Bali' }, { key: 'c', name: 'Cid', city: 'Solo' }];
function Editable() {
  const [items, setItems] = useState([{ key: 't1', label: 'First', children: 'one' }, { key: 't2', label: 'Second', children: 'two' }]);
  return <Tabs id="tabs" items={items} onEdit={(key, action) => { say('edit', action, key ?? ''); setItems(list => action === 'remove' ? list.filter(t => t.key !== key) : [...list, { key: 't3', label: 'Third', children: 'three' }]); }} />;
}
function Filled() {
  const [form] = useForm();
  return (<div>
    <Form id="form" form={form} requiredMark="optional" scrollToFirstError initialValues={{ user: 'ann', tags: [{ name: 'x' }, { name: 'y' }] }} onFinish={v => say('finish', v)} onReset={() => say('reset')} actions={<><Button id="send" htmlType="submit" label="Send" /><Button id="back" htmlType="reset" label="Back" /></>}>
      <FormItem name="user" label="User" required rules={[{ required: true, message: 'Say who' }]}><Input id="user" /></FormItem>
      <FormItem name="note" label="Note"><Input id="note" /></FormItem>
      <FormList name="tags">{(fields, { add, remove }) => (<div id="list">
        {fields.map(f => <div className="row" key={f.key}><FormItem name={'tags.' + f.name + '.name'} label="Tag"><Input /></FormItem><button type="button" className="drop" onClick={() => remove(f.name)}>drop</button></div>)}
        <button type="button" id="more" onClick={() => add({ name: 'new' })}>more</button>
      </div>)}</FormList>
    </Form>
    <button id="set" onClick={() => form.setFieldsValue({ note: 'set from outside' })}>set</button>
    <button id="read" onClick={() => say('read', form.getFieldsValue())}>read</button>
  </div>);
}
const INIT = { users: [{ first: 'a' }, { first: 'b' }] };
const rows = (list) => (fields, { add, remove }) => (<div id={'list-' + list}>
  {fields.map(f => <div key={f.key}><FormItem name={list + '.' + f.name + '.first'} label="Given"><Input /></FormItem><button type="button" className="drop" onClick={() => remove(f.name)}>drop</button></div>)}
  <button type="button" className="twice" onClick={() => { add(); add(); }}>twice</button>
</div>);
function Lists() {
  const [form] = useForm();
  return (<div>
    <Form id="lists" form={form} initialValues={INIT} actions={<Button id="back2" htmlType="reset" label="Back" />}>
      <FormItem name="typed" label="Typed"><Input /></FormItem>
      <FormItem name="other" label="Other"><Input /></FormItem>
      <FormList name="users">{rows('users')}</FormList>
      <FormList name="seeded" initialValue={[{ first: 'x' }]}>{rows('seeded')}</FormList>
    </Form>
    <button id="set2" onClick={() => form.setFieldValue('other', 'o')}>set</button>
    <button id="read2" onClick={() => say('read', form.getFieldsValue(), INIT)}>read</button>
  </div>);
}
const many = Array.from({ length: 10 }, (_, i) => ({ key: 'r' + i, name: 'Row ' + i }));
createRoot(document.getElementById('app')).render(<div style={{ padding: 40, display: 'grid', gap: 12, width: 500 }}>
  <form id="plain" onSubmit={e => e.preventDefault()}><Checkbox id="check" name="agree" label="Agree" /><Radio id="radio" name="one" label="One" required /></form>
  <Editable />
  <Menu id="dark" menuTheme={DARK} size={LARGE} defaultOpenKeys={['s']} items={[{ key: 'd1', label: 'Delta' }, { key: 's', label: 'Under', children: [{ key: 'd2', label: 'Epsilon' }] }]} />
  <Menu id="grouped" items={[{ key: 'g', type: 'group', label: 'Team', children: [{ key: 'g1', label: 'Zeta' }] }, { key: 'x', type: 'divider' }, { key: 'g2', label: 'Theta' }]} onSelect={(k) => say('grouped', k)} />
  <Menu id="menu" defaultOpenKeys={['s']} items={[{ key: 'm1', label: 'Alpha' }, { key: 's', label: 'More', children: [{ key: 'm3', label: 'Gamma' }] }]} onOpenChange={k => say('open', k)} />
  <Pagination id="pager" total={95} showSizeChanger onShowSizeChange={(p, s) => say('size', p, s)} onChange={(p, s) => say('page', p, s)} />
  <Table id="table" dataSource={people} expandable={{ expandedRowRender: r => <i className="more">about {r.name}</i>, rowExpandable: r => r.key !== 'c', onExpand: (open, r) => say('expand', open, r.key) }} columns={[{ title: 'Name', dataIndex: 'name', sorter: true }, { title: 'City', dataIndex: 'city', filters: [{ text: 'Solo', value: 'Solo' }, { text: 'Bali', value: 'Bali' }] }]} onChange={(p, f) => say('filter', f.city ?? [])} />
  <Filled />
  <Lists />
  <Table id="remote" dataSource={many} columns={[{ title: 'Name', dataIndex: 'name' }]} pagination={{ current: 2, pageSize: 10, total: 100 }} />
</div>);
`);
    const bundle = await build({ entryPoints: [resolve(DIR, 'entry.jsx')], bundle: true, write: false, format: 'iife', platform: 'browser', jsx: 'automatic', loader: { '.jsx': 'jsx', '.tsx': 'tsx', '.ts': 'ts', '.css': 'empty' }, define: { 'process.env.NODE_ENV': '"production"' }, absWorkingDir: ROOT });
    browser = await launchBrowser();
    page = await browser.newPage({ viewport: { width: 600, height: 3600 } });
    page.errors = [];
    page.on('pageerror', e => page.errors.push(e.message));
    await page.setContent('<!doctype html><html><body style="margin:0;font-family:Inter,sans-serif"><div id="app"></div></body></html>');
    await page.addStyleTag({ content: css });
    await page.addScriptTag({ content: bundle.outputFiles[0].text });
    await page.waitForSelector('#tabs', { timeout: 5000 }).catch(() => { throw new Error(page.errors.join(' | ')); });
});
const log = () => page.evaluate(() => window.log.splice(0));

test('Checkbox and Radio post their name through a native input', async () => {
    const posted = () => page.evaluate(() => [...new FormData(document.getElementById('plain')).keys()]);
    assert.deepEqual(await posted(), []);
    assert.equal(await page.locator('#radio input').evaluate(e => e.validity.valueMissing), true);
    await page.locator('#check').click();
    await page.locator('#radio').click();
    assert.deepEqual(await posted(), ['agree', 'one']);
    assert.equal(await page.locator('#check').getAttribute('aria-checked'), 'true');
    assert.equal(await page.locator('#check input').isVisible() && (await page.locator('#check input').boundingBox()).width <= 1, true);
    assert.deepEqual(page.errors, []);
});

test('Tabs onEdit removes and adds, Menu openKeys folds', async () => {
    await page.locator('#tabs .antd-tabs-add').click();
    assert.equal(await page.getByText('Third', { exact: true }).isVisible(), true);
    await page.locator('#tabs .antd-tab-closer').first().click();
    assert.equal(await page.getByText('First', { exact: true }).count(), 0);
    assert.deepEqual(await log(), [['edit', 'add', ''], ['edit', 'remove', 't1']]);
    assert.equal(await page.getByText('Gamma', { exact: true }).isVisible(), true);
    await page.getByText('More', { exact: true }).click();
    await page.getByText('Gamma', { exact: true }).waitFor({ state: 'hidden', timeout: 5000 });
    assert.deepEqual(await log(), [['open', []]]);
    assert.deepEqual(page.errors, []);
});

test('A Menu from items hands its Theme and Size to its items and sub menus', async () => {
    const said = await page.evaluate(() => [...document.querySelectorAll('#dark .antd-menu-item, #dark .antd-submenu')].map(e => [e.getAttribute('data-menuTheme'), e.getAttribute('data-size')]));
    assert.equal(said.length, 3);
    const colours = await page.evaluate(() => ['Delta', 'Epsilon'].map(t => getComputedStyle([...document.querySelectorAll('#dark .antd-menu-item-label')].find(e => e.textContent === t)).color));
    const light = await page.evaluate(() => getComputedStyle([...document.querySelectorAll('#menu .antd-menu-item-label')][0]).color);
    assert.equal(colours[0], colours[1]);
    assert.notEqual(colours[0], light);
    assert.equal(new Set(said.map(x => x.join())).size, 2, 'the items share their mode ids, the sub menu has its own');
    assert.deepEqual(page.errors, []);
});

test('Pagination draws its size changer', async () => {
    await page.locator('#pager .antd-select-trigger').click();
    await page.locator('#pager').getByText('20 / page', { exact: true }).last().click();
    assert.deepEqual(await log(), [['size', 1, 20], ['page', 1, 20]]);
    assert.equal(await page.locator('#pager .antd-pagination-item').getByText('6', { exact: true }).count(), 0);
    assert.deepEqual(page.errors, []);
});

test('Table filters its rows and expands one', async () => {
    const names = () => page.locator('#table').getByText(/^(Ann|Bob|Cid)$/).allTextContents();
    await page.locator('#table .antd-table-cell-filterBox').click();
    await page.locator('#table .antd-table-cell-filters').getByText('Bali', { exact: true }).click();
    await page.locator('#table .antd-table-cell-filterOk').click();
    assert.deepEqual(await names(), ['Bob']);
    assert.deepEqual(await log(), [['filter', ['Bali']]]);
    await page.locator('#table .antd-table-cell-filterBox').click();
    await page.locator('#table .antd-table-cell-filterReset').click();
    assert.deepEqual(await names(), ['Ann', 'Bob', 'Cid']);
    await log();
    assert.equal(await page.locator('#table .antd-table-row-expandBox:visible').count(), 2);
    await page.locator('#table .antd-table-row-expandBox:visible').first().click();
    assert.equal(await page.getByText('about Ann', { exact: true }).isVisible(), true);
    assert.deepEqual(await log(), [['expand', true, 'a']]);
    // The rows fill the table, so a column lines up under its title.
    const left = text => page.locator('#table').getByText(text, { exact: true }).last().boundingBox().then(b => Math.round(b.x));
    assert.equal(await left('Solo'), await left('City'));
    await page.screenshot({ path: resolve(ARTIFACTS, 'gap-export.png'), fullPage: true });
    assert.deepEqual(page.errors, []);
});

test('Form: useForm, reset, requiredMark and List', async () => {
    const field = i => page.locator('#form input').nth(i);
    assert.equal(await page.locator('#form .formitem-requiredMark').first().isVisible(), false);
    await page.locator('#set').click();
    assert.equal(await field(1).inputValue(), 'set from outside');
    await page.locator('#more').click();
    await page.locator('#list .drop').first().click();
    await page.locator('#read').click();
    assert.deepEqual((await log()).at(-1), ['read', { user: 'ann', note: 'set from outside', tags: [{ name: 'y' }, { name: 'new' }] }]);
    assert.deepEqual(await page.locator('#list input').evaluateAll(all => all.map(e => e.value)), ['y', 'new']);
    await field(0).fill('');
    await page.locator('#send').click();
    assert.equal(await page.getByText('Say who', { exact: true }).isVisible(), true);
    await page.locator('#back').click();
    assert.equal(await field(0).inputValue(), 'ann');
    assert.equal(await field(1).inputValue(), '');
    await page.getByText('Say who', { exact: true }).waitFor({ state: 'hidden', timeout: 5000 });
    assert.ok((await log()).some(x => x[0] === 'reset'));
    await page.locator('#send').click();
    assert.equal((await log()).at(-1)[0], 'finish');
    assert.deepEqual(page.errors, []);
});

test('Form keeps typed values, and a List adds, removes, seeds and resets its rows', async () => {
    const values = sel => page.locator(sel + ' input').evaluateAll(all => all.map(e => e.value));
    const read = async () => { await log(); await page.locator('#read2').click(); return (await log()).at(-1); };
    assert.deepEqual(await values('#list-seeded'), ['x']);
    await page.locator('#lists input').first().fill('hello');
    await page.locator('#set2').click();
    assert.deepEqual((await values('#lists')).slice(0, 2), ['hello', 'o']);
    await page.locator('#list-users .drop').first().click();
    const [, got, init] = await read();
    assert.deepEqual(got.users, [{ first: 'b' }]);
    assert.deepEqual(got.seeded, [{ first: 'x' }]);
    assert.deepEqual(init, { users: [{ first: 'a' }, { first: 'b' }] });
    await page.locator('#list-users .twice').click();
    assert.equal((await values('#list-users')).length, 3);
    await page.locator('#back2').click();
    assert.deepEqual(await values('#list-users'), ['a', 'b']);
    assert.deepEqual(await values('#list-seeded'), ['x']);
    assert.deepEqual(page.errors, []);
});

test('Table with a total from the server draws its pages', async () => {
    assert.equal(await page.locator('#remote').getByText(/^Row \d$/).count(), 10);
    assert.equal(await page.locator('#remote .antd-pagination-item').getByText('10', { exact: true }).count(), 1);
    assert.deepEqual(page.errors, []);
});

test('A Menu from items draws groups and dividers', async () => {
    assert.equal(await page.locator('#grouped .antd-menu-group').getByText('Zeta', { exact: true }).isVisible(), true);
    assert.equal(await page.locator('#grouped .antd-menu-group-title').textContent(), 'Team');
    assert.equal(await page.locator('#grouped .antd-divider').count(), 1);
    await log();
    await page.locator('#grouped').getByText('Zeta', { exact: true }).click();
    assert.deepEqual((await log())[0][1].selectedKeys, ['g1']);
    assert.deepEqual(page.errors, []);
});
