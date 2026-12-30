import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { validateTemplateSchema } from '../src/behavior-engine/validate-schema.js';
import { generateComponent } from '../src/behavior-engine/codegen.js';
import { componentNameOf } from '../src/index.js';
import { modelFor } from './helpers/box-template.js';

const group = TEMPLATES.get('antd-checkbox-group');

test('Checkbox Group: a valid template of Checkboxes that propagates Disabled', () => {
    assert.deepEqual(validateTemplateSchema(group, { templateIds: new Set(TEMPLATES.keys()) }), []);
    assert.equal(componentNameOf(group), 'CheckboxGroup');
    assert.deepEqual(group.slots[0].propagate, { disabled: 'disabled' });
});

test('the export takes options and holds the checked values', () => {
    const m = modelFor(group), item = modelFor(TEMPLATES.get('checkbox'));
    const variables = { collections: [...m.variables.collections, ...item.variables.collections], items: [...m.variables.items, ...item.variables.items] };
    const { files, problems } = generateComponent(group, m.binding, variables, 'CheckboxGroup', m.frame, id => m.created.filter(n => n.parentId === id), { composed: id => (id === 'checkbox' ? item.binding : null) });
    assert.deepEqual(problems, []);
    const tsx = files['CheckboxGroup.tsx'];
    assert.match(tsx, /options\?: CheckboxGroupItem\[\];/);
    assert.match(tsx, /value\?: string\[\];/);
    assert.match(tsx, /<Checkbox key=\{o\.value\} label=\{o\.label as string\} checked=\{\(current as string\[\]\)\.includes\(o\.value\)\} disabled=\{disabled \|\| o\.disabled\}/);
    assert.match(tsx, /\{items \?\? placed\(children, [^\n]* \?\? \(<>/);
    assert.doesNotMatch(tsx, /Fragment|const shown/);
});
