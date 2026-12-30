// The stroke, gradient, picture and selection-colour edits write layers through the document only (docs/rust-plan.md, 3b): each runs
// over a guarded page, where a direct write of a layer, of a paint object or of a stop list throws.
import test from 'node:test';
import assert from 'node:assert/strict';
import { gestureReplay } from './helpers/gestureReplay.js';
import { raw } from './helpers/writeGuard.js';

const layer = (id, props = {}) => ({ id, type: 'rect', name: id, parentId: null, x: 0, y: 0, w: 100, h: 50, rotation: 0, ...props });
const gradient = () => ({ type: 'linear', color: '#000000', color2: '#ffffff', angle: 90, opacity: 1, visible: true });
const scene = (nodes, selected = [nodes[0].id], fp) => {
    const run = gestureReplay(nodes, fp ? { fp } : {});
    run.state.selection = new Set(selected);
    run.at = id => raw(run.doc.get(id));
    return run;
};
const stops = f => f.stops.map(s => [s.pos, s.color]);

test('a stroke switched on, then off, takes its stroke settings with it', () => {
    const run = scene([layer('a')]);
    run.toggleStroke();
    assert.deepEqual([run.at('a').strokeWidth, run.at('a').stroke, run.at('a').strokeAlign, run.at('a').strokeJoin, run.at('a').strokeCap], [1, '#000000', 'inside', 'miter', 'butt']);
    run.ensureStrokeFill(run.doc.get('a'));
    assert.equal(run.at('a').strokeFill.color, '#000000');
    run.toggleStroke();
    assert.deepEqual([run.at('a').strokeWidth, 'strokeAlign' in run.at('a'), 'strokeFill' in run.at('a'), run.at('a').stroke], [0, false, false, '#000000']);
});

test('gradient stops added, moved past another, removed, and the gradient turned', () => {
    const run = scene([layer('a', { fills: [gradient()], vars: { 'fills.0.stop1': 'v' } })]);
    run.pkAddStop(0.25);
    assert.equal(run.at('a').fills[0].stops.length, 3);
    const to = run.moveGradientStop(run.doc.get('a'), run.pickerFillOf(run.doc.get('a')), 1, 1, 0);
    assert.deepEqual([to, run.at('a').fills[0].stops.map(s => s.pos)], [2, [0, 1, 1]]);
    run.pkRemoveStop(1);
    assert.equal(run.at('a').fills[0].stops.length, 2);
    run.pkRotateGradient();
    assert.equal(run.at('a').fills[0].angle, 180);
});

test('the same edits on a stroke paint', () => {
    const run = scene([layer('a', { strokeWidth: 2, stroke: '#ff0000', strokeFill: gradient() })], ['a'], { open: true, i: 0, sel: 0, target: 'stroke' });
    run.pkAddStop(0.5);
    run.pkRotateGradient();
    assert.deepEqual([stops(run.at('a').strokeFill).length, run.at('a').strokeFill.angle], [3, 180]);
});

test('a paint property and a picture chosen for a fill', () => {
    const run = scene([layer('a', { fills: [{ type: 'solid', color: '#8fbcf0', visible: true }] })]);
    run.setProperty('fillType', 'linear');
    run.setProperty('gradientAngle', 45);
    run.setProperty('fill2', '#112233');
    assert.deepEqual([run.at('a').fills[0].type, run.at('a').fills[0].angle, run.at('a').fills[0].color2], ['linear', 45, '#112233']);
    run.chooseFillImage([run.doc.get('a')], 0, 'img');
    assert.deepEqual([run.at('a').fills[0].type, run.at('a').fills[0].image, run.at('a').fills[0].mode], ['image', 'img', 'fill']);
    run.chooseFillImage([run.doc.get('a')], 1, 'other');
    assert.deepEqual(run.at('a').fills.map(f => f.image), ['other', 'img']);
});

test('selection colors set, bound and detached', () => {
    const run = scene([layer('a', { fills: [{ type: 'solid', color: '#8fbcf0', visible: true }], stroke: '#000000', strokeWidth: 1 })]);
    const group = { usages: [{ id: 'a', kind: 'fill', i: 0 }, { id: 'a', kind: 'stroke' }] };
    run.scSetColor(group, '#123456', 0.5);
    assert.deepEqual([run.at('a').fills[0].color, run.at('a').fills[0].opacity, run.at('a').stroke, run.at('a').strokeOpacity], ['#123456', 0.5, '#123456', 0.5]);
    run.scBind(group, 'v');
    assert.deepEqual(run.at('a').vars, { 'fills.0': 'v', stroke: 'v' });
    run.scDetach(group);
    assert.equal('vars' in run.at('a'), false);
});
