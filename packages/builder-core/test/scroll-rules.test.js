// A table that always shows its scrollbar keeps it while a column is pinned: the `always` rule is written after the pin rule, which has the same weight.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { generateComponent, componentNameOf } from '../src/behavior-engine/codegen.js';
import { modelFor } from './helpers/box-template.js';

test('the always-shown scrollbar wins over the pin scroll', () => {
    const table = TEMPLATES.get('antd-table'), model = modelFor(table), name = componentNameOf(table);
    const css = generateComponent(table, model.binding, model.variables, name, model.frame, id => model.created.filter(n => n.parentId === id)).files[`${name}.css`];
    assert.ok(css.includes('overflow-x: auto'), 'the pin scroll');
    assert.ok(css.indexOf('overflow-x: scroll') > css.indexOf('overflow-x: auto'), 'scroll is declared after auto');
});
