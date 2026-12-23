import { test } from 'node:test';
import assert from 'node:assert';
import { fromY, toY } from './mirror.mjs';
import { cyclesOf, fork, replay, sync, undoFor, LOCAL } from './ops.mjs';

const node = (id, extra = {}) => ({ id, type: 'frame', parentId: null, fill: '#000000', name: id, ...extra });
const fixture = () => toY({ name: 'f', variables: { items: [{ id: 'v1', value: 1 }, { id: 'v2', value: 1 }] }, pages: [
    { id: 'p1', name: 'One', nodes: [node('X'), node('Y')] },
    { id: 'p2', name: 'Two', nodes: [node('Z')] },
] });
const two = () => { const a = fixture(); return [a, fork(a)]; };
const at = (doc, id) => fromY(doc).pages.flatMap(p => p.nodes).find(n => n.id === id);
const set = (doc, nodeId, prop, value, pageId = 'p1') => replay(doc, [{ pageId, nodeId, prop, value }]);
const variable = (doc, id, value) => {
    const v = fromY(doc).variables;
    replay(doc, [{ pageId: null, prop: 'variables', value: { items: v.items.map(i => (i.id === id ? { ...i, value } : i)) } }]);
};

test('different properties both survive', () => {
    const [a, b] = two();
    set(a, 'X', 'fill', '#ff0000');
    set(b, 'X', 'name', 'renamed');
    sync(a, b);
    for (const d of [a, b]) assert.deepStrictEqual([at(d, 'X').fill, at(d, 'X').name], ['#ff0000', 'renamed']);
});

test('concurrent same property converges', (t) => {
    let later = 0;
    for (let i = 0; i < 50; i++) {
        const [a, b] = two();
        set(a, 'X', 'fill', 'A');
        set(b, 'X', 'fill', 'B');
        sync(a, b);
        assert.strictEqual(at(a, 'X').fill, at(b, 'X').fill);
        if (at(a, 'X').fill === 'B') later++;
    }
    t.diagnostic(`the later write won ${later} of 50`);
});

test('offline replay ends on top', () => {
    for (let i = 0; i < 50; i++) {
        const [a, b] = two();
        const queued = [{ pageId: 'p1', nodeId: 'X', prop: 'fill', value: 'offline' }]; // not in b's Y.Doc while offline
        set(a, 'X', 'fill', 'online');
        sync(a, b);
        replay(b, queued);
        sync(a, b);
        assert.deepStrictEqual([at(a, 'X').fill, at(b, 'X').fill], ['offline', 'offline']);
    }
});

test('delete beats edit', () => {
    const [a, b] = two();
    a.transact(() => a.getMap('pages').get('p1').get('nodes').delete('X'), LOCAL);
    set(b, 'X', 'fill', '#ff0000');
    sync(a, b);
    for (const d of [a, b]) assert.strictEqual(at(d, 'X'), undefined);
});

test('cycle is detected', () => {
    const [a, b] = two();
    set(a, 'X', 'parentId', 'Y');
    set(b, 'Y', 'parentId', 'X');
    sync(a, b);
    for (const d of [a, b]) assert.deepStrictEqual(cyclesOf(fromY(d)).sort(), ['X', 'Y']);
});

test('undo reverts only my change', () => {
    const [a, b] = two(), undo = undoFor(a);
    set(a, 'X', 'fill', '#ff0000');
    set(b, 'X', 'name', 'renamed');
    sync(a, b);
    undo.undo();
    assert.deepStrictEqual([at(a, 'X').fill, at(a, 'X').name], ['#000000', 'renamed']);
});

test('undo after someone overwrote the same property keeps their value', () => {
    const [a, b] = two(), undo = undoFor(a);
    set(a, 'X', 'fill', 'mine');
    sync(a, b);
    set(b, 'X', 'fill', 'theirs');
    sync(a, b);
    undo.undo();
    assert.strictEqual(at(a, 'X').fill, 'theirs');
});

test('one undo step across a page and variables', () => {
    const a = fixture(), undo = undoFor(a);
    a.transact(() => { set(a, 'Z', 'fill', '#ff0000', 'p2'); variable(a, 'v1', 2); }, LOCAL);
    undo.undo();
    assert.deepStrictEqual([at(a, 'Z').fill, fromY(a).variables.items[0].value], ['#000000', 1]);
});

test('LIMIT: variables stored as one value, so two different edits do not both survive', () => {
    const [a, b] = two();
    variable(a, 'v1', 2);
    variable(b, 'v2', 3);
    sync(a, b);
    assert.strictEqual(fromY(a).variables.items.filter(i => i.value !== 1).length, 1);
});

test('LIMIT: deleting a frame while someone adds a child to it leaves an orphan', () => {
    const [a, b] = two();
    a.transact(() => a.getMap('pages').get('p1').get('nodes').delete('X'), LOCAL);
    b.transact(() => { const m = b.getMap('pages').get('p1').get('nodes'); m.set('C', m.get('Y').clone()); m.get('C').set('id', 'C'); m.get('C').set('parentId', 'X'); }, LOCAL);
    sync(a, b);
    assert.deepStrictEqual([at(a, 'X'), at(a, 'C')?.parentId], [undefined, 'X']);
});
