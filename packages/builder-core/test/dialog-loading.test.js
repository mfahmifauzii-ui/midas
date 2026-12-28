import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DIALOG } from '../src/templates/dialog.js';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { validateTemplateSchema } from '../src/behavior-engine/validate-schema.js';

test('antd Modal loading: a Skeleton takes the body and the footer', () => {
    assert.deepEqual(validateTemplateSchema(DIALOG, { templateIds: new Set(TEMPLATES.keys()) }), []);
    assert.equal(DIALOG.props.loading.default, false);
    for (const id of ['body', 'footer']) assert.equal(DIALOG.anatomy.find(a => a.id === id).hideWhen, 'loading', id);
    assert.deepEqual(DIALOG.slots.find(s => s.id === 'skeleton').accepts, ['antd-skeleton']);
});
