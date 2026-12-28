import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CASCADER } from '../src/templates/cascader.js';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { validateTemplateSchema } from '../src/behavior-engine/validate-schema.js';

test('antd Cascader expandTrigger: a parent may open its children on hover', () => {
    assert.deepEqual(validateTemplateSchema(CASCADER, { templateIds: new Set(TEMPLATES.keys()) }), []);
    assert.deepEqual(CASCADER.props.expandTrigger.options, ['click', 'hover']);
    assert.equal(CASCADER.slots.find(s => s.cascade).expandTrigger, 'expandTrigger');
});
