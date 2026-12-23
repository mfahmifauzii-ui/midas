// The stylesheet reads tokens once per mode combination, state and theme; an index of the variables built per read made Play of a full Design System take 38 s.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { generateComponent, componentNameOf } from '../src/behavior-engine/codegen.js';
import { modelFor } from './helpers/box-template.js';

test('a generated stylesheet indexes the variables once, not once per token read', () => {
    const button = TEMPLATES.get('button');
    const model = modelFor(button);
    let indexed = 0;
    const items = [...model.variables.items];
    items.map = (...args) => { indexed++; return Array.prototype.map.apply(items, args); };
    const out = generateComponent(button, model.binding, { ...model.variables, items }, componentNameOf(button), model.frame, () => [], { themes: true });
    assert.ok(out.files);
    assert.ok(indexed <= 3, `the variables were indexed ${indexed} times`);
});
