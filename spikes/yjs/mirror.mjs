// Spike only: a .midas document as a Y.Doc. One Y.Map per page and per node, one entry per node property.
import * as Y from 'yjs';

const ORDER = '_z'; // shortcut: layer order is the array index, fractional indexing when stage 1 lets two people insert

const mapOf = (object, skip = []) => new Y.Map(Object.entries(object).filter(([k]) => !skip.includes(k)));

export function pageToY({ nodes, ...page }) {
    const y = mapOf(page);
    y.set('nodes', new Y.Map(nodes.map((n, z) => [n.id, mapOf({ ...n, [ORDER]: z })])));
    return y;
}

export function pageFromY(page) {
    const { nodes: _, ...fields } = Object.fromEntries(page.entries());
    const nodes = [...page.get('nodes').values()].map(n => Object.fromEntries(n.entries()))
        .sort((a, b) => a[ORDER] - b[ORDER] || (a.id < b.id ? -1 : 1))
        .map(({ [ORDER]: _z, ...n }) => n);
    return { ...fields, nodes };
}

export function toY(data) {
    const doc = new Y.Doc();
    doc.transact(() => {
        const meta = doc.getMap('meta'), pages = doc.getMap('pages');
        for (const [k, v] of Object.entries(data)) if (k !== 'pages' && k !== 'assets') meta.set(k, v);
        meta.set('pageOrder', data.pages.map(p => p.id));
        for (const p of data.pages) pages.set(p.id, pageToY(p));
    });
    return doc;
}

export function fromY(doc) {
    const { pageOrder, ...meta } = Object.fromEntries(doc.getMap('meta').entries());
    return { ...meta, pages: pageOrder.map(id => pageFromY(doc.getMap('pages').get(id))) };
}
