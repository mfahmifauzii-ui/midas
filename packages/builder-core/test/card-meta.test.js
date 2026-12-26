import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { validateTemplateSchema } from '../src/behavior-engine/validate-schema.js';

const meta = TEMPLATES.get('antd-card-meta');

test('Card Meta (antd Card.Meta) is registered and valid: an Avatar beside the title over the description', () => {
    assert.deepEqual(validateTemplateSchema(meta, { templateIds: new Set(TEMPLATES.keys()) }), []);
    assert.deepEqual(Object.keys(meta.props), ['size', 'hasAvatar', 'title', 'description']);
    assert.deepEqual(meta.slots[0].accepts, ['antd-avatar']);
    assert.deepEqual(meta.slots[0].seed[0].follow, { size: 'size' });
    assert.equal(meta.anatomy.find(a => a.id === 'avatarBox').shownWhen.prop, 'hasAvatar');
});
