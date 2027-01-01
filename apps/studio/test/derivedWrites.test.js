// Derived layout writes (joinItems, applyRowBreakpoints, layoutPass, placePopupBoxes, placeCornerBoxes)
// and document-level writes go through the document only (docs/midas-v2-plan.md, Fase 1a).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { guard, raw, guardedWrites } from './helpers/writeGuard.js';

const source = fs.readFileSync(new URL('../src/engine/midas.js', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
function cut(name) {
    const head = source.search(new RegExp(`\\nfunction ${name}\\(`)) + 1;
    assert.ok(head > 0, `midas.js has no function ${name}`);
    const line = source.slice(head, source.indexOf('\n', head));
    if (/\}\s*$/.test(line) && line.split('{').length === line.split('}').length) return line;
    return source.slice(head, source.indexOf('\n}\n', head) + 2);
}

function replay(nodes, variables = { collections: [], items: [] }) {
    const data = { name: 'Doc', pageId: 'p1', pages: [{ id: 'p1', name: 'Page 1', nodes }], variables, assets: {}, fonts: {} };
    const doc = {
        ...guardedWrites,
        get data() { return guard(data); },
        get page() { return guard(data.pages[0]); },
        get nodes() { return guard(data.pages[0].nodes); },
        get: id => { const n = data.pages[0].nodes.find(x => x.id === id); return n ? guard(n) : undefined; },
        children: id => guard(data.pages[0].nodes.filter(x => (x.parentId || null) === (id || null))),
        descendants(id) {
            const out = [], q = [id];
            while (q.length) {
                const pid = q.shift();
                for (const c of data.pages[0].nodes.filter(x => x.parentId === pid)) { out.push(c); q.push(c.id); }
            }
            return guard(out);
        },
        touch() {},
    };
    const stubs = {
        doc,
        BEHAVIOR_TEMPLATES: new Map(),
        componentById: () => null,
        isAutoLayout: n => n?.type === 'frame' && (n.layout === 'horizontal' || n.layout === 'vertical' || n.layout === 'grid'),
        layoutOrder: (_p, list) => list,
        strokeOutside: () => 0,
        sizingOf: (n, axis) => (axis === 'h' ? n.layoutSizingH : n.layoutSizingV) || 'fixed',
        lyPads: n => ({ t: n.padT ?? n.pad ?? 0, r: n.padR ?? n.pad ?? 0, b: n.padB ?? n.pad ?? 0, l: n.padL ?? n.pad ?? 0 }),
        lyGap: n => n.gap ?? 0,
        lyGapCross: (n, gap) => n.gapCross ?? gap,
        clampMM: (_n, _d, v) => v,
        hugText: n => { n.w = 40; },
        layoutText: () => ({ height: 20 }),
        GRID_COLUMNS: 24,
        gridPlacement: fl => fl.map((c, i) => ({ col: i * 4, row: 0, span: c.colSpan ?? 4 })),
        gridColumnWidth: (inner, gap) => (inner - 23 * gap) / 24,
        gridSpanWidth: (span, colW, gap) => span * colW + (span - 1) * gap,
        keepsGridWidth: () => false,
        ROW_BREAKPOINT_FIELDS: ['gutter'],
        rowAt: () => ({}),
        rowPatch: () => ({}),
        colAt: c => ({ colSpan: c.colSpan ?? 12 }),
        orderedCols: list => list,
        colLead: () => 0,
        colShift: () => 0,
        colWidths: (items, inner) => items.map(() => inner / items.length),
        joinedCorners: (i, len) => i === 0 && len > 1 ? ['tr', 'br'] : i === len - 1 && len > 1 ? ['tl', 'bl'] : [],
        resolveProps: (_t, p) => p,
        tokenItemOf: () => null,
        popupOffsetOf: () => null,
        varStore: () => doc.data.variables,
        varValue: () => 0,
        variableValue: () => 0,
        nodeMode: () => null,
    };
    const names = ['joinItems', 'applyRowBreakpoints', 'runLayout', 'layoutPass', 'placePopupBoxes', 'placeCornerBoxes'];
    const lib = new Function(...Object.keys(stubs), `${names.map(cut).join('\n')}\nreturn { ${names.join(', ')} };`)(...Object.values(stubs));
    return { ...lib, doc, data, at: id => raw(data.pages[0].nodes.find(n => n.id === id)) };
}

test('runLayout lays out auto layout children through document writes only', () => {
    const run = replay([
        { id: 'f', type: 'frame', parentId: null, layout: 'horizontal', x: 0, y: 0, w: 200, h: 40, gap: 10, pad: 8, layoutSizingH: 'hug', layoutSizingV: 'hug' },
        { id: 'a', type: 'rect', parentId: 'f', x: 0, y: 0, w: 30, h: 20, visible: true },
        { id: 'b', type: 'rect', parentId: 'f', x: 0, y: 0, w: 50, h: 24, visible: true },
    ]);
    run.runLayout(run.doc);
    assert.equal(run.at('f').w, 8 + 30 + 10 + 50 + 8);
    assert.equal(run.at('f').h, 8 + 24 + 8);
    assert.deepEqual([run.at('a').x, run.at('b').x], [8, 48]);
});

test('joinItems writes squareCorners through document writes only', () => {
    const run = replay([
        { id: 'j', type: 'frame', parentId: null, layout: 'horizontal', joinChildren: true, x: 0, y: 0, w: 100, h: 40 },
        { id: 'a', type: 'rect', parentId: 'j', x: 0, y: 0, w: 50, h: 40, visible: true },
        { id: 'b', type: 'rect', parentId: 'j', x: 50, y: 0, w: 50, h: 40, visible: true },
    ]);
    run.runLayout(run.doc);
    assert.deepEqual(run.at('a').squareCorners, ['br', 'tr']);
    assert.deepEqual(run.at('b').squareCorners, ['bl', 'tl']);
});

test('document-level fields write and unset through setDoc and unsetDoc', () => {
    const run = replay([]);
    run.doc.setDoc('name', 'Renamed');
    run.doc.setDoc('thumbnailId', 'f1');
    run.doc.setDoc(['assets', 'img1'], 'data:image/png;base64,xx');
    run.doc.setDoc(['fonts', 'Custom'], 'data:font/woff2;base64,yy');
    assert.equal(run.data.name, 'Renamed');
    assert.equal(run.data.thumbnailId, 'f1');
    assert.equal(run.data.assets.img1, 'data:image/png;base64,xx');
    assert.equal(run.data.fonts.Custom, 'data:font/woff2;base64,yy');
    run.doc.unsetDoc('thumbnailId');
    assert.equal('thumbnailId' in run.data, false);
});
