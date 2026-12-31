// The geometry gestures and commands write layers through the document only (docs/rust-plan.md, 3b): each runs over guarded layers,
// where a direct write throws.
import test from 'node:test';
import assert from 'node:assert/strict';
import { gestureReplay } from './helpers/gestureReplay.js';
import { guard } from './helpers/writeGuard.js';

const layer = (id, props = {}) => ({ id, type: 'rect', name: id, parentId: null, x: 0, y: 0, w: 100, h: 50, rotation: 0, opacity: 1, ...props });
const event = (x, y, keys = {}) => ({ pointerId: 1, clientX: x, clientY: y, shiftKey: false, altKey: false, ctrlKey: false, metaKey: false, ...keys });
const at = (n, keys = ['x', 'y', 'w', 'h']) => keys.map(k => n[k]);
const originals = (run, ids) => run.saveOriginals(ids.map(id => run.nodes.find(n => n.id === id)));

test('the guard refuses a direct write and delete, and takes a gesture marker', () => {
    const n = guard(layer('a', { overrides: {} }));
    assert.throws(() => { n.x = 1; }, /direct set of "x"/);
    assert.throws(() => { n.overrides.w = 1; }, /direct set of "w"/);
    assert.throws(() => { delete n.name; }, /direct delete/);
    n._drag = true;
    delete n._drag;
});

test('a drag moves the layer and records an instance override', () => {
    const run = gestureReplay([layer('a', { x: 10, y: 20, sourceId: 's' })]);
    run.state.gesture = { kind: 'move', altDone: true, start: { x: 0, y: 0 }, roots: ['a'], originals: originals(run, ['a']), parentMatrices: new Map([['a', run.identity()]]), moved: false };
    run.pointerMove(event(30, 5));
    run.pointerUp(event(30, 5));
    assert.deepEqual(at(run.nodes[0]), [40, 25, 100, 50]);
    assert.deepEqual(run.nodes[0].overrides, { x: 40, y: 25 });
});

function resize(run, roots, handle, geometry, to, keys) {
    run.state.gesture = { kind: 'resize', handle, geometry, originals: originals(run, roots), roots,
        descOrig: new Map(roots.flatMap(id => run.doc.descendants(id)).map(c => [c.id, { x: c.x, y: c.y, w: c.w, h: c.h, ...(c.fontSize !== undefined ? { fontSize: c.fontSize } : {}) }])) };
    run.pointerMove(event(...to, keys));
    run.pointerMove(event(...to, keys));
    run.pointerUp(event(...to, keys));
}

test('a corner resize of a frame carries its constrained child', () => {
    const run = gestureReplay([layer('f', { type: 'frame', w: 200, h: 100 }), layer('c', { parentId: 'f', x: 150, y: 10, w: 20, h: 20, constraintH: 'right', constraintV: 'stretch' })]);
    resize(run, ['f'], 'se', { matrix: [1, 0, 0, 1, 0, 0], w: 200, h: 100 }, [300, 160]);
    assert.deepEqual(at(run.nodes[0]), [0, 0, 300, 160]);
    assert.deepEqual(at(run.nodes[1]), [250, 10, 20, 80]);
    assert.equal(run.nodes[0].layoutSizingH, 'fixed');
});

test('a resize of several layers scales their places, and a group scales its children', () => {
    const run = gestureReplay([layer('a', { type: 'group', w: 100, h: 100 }), layer('b', { x: 100, y: 100, w: 100, h: 100 }), layer('t', { type: 'text', parentId: 'a', w: 50, h: 20, fontSize: 10, lineHeight: 1.2 })]);
    resize(run, ['a', 'b'], 'se', { matrix: [1, 0, 0, 1, 0, 0], w: 200, h: 200 }, [400, 400]);
    assert.deepEqual(at(run.nodes[1]), [200, 200, 200, 200]);
    assert.deepEqual(at(run.nodes[2]), [0, 0, 100, 40]);
    assert.equal(run.nodes[2].fontSize, 20);
});

test('a rotate turns several layers about their centre', () => {
    const run = gestureReplay([layer('a'), layer('b', { x: 200 })]);
    run.state.gesture = { kind: 'rotate', center: { x: 150, y: 25 }, start: { x: 250, y: 25 }, roots: ['a', 'b'], originals: originals(run, ['a', 'b']) };
    run.pointerMove(event(150, 125));
    run.pointerUp(event(150, 125));
    assert.deepEqual(run.nodes.map(n => [Math.round(n.x), Math.round(n.y), Math.round(n.rotation)]), [[100, -100, 90], [100, 100, 90]]);
});

test('drawing a rectangle and a line, and a click that takes the default size', () => {
    const run = gestureReplay([layer('r', { w: 1, h: 1 }), layer('l', { type: 'line', w: 1, h: .1 }), layer('d', { type: 'frame', w: 1, h: 1 })]);
    const draw = (id, type, to, keys) => {
        run.state.gesture = { kind: 'create', id, localStart: { x: 10, y: 10 }, parentInverse: run.identity(), type };
        run.pointerMove(event(...to, keys));
        run.pointerUp(event(...to, keys));
    };
    draw('r', 'rect', [60, 40], { altKey: true });
    assert.deepEqual(at(run.nodes[0]), [-40, -20, 100, 60]);
    draw('l', 'line', [10, 110]);
    assert.deepEqual(at(run.nodes[1], ['w', 'h', 'rotation']), [100, .1, 90]);
    run.state.gesture = { kind: 'create', id: 'd', type: 'frame', origFill: [] };
    run.pointerUp(event(0, 0));
    assert.deepEqual(at(run.nodes[2], ['w', 'h']), [400, 300]);
});

test('a line end and an arc handle', () => {
    const run = gestureReplay([layer('l', { type: 'line', w: 100, h: .1 }), layer('e', { type: 'ellipse', w: 100, h: 100 })]);
    run.state.gesture = { kind: 'line-end', id: 'l', end: 'p2', fixed: { x: 0, y: 0 }, parentInverse: run.identity(), originals: originals(run, ['l']) };
    run.pointerMove(event(0, 40));
    run.pointerUp(event(0, 40));
    assert.deepEqual(at(run.nodes[0], ['w', 'rotation']), [40, 90]);
    run.state.gesture = { kind: 'arc', id: 'e', which: 'arc-ratio' };
    run.pointerMove(event(75, 50));
    assert.equal(run.nodes[1].arcRatio, 50);
    run.state.gesture = { kind: 'arc', id: 'e', which: 'arc-end', lastSweep: 2 * Math.PI };
    run.pointerMove(event(50, 100));
    assert.equal(run.nodes[1].arcSweep, 25);
    run.state.gesture = { kind: 'arc', id: 'e', which: 'arc-start', endAngle: Math.PI };
    run.pointerMove(event(50, 100));
    assert.equal(run.nodes[1].arcStart, 90);
    run.pointerUp(event(50, 100));
});

test('a path edit moves the box of its vector', () => {
    const run = gestureReplay([layer('v', { type: 'path', w: 10, h: 10, pathW: 10, pathH: 10, points: [{ x: 0, y: 0 }, { x: 20, y: 30 }] })]);
    run.state.gesture = { kind: 'path-edit', id: 'v' };
    run.pointerUp(event(0, 0));
    assert.deepEqual(at(run.nodes[0], ['w', 'h', 'pathW', 'pathH']), [20, 30, 20, 30]);
});

test('align, distribute, flip and a frame preset', () => {
    const run = gestureReplay([layer('a', { x: 5 }), layer('b', { x: 130, y: 90 }), layer('c', { x: 400, y: 200, type: 'frame', name: 'Frame 1' })]);
    run.state.selection = new Set(['a', 'b', 'c']);
    run.alignSelection('top');
    assert.deepEqual(run.nodes.map(n => n.y), [0, 0, 0]);
    run.distribute(true);
    assert.deepEqual(run.nodes.map(n => n.x), [5, 202.5, 400]);
    run.flipSelection('x');
    assert.deepEqual(run.nodes.map(n => [n.x, n.flipX]), [[400, true], [202.5, true], [5, true]]);
    run.flipSelection('x');
    assert.equal('flipX' in run.nodes[0], false);
    run.applyFramePreset('Phone');
    assert.deepEqual([...at(run.nodes[2], ['w', 'h']), run.nodes[2].name], [390, 844, 'Phone']);
});

test('a layer set from a matrix keeps its flip', () => {
    const run = gestureReplay([layer('a', { flipX: true })]);
    run.setFromMatrix(run.doc.get('a'), [1, 0, 0, 1, 7, 9]);
    assert.equal('flipX' in run.nodes[0], false);
    assert.deepEqual(at(run.nodes[0], ['x', 'y', 'rotation']), [7, 9, 0]);
});

test('a panel value writes the layer, its sizing, its override and its children', () => {
    const run = gestureReplay([
        layer('f', { type: 'frame', w: 200, h: 100, sourceId: 's', vars: { w: 'v1' } }),
        layer('c', { parentId: 'f', x: 10, constraintH: 'right' }),
        layer('r', { maxW: 120, lockRatio: true, radius: 2 }),
        layer('t', { type: 'text', text: 'abcd', fontSize: 10, lineHeight: 1.5, autoW: false })
    ]);
    const set = (id, prop, value) => { run.state.selection = new Set([id]); run.setProperty(prop, value); };
    set('f', 'w', '260');
    assert.deepEqual([run.nodes[0].w, run.nodes[0].layoutSizingH, run.nodes[0].overrides.w, run.nodes[1].x], [260, 'fixed', 260, 70]);
    assert.equal('vars' in run.nodes[0], false);
    set('r', 'w', '200');
    assert.deepEqual([run.nodes[2].w, run.nodes[2].h, run.nodes[2].aspect, run.nodes[2].layoutSizingV], [120, 100, 2, 'fixed']);
    set('r', 'radius', '8');
    set('r', 'rTR', '3');
    assert.deepEqual([run.nodes[2].radius, run.nodes[2].radii], [8, [8, 3, 8, 8]]);
    set('r', 'radius', '5');
    assert.deepEqual(run.nodes[2].radii, [5, 5, 5, 5]);
    set('f', 'padH', '4');
    set('f', 'maxH', undefined);
    assert.deepEqual([run.nodes[0].padL, run.nodes[0].padR, 'maxH' in run.nodes[0]], [4, 4, false]);
    set('t', 'layoutSizingH', 'hug');
    assert.deepEqual([run.nodes[3].autoW, run.nodes[3].w, run.nodes[3].h], [true, 24, 15]);
    set('t', 'layoutSizingH', 'fixed');
    set('t', 'fontSize', '20');
    assert.equal(run.nodes[3].h, 30);
    set('t', 'w', '90');
    assert.deepEqual([run.nodes[3].w, run.nodes[3].h, run.nodes[3].autoW], [90, 30, false]);
    set('t', 'h', '90');
    set('t', 'layoutSizingV', 'hug');
    assert.equal(run.nodes[3].h, 30);
});

test('fill, stroke paint, effect and corner commands write through the document', () => {
    const run = gestureReplay([layer('a', { radius: 4, vars: { radius: 'v', 'fills.0': 'c' }, fills: [{ type: 'solid', color: '#111111', opacity: 1 }] }),
        layer('s', { strokeFill: { type: 'solid', color: '#222222' } })]);
    const [a, s] = run.nodes;
    run.state.selection = new Set(['a']);
    run.addFill();
    assert.deepEqual([a.fills.length, a.vars['fills.1']], [2, 'c']);
    run.toggleFill(0);
    run.moveFill(0, 1);
    assert.deepEqual([a.fills[1].visible, a.vars['fills.0']], [false, 'c']);
    run.editFill(0, 'hex', 'f00', true, 'fill');
    assert.deepEqual([a.fills[0].color, 'fills.0' in a.vars], ['#f00', false]);
    run.editFill(0, 'type', 'linear', true, 'fill');
    run.editFill(0, 'hex2', '00f', true, 'fill');
    run.editFill(0, 'exposure', 10, true, 'fill');
    assert.deepEqual([a.fills[0].type, a.fills[0].color2, a.fills[0].adjust], ['linear', '#00f', { exposure: 10 }]);
    run.editFill(0, 'exposure', 0, true, 'fill');
    run.editFill(0, 'cropX', .5, true, 'fill');
    assert.deepEqual(['adjust' in a.fills[0], a.fills[0].crop, a.fills[0].mode], [false, { x: .5 }, 'crop']);
    run.removeFill(0);
    assert.equal(a.fills.length, 1);
    run.addEffect('drop');
    run.editEffect(0, 'blur', 9, true);
    run.editEffect(0, 'type', 'bgBlur', true);
    run.toggleEffect(0);
    assert.deepEqual(a.effects, [{ type: 'bgBlur', visible: false, radius: 4 }]);
    run.removeEffect(0);
    assert.deepEqual(a.effects, []);
    run.toggleCorners();
    assert.deepEqual([a.radii, a.vars.rBR, 'radius' in a.vars], [[4, 4, 4, 4], 'v', false]);
    run.toggleStrokeVisibility();
    assert.equal(a.strokeVisible, false);
    run.state.selection = new Set(['s']);
    run.editFill(0, 'opacity', 40, true, 'stroke');
    assert.deepEqual([s.strokeFill.opacity, s.stroke, s.strokeOpacity], [.4, '#222222', .4]);
});

test('a vector anchor and a Bézier handle are dragged, on the first contour and on another', () => {
    const points = () => [{ x: 0, y: 0 }, { x: 100, y: 50, in: { x: 90, y: 50 }, out: { x: 110, y: 50 } }];
    const run = gestureReplay([layer('p', { type: 'path', pathW: 100, pathH: 50, points: points(), contours: [{ points: points(), closed: true }] })]);
    const drag = (contour, key, to) => {
        const n = run.nodes[0];
        run.state.gesture = { kind: 'path-edit', id: 'p', handle: { index: 1, key, contour, matrix: run.identity() }, original: structuredClone(n) };
        run.pointerMove(event(...to));
    };
    drag(0, 'anchor', [120, 60]);
    assert.deepEqual(run.nodes[0].points[1], { x: 120, y: 60, in: { x: 110, y: 60 }, out: { x: 130, y: 60 } });
    drag(1, 'out', [130, 40]);
    assert.deepEqual(run.nodes[0].contours[0].points[1], { x: 100, y: 50, in: { x: 70, y: 60 }, out: { x: 130, y: 40 } });
});
