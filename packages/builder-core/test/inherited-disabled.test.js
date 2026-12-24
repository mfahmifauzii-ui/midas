// A group's Disabled reaches its items without taking away the Disabled an item holds of its own.
import test from 'node:test';
import assert from 'node:assert/strict';
import { inheritedDisabled } from '../src/behavior-engine/instance-edit.js';
import { assertBehaviorShape } from '../src/behavior-engine/data.js';

const item = (props = {}, held) => ({ isInstance: true, behavior: { version: 2, props, ...(held ? { held } : {}) } });

test('an item takes the owner\'s disabled and gives it back', () => {
    const on = inheritedDisabled(item(), true);
    assert.deepEqual(on, { version: 2, props: { disabled: true }, held: ['disabled'] });
    assert.deepEqual(inheritedDisabled({ behavior: on }, false), { version: 2, props: { disabled: false } });
});

test('an item disabled on its own stays disabled', () => {
    assert.equal(inheritedDisabled(item({ disabled: true }), true), null);
    assert.equal(inheritedDisabled(item({ disabled: true }), false), null);
});

test('nothing is written when nothing changes', () => {
    assert.equal(inheritedDisabled(item(), false), null);
    assert.equal(inheritedDisabled(item({ disabled: true }, ['disabled']), true), null);
});

test('the file check reads held, and refuses anything but prop names', () => {
    const doc = held => ({ pages: [{ name: 'P', nodes: [{ id: 'n', name: 'N', isInstance: true, behavior: { version: 2, props: {}, held } }] }] });
    assert.doesNotThrow(() => assertBehaviorShape(doc(['disabled'])));
    assert.throws(() => assertBehaviorShape(doc([1])), /held/);
});
