import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ANCHOR } from '../src/templates/anchor.js';
import { ANCHOR_LINK } from '../src/templates/anchor-link.js';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { validateTemplateSchema } from '../src/behavior-engine/validate-schema.js';

test('antd Anchor direction horizontal: the links run in a row and the ink moves to their bottom', () => {
    for (const t of [ANCHOR, ANCHOR_LINK]) assert.deepEqual(validateTemplateSchema(t, { templateIds: new Set(TEMPLATES.keys()) }), [], t.id);
    assert.deepEqual(ANCHOR.props.direction.options, ['vertical', 'horizontal']);
    assert.equal(ANCHOR.slots[0].propagate.direction, 'direction');
    assert.deepEqual(ANCHOR_LINK.persistentStates.horizontal.tokens, { leftWidth: 'noWidth', bottomWidth: 'lineWidth' });
});
