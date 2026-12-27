import test from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { groupedByHeading } from '../src/behavior-engine/box-status.js';

test("antd v6's grouped option: an option after a heading is in its group and takes twice the padding on its start side only", () => {
    assert.deepEqual(groupedByHeading([false, true, false, false, true, false]), [false, false, true, true, false, true]);
    const select = TEMPLATES.get('antd-select'), option = TEMPLATES.get('antd-select-option');
    assert.deepEqual(select.slots.find(s => s.mirror).groupedBy, { prop: 'grouped', heading: 'heading' });
    assert.equal(TEMPLATES.get('antd-tree-select').slots.find(s => s.mirror).groupedBy, undefined, 'a TreeSelect has no groups');
    assert.deepEqual(option.persistentStates.grouped.tokens, { paddingStart: 'paddingXGrouped' });
    assert.equal(option.display.root.paddingStart, 'paddingStart');
    assert.equal(option.display.root.paddingEnd, 'paddingX');
    assert.equal(option.tokenRoles.paddingXGrouped.md, 'space-24');
    assert.equal(option.tokenRoles.paddingStart.md, 'space-12');
});
