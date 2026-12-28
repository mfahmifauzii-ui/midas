import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LAYOUT } from '../src/templates/layout.js';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { validateTemplateSchema } from '../src/behavior-engine/validate-schema.js';

test('antd fixed header: the header stays at the top while the Layout scrolls (Play and export)', () => {
    assert.deepEqual(validateTemplateSchema(LAYOUT, { templateIds: new Set(TEMPLATES.keys()) }), []);
    assert.equal(LAYOUT.props.stickyHeader.default, false);
    assert.deepEqual(LAYOUT.sticky, { box: 'headerBox', when: 'stickyHeader' });
    assert.ok(LAYOUT.playOnly.some(p => p.id === 'stickyHeader'));
});
