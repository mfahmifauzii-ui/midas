// Every control a FormItem can hold reports its value in the export, so the rules run on it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateComponent } from '../src/behavior-engine/codegen.js';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { componentNameOf } from '../src/index.js';
import { modelFor } from './helpers/box-template.js';

const source = id => {
    const model = modelFor(TEMPLATES.get(id));
    const extra = model.template.slots?.[0]?.checks === undefined ? null : modelFor(TEMPLATES.get(model.template.slots[0].accepts[0]));
    const variables = extra ? { collections: [...model.variables.collections, ...extra.variables.collections], items: [...model.variables.items, ...extra.variables.items] } : model.variables;
    const out = generateComponent(model.template, model.binding, variables, componentNameOf(model.template), model.frame, x => model.created.filter(n => n.parentId === x), { composed: x => (extra && x === extra.template.id ? extra.binding : modelFor(TEMPLATES.get(x)).binding) });
    assert.deepEqual(out.problems, []);
    return out.files[`${componentNameOf(model.template)}.tsx`];
};

for (const id of ['input', 'antd-autocomplete', 'antd-cascader', 'inputnumber', 'antd-date-picker', 'antd-time-picker', 'antd-slider', 'antd-rate']) {
    test(`${id} reports its value to its FormItem`, () => {
        const code = source(id);
        assert.match(code, /const report = useContext\(FormValueContext\);/);
        assert.match(code, id === 'antd-slider' ? /report\?\.\(range \? \[start, value\] : value\); \}, \[range, start, value\]\);/ : /useEffect\(\(\) => \{ report\?\.\(value\); \}, \[value\]\);/);
    });
}

test('a picker takes the chosen value and shows it in its trigger', () => {
    const code = source('antd-date-picker');
    assert.match(code, /value\?: string;/);
    assert.match(code, /placeholder = "[^"]+"/);
    assert.match(code, /\{value \? \(format \? [^\n]*\) : placeholder\}/);
});

test('a Radio Group takes options, holds the one chosen value and reports it', () => {
    const code = source('antd-radio-group');
    assert.match(code, /options\?: RadioGroupItem\[\];/);
    assert.match(code, /value\?: string \| null;/);
    assert.match(code, /checked=\{o\.value === current\}/);
    assert.match(code, /choose\(o\.value\)/);
    assert.match(code, /useEffect\(\(\) => \{ report\?\.\(current\); \}, \[current\]\);/);
});

test('a FormItem counts the first change after a control that started with no value', () => {
    const code = source('formitem');
    assert.match(code, /const started = useRef\(false\);/);
    assert.match(code, /const first = !started\.current; started\.current = true;/);
});

test('a FormItem takes dependencies, noStyle and the column widths', () => {
    const code = source('formitem');
    assert.match(code, /dependencies\?: string\[\];/);
    assert.match(code, /noStyle\?: boolean;/);
    assert.match(code, /labelCol\?: FormCol;/);
    assert.match(code, /form\?\.subscribe\(/);
    assert.match(code, /brokenRule\(rules, value, getFieldValue\)/);
});
