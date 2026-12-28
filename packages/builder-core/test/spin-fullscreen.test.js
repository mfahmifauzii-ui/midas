import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SPIN } from '../src/templates/spin.js';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { ownedVarKeys } from '../src/behavior-engine/state-bindings.js';
import { validateTemplateSchema } from '../src/behavior-engine/validate-schema.js';

test('antd Spin fullscreen: a mask over the window with the indicator in its middle', () => {
    assert.deepEqual(validateTemplateSchema(SPIN, { templateIds: new Set(TEMPLATES.keys()) }), []);
    assert.deepEqual(SPIN.fullscreen, { when: 'fullscreen', layer: 'modal' });
    assert.equal(SPIN.persistentStates.fullscreen.tokens.bg, 'bgMask');
    assert.equal(SPIN.display.root.fill, 'bg');
    // A state's tokens on a canvas part stay through the sync.
    assert.deepEqual(ownedVarKeys(SPIN, 'dot1'), ['fills.0']);
});
