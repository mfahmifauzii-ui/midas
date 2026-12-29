import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { generateComponent } from '../src/behavior-engine/codegen.js';
import { modelFor } from './helpers/box-template.js';

const exportOf = id => {
    const tpl = TEMPLATES.get(id), m = modelFor(tpl);
    const out = generateComponent(m.template ?? tpl, m.binding, m.variables, 'C', m.frame, x => m.created.filter(n => n.parentId === x));
    return out.files['C.tsx'];
};

test('a text field holds its value: defaultValue starts it, typing changes it and onChange says so', () => {
    for (const id of ['input', 'antd-autocomplete']) {
        const tsx = exportOf(id);
        assert.match(tsx, /\n  defaultValue\?: string;\n  onChange\?: \(e: ReactChangeEvent<HTMLInputElement \| HTMLTextAreaElement>\) => void;/, id);
        assert.match(tsx, /const value = valueProp \?\? innerValue;/, id);
        assert.match(tsx, /onChange=\{\(e\) => \{ [^\n]*?setInnerValue\(e\.target\.value\); onChange\?\.\(e\); \}\}/, id);
    }
});

test('antd InputNumber onChange: a blur and a press report the number, and the field holds it', () => {
    const tsx = exportOf('inputnumber');
    assert.match(tsx, /\n  onChange\?: \(value: any\) => void;/);
    assert.match(tsx, /const value = valueProp \?\? innerValue;/);
    assert.match(tsx, /hold\(next\); onCommit\?\.\(next\);/);
    assert.match(tsx, /stepBy\(1\); onStep\?\.\(1\)/);
});

test('a toggle holds checked: defaultChecked starts it, a click or Space flips it and onChange says so', () => {
    const checkbox = exportOf('checkbox'), radio = exportOf('radio'), sw = exportOf('switch');
    for (const tsx of [checkbox, radio, sw]) assert.match(tsx, /const checked = checkedProp \?\? innerChecked;/);
    assert.match(checkbox, /\n  defaultChecked\?: boolean;\n  onChange\?: \(e: ToggleChange\) => void;/);
    assert.match(sw, /\n  onChange\?: \(checked: boolean, e: MouseEvent<HTMLButtonElement>\) => void;/);
    assert.match(radio, /if \(checked\) return;/);
});

test('antd Segmented options: the export draws them as segments and holds the chosen value', () => {
    const tpl = TEMPLATES.get('antd-segmented'), m = modelFor(tpl), item = modelFor(TEMPLATES.get('antd-segment'));
    const variables = { collections: [...m.variables.collections, ...item.variables.collections], items: [...m.variables.items, ...item.variables.items] };
    const out = generateComponent(tpl, m.binding, variables, 'Segmented', m.frame, x => m.created.filter(n => n.parentId === x), { composed: () => item.binding });
    assert.deepEqual(out.problems, []);
    const tsx = out.files['Segmented.tsx'];
    assert.match(tsx, /\n  value\?: string \| null;\n  defaultValue\?: string \| null;\n  onChange\?: \(value: string \| null\) => void;/);
    assert.match(tsx, /<Segment key=\{o\.value\} label=\{o\.label as string\} selected=\{o\.value === current\}/);
});

test('antd Slider: the export holds a number or a range, and a press or a key moves it', () => {
    const tsx = exportOf('antd-slider');
    assert.match(tsx, /\n  value\?: number \| number\[\];\n/);
    assert.match(tsx, /onChangeComplete\?: \(value: number \| number\[\]\) => void;/);
    assert.match(tsx, /onPointerDown=\{/);
    assert.match(tsx, /onKeyDown=\{\(e\) => \{ if \(disabled\) return;/);
    assert.match(tsx, /function sliderValueAt\(/);
});

test('antd Tabs, Collapse and Menu take items and hold the chosen keys', () => {
    const ids = ['antd-tab', 'antd-tab-pane', 'antd-tabs', 'antd-collapse-panel', 'antd-collapse', 'antd-menu-item', 'antd-submenu', 'antd-menu'];
    const models = Object.fromEntries(ids.map(id => [id, modelFor(TEMPLATES.get(id))]));
    const variables = { collections: ids.flatMap(id => models[id].variables.collections), items: ids.flatMap(id => models[id].variables.items) };
    const tsxOf = id => {
        const m = models[id];
        const out = generateComponent(m.template, m.binding, variables, 'C', m.frame, x => m.created.filter(n => n.parentId === x), { composed: other => models[other]?.binding });
        assert.deepEqual(out.problems, []);
        return out.files['C.tsx'];
    };
    assert.match(tsxOf('antd-tabs'), /\n  activeKey\?: string;\n  defaultActiveKey\?: string;\n  onChange\?: \(keys: string\) => void;/);
    assert.match(tsxOf('antd-collapse'), /\n  items\?: CEntry\[\];\n  activeKey\?: string \| string\[\];/);
    assert.match(tsxOf('antd-menu'), /onSelect\?: \(info: \{ key: string; selectedKeys: string\[\] \}\) => void;/);
});

test('antd Rate and Pagination draw their own items and hold the value and the page', () => {
    const ids = ['antd-rate-star', 'antd-rate', 'antd-pagination-item', 'antd-pagination'];
    const models = Object.fromEntries(ids.map(id => [id, modelFor(TEMPLATES.get(id))]));
    const variables = { collections: ids.flatMap(id => models[id].variables.collections), items: ids.flatMap(id => models[id].variables.items) };
    const tsxOf = id => {
        const m = models[id];
        const out = generateComponent(m.template, m.binding, variables, 'C', m.frame, x => m.created.filter(n => n.parentId === x), { composed: other => models[other]?.binding });
        assert.deepEqual(out.problems, []);
        return out.files['C.tsx'];
    };
    assert.match(tsxOf('antd-rate'), /\n  defaultValue\?: number;\n  onHoverChange\?: \(value: number \| undefined\) => void;/);
    assert.match(tsxOf('antd-pagination'), /\n  current\?: number;\n  defaultCurrent\?: number;\n  onChange\?: \(page: number, pageSize: number\) => void;/);
});

test('antd DatePicker and TimePicker hold their value and draw their own popup', () => {
    const ids = ['antd-calendar', 'antd-calendar-row', 'antd-day-cell', 'antd-date-picker', 'antd-time-panel', 'antd-time-option', 'antd-time-picker'];
    const models = Object.fromEntries(ids.map(id => [id, modelFor(TEMPLATES.get(id))]));
    const variables = { collections: ids.flatMap(id => models[id].variables.collections), items: ids.flatMap(id => models[id].variables.items) };
    const tsxOf = id => {
        const m = models[id];
        const out = generateComponent(m.template, m.binding, variables, 'C', m.frame, x => m.created.filter(n => n.parentId === x), { composed: other => models[other]?.binding });
        assert.deepEqual(out.problems, []);
        return out.files['C.tsx'];
    };
    assert.match(tsxOf('antd-date-picker'), /childrenProp \?\? <Calendar /);
    assert.match(tsxOf('antd-time-picker'), /childrenProp \?\? <TimePanel /);
    assert.match(tsxOf('antd-time-panel'), /\n  defaultValue\?: string;/);
});

test('antd Table draws its rows from columns and dataSource', () => {
    const m = modelFor(TEMPLATES.get('antd-table'));
    const out = generateComponent(m.template, m.binding, m.variables, 'C', m.frame, x => m.created.filter(n => n.parentId === x), { composed: id => modelFor(TEMPLATES.get(id)).binding });
    assert.deepEqual(out.problems, []);
    const tsx = out.files['C.tsx'];
    for (const prop of ['columns?: CColumn[]', 'dataSource?: any[]', 'rowSelection?:', 'loading?: boolean']) assert.ok(tsx.includes(prop), prop);
    assert.match(tsx, /const rows = rowsProp \?\? \(data \? shown\.map/);
});

test('antd Tree draws its nodes from treeData', () => {
    const ids = ['antd-tree-node', 'antd-tree', 'checkbox'];
    const models = Object.fromEntries(ids.map(id => [id, modelFor(TEMPLATES.get(id))]));
    const variables = { collections: ids.flatMap(id => models[id].variables.collections), items: ids.flatMap(id => models[id].variables.items) };
    const m = models['antd-tree'];
    const out = generateComponent(m.template, m.binding, variables, 'C', m.frame, x => m.created.filter(n => n.parentId === x), { composed: id => models[id]?.binding });
    assert.deepEqual(out.problems, []);
    const tsx = out.files['C.tsx'];
    for (const prop of ['treeData?: CNode[]', 'checkedKeys?: string[]', 'defaultExpandAll?: boolean']) assert.ok(tsx.includes(prop), prop);
    assert.match(tsx, /<TreeNode key=\{node\.key\} [^\n]*?level=/);
});
