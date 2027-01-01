// Stage 1b: documentWrites backed by a real WASM DocumentHandle + documentMirror.
import test from 'node:test';
import assert from 'node:assert/strict';
import { openDocument, documentMirror } from '@midas/builder-core';
import { documentWrites } from '../src/engine/documentWrites.js';

function makeDoc(data) {
    const d = {
        data,
        _laying: false,
        _unrecorded: false,
        _handle: openDocument(JSON.stringify(data)),
        _mirror: documentMirror(data),
        _map: new Map((data.pages[0]?.nodes ?? []).map(n => [n.id, n])),
        get page() { return this.data.pages.find(p => p.id === this.data.pageId) || this.data.pages[0]; },
        ...documentWrites,
    };
    return d;
}

test('DocumentHandle-backed writes record transactions, undo/redo labels & counts, and save matches mirror', () => {
    const doc = makeDoc({
        format: 'midas', version: 1, name: 'Untitled', pageId: 'p1',
        pages: [{ id: 'p1', name: 'Page 1', nodes: [{ id: 'a', x: 1, y: 2, w: 10, h: 10 }] }],
        variables: { collections: [], items: [] },
    });
    const node = doc.page.nodes[0];

    doc._handle.begin('Move A');
    doc.set(node, 'x', 25);
    doc.set(node, 'y', 50);
    assert.equal(doc._handle.pendingLabel(), 'Move A');
    assert.equal(doc._handle.commit(), true);
    assert.equal(doc._handle.undoCount(), 1);
    assert.equal(doc._handle.undoLabel(), 'Move A');
    assert.equal(doc._handle.save(), JSON.stringify(doc.data));

    // Unrecorded derived write (layout) does not create an undo step.
    doc._laying = true;
    doc.set(node, 'w', 99);
    doc._laying = false;
    assert.equal(doc._handle.undoCount(), 1);
    assert.equal(node.w, 99);

    // Undo restores x,y and preserves unrecorded w=99.
    const undoDiff = doc._handle.undo();
    doc._mirror.apply(undoDiff);
    assert.deepEqual([node.x, node.y, node.w], [1, 2, 99]);
    assert.equal(doc._handle.redoCount(), 1);
    assert.equal(doc._handle.redoLabel(), 'Move A');

    // Redo reapplies x,y.
    const redoDiff = doc._handle.redo();
    doc._mirror.apply(redoDiff);
    assert.deepEqual([node.x, node.y, node.w], [25, 50, 99]);

    // Setting undefined emits remove.
    doc.set(node, 'extra', 'yes');
    assert.equal(node.extra, 'yes');
    doc.set(node, 'extra', undefined);
    assert.equal('extra' in node, false);

    // Library pages stay out of the core and save().
    const libPage = { id: 'lib-p', name: 'Lib', library: { id: 'l1' }, nodes: [{ id: 'ln', x: 0 }] };
    doc.addPage(libPage);
    assert.equal(doc.data.pages.length, 2);
    assert.equal(JSON.parse(doc._handle.save()).pages.length, 1);

    // Lazy page insert unrecorded survives undo.
    doc.addPage({ id: 'p2', name: 'Page 2', nodes: [] });
    const stub = doc.data.pages.find(p => p.id === 'p2');
    doc._unrecorded = true;
    doc.append({ id: 'late', x: 7 }, stub);
    doc._unrecorded = false;
    assert.equal(stub.nodes.length, 1);
    const saved = JSON.parse(doc._handle.save());
    assert.equal(saved.pages.find(p => p.id === 'p2').nodes[0].id, 'late');

    doc._handle.free();
});

test('Stage 1c-1e: binary wire, incremental commitScope/syncDirty/layoutDirty, and <20ms edit on 4000-layer doc', () => {
    const nodes = [
        { id: 'm1', type: 'frame', component: true, layout: 'horizontal', padding: 8, gap: 10, layoutSizingH: 'hug', layoutSizingV: 'hug', x: 0, y: 0, w: 10, h: 10, radius: 6 },
        { id: 'mc1', type: 'rect', parentId: 'm1', x: 0, y: 0, w: 30, h: 20, visible: true },
        { id: 'mc2', type: 'rect', parentId: 'm1', x: 0, y: 0, w: 50, h: 24, visible: true },
        { id: 'i1', type: 'frame', isInstance: true, sourceId: 'm1', x: 0, y: 100, w: 10, h: 10, radius: 2 },
        { id: 'plain', type: 'rect', x: 500, y: 500, w: 40, h: 40, visible: true },
    ];
    for (let i = 0; i < 3995; i++) {
        nodes.push({ id: `n${i}`, type: 'rect', x: i % 100, y: Math.floor(i / 100), w: 20, h: 20, visible: true });
    }
    const doc = makeDoc({
        format: 'midas', version: 1, name: 'Bench', pageId: 'p1',
        pages: [{ id: 'p1', name: 'Page 1', nodes }],
        variables: { collections: [], items: [] },
    });

    // Plain edit: commitScope reports affectsComponents === false.
    const plainNode = doc._map.get('plain');
    doc.set(plainNode, 'x', 512);
    assert.equal(doc._handle.commitScope().affectsComponents, false);
    doc._handle.clearDirty();

    // Master edit: syncDirty updates only i1, layoutDirty updates m1/mc1/mc2, total < 20ms.
    const t0 = performance.now();
    const mc1 = doc._map.get('mc1');
    doc.set(mc1, 'w', 40);
    const scope = doc._handle.commitScope();
    assert.equal(scope.affectsComponents, true);
    assert.deepEqual(scope.dirtyRoots, ['m1']);
    assert.deepEqual(scope.dirtyInstances, ['i1']);

    const syncDiff = doc._handle.syncDirty();
    doc._mirror.apply(syncDiff);
    assert.equal(doc.page.nodes.find(n => n.id === 'i1').radius, 6);

    const layoutDiff = doc._handle.layoutDirty();
    doc._mirror.apply(layoutDiff);
    const dt = performance.now() - t0;

    const m1 = doc.page.nodes.find(n => n.id === 'm1');
    assert.equal(m1.w, 8 + 40 + 10 + 50 + 8);
    assert.equal(m1.h, 8 + 24 + 8);
    assert.ok(dt < 20, `incremental edit+sync+layout took ${dt.toFixed(2)} ms (expected < 20 ms)`);

    doc._handle.free();
});
