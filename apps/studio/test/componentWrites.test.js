// The variant, component property, detach and reset-override commands write layers through the document only (docs/rust-plan.md, 3b):
// each runs over a guarded page, where a direct write of a layer, of its variant map or of a property definition throws.
import test from 'node:test';
import assert from 'node:assert/strict';
import { gestureReplay } from './helpers/gestureReplay.js';
import { raw } from './helpers/writeGuard.js';

const layer = (id, props = {}) => ({ id, type: 'rect', name: id, parentId: null, x: 0, y: 0, w: 100, h: 50, rotation: 0, ...props });
const frame = (id, props = {}) => layer(id, { type: 'frame', ...props });
const scene = (nodes, selected = []) => {
    const run = gestureReplay(nodes);
    run.state.selection = new Set(selected);
    run.at = id => raw(run.doc.get(id));
    return run;
};
const set = () => [frame('set', { componentSet: true }), frame('a', { parentId: 'set', component: true, variant: { Kind: 'One' } }), frame('b', { parentId: 'set', component: true, variant: { Kind: 'Two' } })];

test('variant properties are added, valued, renamed, reordered and removed', () => {
    const run = scene(set());
    run.addVariantProp(run.doc.get('a'));
    assert.deepEqual(run.at('a').variant, { Kind: 'One', 'Property 2': 'Default' });
    run.setVariantValue(run.doc.get('a'), 'Kind', 'Three');
    assert.equal(run.at('a').variant.Kind, 'Three');
    run.renameVariantProp(run.doc.get('a'), 'Property 2', 'Size');
    assert.deepEqual(Object.keys(run.at('b').variant), ['Kind', 'Size']);
    run.moveVariantValue(run.doc.get('set'), 'Kind', 0, 1);
    assert.deepEqual(run.at('set').valueOrder.Kind, ['Two', 'Three']);
    run.removeVariantProp(run.doc.get('a'), 'Size');
    assert.deepEqual(run.at('a').variant, { Kind: 'Three' });
    assert.match(run.at('a').name, /Three/);
});

test('a property default reaches its bound layers, and deleting it takes its values along', () => {
    const run = scene([frame('c', { component: true, cprops: [{ id: 'p', name: 'Label', type: 'text', def: 'x' }, { id: 'q', name: 'Show', type: 'boolean', def: true }] }),
        layer('t', { type: 'text', parentId: 'c', propBind: { text: 'p', visible: 'q' }, text: 'x', autoW: false, fontSize: 10, lineHeight: 1.5 }),
        frame('i', { isInstance: true, sourceId: 'c', propValues: { p: 'mine' } })]);
    run.setPropDefault(run.doc.get('c'), 'p', 'hello');
    assert.deepEqual([run.at('t').text, run.at('c').cprops[0].def, run.at('t').h], ['hello', 'hello', 15]);
    run.setPropDefault(run.doc.get('c'), 'q', false);
    assert.equal(run.at('t').visible, false);
    run.removeComponentProp(run.doc.get('c'), 'p');
    assert.deepEqual([run.at('c').cprops.map(p => p.id), 'text' in run.at('t').propBind, run.at('i').propValues], [['q'], false, {}]);
});

test('an instance is detached, and overrides are reset', () => {
    const run = scene([frame('c', { component: true }), frame('i', { isInstance: true, sourceId: 'c', overrides: { x: 1 }, behavior: { version: 1 } }), layer('k', { parentId: 'i', sourceId: 'z', overrides: { y: 1 } })], ['i']);
    run.resetSelectedOverrides();
    assert.deepEqual([run.at('i').overrides, run.at('k').overrides], [{}, {}]);
    run.detachNodeTree(run.doc.page, 'i');
    assert.deepEqual([run.at('i').component, 'sourceId' in run.at('i'), 'behavior' in run.at('i'), 'sourceId' in run.at('k'), 'overrides' in run.at('k')], [false, false, false, false, false]);
});
