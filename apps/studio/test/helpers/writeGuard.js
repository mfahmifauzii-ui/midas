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
        return documentWrites.mutate.call(this, raw(target), change);
    }
};
