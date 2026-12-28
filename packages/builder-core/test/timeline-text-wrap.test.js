import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TIMELINE_ITEM } from '../src/templates/timeline-item.js';
import { fieldStyleOf } from '../src/behavior-engine/display.js';

// antd wraps an item's texts and aligns them against the rail.
const text = id => TIMELINE_ITEM.anatomy.find(slot => slot.id === id);

test('Timeline Item texts fill their half, so they wrap on the canvas as in Play', () => {
    for (const id of ['title', 'description', 'label']) assert.equal(text(id).fill, true, id);
});

test('a turned item aligns its texts to the rail', () => {
    const attrs = fieldStyleOf(TIMELINE_ITEM, { reversed: true, labelAtStart: true }).attrs;
    assert.equal(attrs['data-reversed-text'], 'right');
    assert.equal(attrs['data-labelAtStart-text'], 'left');
    const rest = fieldStyleOf(TIMELINE_ITEM, { reversed: false, labelAtStart: false }).attrs;
    assert.equal(rest['data-reversed-text'], 'left');
    assert.equal(rest['data-labelAtStart-text'], 'right');
});
