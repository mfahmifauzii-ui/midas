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
        assert.match(tsx, /onChange=\{\(e\) => \{ setInnerValue\(e\.target\.value\); onChange\?\.\(e\); \}\}/, id);
    }
});

test('antd InputNumber onChange: a blur and a press report the number, and the field holds it', () => {
    const tsx = exportOf('inputnumber');
    assert.match(tsx, /\n  onChange\?: \(value: number \| null\) => void;/);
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
