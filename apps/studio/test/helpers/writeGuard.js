// Finds a write of a layer that does not go through the document (documentWrites.js): the layers are wrapped in a Proxy that throws
// on a set or a delete, and only the document's own `set`, `unset` and `assign` write the object under it. A member whose name starts
// with `_` is a gesture's marker, not document data.
import { documentWrites } from '../../src/engine/documentWrites.js';

const proxies = new WeakMap(), targets = new WeakMap();

export function guard(value) {
    if (!value || typeof value !== 'object' || targets.has(value)) return value;
    let proxy = proxies.get(value);
    if (!proxy) {
        const refuse = (how, key) => {
            throw new Error(`a direct ${how} of "${String(key)}" on ${value.id ?? 'a member of a layer'}: write it through the document`);
        };
        proxy = new Proxy(value, {
            get: (target, key) => guard(target[key]),
            set(target, key, v) {
                if (!String(key).startsWith('_')) refuse('set', key);
                target[key] = v;
                return true;
            },
            defineProperty: (target, key) => refuse('define', key),
            deleteProperty(target, key) {
                if (!String(key).startsWith('_')) refuse('delete', key);
                delete target[key];
                return true;
            }
        });
        proxies.set(value, proxy);
        targets.set(proxy, value);
    }
    return proxy;
}

/** The object under a guard (itself when it has none). */
export const raw = value => targets.get(value) ?? value;

/** A value as it is stored: a copy made from guarded layers (`[...n.fills]`) holds guards, which the store must not keep. */
function stored(value) {
    const object = raw(value);
    if (object && typeof object === 'object')
        for (const key of Object.keys(object)) {
            const member = stored(object[key]);
            if (member !== object[key]) object[key] = member;
        }
    return object;
}

/** The document's writes, for a document whose layers are guarded. */
export const guardedWrites = {
    set: (target, path, value) => documentWrites.set(raw(target), path, stored(value)),
    unset: (target, path) => documentWrites.unset(raw(target), path),
    assign(target, values) {
        for (const key of Object.keys(values)) this.set(target, key, values[key]);
    },
    override(target, values) {
        documentWrites.override.call(this, raw(target), values);
    },
    mutate(target, change) {
        return documentWrites.mutate.call(this, target, change);
    },
    mutateAll(targets, change) {
        return documentWrites.mutateAll.call(this, targets.map(raw), change);
    },
    setDoc(path, value) { documentWrites.set(raw(this.data), path, stored(value)); },
    unsetDoc(path) { documentWrites.unset(raw(this.data), path); },
    addCollection(coll, at) { documentWrites.addCollection.call({ data: raw(this.data), setDoc: (p, v) => documentWrites.set(raw(this.data), p, stored(v)) }, stored(coll), at); },
    removeCollection(coll) { documentWrites.removeCollection.call({ data: raw(this.data) }, raw(coll)); },
    arrangeCollections(colls) { documentWrites.arrangeCollections.call({ data: raw(this.data), setDoc: (p, v) => documentWrites.set(raw(this.data), p, stored(v)) }, colls.map(raw)); },
    addVariable(item, at) { documentWrites.addVariable.call({ data: raw(this.data), setDoc: (p, v) => documentWrites.set(raw(this.data), p, stored(v)) }, stored(item), at); },
    removeVariable(item) { documentWrites.removeVariable.call({ data: raw(this.data) }, raw(item)); },
    arrangeVariables(items) { documentWrites.arrangeVariables.call({ data: raw(this.data), setDoc: (p, v) => documentWrites.set(raw(this.data), p, stored(v)) }, items.map(raw)); },
    addPage(page, at) { documentWrites.addPage.call({ data: raw(this.data) }, raw(page), at); },
    removePage(page) { documentWrites.removePage.call({ data: raw(this.data) }, raw(page)); },
    arrangePages(pages) { documentWrites.arrangePages.call({ data: raw(this.data) }, pages.map(raw)); },
    // A page's list holds the guarded layers, so these look them up by their guards in the list under the page's own.
    reorder(layer, index, page = this.page) { documentWrites.reorder(guard(layer), index, raw(page)); },
    place(layers, at, page = this.page) { documentWrites.place(layers.map(guard), at, raw(page)); },
    arrange(places, layers, page = this.page) { documentWrites.arrange(places, layers.map(guard), raw(page)); },
    append(layer, page = this.page) { documentWrites.append(guard(layer), raw(page)); },
    discard(ids, page = this.page) { documentWrites.discard(ids, raw(page)); },
    transfer(layers, from, to) { documentWrites.transfer.call(this, layers, from, to); }
};
