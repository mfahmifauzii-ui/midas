import { test } from 'node:test';
import assert from 'node:assert/strict';
import { joinedCorners } from '../src/geometry/joint.js';
import { cornerRadii } from '../src/geometry/shapes.js';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { componentNameOf, generateComponent } from '../src/behavior-engine/codegen.js';
import { modelFor, instanceFor } from './helpers/box-template.js';

const compact = TEMPLATES.get('antd-space-compact');

test('the corners where two items meet are square, along the direction the items run', () => {
    assert.deepEqual(joinedCorners(0, 3, false), [1, 2]);
    assert.deepEqual(joinedCorners(1, 3, false), [0, 1, 2, 3]);
    assert.deepEqual(joinedCorners(2, 3, false), [0, 3]);
    assert.deepEqual(joinedCorners(0, 2, true), [2, 3]);
    assert.deepEqual(joinedCorners(1, 2, true), [0, 1]);
    assert.deepEqual(joinedCorners(0, 1, false), []);
    assert.deepEqual(cornerRadii({ w: 80, h: 32, radius: 6, squareCorners: [1, 2] }), [6, 0, 0, 6]);
});

test('the export squares the inner corners of each item, also of a control that draws its box inside (a Select trigger)', () => {
    const model = modelFor(compact);
    const css = generateComponent(compact, model.binding, model.variables, componentNameOf(compact), model.frame, () => []).files['SpaceCompact.css'];
    assert.match(css, /\[data-orientation="horizontal"\] > \.antd-space-compact-items > \*:not\(:first-child\) \.antd-select-trigger/);
    assert.match(css, /border-top-left-radius: 0 !important;\s*border-bottom-left-radius: 0 !important;/);
    assert.match(css, /\[data-orientation="vertical"\] > \.antd-space-compact-items > \* \+ \* \{\s*margin-left: 0;/);
});

test('a Compact goes inside a Compact, and the outer one squares the meeting corners of everything in it', () => {
    assert.ok(compact.slots[0].accepts.includes('antd-space-compact'));
    const model = modelFor(compact);
    const css = generateComponent(compact, model.binding, model.variables, componentNameOf(compact), model.frame, () => []).files['SpaceCompact.css'];
    // Only the box's own items: an inner Compact running the other way is not squared by the outer one's direction.
    assert.match(css, /\.antd-space-compact\[data-orientation="horizontal"\] > \.antd-space-compact-items > \*:not\(:first-child\)\.antd-space-compact \*/);
});

test('the canvas knows the box whose items are joined', () => {
    assert.equal(instanceFor(modelFor(compact), {}).find(n => n.name === 'items').joinChildren, true);
});
