// The options of a Cascader as data (antd's options tree: { value, label, disabled, children }), for its React export: the columns a path opens, the leaf paths a search finds,
// and the checks of a multiple Cascader (a node is checked while all its leaves are, mixed while some are; the value lists what antd's showCheckedStrategy says).
// One factory, so the export embeds it whole (export-sources.js) and the studio's minifier cannot rename what it reads.

export function cascadeRuntime() {
    /** The key of a path, for sets of paths. */
    const keyOf = path => path.join('\u0001');
    const kidsOf = node => (Array.isArray(node?.children) ? node.children : []);
    /** The node a path of values leads to, or undefined. */
    function nodeAt(options, path) {
        let list = options ?? [], node;
        for (const value of path) { node = list.find(o => o.value === value); if (!node) return undefined; list = kidsOf(node); }
        return node;
    }
    /**
     * The columns a path opens: the first level, then the children of each node of the path that has some.
     * @param {any[]} options
     * @param {string[]} path the open path
     * @returns {any[][]}
     */
    function columns(options, path) {
        const out = [options ?? []];
        for (let d = 0; d < path.length; d++) {
            const kids = kidsOf(out[d].find(o => o.value === path[d]));
            if (!kids.length) break;
            out.push(kids);
        }
        return out;
    }
    /** Every leaf path under a node at `path` (the node's own path when it is a leaf). */
    function leavesOf(node, path) {
        const kids = kidsOf(node);
        return kids.length ? kids.flatMap(k => leavesOf(k, [...path, k.value])) : [path];
    }
    /** The text a label is found by. */
    const textOf = label => (typeof label === 'string' || typeof label === 'number' ? String(label) : '');
    /**
     * The leaf paths whose labels, joined by " / ", hold the query (case ignored), each with those labels.
     * @param {any[]} options
     * @param {string} query
     * @returns {{ path: string[], labels: string[], disabled: boolean }[]}
     */
    function search(options, query) {
        const typed = String(query ?? '').trim().toLowerCase(), out = [];
        const walk = (list, path, labels, disabled) => {
            for (const o of list) {
                const p = [...path, o.value], l = [...labels, textOf(o.label)], d = disabled || o.disabled === true;
                if (kidsOf(o).length) walk(kidsOf(o), p, l, d);
                else if (l.join(' / ').toLowerCase().includes(typed)) out.push({ path: p, labels: l, disabled: d });
            }
        };
        if (typed) walk(options ?? [], [], [], false);
        return out;
    }
    /** The leaves a value checks: each path of it, a parent standing for every leaf under it. */
    function leafSet(options, value) {
        const set = new Set();
        for (const path of value ?? []) { const node = nodeAt(options, path); if (node) for (const leaf of leavesOf(node, path)) set.add(keyOf(leaf)); }
        return set;
    }
    /** Whether the node at a path is checked, mixed or clear, from its leaves. */
    function stateOf(options, path, set) {
        const leaves = leavesOf(nodeAt(options, path), path), on = leaves.filter(l => set.has(keyOf(l))).length;
        return on === 0 ? 'off' : on === leaves.length ? 'on' : 'mixed';
    }
    /** A click on the checkbox of the node at a path: all its leaves on, or all off while it is checked. */
    function toggle(options, path, set) {
        const next = new Set(set), leaves = leavesOf(nodeAt(options, path), path);
        const on = stateOf(options, path, set) !== 'on';
        for (const leaf of leaves) if (on) next.add(keyOf(leaf)); else next.delete(keyOf(leaf));
        return next;
    }
    /**
     * What a set of checked leaves says as a value: a fully checked node stands for its children ('parent', antd's SHOW_PARENT), or every checked leaf stands ('child').
     * @returns {string[][]}
     */
    function valueOf(options, set, strategy) {
        const out = [];
        const walk = (list, path) => {
            for (const o of list) {
                const p = [...path, o.value], state = stateOf(options, p, set);
                if (state === 'off') continue;
                if (!kidsOf(o).length || (state === 'on' && strategy !== 'child')) out.push(p);
                else walk(kidsOf(o), p);
            }
        };
        walk(options ?? [], []);
        return out;
    }
    /** The labels of a path. */
    function labelsOf(options, path) {
        const out = [];
        let list = options ?? [];
        for (const value of path) { const node = list.find(o => o.value === value); if (!node) break; out.push(node.label); list = kidsOf(node); }
        return out;
    }
    return { keyOf, nodeAt, columns, leavesOf, search, leafSet, stateOf, toggle, valueOf, labelsOf, hasKids: node => kidsOf(node).length > 0 };
}
