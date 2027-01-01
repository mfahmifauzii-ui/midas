// Variable, collection, mode, group and value writes go through the document only (docs/midas-v2-plan.md, Fase 1a):
// the document's data is guarded, so a direct write or splice throws.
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

function replay(variables = undefined) {
    const data = { pageId: 'p1', pages: [{ id: 'p1', name: 'Page 1', nodes: [] }], ...(variables ? { variables } : {}) };
    const doc = {
        ...guardedWrites,
        get data() { return guard(data); },
        get page() { return guard(data.pages[0]); },
        get nodes() { return guard(data.pages[0].nodes); },
        touch() {},
    };
    const vw = { group: '' };
    const history = { pending: null, begin() { this.pending = {}; }, commit() { this.pending = null; return true; } };
    const stubs = {
        doc, vw, history,
        varItem: id => doc.data.variables?.items.find(i => i.id === id),
        vwPathCmp: (a, b) => a.localeCompare(b),
        vwGroupsOf: coll => coll.groups || [],
        invalidate() {}, saveSoon() {}, renderVarsWindow() {}, renderInspector() {},
    };
    const names = ['varStore', 'vwSortAZ', 'vwRenameGroup', 'vwSetValue'];
    const lib = new Function(...Object.keys(stubs), `${names.map(cut).join('\n')}\nreturn { ${names.join(', ')} };`)(...Object.values(stubs));
    return { ...lib, doc, data, vw };
}

test('varStore initializes variables through setDoc when missing', () => {
    const run = replay();
    const store = run.varStore();
    assert.deepEqual(raw(store), { collections: [], items: [] });
});

test('collections and variables add, arrange, sort, rename group, edit value, and remove through doc writes', () => {
    const run = replay();
    const c1 = { id: 'c1', name: 'Brand', modes: [{ id: 'm1', name: 'Light' }], groups: ['Colors'] };
    const c2 = { id: 'c2', name: 'Alpha', modes: [{ id: 'm2', name: 'Base' }] };
    run.doc.addCollection(c1);
    run.doc.addCollection(c2);
    assert.deepEqual(run.data.variables.collections.map(c => c.id), ['c1', 'c2']);

    run.doc.arrangeCollections([c2, c1]);
    assert.deepEqual(run.data.variables.collections.map(c => c.id), ['c2', 'c1']);

    run.doc.addVariable({ id: 'v2', collectionId: 'c1', name: 'Colors/Zed', type: 'color', values: { m1: '#000000' } });
    run.doc.addVariable({ id: 'v1', collectionId: 'c1', name: 'Colors/Ada', type: 'color', values: { m1: '#111111' } });
    run.vwSortAZ(run.doc.data.variables.collections.find(c => c.id === 'c1'));
    assert.deepEqual(run.data.variables.items.map(i => i.id), ['v1', 'v2']);

    run.vw.group = 'Colors';
    run.vwRenameGroup(run.doc.data.variables.collections.find(c => c.id === 'c1'), 'Colors', 'Palette');
    assert.equal(run.vw.group, 'Palette');
    assert.deepEqual(run.data.variables.items.map(i => i.name), ['Palette/Ada', 'Palette/Zed']);

    run.vwSetValue('v1|m1', '#ff0000', false);
    assert.equal(run.data.variables.items[0].values.m1, '#ff0000');

    run.doc.removeVariable(run.doc.data.variables.items[0]);
    assert.deepEqual(run.data.variables.items.map(i => i.id), ['v2']);

    run.doc.removeCollection(run.doc.data.variables.collections[0]);
    assert.deepEqual(run.data.variables.collections.map(c => c.id), ['c1']);
});
