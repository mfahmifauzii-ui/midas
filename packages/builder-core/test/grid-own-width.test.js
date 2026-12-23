// A component instance in a grid that hugs (a Button), or whose width is a variable's (a Switch's track), keeps that width, placed by the
// grid's alignment; every other child takes the columns it spans.
import test from 'node:test';
import assert from 'node:assert/strict';
import { keepsGridWidth } from '../src/geometry/grid.js';
import { flowSizing } from '../src/behavior-engine/layout.js';

const grid = { layout: 'grid', primaryAlign: 'start' };
const inst = extra => ({ isInstance: true, type: 'frame', layoutSizingH: 'fixed', layoutSizingV: 'hug', w: 80, h: 32, ...extra });

test('a hugging instance and one with a bound width keep their width', () => {
    assert.equal(keepsGridWidth(inst({ layoutSizingH: 'hug' })), true);
    assert.equal(keepsGridWidth(inst({ vars: { w: 'v1' } })), true);
});

test('a fixed or filling instance, and a plain layer, take their columns', () => {
    assert.equal(keepsGridWidth(inst()), false);
    assert.equal(keepsGridWidth(inst({ layoutSizingH: 'fill' })), false);
    assert.equal(keepsGridWidth(inst({ isInstance: false, layoutSizingH: 'hug' })), false);
});

test('Play places a child that keeps its width by the grid alignment, and leaves the others stretched', () => {
    assert.equal(flowSizing(inst({ layoutSizingH: 'hug' }), grid).justifySelf, 'start');
    assert.equal(flowSizing(inst({ layoutSizingH: 'hug' }), { ...grid, primaryAlign: 'center' }).justifySelf, 'center');
    assert.equal(flowSizing(inst(), grid).justifySelf, undefined);
});

// The Switch's track width is its class's min width: an inline min width of 0 squeezed it to its handle.
test('a child that keeps its width gets no inline min width', () => {
    assert.equal(flowSizing(inst({ vars: { w: 'v1' } }), grid).minWidth, undefined);
    assert.equal(flowSizing(inst(), grid).minWidth, '0px');
});

// Tabs hugs, but its baseline fills across it: a block, which takes the row.
test('a hugging vertical instance with a child that fills across takes its columns', () => {
    const tabs = inst({ layout: 'vertical', layoutSizingH: 'hug' });
    const baseline = { layoutSizingH: 'fill' };
    assert.equal(keepsGridWidth(tabs, [{ layoutSizingH: 'hug' }, baseline]), false);
    assert.equal(flowSizing(tabs, grid, 1, [baseline]).justifySelf, undefined);
    assert.equal(keepsGridWidth(tabs, [{ layoutSizingH: 'hug' }, { ...baseline, visible: false }]), true);
    assert.equal(keepsGridWidth({ ...tabs, layout: 'horizontal' }, [baseline]), true);
});
