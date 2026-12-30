// The structure commands (reorder, reparent, drop, group, ungroup, unframe, auto layout) write layers and the layer order through
// the document only (docs/rust-plan.md, 3b): each runs over a guarded page, where a direct write or splice throws.
import test from 'node:test';
import assert from 'node:assert/strict';
import { gestureReplay } from './helpers/gestureReplay.js';
import { raw } from './helpers/writeGuard.js';

const layer = (id, props = {}) => ({ id, type: 'rect', name: id, parentId: null, x: 0, y: 0, w: 100, h: 50, rotation: 0, ...props });
const frame = (id, props = {}) => layer(id, { type: 'frame', w: 400, h: 300, ...props });
const scene = (nodes, selected = []) => {
    const run = gestureReplay(nodes);
    run.state.selection = new Set(selected);
    run.at = id => raw(run.doc.get(id));
    return run;
};
const abc = () => ['a', 'b', 'c', 'd'].map((id, i) => layer(id, { x: i * 110 }));

test('the layer order commands', () => {
    const run = scene(abc(), ['b']);
    run.reorder('front');
    assert.deepEqual(run.order(), ['a', 'c', 'd', 'b']);
    run.reorder('back');
    assert.deepEqual(run.order(), ['b', 'a', 'c', 'd']);
    run.reorder('forward');
    assert.deepEqual(run.order(), ['a', 'b', 'c', 'd']);
    run.reorder('backward');
    assert.deepEqual(run.order(), ['b', 'a', 'c', 'd']);
    run.state.selection = new Set(['b', 'a']);
    run.reorder('front');
    assert.deepEqual(run.order(), ['c', 'd', 'b', 'a']);
    run.reorder('back');
    assert.deepEqual(run.order(), ['b', 'a', 'c', 'd']);
});

test('a layer moved to the last child, a copy placed after its source, a place among siblings', () => {
    const run = scene([frame('f'), layer('a', { parentId: 'f' }), layer('b', { parentId: 'f' }), layer('o'), layer('copy', { parentId: 'f' })]);
    run.moveToLastChild(run.doc.get('a'));
    assert.deepEqual(run.order(), ['f', 'b', 'o', 'copy', 'a']);
    run.placeCopiesAfter([run.doc.get('b')], [run.doc.get('copy')]);
    assert.deepEqual(run.order(), ['f', 'copy', 'b', 'o', 'a']);
    run.placeAmongChildren(run.doc.get('f'), run.doc.get('a'), 0);
    assert.deepEqual(run.order(), ['f', 'a', 'copy', 'b', 'o']);
    run.placeAmongChildren(run.doc.get('f'), run.doc.get('a'), 5);
    assert.deepEqual(run.order(), ['f', 'copy', 'b', 'a', 'o']);
});

test('a drop into a frame and out of it', () => {
    const run = scene([frame('f', { x: 500, y: 100 }), layer('a', { x: 520, y: 130 })]);
    run.reparentNode(run.doc.get('a'), run.doc.get('f'), [1, 0, 0, 1, 520, 130]);
    assert.deepEqual([run.at('a').parentId, run.at('a').x, run.at('a').y], ['f', 20, 30]);
    run.reparentNode(run.doc.get('a'), null, [1, 0, 0, 1, 5, 6]);
    assert.deepEqual([run.at('a').parentId, run.at('a').x, run.at('a').y, run.order()], [null, 5, 6, ['f', 'a']]);
});

test('a drag inside an auto layout frame reorders', () => {
    const run = scene([frame('f', { layout: 'horizontal' }), ...['a', 'b', 'c'].map((id, i) => layer(id, { parentId: 'f', x: i * 110 }))]);
    const drag = (id, x, parent = 'f') => { const n = run.doc.get(id); run.doc.set(n, 'x', x); run.reorderDrag(n); return run.order(); };
    assert.deepEqual(drag('a', 150), ['f', 'b', 'a', 'c']);
    assert.deepEqual(drag('b', 900), ['f', 'a', 'c', 'b']);
    assert.deepEqual(drag('b', -50), ['f', 'b', 'a', 'c']);
    run.reparentNode(run.doc.get('c'), null, [1, 0, 0, 1, 0, 0]);
    run.reparentNode(run.doc.get('c'), run.doc.get('f'), [1, 0, 0, 1, 115, 0]);
    assert.deepEqual(run.order(), ['f', 'b', 'c', 'a']);
});

test('a frame drawn around layers adopts them', () => {
    const run = scene([layer('a', { x: 10, y: 10 }), layer('far', { x: 900 }), frame('f')]);
    run.nestNodesInside(run.doc.get('f'));
    assert.deepEqual([run.at('a').parentId, run.at('far').parentId, run.order()], ['f', null, ['far', 'a', 'f']]);
});

test('group, ungroup, unframe', () => {
    const run = scene([layer('z', { x: 900 }), layer('a', { x: 10, y: 10 }), layer('y', { x: 700 }), layer('b', { x: 200, y: 80 })], ['a', 'b']);
    run.groupSelection();
    const group = run.order().find(id => !['z', 'a', 'y', 'b'].includes(id));
    assert.deepEqual([run.order().indexOf(group), run.at('a').parentId, run.at('a').x, run.at('b').x], [1, group, 0, 190]);
    run.ungroupSelection();
    assert.deepEqual([run.order(), run.at('a').parentId, run.at('a').x, run.at('b').y], [['z', 'a', 'b', 'y'], null, 10, 80]);
    run.state.selection = new Set(['a', 'b']);
    run.groupSelection(true);
    const f = run.order().find(id => !['z', 'a', 'y', 'b'].includes(id));
    assert.equal(run.at(f).type, 'frame');
    run.state.selection = new Set([f]);
    run.unframeSelection();
    assert.deepEqual([run.order(), run.at('b').parentId, run.at('b').x], [['z', 'a', 'b', 'y'], null, 200]);
});

test('auto layout on, set and off', () => {
    const run = scene([frame('f', { layoutFlip: true }), layer('b', { parentId: 'f', x: 130, y: 10 }), layer('a', { parentId: 'f', x: 10, y: 10 })], ['f']);
    run.enableAutoLayout(run.doc.get('f'));
    const f = run.at('f');
    assert.deepEqual([run.order(), f.layout, f.gap, f.padL, f.padT, f.layoutSizingH, 'layoutFlip' in f], [['f', 'a', 'b'], 'horizontal', 20, 10, 10, 'hug', false]);
    run.setLayoutSetting('gapMode', 'between');
    run.setLayoutSetting('wrapReverse', true);
    assert.deepEqual(['gapMode' in f, f.wrapReverse], [false, true]);
    run.setLayoutMode('vertical');
    assert.equal(f.layout, 'vertical');
    run.removeAutoLayout();
    assert.deepEqual([f.layout, f.layoutWrap, f.layoutSizingH, f.layoutSizingV], ['none', false, 'fixed', 'fixed']);
});
