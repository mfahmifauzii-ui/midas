// Which layer of those under the pointer answers it: the innermost one that has an interaction, so a click on a Button's label runs the
// Button's own on-click; with none on the path, the innermost layer (the click still counts as one on that layer).
import test from 'node:test';
import assert from 'node:assert/strict';
import { answeringNode } from '../src/prototype/player.js';

const has = ids => id => (ids.includes(id) ? [{}] : []);

test('a layer with no interaction passes the pointer to the nearest one around it that has one', () => {
    assert.equal(answeringNode(['label', 'button', 'frame'], has(['button', 'frame'])), 'button');
});

test('the innermost layer keeps the pointer when it has an interaction, or when none on the path has one', () => {
    assert.equal(answeringNode(['label', 'button'], has(['label', 'button'])), 'label');
    assert.equal(answeringNode(['label', 'button'], has([])), 'label');
});
