// The rest of antd Select's callbacks and render props in the export.
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateComponent } from '../src/behavior-engine/codegen.js';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { modelFor } from './helpers/box-template.js';

const model = modelFor(TEMPLATES.get('antd-select'));
const code = generateComponent(model.template, model.binding, model.variables, 'Select', model.frame, id => model.created.filter(n => n.parentId === id), { composed: id => modelFor(TEMPLATES.get(id)).binding }).files['Select.tsx'];

test('the list opens under the host\'s control: open and onOpenChange', () => {
    assert.match(code, /open\?: boolean;/);
    assert.match(code, /onOpenChange\?: \(open: boolean\) => void;/);
});

test('a pick says what was selected or deselected', () => {
    assert.match(code, /onSelect\?: \(value: string, option: SelectItem\) => void;/);
    assert.match(code, /onDeselect\?: \(value: string\) => void;/);
    assert.match(code, /onSelect\?\.\(o\.value, o\)/);
    assert.match(code, /onDeselect\?\.\(o\.value\)/);
    assert.match(code, /'onSelect'/);
});

test('the host orders and draws the options and the tags, and the typed text clears after a pick', () => {
    assert.match(code, /filterSort\?: \(a: SelectItem, b: SelectItem\) => number;/);
    assert.match(code, /optionRender\(o\)/);
    assert.match(code, /tagRender \? tagRender\(\{ value: o\.value/);
    assert.match(code, /autoClearSearchValue = true/);
    assert.match(code, /if \(many && autoClearSearchValue\) setQuery\(''\)|if \([^)]+ && autoClearSearchValue\) setQuery\(''\)/);
});

test('the options may use other keys (fieldNames), and the value may carry its label (labelInValue)', () => {
    assert.match(code, /fieldNames\?: \{ value\?: string; label\?: string; options\?: string \};/);
    assert.match(code, /labelInValue\?: boolean;/);
    assert.match(code, /const value = bare\(valueProp\)/);
    assert.match(code, /labelInValue && next !== null \?/);
});

test('the chosen option is drawn by optionLabelProp and labelRender', () => {
    assert.match(code, /optionLabelProp\?: string;/);
    assert.match(code, /labelRender\?: \(option: \{ value: string; label: ReactNode \}\) => ReactNode;/);
    assert.match(code, /labelRender \? labelRender\(\{ value: o\.value, label: labelOf\(o\) \}\) : labelOf\(o\)/);
});
