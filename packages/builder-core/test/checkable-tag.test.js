import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { validateTemplateSchema } from '../src/behavior-engine/validate-schema.js';

const tag = TEMPLATES.get('antd-checkable-tag');

test('CheckableTag (antd Tag.CheckableTag) is registered and valid: a label that toggles checked, with disabled', () => {
    assert.deepEqual(validateTemplateSchema(tag, { templateIds: new Set(TEMPLATES.keys()) }), []);
    assert.deepEqual(Object.keys(tag.props), ['size', 'label', 'hasIcon', 'icon', 'checked', 'disabled']);
    assert.deepEqual(tag.toggle, { prop: 'checked', aria: 'checked' });
});

test('checked fills it with the brand and the light text; hover is the brand text, a lighter brand while checked', () => {
    assert.deepEqual(tag.persistentStates.checked.tokens, { bg: 'bg-checked', fg: 'fg-checked' });
    assert.deepEqual(tag.persistentStates.checked.previews.hover, { bg: 'bg-checked-hover' });
    assert.deepEqual(tag.previewStates.hover, { fg: 'fg-hover' });
    assert.deepEqual([tag.tokenRoles.bg, tag.tokenRoles['bg-checked'], tag.tokenRoles['fg-checked'], tag.tokenRoles['fg-hover']], ['transparent', 'brand', 'solid-text', 'brand']);
    assert.deepEqual(Object.keys(tag.persistentStates), ['checked', 'disabled'], 'disabled is declared last and wins');
});
