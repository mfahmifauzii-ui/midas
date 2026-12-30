// The JavaScript read mirror of a document the Rust core writes: `applyDiff` applies a command's diff to the plain objects, in place, so
// an object a caller holds stays the object of that layer, and `JSON.stringify` of the mirror stays the core's save.

/**
 * @typedef {{ op: 'set', on: string[], path: (string | number)[], value: any, before?: string | null } | { op: 'remove', on: string[], path: (string | number)[] }
 *   | { op: 'insert', list: string[], index: number, value: any } | { op: 'delete' | 'reorder', list: string[], id: string, index: number }} DiffOp
 */

/**
 * The mirror of a parsed document. It keeps its own id lookup: every write of the document has to come through `apply`.
 * @param {any} doc
 * @returns {{ apply: (diff: DiffOp[]) => void }}
 */
export function documentMirror(doc) {
    /** @type {Map<string, any>} */
    const nodes = new Map();
    const index = () => {
        nodes.clear();
        for (const page of doc.pages ?? [])
            for (const node of page.nodes ?? []) nodes.set(node.id, node);
    };
    index();
    const byId = (list, id) => list?.find(item => item.id === id);
    const target = ([kind, id]) => kind === 'doc' ? doc : kind === 'node' ? nodes.get(id) : kind === 'page' ? byId(doc.pages, id)
        : byId(kind === 'variable' ? doc.variables.items : doc.variables.collections, id);
    const listOf = ([kind, page]) => kind === 'pages' ? doc.pages : kind === 'nodes' ? byId(doc.pages, page).nodes
        : kind === 'variables' ? doc.variables.items : doc.variables.collections;

    /** A new member before `before`: the ones from there on are taken out and written again. */
    const insertKey = (object, key, value, before) => {
        const keys = Object.keys(object), at = before == null ? -1 : keys.indexOf(before);
        const after = at < 0 ? [] : keys.slice(at).map(k => [k, object[k]]);
        for (const [k] of after) delete object[k];
        object[key] = value;
        for (const [k, v] of after) object[k] = v;
    };

    /** @param {DiffOp} op */
    const one = op => {
        if (op.op === 'set' || op.op === 'remove') {
            let at = target(op.on);
            for (const key of op.path.slice(0, -1)) at = at[key];
            const key = op.path[op.path.length - 1];
            if (op.op === 'remove') {
                if (Array.isArray(at)) at.splice(Number(key), 1);
                else delete at[key];
            }
            else if (Array.isArray(at) || Object.hasOwn(at, key)) at[key] = op.value;
            else insertKey(at, String(key), op.value, op.before);
            return;
        }
        const list = listOf(op.list);
        if (op.op === 'insert') {
            list.splice(op.index, 0, op.value);
            if (op.list[0] === 'nodes') nodes.set(op.value.id, op.value);
            else if (op.list[0] === 'pages') index();
            return;
        }
        const at = op.op === 'delete' && list[op.index]?.id === op.id ? op.index : list.findIndex(item => item.id === op.id);
        const [item] = list.splice(at, 1);
        if (op.op === 'reorder') list.splice(op.index, 0, item);
        else if (op.list[0] === 'nodes') nodes.delete(op.id);
        else if (op.list[0] === 'pages') index();
    };
    return { apply: diff => diff.forEach(one) };
}
