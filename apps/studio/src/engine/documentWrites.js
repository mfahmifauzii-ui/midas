// The writes of a document's layers, in the command vocabulary of the Rust core (midas-core `edit`: set, remove). The areas moved
// to it (docs/rust-plan.md, 3b) change a layer through these only, so the core can take them over. Today they write the plain
// object, as the code they replaced did. A write does not record the change: `doc.touch` does. A member whose name starts with `_`
// is a marker of the running gesture, not document data, and is written directly.

/** The object a path's last step is in, and that step. */
const holderOf = (target, path) => {
    if (!Array.isArray(path)) return [target, path];
    return [path.slice(0, -1).reduce((at, key) => at[key], target), path[path.length - 1]];
};

export const documentWrites = {
    /** @param {any} target a layer @param {string | (string | number)[]} path */
    set(target, path, value) {
        const [holder, key] = holderOf(target, path);
        holder[key] = value;
    },
    /** @param {any} target a layer @param {string | (string | number)[]} path */
    unset(target, path) {
        const [holder, key] = holderOf(target, path);
        // As the core's `remove`: an element leaves its array, a member its object.
        if (Array.isArray(holder)) holder.splice(Number(key), 1);
        else delete holder[key];
    },
    /** A `set` of each member, in the order given. */
    assign(target, values) {
        for (const key of Object.keys(values)) this.set(target, key, values[key]);
    },
    /** The values a layer of an instance keeps over its main component's: a `set` of each under `overrides`. */
    override(target, values) {
        if (!target.overrides) this.set(target, 'overrides', {});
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
            for (const key of Object.keys(target)) if (!(key in draft)) this.unset(target, key);
            for (const key of Object.keys(draft)) if (!(key in target) || draft[key] !== target[key]) this.set(target, key, draft[key]);
        }
        return result;
    },
    // The page list (the core's `insert`, `delete`, `reorder` of the pages). A page's own members are written by `set`.
    addPage(page, at = this.data.pages.length) {
        this.data.pages.splice(at, 0, page);
    },
    removePage(page) {
        const at = this.data.pages.indexOf(page);
        if (at >= 0) this.data.pages.splice(at, 1);
    },
    /** The same pages in another order. */
    arrangePages(pages) {
        this.data.pages.splice(0, this.data.pages.length, ...pages);
    },
    // The layer order and the layers of a page (the core's `reorder`, `insert`, `delete`, `move`). None of these rebuilds the
    // document's indexes: the caller does (`refresh`), as it did when it wrote the list itself. `add` and `remove` are the
    // document's own.
    /** Moves a layer to a place in its page's layer order. */
    reorder(layer, index, page = this.page) {
        const from = page.nodes.indexOf(layer);
        if (from < 0) return;
        page.nodes.splice(from, 1);
        page.nodes.splice(index, 0, layer);
    },
    /** Several layers of a page, together and in this order, at `at` among the others (a `reorder` of each). */
    place(layers, at, page = this.page) {
        const moving = new Set(layers), rest = page.nodes.filter(n => !moving.has(n));
        page.nodes.splice(0, page.nodes.length, ...rest.slice(0, at), ...layers, ...rest.slice(at));
    },
    /** The layers that change places among themselves: `layers[i]` goes to `places[i]` (a `reorder` of each). */
    arrange(places, layers, page = this.page) {
        places.forEach((at, i) => { page.nodes[at] = layers[i]; });
    },
    /** A layer at the end of a page's list, without the indexes `add` keeps. */
    append(layer, page = this.page) {
        page.nodes.push(layer);
    },
    /** Takes exactly these layers (a set of ids, a whole subtree) off a page, without what `remove` does for an edit. */
    discard(ids, page = this.page) {
        page.nodes = page.nodes.filter(n => !ids.has(n.id));
    },
    /** Layers of a page to the end of another, in order (a `move` of each). */
    transfer(layers, from, to) {
        this.discard(new Set(layers.map(n => n.id)), from);
        for (const n of layers) this.append(n, to);
    }
};
