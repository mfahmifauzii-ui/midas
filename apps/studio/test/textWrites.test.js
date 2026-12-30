// The text, typography and variable-binding commands write layers through the document only (docs/rust-plan.md, 3b): each runs over
// guarded layers, where a direct write throws.
import test from 'node:test';
import assert from 'node:assert/strict';
import { gestureReplay } from './helpers/gestureReplay.js';
import { raw } from './helpers/writeGuard.js';

const text = (id, props = {}) => ({ id, type: 'text', name: id, parentId: null, x: 0, y: 0, w: 100, h: 20, text: 'abcd', fontFamily: 'Inter', fontSize: 10, fontWeight: 400, fontStyle: 'normal', lineHeight: 1.5, letterSpacing: 0, autoW: false, ...props });
const plain = id => ({ id, type: 'rect', name: id, parentId: null, x: 0, y: 0, w: 100, h: 50, fills: [{ type: 'solid', color: '#111111', opacity: 1 }] });
const variables = () => ({
    collections: [{ id: 'c', name: 'C', modes: [{ id: 'm', name: 'M' }] }],
    items: [
        { id: 'color', collectionId: 'c', name: 'color', type: 'color', values: { m: '#ff0000' } },
        { id: 'size', collectionId: 'c', name: 'size', type: 'number', values: { m: 24 } },
        { id: 'style', collectionId: 'c', name: 'style', type: 'typography', values: { m: { fontFamily: 'Roboto', fontSize: 20, fontWeight: 'Bold', lineHeight: 30, letterSpacing: 1 } } }
    ]
});
const run = (nodes, editor) => {
    const replay = gestureReplay(nodes, { variables: variables(), editor });
    replay.select = (...ids) => { replay.state.selection = new Set(ids); };
    return replay;
};

test('the resize mode of a text, with an instance override', () => {
    const r = run([text('t', { autoW: true, sourceId: 's' })]);
    r.select('t');
    r.setTextMode('auto-h');
    const [t] = r.nodes;
    assert.deepEqual([t.autoW, t.layoutSizingH, t.layoutSizingV, t.h, t.overrides], [false, 'fixed', 'hug', 15, { w: 100, h: 15 }]);
    r.setTextMode('fixed');
    assert.equal(t.layoutSizingV, 'fixed');
    r.setTextMode('auto-w');
    assert.deepEqual([t.autoW, t.w, t.h, t.overrides], [true, 24, 15, { w: 24, h: 15 }]);
});

test('a text style attaches, writes its values and detaches', () => {
    const r = run([text('t', { vars: { fontSize: 'size' } })]);
    r.select('t');
    r.typoAttach('style');
    const [t] = r.nodes;
    assert.deepEqual([t.vars, t.varModes], [{ typography: 'style' }, { c: 'm' }]);
    r.applyVariables(r.doc);
    assert.deepEqual([t.fontFamily, t.fontSize, t.fontWeight, t.lineHeight, t.letterSpacing], ['Roboto', 20, 700, 1.5, 1]);
    r.typoDetach();
    assert.deepEqual(['vars' in raw(t), t.fontSize], [false, 20]);
});

test('a font, picked from the list, drops its binding', () => {
    const r = run([text('t', { vars: { fontFamily: 'x' }, sourceId: 's' })]);
    r.select('t');
    r.pickFont('Roboto');
    const [t] = r.nodes;
    assert.deepEqual([t.fontFamily, 'vars' in raw(t), t.overrides], ['Roboto', false, { fontFamily: 'Roboto', fontWeight: 400 }]);
});

test('the canvas text editor and search and replace', () => {
    const editor = { innerText: 'hello\r\nworld\n', classList: { add() {}, remove() {} }, contains: () => false };
    const r = run([text('t', { sourceId: 's' }), text('u', { text: 'aa bb', spans: [{ text: 'aa ' }, { text: 'bb', fontWeight: 700 }] })], editor);
    const [t, u] = r.nodes;
    r.state.editing = 't';
    r.finishText();
    assert.deepEqual([t.text, t.name, t.h, t.overrides], ['hello\nworld', 'hello\nworld', 15, { text: 'hello\nworld', h: 15 }]);
    assert.equal(r.replaceInText(u, /bb/g, 'cc'), true);
    assert.deepEqual([u.text, u.spans.map(s => s.text)], ['aa cc', ['aa ', 'cc']]);
    r.replaceInText(u, / c/g, '');
    assert.deepEqual([u.text, u.spans.map(s => s.text)], ['aac', ['aa', 'c']]);
    r.replaceInText(u, /ac/g, '');
    assert.deepEqual([u.text, 'spans' in raw(u)], ['a', false]);
});

test('a variable is bound, written by the variable pass, and detached', () => {
    const r = run([plain('a'), plain('b')]);
    const [a, b] = r.nodes;
    r.select('a', 'b');
    r.bindVariable('fills.0', 'color');
    r.bindVariable('stroke', 'color');
    r.bindVariable('w', 'size');
    assert.deepEqual([a.strokeWidth, a.layoutSizingH, a.vars], [1, 'fixed', { 'fills.0': 'color', stroke: 'color', w: 'size' }]);
    r.applyVariables(r.doc);
    assert.deepEqual([a.fills[0].color, a.stroke, b.w], ['#ff0000', '#ff0000', 24]);
    r.select('a');
    r.detachVariable('w');
    assert.deepEqual(Object.keys(raw(a).vars), ['fills.0', 'stroke']);
    r.detachVariable('fills.0');
    r.detachVariable('stroke');
    assert.equal('vars' in raw(a), false);
});

test('a binding of a corner, a padding, a font weight and a gradient stop', () => {
    const r = run([{ ...plain('a'), radius: 2, fills: [{ type: 'linear', color: '#000000', color2: '#222222' }], vars: { rTL: 'size', padH: 'size', 'fills.0.stop.1': 'color' } }, text('t', { vars: { fontWeight: 'size', letterSpacing: 'missing' } })]);
    r.applyVariables(r.doc);
    const [a, t] = r.nodes;
    assert.deepEqual([a.radii, a.padL, a.padR, a.fills[0].color2, a.fills[0].stops.length], [[24, 2, 2, 2], 24, 24, '#ff0000', 2]);
    assert.deepEqual([t.fontWeight, t.vars], [100, { fontWeight: 'size' }]);
});
