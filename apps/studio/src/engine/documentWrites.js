// The writes of a document's layers, pages, variables and metadata, in the command vocabulary of the Rust core (midas-core `edit`).
// When the document owns a `DocumentHandle` (`_handle` + `_mirror`), writes are sent as commands and the returned diff updates the
// mirror in place; derived passes (`_laying` / `_unrecorded`) use `applyUnrecorded`. Mock/guarded test documents without `_handle`
// write the plain object directly. A member whose name starts with `_` is a gesture marker, never document data.

/** The object a path's last step is in, and that step. */
const holderOf = (target, path) => {
    if (!Array.isArray(path)) return [target, path];
    return [path.slice(0, -1).reduce((at, key) => at[key], target), path[path.length - 1]];
};
const pathOf = path => Array.isArray(path) ? path : [path];
const targetOf = (doc, target) => {
    if (!target || typeof target !== 'object' || !doc._handle) return null;
    if (target === doc.data) return ['doc'];
    if (target.id && doc._map?.get(target.id) === target && !doc.page?.library) return ['node', target.id];
    if (doc.data?.pages?.includes(target) && !target.library) return ['page', target.id];
    if (doc.data?.variables?.items?.includes(target)) return ['variable', target.id];
    if (doc.data?.variables?.collections?.includes(target)) return ['collection', target.id];
    return null;
};
const emit = (doc, cmds) => {
    if (!cmds.length) return;
    const diff = (doc._laying || doc._unrecorded) ? doc._handle.applyUnrecorded(cmds) : doc._handle.apply(cmds);
    doc._mirror.apply(diff);
};

export const documentWrites = {
    /** @param {any} target a layer, page, variable, collection or doc.data @param {string | (string | number)[]} path */
    set(target, path, value) {
        const on = targetOf(this, target);
        if (on) {
            const p = pathOf(path);
            if (value === undefined) emit(this, [{ op: 'remove', on, path: p }]);
            else emit(this, [{ op: 'set', on, path: p, value }]);
            return;
        }
        const [holder, key] = holderOf(target, path);
        holder[key] = value;
    },
    /** @param {any} target a layer, page, variable, collection or doc.data @param {string | (string | number)[]} path */
    unset(target, path) {
        const on = targetOf(this, target);
        if (on) {
            emit(this, [{ op: 'remove', on, path: pathOf(path) }]);
            return;
        }
        const [holder, key] = holderOf(target, path);
        // As the core's `remove`: an element leaves its array, a member its object.
        if (Array.isArray(holder)) holder.splice(Number(key), 1);
        else delete holder[key];
    },
    /** A `set` of each member, in the order given. */
    assign(target, values) {
        const on = targetOf(this, target);
        if (on) {
            const cmds = Object.keys(values).map(key => values[key] === undefined ? { op: 'remove', on, path: [key] } : { op: 'set', on, path: [key], value: values[key] });
            emit(this, cmds);
            return;
        }
        for (const key of Object.keys(values)) this.set(target, key, values[key]);
    },
    /** The values a layer of an instance keeps over its main component's: a `set` of each under `overrides`. */
    override(target, values) {
        if (!target.overrides) this.set(target, 'overrides', {});
        const on = targetOf(this, target);
        if (on) {
            emit(this, Object.keys(values).map(key => values[key] === undefined ? { op: 'remove', on, path: ['overrides', key] } : { op: 'set', on, path: ['overrides', key], value: values[key] }));
            return;
        }
        for (const key of Object.keys(values)) this.set(target, ['overrides', key], values[key]);
    },
    /**
     * Runs a builder-core function that changes a layer's own members (never one nested in them) on a copy, and writes what
     * it changed. Gives back what the function returned.
     */
    mutate(target, change) {
        return this.mutateAll([target], ([draft]) => change(draft));
    },
    /** `mutate` over several layers: a layer listed twice has one copy. */
    mutateAll(targets, change) {
        const drafts = new Map(targets.map(target => [target, { ...target }]));
        const result = change(targets.map(target => drafts.get(target)));
        for (const [target, draft] of drafts) {
            const on = targetOf(this, target);
            if (on) {
                const cmds = [];
                for (const key of Object.keys(target)) if (!(key in draft)) cmds.push({ op: 'remove', on, path: [key] });
                for (const key of Object.keys(draft)) if (!(key in target) || draft[key] !== target[key]) {
                    cmds.push(draft[key] === undefined ? { op: 'remove', on, path: [key] } : { op: 'set', on, path: [key], value: draft[key] });
                }
                emit(this, cmds);
            } else {
                for (const key of Object.keys(target)) if (!(key in draft)) this.unset(target, key);
                for (const key of Object.keys(draft)) if (!(key in target) || draft[key] !== target[key]) this.set(target, key, draft[key]);
            }
        }
        return result;
    },
    // The document's own members (the core's `set`/`remove` on `doc`).
    setDoc(path, value) {
        this.set(this.data, path, value);
    },
    unsetDoc(path) {
        this.unset(this.data, path);
    },
    // The variable collections and variables (the core's `insert`, `delete`, `reorder` of `collections`/`variables`).
    addCollection(coll, at) {
        if (!this.data.variables) this.setDoc('variables', { collections: [], items: [] });
        const list = this.data.variables.collections;
        const index = at ?? list.length;
        if (this._handle && !coll.libId) emit(this, [{ op: 'insert', list: ['collections'], index, value: coll }]);
        else list.splice(index, 0, coll);
    },
    removeCollection(coll) {
        const list = this.data.variables?.collections;
        const at = list ? list.indexOf(coll) : -1;
        if (at < 0) return;
        if (this._handle && !coll.libId) emit(this, [{ op: 'delete', list: ['collections'], id: coll.id }]);
        else list.splice(at, 1);
    },
    arrangeCollections(colls) {
        if (!this.data.variables) this.setDoc('variables', { collections: [], items: [] });
        if (this._handle && !colls.some(c => c.libId)) emit(this, colls.map((c, index) => ({ op: 'reorder', list: ['collections'], id: c.id, index })));
        else {
            const list = this.data.variables.collections;
            list.splice(0, list.length, ...colls);
        }
    },
    addVariable(item, at) {
        if (!this.data.variables) this.setDoc('variables', { collections: [], items: [] });
        const list = this.data.variables.items;
        const index = at ?? list.length;
        if (this._handle && !item.libId) emit(this, [{ op: 'insert', list: ['variables'], index, value: item }]);
        else list.splice(index, 0, item);
    },
    removeVariable(item) {
        const list = this.data.variables?.items;
        const at = list ? list.indexOf(item) : -1;
        if (at < 0) return;
        if (this._handle && !item.libId) emit(this, [{ op: 'delete', list: ['variables'], id: item.id }]);
        else list.splice(at, 1);
    },
    arrangeVariables(items) {
        if (!this.data.variables) this.setDoc('variables', { collections: [], items: [] });
        if (this._handle && !items.some(i => i.libId)) emit(this, items.map((i, index) => ({ op: 'reorder', list: ['variables'], id: i.id, index })));
        else {
            const list = this.data.variables.items;
            list.splice(0, list.length, ...items);
        }
    },
    // The page list (the core's `insert`, `delete`, `reorder` of the pages). A page's own members are written by `set`.
    addPage(page, at = this.data.pages.length) {
        if (this._handle && !page.library) {
            const index = this.data.pages.slice(0, at).filter(p => !p.library).length;
            emit(this, [{ op: 'insert', list: ['pages'], index, value: page }]);
        }
        else this.data.pages.splice(at, 0, page);
    },
    removePage(page) {
        const at = this.data.pages.indexOf(page);
        if (at < 0) return;
        if (this._handle && !page.library) emit(this, [{ op: 'delete', list: ['pages'], id: page.id }]);
        else this.data.pages.splice(at, 1);
    },
    /** The same pages in another order. */
    arrangePages(pages) {
        if (this._handle && !pages.some(p => p.library)) emit(this, pages.map((p, index) => ({ op: 'reorder', list: ['pages'], id: p.id, index })));
        else this.data.pages.splice(0, this.data.pages.length, ...pages);
    },
    // The layer order and the layers of a page (the core's `reorder`, `insert`, `delete`, `move`). None of these rebuilds the
    // document's indexes: the caller does (`refresh`), as it did when it wrote the list itself. `add` and `remove` are the
    // document's own.
    /** Moves a layer to a place in its page's layer order. */
    reorder(layer, index, page = this.page) {
        const from = page.nodes.indexOf(layer);
        if (from < 0) return;
        if (this._handle && !page.library) emit(this, [{ op: 'reorder', list: ['nodes', page.id], id: layer.id, index }]);
        else {
            page.nodes.splice(from, 1);
            page.nodes.splice(index, 0, layer);
        }
    },
    /** Several layers of a page, together and in this order, at `at` among the others (a `reorder` of each). */
    place(layers, at, page = this.page) {
        if (this._handle && !page.library) {
            emit(this, layers.map((layer, i) => ({ op: 'reorder', list: ['nodes', page.id], id: layer.id, index: at + i })));
            return;
        }
        const moving = new Set(layers), rest = page.nodes.filter(n => !moving.has(n));
        page.nodes.splice(0, page.nodes.length, ...rest.slice(0, at), ...layers, ...rest.slice(at));
    },
    /** The layers that change places among themselves: `layers[i]` goes to `places[i]` (a `reorder` of each). */
    arrange(places, layers, page = this.page) {
        if (this._handle && !page.library) {
            emit(this, layers.map((layer, i) => ({ op: 'reorder', list: ['nodes', page.id], id: layer.id, index: places[i] })));
            return;
        }
        places.forEach((at, i) => { page.nodes[at] = layers[i]; });
    },
    /** A layer at the end of a page's list, without the indexes `add` keeps. */
    append(layer, page = this.page) {
        if (this._handle && !page.library) emit(this, [{ op: 'insert', list: ['nodes', page.id], index: page.nodes.length, value: layer }]);
        else page.nodes.push(layer);
    },
    /** Takes these layers off a page (a `delete` of each subtree root; the core removes descendants with it). */
    discard(ids, page = this.page) {
        if (this._handle && !page.library) {
            const cmds = [];
            for (const n of page.nodes) if (ids.has(n.id) && !ids.has(n.parentId)) cmds.push({ op: 'delete', list: ['nodes', page.id], id: n.id });
            emit(this, cmds);
            return;
        }
        page.nodes = page.nodes.filter(n => !ids.has(n.id));
    },
    /** Layers of a page to the end of another (a `move` of each subtree root; the core moves descendants with it). */
    transfer(layers, from, to) {
        if (this._handle && !from.library && !to.library) {
            const ids = new Set(layers.map(n => n.id));
            const roots = layers.filter(n => !ids.has(n.parentId));
            emit(this, roots.map(n => ({ op: 'move', id: n.id, parent: n.parentId ?? null, page: to.id })));
            return;
        }
        this.discard(new Set(layers.map(n => n.id)), from);
        for (const n of layers) this.append(n, to);
    }
};
