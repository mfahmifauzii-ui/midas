import assert from 'node:assert/strict';
import { test } from 'node:test';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { generateComponent } from '../src/behavior-engine/codegen.js';
import { modelFor } from './helpers/box-template.js';

const cssOf = id => {
    const template = TEMPLATES.get(id), m = modelFor(template);
    return generateComponent(m.template ?? template, m.binding, m.variables, 'X', m.frame, pid => m.created.filter(n => n.parentId === pid)).files['X.css'];
};

test('the export fills a column box with its items, as the canvas does: a wider Collapse widens its panels', () => {
    assert.match(cssOf('antd-collapse'), /\.antd-collapse \.antd-collapse-itemsBox > \* \{\n  align-self: stretch;\n  width: auto;\n\}/);
    assert.doesNotMatch(cssOf('antd-tabs'), /-itemsBox > \* \{\n  align-self: stretch;/);
});
