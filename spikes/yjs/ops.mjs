// Spike only: a second client, syncing, replaying a change list, per-user undo and cycle detection.
import * as Y from 'yjs';

export const LOCAL = 'local';

export function fork(doc) {
    const copy = new Y.Doc();
    Y.applyUpdate(copy, Y.encodeStateAsUpdate(doc));
    return copy;
}

export function sync(a, b) {
    Y.applyUpdate(b, Y.encodeStateAsUpdate(a, Y.encodeStateVector(b)));
    Y.applyUpdate(a, Y.encodeStateAsUpdate(b, Y.encodeStateVector(a)));
}

/** `pageId: null` writes a top-level key of the document (variables, tokens). */
export function replay(doc, changes) {
    doc.transact(() => {
        for (const { pageId, nodeId, prop, value } of changes) {
            const target = pageId === null ? doc.getMap('meta') : doc.getMap('pages').get(pageId)?.get('nodes').get(nodeId);
            target?.set(prop, value); // a layer deleted meanwhile stays deleted
        }
    }, LOCAL);
}

export const undoFor = doc => new Y.UndoManager([doc.getMap('meta'), doc.getMap('pages')], { trackedOrigins: new Set([LOCAL]), captureTimeout: 0 });

export function cyclesOf(data) {
    const parent = new Map(data.pages.flatMap(p => p.nodes).map(n => [n.id, n.parentId]));
    return [...parent.keys()].filter(id => {
        const seen = new Set();
        for (let p = parent.get(id); p && !seen.has(p); p = parent.get(p)) {
            if (p === id) return true;
            seen.add(p);
        }
        return false;
    });
}
