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
const IDS = ['antd-day-cell', 'antd-calendar-row', 'antd-calendar', 'antd-select-option', 'antd-select', 'radio', 'antd-radio-group', 'antd-paragraph', 'antd-tree-node', 'antd-cascader-option', 'antd-cascader', 'antd-autocomplete', 'antd-card', 'inputnumber', 'antd-layout', 'antd-text', 'antd-upload', 'antd-upload-item', 'antd-anchor-link', 'antd-anchor', 'antd-breadcrumb-item', 'antd-breadcrumb', 'antd-skeleton', 'antd-progress', 'antd-tab', 'antd-tab-pane', 'antd-tabs', 'antd-collapse-panel', 'antd-collapse', 'antd-menu-item', 'antd-submenu', 'antd-menu', 'antd-rate-star', 'antd-rate', 'antd-pagination-item', 'antd-pagination', 'antd-date-picker', 'antd-time-panel', 'antd-time-option', 'antd-time-picker', 'antd-table-cell', 'antd-table-row', 'antd-table', 'checkbox', 'antd-cell-value', 'antd-spin', 'antd-empty', 'button', 'antd-tree', 'input', 'formitem', 'antd-form', 'antd-dialog', 'antd-avatar', 'antd-drawer', 'list'];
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
    writeFileSync(resolve(DIR, 'entry.jsx'), `import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Tabs } from './Tabs.tsx';
import { Collapse } from './Collapse.tsx';
import { Menu } from './Menu.tsx';
import { Rate } from './Rate.tsx';
import { Pagination } from './Pagination.tsx';
import { DatePicker } from './DatePicker.tsx';
import { TimePicker } from './TimePicker.tsx';
import { Table } from './Table.tsx';
import { Tree } from './Tree.tsx';
import { Form } from './Form.tsx';
import { FormItem } from './FormItem.tsx';
import { Input } from './Input.tsx';
import { Button } from './Button.tsx';
import { Dialog, useDialog } from './Dialog.tsx';
import { Drawer } from './Drawer.tsx';
import { Avatar } from './Avatar.tsx';
import { Card, CardGrid } from './Card.tsx';
import { InputNumber } from './InputNumber.tsx';
import { Paragraph } from './Paragraph.tsx';
import { Cascader, CascaderPanel } from './Cascader.tsx';
import { Autocomplete } from './Autocomplete.tsx';
import { Calendar } from './Calendar.tsx';
import { TimePickerRangePicker } from './TimePicker.tsx';
import { DirectoryTree } from './Tree.tsx';
import { Upload } from './Upload.tsx';
import { Layout } from './Layout.tsx';
import { Text } from './Text.tsx';
import { Anchor } from './Anchor.tsx';
import { Breadcrumb } from './Breadcrumb.tsx';
import { Spin } from './Spin.tsx';
import { Skeleton } from './Skeleton.tsx';
import { Progress } from './Progress.tsx';
import { List } from './List.tsx';
import { Select } from './Select.tsx';

window.Dialog = Dialog;
function Asker() {
  const [modal, holder] = useDialog();
  return <>{holder}<button id="ask" onClick={() => modal.confirm({ title: 'Delete it?', content: 'For good.', onOk: () => { window.asked = 'ok'; }, onCancel: () => { window.asked = 'cancel'; } })}>ask</button><button id="tell" onClick={() => modal.info({ title: 'Done' })}>tell</button></>;
}
const files = [{ key: 'src', title: 'src', children: [{ key: 'main', title: 'main.js' }] }, { key: 'readme', title: 'readme' }];
function Third() {
  return (<div style={{ width: 600 }}>
    <Calendar id="cal" year={2026} month={3} showWeek cellRender={(d) => (d === '2026-03-10' ? <em>due</em> : undefined)} headerRender={() => <b>mine</b>} />
    <DatePicker id="quarter" picker="quarter" defaultValue="2026-Q1" placement="topRight" />
    <DatePicker id="week" picker="week" defaultValue="2026-W11" />
    <DatePicker id="span" range defaultValue="2026-03-02 – 2026-03-09" format="DD/MM/YYYY" />
    <DatePicker id="weekShown" picker="week" defaultValue="2026-W11" format="DD MMM YYYY" />
    <DatePicker id="confirm" needConfirm defaultValue="2026-03-02" format="DD MMM YYYY" onChange={(v) => say('confirmed:' + v)} />
    <DatePicker id="many" multiple defaultValue="2026-03-02" />
    <TimePicker id="now" showNow defaultValue="13:05:00" format="h:mm A" disabledTime={{ disabledHours: () => [0] }} />
    <TimePickerRangePicker defaultValue={['08:00:00', '09:00:00']} />
  </div>);
}
function Second() {
  return (<div style={{ width: 400 }}>
    <Paragraph id="cut" ellipsis expandable tooltip suffix={<i>end</i>} symbol={(on) => (on ? 'less' : 'more')} collapsible={false} label={'A long sentence. '.repeat(30)} />
    <DirectoryTree id="dir" treeData={files} />
    <Tree id="drag" draggable defaultExpandAll treeData={files} onDrop={(i) => say('drop:' + i.dragKey + '>' + i.dropKey)} />
    <CascaderPanel id="panel" expandIcon={<b>&gt;&gt;</b>} options={[{ value: 'a', label: 'Alpha', children: [{ value: 'b', label: 'Beta' }] }]} />
    <Autocomplete id="grouped" textArea rows={3} defaultOpen options={[{ label: 'Fruit', options: [{ value: 'apple' }] }]} />
    <Upload id="rendered" defaultFileList={[{ uid: '1', name: 'a.txt', status: 'done' }]} itemRender={(node, file) => <div data-wrapped={file.name}>{node}</div>} />
    <Layout id="folded" collapsible defaultCollapsed collapsedWidth={0} zeroWidthTriggerStyle={{ top: 10 }} sider={<div>menu</div>} content={<div>body</div>} />
  </div>);
}
function More() {
  return (<div style={{ width: 400 }}>
    <Card id="tabbed" tabList={[{ key: 'a', label: 'First tab' }, { key: 'b', label: 'Second tab' }]} onTabChange={(k) => say('tab:' + k)} />
    <Card id="grids" body={<><CardGrid>one</CardGrid><CardGrid>two</CardGrid><CardGrid>three</CardGrid></>} />
    <Input id="counted" defaultValue="abcd" count={{ show: true, max: 3 }} />
    <InputNumber id="stringy" defaultValue="1.5" stringMode upIcon={<b>up</b>} onChange={(v) => say(typeof v + ':' + v)} />
    <Progress id="inner" type="line" percent={60} percentPosition={{ type: 'inner' }} />
    <Anchor id="nestedAnchor" items={[{ key: '1', title: 'Parent', href: '#p', children: [{ key: '2', title: 'Child', href: '#c' }] }]} />
    <Avatar id="draggy" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" draggable={false} content="image" />
  </div>);
}
function Modals() {
  const [dialog, setDialog] = useState(false);
  const [drawer, setDrawer] = useState(false);
  return (<>
    <button id="openDialog" onClick={() => setDialog(true)}>dialog</button>
    <button id="openDrawer" onClick={() => setDrawer(true)}>drawer</button>
    <Dialog id="modal" open={dialog} centered title="Sure?" onOk={() => say('ok')} onClose={() => { say('closed'); setDialog(false); }} />
    <Drawer id="side" open={drawer} placement="left" title="Side" extra={<b id="extra">More</b>} onClose={() => { say('drawerClosed'); setDrawer(false); }} />
  </>);
}
const people = Array.from({ length: 12 }, (_, i) => ({ key: 'p' + i, name: 'Name ' + String(i).padStart(2, '0'), age: (i * 7) % 12 }));
window.log = [];
const say = (...a) => window.log.push(a);
createRoot(document.getElementById('app')).render(<div style={{ padding: 40, display: 'grid', gap: 12, width: 400 }}>
  <Tabs id="tabs" items={[{ key: 'a', label: 'One', children: 'first pane' }, { key: 'b', label: 'Two', children: 'second pane' }, { key: 'c', label: 'Off', disabled: true, children: 'never' }]} onChange={k => say('tabs', k)} />
  <Collapse id="folds" defaultActiveKey="x" items={[{ key: 'x', label: 'Head X', children: 'body X' }, { key: 'y', label: 'Head Y', children: 'body Y' }]} onChange={k => say('folds', k)} />
  <Menu id="menu" items={[{ key: 'm1', label: 'Alpha' }, { key: 'm2', label: 'Beta' }, { key: 's', label: 'More', children: [{ key: 'm3', label: 'Gamma' }] }]} onClick={i => say('click', i.key)} onSelect={i => say('select', i.selectedKeys)} />
  <List id="grid" grid={{ column: 2, gutter: 10 }} items={['g1', 'g2', 'g3'].map(x => <div key={x} className="cell">{x}</div>)} />
  <Select id="pick" options={[{ value: 'p1', label: 'First pick' }]} popupRender={menu => <>{menu}<i className="under">under</i></>} />
  <Rate id="rate" defaultValue={1} count={5} onChange={v => say('rate', v)} />
  <Pagination id="pager" total={200} defaultCurrent={2} onChange={(p, size) => say('page', p, size)} />
  <DatePicker id="date" renderExtraFooter={() => <i className="note">note</i>} defaultValue="2026-03-10" onChange={v => say('date', v)} />
  <TimePicker id="time" onChange={v => say('time', v)} />
  <Table id="table" dataSource={people} columns={[{ title: 'Name', dataIndex: 'name' }, { title: 'Age', dataIndex: 'age', sorter: (a, b) => a.age - b.age, render: v => <b>{v} years</b> }]} rowSelection={{ onChange: keys => say('keys', keys) }} onChange={(p, f, sorter) => say('table', p.current, sorter.order ?? '')} />
  <Tree id="tree" checkable defaultExpandedKeys={['root']} treeData={[{ key: 'root', title: 'Root', children: [{ key: 'one', title: 'One' }, { key: 'two', title: 'Two', children: [{ key: 'deep', title: 'Deep' }] }] }]} onSelect={k => say('select', k)} onCheck={k => say('check', k)} onExpand={k => say('expand', k)} />
  <Form id="form" initialValues={{ user: 'ann' }} onFinish={v => say('finish', v)} onFinishFailed={i => say('failed', i.values)} onValuesChange={c => say('change', c)} actions={<Button id="send" htmlType="submit" label="Send" />}>
    <FormItem name="user" label="User" rules={[{ required: true, message: 'Say who' }]}><Input id="user" /></FormItem>
    <FormItem name="city" normalize={v => String(v).toUpperCase()} label="City" rules={[{ required: true, message: 'Say where' }]}><Input id="city" /></FormItem>
    <FormItem id="hid" hidden label="Secret"><Input /></FormItem>
  </Form>
  <More />
  <Second />
  <Third />
  <Modals />
  <div style={{ width: 300 }}><Button id="go" href="#there" target="_blank" block label="Go" /></div>
  <Button id="off" href="#there" disabled label="Off" />
  <Button id="cjk" label="确定" />
  <Asker />
  <Spin id="auto" percent="auto" />
  <Progress id="centred" percent={30} percentPosition={{ align: 'center' }} />
  <Layout id="shell" collapsible breakpoint="xs" sider={<div>side</div>} content={<div>body</div>} onCollapse={(c, type) => { (window.siderFolds ??= []).push(type + ':' + c); }} />
  <Text id="ed" label="Old words" editable={{ onChange: v => { window.edited = v; } }} />
  <Upload id="up" multiple trigger={<b>Pick</b>} defaultFileList={[{ uid: 'old', name: 'old.txt', status: 'done' }]} beforeUpload={f => f.name !== 'keep.txt'} customRequest={({ file, onSuccess, onError }) => { setTimeout(() => (file.name === 'bad.txt' ? onError() : onSuccess()), 50); }} onChange={({ file, fileList }) => { (window.uploads ??= []).push([file.name, file.status ?? 'kept', fileList.length]); }} />
  <Anchor id="anchor" items={[{ key: 'a', title: 'Alpha', href: '#a' }, { key: 'b', title: 'Beta', href: '#b' }]} onChange={k => { window.anchored = k; }} />
  <Breadcrumb id="crumbs" items={[{ key: 'h', title: 'Home', href: '#home' }, { key: 'p', title: 'Page' }]} />
  <Breadcrumb id="deep" params={{ id: '42' }} truncated items={[{ key: 'a', title: 'Home', path: 'home' }, { key: 'b', title: 'User :id', path: 'users/:id' }, { key: 'c', title: 'Mid' }, { key: 'd', title: 'Last', menu: { items: [{ key: 'x', label: 'Extra', onClick: () => say('menu') }] } }]} />
  <Anchor id="spy" offsetTop={0} items={[{ key: 'one', title: 'First', href: '#t1' }, { key: 'two', title: 'Second', href: '#t2' }]} onChange={k => { window.spied = k; }} />
  <div id="t1" style={{ height: 600 }}>one</div>
  <div id="t2" style={{ height: 4000 }}>two</div>
  <Form id="cols" layout="horizontal" labelCol={{ span: 6 }} wrapperCol={{ span: 12 }}>
    <FormItem id="pw" name="password" label="Password"><Input id="pw1" /></FormItem>
    <FormItem id="pw-again" name="again" label="Again" dependencies={['password']} rules={[({ getFieldValue }) => ({ validator: v => v === getFieldValue('password'), message: 'No match' })]}><Input id="pw2" /></FormItem>
    <FormItem id="bare" noStyle name="bare" label="Unseen" help="hidden help"><Input id="pw3" /></FormItem>
  </Form>
  <Spin id="nest"><p id="inner" style={{ height: 80 }}>Content</p></Spin>
  <Spin id="own" indicator={<b id="mark">o</b>} />
  <div style={{ width: 300 }}><Skeleton id="sk" type="paragraph" rows={2} paragraphWidth={[100, 50]} /><Progress id="thick" percent={50} strokeWidth={20} /></div>
  <Avatar id="pic" content="image" src="/nope.png" alt="Ann" onError={() => { window.avatarFailed = true; }} />
</div>);
`);
    const bundle = await build({ entryPoints: [resolve(DIR, 'entry.jsx')], bundle: true, write: false, format: 'iife', platform: 'browser', jsx: 'automatic', loader: { '.jsx': 'jsx', '.tsx': 'tsx', '.ts': 'ts', '.css': 'empty' }, define: { 'process.env.NODE_ENV': '"production"' }, absWorkingDir: ROOT });
    browser = await launchBrowser();
    page = await browser.newPage({ viewport: { width: 500, height: 3000 } });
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

test('Select popupRender draws around the options', async () => {
    await page.locator('#pick .antd-select-trigger').click();
    const [option, under] = [await page.locator('#pick').getByText('First pick').boundingBox(), await page.locator('#pick .under').boundingBox()];
    assert.ok(under.y >= option.y + option.height - 0.5, JSON.stringify([option, under]));
    await page.keyboard.press('Escape');
});

test('DatePicker holds its value and draws a Calendar in its popup', async () => {
    await log();
    const text = page.locator('#date .antd-date-picker-trigger');
    assert.match(await text.innerText(), /2026-03-10/);
    await text.click();
    const [panel, note] = [await page.locator('#date .antd-calendar').boundingBox(), await page.locator('#date .note').boundingBox()];
    assert.ok(note.y >= panel.y + panel.height - 0.5, JSON.stringify([panel, note]));
    await page.locator('#date .antd-day-cell', { hasText: /^18$/ }).click();
    assert.match(await text.innerText(), /2026-03-18/);
    assert.deepEqual(await log(), [['date', '2026-03-18']]);
    await page.locator('#date .antd-day-cell').first().waitFor({ state: 'hidden', timeout: 5000 });
    assert.deepEqual(page.errors, []);
});

test('TimePicker holds its time and draws a Time Panel in its popup', async () => {
    const text = page.locator('#time .antd-time-picker-trigger');
    await text.click();
    const column = n => page.locator(`#time .antd-time-panel-${['hoursBox', 'minutesBox', 'secondsBox'][n]} .antd-time-option`);
    await column(0).nth(5).click();
    await column(1).nth(7).click();
    assert.match(await text.innerText(), /05:07:00/);
    assert.deepEqual(await log(), [['time', '05:00:00'], ['time', '05:07:00']]);
    assert.deepEqual(page.errors, []);
});

test('Table from columns and dataSource: pages, sorts and selects', async () => {
    await page.mouse.click(490, 5);
    await page.locator('#time .antd-time-option').first().waitFor({ state: 'hidden', timeout: 5000 });
    await log();
    await page.locator('#table').screenshot({ path: resolve(DIR, 'table.png') });
    const rows = page.locator('#table .antd-table-rowsBox .antd-table-row');
    assert.equal(await rows.count(), 10);
    assert.match(await rows.first().innerText(), /Name 00\s+0 years/);
    const age = page.locator('#table .antd-table-headBox .antd-table-cell', { hasText: 'Age' });
    await age.click();
    await age.click();
    assert.match(await rows.first().innerText(), /11 years/);
    await rows.first().locator('.checkbox').click();
    await page.locator('#table .antd-pagination-item', { hasText: /^2$/ }).click();
    assert.equal(await rows.count(), 2);
    const said = await log();
    assert.deepEqual(said.map(x => x[0]), ['table', 'table', 'keys', 'table']);
    assert.equal(said[2][1].length, 1);
    assert.deepEqual(page.errors, []);
});

test('Tree from treeData: opens, selects and checks as antd', async () => {
    await log();
    const rows = page.locator('#tree .antd-tree-node');
    const row = text => rows.filter({ hasText: text });
    assert.equal(await rows.count(), 3);
    await row('Two').locator('.antd-tree-node-chevron').click();
    assert.equal(await rows.count(), 4);
    await row('Two').locator('.antd-tree-node-label').click();
    assert.equal(await row('Two').getAttribute('data-selected'), 'true');
    await row('Root').locator('.checkbox').click();
    assert.equal(await row('Deep').locator('.checkbox').getAttribute('aria-checked'), 'true');
    await row('Deep').locator('.checkbox').click();
    assert.equal(await row('Root').locator('.checkbox').getAttribute('aria-checked'), 'mixed');
    assert.deepEqual(await log(), [['expand', ['root', 'two']], ['select', ['two']], ['check', ['root', 'one', 'two', 'deep']], ['check', ['one']]]);
    assert.deepEqual(page.errors, []);
});

test('Form collects its items\' values: initialValues, rules, onFinish', async () => {
    await log();
    assert.equal(await page.locator('#form input').first().inputValue(), 'ann');
    assert.equal(await page.locator('#hid').isVisible(), false);
    await page.locator('#send').click();
    assert.equal(await shown('Say where'), true);
    assert.deepEqual((await log()).map(x => x[0]), ['failed']);
    await page.locator('#form input').nth(1).fill('Bandung');
    await page.locator('#send').click();
    const said = await log();
    assert.deepEqual(said.at(-1), ['finish', { user: 'ann', city: 'BANDUNG' }]);
    assert.ok(said.some(x => x[0] === 'change'));
    assert.deepEqual(page.errors, []);
});

test('Dialog and Drawer follow open: mask, centre, edge, close by mask and Escape', async () => {
    await log();
    assert.equal(await page.locator('#modal').count(), 0);
    await page.locator('#openDialog').click();
    const vw = page.viewportSize();
    const box = await page.locator('#modal').boundingBox();
    assert.ok(Math.abs(box.x + box.width / 2 - vw.width / 2) < 2 && Math.abs(box.y + box.height / 2 - vw.height / 2) < 2, 'centred');
    await page.mouse.click(5, 5);
    await page.locator('#modal').waitFor({ state: 'detached' });
    await page.locator('#openDialog').click();
    await page.locator('#modal').getByRole('button', { name: 'OK' }).click();
    await page.locator('#modal').waitFor({ state: 'detached' });
    await page.locator('#openDrawer').click();
    await page.waitForTimeout(700);
    const side = await page.locator('#side').boundingBox();
    assert.ok(Math.abs(side.x) < 1 && Math.abs(side.height - vw.height) < 2, JSON.stringify(side));
    await page.keyboard.press('Escape');
    await page.locator('#side').waitFor({ state: 'detached' });
    assert.deepEqual((await log()).map(x => x[0]), ['closed', 'ok', 'closed', 'drawerClosed']);
    assert.deepEqual(page.errors, []);
});

test('Button with href is a link, block fills its holder, disabled stays a button', async () => {
    const go = page.locator('#go');
    assert.equal(await go.evaluate(el => el.tagName), 'A');
    assert.equal(await go.getAttribute('rel'), 'noopener noreferrer');
    const width = await go.evaluate(el => el.getBoundingClientRect().width);
    assert.ok(Math.abs(width - 300) < 2, `block ${width}`);
    assert.equal(await page.locator('#off').evaluate(el => el.tagName), 'BUTTON');
    assert.deepEqual(page.errors, []);
});

test('Drawer extra, Button autoInsertSpace, Avatar alt and onError', async () => {
    await page.locator('#openDrawer').click();
    assert.equal(await page.locator('#side .antd-drawer-extra #extra').textContent(), 'More');
    await page.keyboard.press('Escape');
    await page.locator('#side').waitFor({ state: 'detached' });
    assert.equal(await page.locator('#cjk .button-label').textContent(), '确 定');
    assert.equal(await page.locator('#pic').getAttribute('aria-label'), 'Ann');
    assert.ok(await page.evaluate(() => window.avatarFailed), 'the missing picture is told');
});

test('Spin covers its content and draws its own indicator; Skeleton line widths; Progress thickness', async () => {
    assert.equal(await page.locator('.antd-spin-content').evaluate(el => getComputedStyle(el).opacity), '0.5');
    const [spin, content] = [await page.locator('.antd-spin-nested > .antd-spin').boundingBox(), await page.locator('.antd-spin-content').boundingBox()];
    assert.ok(Math.abs(spin.x + spin.width / 2 - content.x - content.width / 2) < 2 && spin.y >= content.y - 1 && spin.y + spin.height <= content.y + content.height + 1, JSON.stringify([spin, content]));
    assert.equal(await page.locator('#own #mark').count(), 1);
    assert.equal(await page.locator('#own .antd-spin-dotBox').isVisible(), false);
    const widths = await page.locator('#sk .antd-skeleton-content > div').evaluateAll(list => list.map(n => n.getBoundingClientRect().width));
    assert.deepEqual(widths, [100, 50]);
    assert.equal(await page.locator('#thick .antd-progress-railBox').evaluate(el => el.getBoundingClientRect().height), 20);
    assert.equal(await page.locator('#thick .antd-progress-fill').evaluate(el => el.getBoundingClientRect().height), 20);
});

test('Anchor and Breadcrumb from items', async () => {
    const links = page.locator('#anchor .antd-anchor-link');
    assert.deepEqual(await links.allTextContents(), ['Alpha', 'Beta']);
    assert.equal(await links.nth(0).getAttribute('aria-selected'), 'true');
    await links.nth(1).click();
    assert.equal(await links.nth(1).getAttribute('aria-selected'), 'true');
    assert.equal(await page.evaluate(() => window.anchored), 'b');
    const crumbs = page.locator('#crumbs .antd-breadcrumb-item');
    assert.deepEqual(await crumbs.allTextContents(), ['Home', 'Page']);
    assert.equal(await crumbs.nth(0).getAttribute('href'), '#home');
    assert.equal(await crumbs.nth(1).getAttribute('data-active'), 'true');
    assert.equal(await page.locator('#crumbs .antd-breadcrumb-separator').count(), 1);
});

test('Breadcrumb fills params, opens the hidden items and an item menu', async () => {
    const crumbs = page.locator('#deep');
    assert.equal(await crumbs.locator('.antd-breadcrumb-item').last().textContent(), 'Last');
    await crumbs.locator('summary[aria-label="More"]').click();
    const hidden = crumbs.locator('.antd-breadcrumb-drop[open] .antd-breadcrumb-item');
    assert.deepEqual(await hidden.allTextContents(), ['User 42', 'Mid']);
    assert.equal(await hidden.first().getAttribute('href'), '#/home/users/42');
    await page.keyboard.press('Escape');
    assert.equal(await crumbs.locator('.antd-breadcrumb-drop[open]').count(), 0);
    await crumbs.locator('summary[aria-label="Menu"]').click();
    await crumbs.getByRole('button', { name: 'Extra' }).click();
    assert.deepEqual((await page.evaluate(() => window.log)).at(-1), ['menu']);
    assert.equal(await crumbs.locator('.antd-breadcrumb-drop[open]').count(), 0);
});

test('Anchor scrolls to its target and follows the page', async () => {
    const links = page.locator('#spy .antd-anchor-link');
    await links.nth(1).click();
    await page.waitForFunction(() => Math.abs(document.getElementById('t2').getBoundingClientRect().top) < 2);
    assert.equal(await links.nth(1).getAttribute('aria-selected'), 'true');
    await page.waitForTimeout(700);
    await page.evaluate(() => window.scrollBy(0, document.getElementById('t1').getBoundingClientRect().top));
    await page.waitForFunction(() => window.spied === 'one');
    assert.equal(await links.nth(0).getAttribute('aria-selected'), 'true');
    await page.evaluate(() => window.scrollTo(0, 0));
});

test('List grid lays its items in columns', async () => {
    const boxes = await page.locator('#grid .cell').evaluateAll(list => list.map(n => n.getBoundingClientRect()).map(r => [r.x, r.y, r.width]));
    assert.equal(boxes[0][1], boxes[1][1]);
    assert.ok(boxes[2][1] > boxes[0][1] && boxes[2][0] === boxes[0][0], JSON.stringify(boxes));
    assert.ok(Math.abs(boxes[1][0] - boxes[0][0] - boxes[0][2] - 10) < 0.5, JSON.stringify(boxes));
});

test('FormItem dependencies, noStyle and label columns', async () => {
    const type = async (at, text) => page.locator(`#${at} input`).fill(text);
    await type('pw-again', 'abc');
    await page.locator('#pw-again').getByText('No match').waitFor();
    await type('pw', 'abc');
    await page.locator('#pw-again').getByText('No match').waitFor({ state: 'detached' });
    const shares = await page.evaluate(() => { const w = id => document.querySelector(id).getBoundingClientRect().width; return [w('#pw .formitem-labelBox') / w('#pw'), w('#pw .formitem-fieldBox') / w('#pw')]; });
    assert.ok(Math.abs(shares[0] - 0.25) < 0.02 && Math.abs(shares[1] - 0.5) < 0.02, String(shares));
    assert.equal(await page.locator('#bare .formitem-labelBox').isVisible(), false);
    assert.equal(await page.locator('#bare input').isVisible(), true);
});

test('Upload holds its list: a picked file is sent, refused ones are kept, the bin takes one out', async () => {
    const items = page.locator('#up .antd-upload-item');
    assert.equal(await items.count(), 1);
    const chooser = page.waitForEvent('filechooser');
    await page.locator('#up [role="button"]').first().click();
    await (await chooser).setFiles(['good.txt', 'bad.txt', 'keep.txt'].map(name => ({ name, mimeType: 'text/plain', buffer: Buffer.from('x') })));
    await page.waitForFunction(() => document.querySelectorAll('#up .antd-upload-item[data-status="uploading"]').length === 0 && (window.uploads ?? []).length === 5);
    assert.deepEqual(await items.evaluateAll(list => list.map(n => n.getAttribute('data-status'))), ['done', 'done', 'error', 'done']);
    await items.first().locator('.antd-upload-item-removeBox').click();
    assert.equal(await items.count(), 3);
    assert.deepEqual((await page.evaluate(() => window.uploads)).at(-1), ['old.txt', 'removed', 3]);
    assert.deepEqual(page.errors, []);
});

test('Typography editable: the button opens a field, Enter keeps the text and Escape drops it', async () => {
    await page.locator('#ed .antd-text-edit-start').click();
    const field = page.locator('#ed textarea');
    await field.fill('New words');
    await field.press('Enter');
    assert.equal((await page.locator('#ed .antd-text-label').textContent()).trim(), 'New words');
    assert.equal(await page.evaluate(() => window.edited), 'New words');
    await page.locator('#ed .antd-text-edit-start').click();
    await page.locator('#ed textarea').fill('Dropped');
    await page.locator('#ed textarea').press('Escape');
    assert.equal((await page.locator('#ed .antd-text-label').textContent()).trim(), 'New words');
    assert.deepEqual(page.errors, []);
});

test('useDialog: confirm asks with two buttons and leaves on either, info has one, Escape closes the top one only', async () => {
    const dialogs = page.locator('.antd-dialog-wrap .antd-dialog');
    await page.locator('#ask').click();
    assert.equal(await dialogs.count(), 1);
    assert.equal((await dialogs.locator('.antd-dialog-description').textContent()).trim(), 'For good.');
    await dialogs.locator('.antd-dialog-okButton button').click();
    await page.waitForFunction(() => !document.querySelector('.antd-dialog-wrap'));
    assert.equal(await page.evaluate(() => window.asked), 'ok');
    await page.locator('#ask').click();
    await dialogs.locator('.antd-dialog-cancelButton button').click();
    assert.equal(await page.evaluate(() => window.asked), 'cancel');
    assert.equal(await dialogs.count(), 0);
    await page.locator('#tell').click();
    assert.equal(await dialogs.locator('.antd-dialog-cancelButton').isVisible(), false);
    await page.keyboard.press('Escape');
    assert.equal(await dialogs.count(), 0);
    assert.deepEqual(page.errors, []);
});

test('Dialog.confirm and its types draw without a hook, each with its glyph in its own colour', async () => {
    const dialogs = page.locator('.antd-dialog-wrap .antd-dialog');
    const colours = [];
    for (const type of ['info', 'success', 'error', 'warning']) {
        await page.evaluate(type => window.Dialog[type]({ title: type }), type);
        await dialogs.waitFor();
        colours.push(await dialogs.locator('.antd-dialog-icon').evaluate(n => getComputedStyle(n).color));
        assert.equal(await dialogs.locator('.antd-dialog-icon svg').count(), 1, type);
        await dialogs.locator('.antd-dialog-okButton button').click();
        await page.waitForFunction(() => !document.querySelector('.antd-dialog-wrap'));
    }
    assert.equal(new Set(colours).size, 4, colours.join());
    await page.evaluate(() => { window.handle = window.Dialog.confirm({ title: 'Static', content: 'No hook.' }); });
    await dialogs.waitFor();
    assert.equal(await dialogs.locator('.antd-dialog-cancelButton').isVisible(), true);
    await page.evaluate(() => window.handle.destroy());
    await page.waitForFunction(() => !document.querySelector('.antd-dialog-wrap'));
    assert.deepEqual(page.errors, []);
});

test('Layout collapsible: the trigger folds the sider to collapsedWidth and back', async () => {
    const box = page.locator('#shell .antd-layout-siderBox');
    const width = () => box.evaluate(n => n.getBoundingClientRect().width);
    await page.evaluate(() => { window.siderFolds = []; });
    await page.locator('#shell .antd-layout-triggerBox').click();
    assert.equal(await box.getAttribute('data-collapsed'), 'true');
    assert.equal(await width(), 80);
    await page.locator('#shell .antd-layout-triggerBox').click();
    assert.equal(await box.getAttribute('data-collapsed'), null);
    assert.deepEqual(await page.evaluate(() => window.siderFolds), ['clickTrigger:true', 'clickTrigger:false']);
    assert.deepEqual(page.errors, []);
});

test('Spin percent auto creeps up; Progress percentPosition centres the text under the line', async () => {
    const head = () => page.locator('#auto .antd-spin-percentHead').innerHTML();
    const before = await head();
    await page.waitForTimeout(700);
    assert.notEqual(await head(), before);
    const box = s => page.locator(s).evaluate(n => n.getBoundingClientRect().toJSON());
    const rail = await box('#centred .antd-progress-railBox'), text = await box('#centred .antd-progress-lineText');
    assert.ok(text.top >= rail.bottom - 0.5, `${text.top} ${rail.bottom}`);
    assert.ok(Math.abs((text.left + text.right) / 2 - (rail.left + rail.right) / 2) < 1);
    assert.deepEqual(page.errors, []);
});

test('Card tabList and Grid, Input count, InputNumber stringMode, Progress inner, nested Anchor, Avatar draggable', async () => {
    await page.locator('#tabbed [role="tab"]').nth(1).click();
    assert.equal(await page.locator('#tabbed [role="tab"]').nth(1).getAttribute('aria-selected'), 'true');
    const tops = await page.locator('#grids .antd-card-grid').evaluateAll(n => n.map(x => Math.round(x.getBoundingClientRect().top)));
    assert.equal(new Set(tops).size, 1, String(tops));
    assert.equal(await page.locator('#counted .input-count').textContent(), '4 / 3');
    assert.equal(await page.locator('#counted .input-count').getAttribute('data-exceed'), 'true');
    assert.equal(await page.locator('#stringy b').first().textContent(), 'up');
    await page.locator('#stringy input').fill('2.50');
    await page.locator('#stringy input').blur();
    assert.equal(await page.locator('#inner .antd-progress-innerText').textContent(), '60%');
    const x = i => page.locator('#nestedAnchor a').nth(i).evaluate(n => parseFloat(getComputedStyle(n).paddingInlineStart));
    assert.equal(await x(1), 16);
    assert.equal(await page.locator('#draggy .antd-avatar-img').getAttribute('draggable'), 'false');
    assert.deepEqual(page.errors, []);
});

test('ellipsis extras, DirectoryTree, draggable Tree, Cascader.Panel, Autocomplete groups, Upload itemRender, zero width sider', async () => {
    assert.equal(await page.locator('#cut .antd-paragraph-suffix').textContent(), 'end');
    assert.ok((await page.locator('#cut .antd-paragraph-label').getAttribute('title')).startsWith('A long sentence.'));
    assert.equal(await page.locator('#cut .antd-paragraph-expandText').textContent(), 'more');
    await page.locator('#cut .antd-paragraph-expander').click();
    assert.equal(await page.locator('#cut .antd-paragraph-expander').count(), 0);
    assert.equal(await page.locator('#dir .antd-tree-node').count(), 2);
    await page.locator('#dir .antd-tree-node').first().click();
    assert.equal(await page.locator('#dir .antd-tree-node').count(), 3);
    await page.locator('#drag .antd-tree-node').nth(2).dragTo(page.locator('#drag .antd-tree-node').first());
    assert.equal(await page.locator('#panel .antd-cascader-trigger').isVisible(), false);
    await page.locator('#panel .antd-cascader-option').first().click();
    assert.equal(await page.locator('#panel .antd-cascader-option').count(), 2);
    assert.equal(await page.locator('#panel b').first().textContent(), '>>');
    assert.equal(await page.locator('#grouped textarea').getAttribute('rows'), '3');
    assert.equal(await page.locator('#rendered [data-wrapped="a.txt"]').count(), 1);
    assert.equal(await page.locator('#folded .antd-layout-triggerBox').isVisible(), true);
    const log = await page.evaluate(() => JSON.stringify(window.log));
    assert.match(log, /drop:readme>src/);
    assert.deepEqual(page.errors, []);
});

test('Calendar extras, quarter, week, needConfirm, multiple, showNow, disabledTime, RangePicker', async () => {
    assert.equal(await page.locator('#cal em').textContent(), 'due');
    assert.equal(await page.locator('#cal b').first().textContent(), 'mine');
    assert.equal(await page.locator('#cal .antd-calendar-week').first().textContent(), '9');
    assert.equal(await page.locator('#span .antd-date-picker-triggerText').textContent(), '02/03/2026 – 09/03/2026');
    assert.equal(await page.locator('#weekShown .antd-date-picker-triggerText').textContent(), '09 Mar 2026');
    await page.locator('#quarter .antd-date-picker-trigger').click();
    await page.locator('#quarter button[aria-pressed="false"]').nth(1).click();
    assert.equal(await page.locator('#quarter .antd-date-picker-triggerText').textContent(), '2026-Q3');
    await page.locator('#week .antd-date-picker-trigger').click();
    await page.locator('#week [data-value="2026-03-17"], #week [aria-checked]').first().waitFor();
    assert.equal(await page.locator('#week .antd-day-cell[aria-checked="true"]').count(), 7);
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('#confirm .antd-date-picker-triggerText').textContent(), '02 Mar 2026');
    await page.locator('#confirm .antd-date-picker-trigger').click();
    await page.locator('#confirm .antd-day-cell-label', { hasText: /^18$/ }).first().click();
    assert.equal(await page.locator('#confirm .antd-date-picker-triggerText').textContent(), '02 Mar 2026');
    await page.locator('#confirm .antd-date-picker-ok').click();
    assert.equal(await page.locator('#confirm .antd-date-picker-triggerText').textContent(), '18 Mar 2026');
    await page.locator('#many .antd-date-picker-trigger').click();
    await page.locator('#many .antd-day-cell-label', { hasText: /^19$/ }).first().click();
    assert.equal(await page.locator('#many .antd-date-picker-triggerText').textContent(), '2026-03-02, 2026-03-19');
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('#now .antd-time-picker-triggerText').textContent(), '1:05 PM');
    await page.locator('#now .antd-time-picker-trigger').click();
    assert.equal(await page.locator('#now .antd-time-option[aria-disabled="true"]').count(), 1);
    await page.locator('#now .antd-time-picker-now').click();
    assert.notEqual(await page.locator('#now .antd-time-picker-triggerText').textContent(), '1:05 PM');
    assert.equal(await page.locator('.antd-time-picker-range .antd-time-picker').count(), 2);
    assert.deepEqual(page.errors, []);
});

