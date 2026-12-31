// The page list (add, duplicate, delete, move, rename) and the ruler guides are written through the document only
// (docs/rust-plan.md, 3b): the document's data is guarded, so a direct write or splice throws. The functions are the real ones,
// cut out of midas.js by name.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { clonedGuides, applyGuideHost } from '../src/engine/guides.js';
import { guard, raw, guardedWrites } from './helpers/writeGuard.js';

const source = fs.readFileSync(new URL('../src/engine/midas.js', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
function cut(name) {
    const head = source.search(new RegExp(`\\n(async )?function ${name}\\(`)) + 1;
    assert.ok(head > 0, `midas.js has no function ${name}`);
    const line = source.slice(head, source.indexOf('\n', head));
    if (/\}\s*$/.test(line) && line.split('{').length === line.split('}').length) return line;
    return source.slice(head, source.indexOf('\n}\n', head) + 2);
}

const layer = (id, parentId = null) => ({ id, type: 'rect', name: id, parentId, x: 0, y: 0, w: 10, h: 10, version: 3 });
const page = (id, name, props = {}) => ({ id, name, nodes: [], parentId: null, ...props });

function replay(pages) {
    const data = { pageId: pages[0].id, pages };
    let serial = 0;
    const doc = {
        ...guardedWrites,
        get data() { return guard(data); },
        get page() { return guard(data.pages.find(p => p.id === data.pageId)); },
        refresh() {}
    };
    let rename = null;
    const stubs = {
        doc, state: { selection: new Set(), expandedPages: new Set(), pageSel: new Set() }, fit() {}, toast() {}, setTimeout() {},
        uid: () => `new-${(serial += 1)}`, structuredClone: v => structuredClone(raw(v)), transaction: (label, fn) => fn(),
        confirmDialog: async () => true, planNodeRemoval: () => ({ report: [] }), applyPrototypeRemoval() {}, prototypeRemovalMessage: () => '',
        pageHasNodes: p => p.nodes.length > 0, document: { querySelector: () => ({ querySelector: () => null }) },
        inlineRename: (el, name, write) => { rename = write; }, clonedGuides, applyGuideHost
    };
    const names = ['movePage', 'renamePageInline', 'addPage', 'duplicatePage', 'deletePage', 'pageGuides', 'addGuideCopies'].filter(n => source.includes(`\nfunction ${n}(`) || source.includes(`\nasync function ${n}(`));
    const lib = new Function(...Object.keys(stubs), `${names.map(cut).join('\n')}\nreturn { ${names.join(', ')} };`)(...Object.values(stubs));
    return { ...lib, data, names: () => data.pages.map(p => p.name), order: () => data.pages.map(p => p.id), renameTo: name => rename(name) };
}

test('a page added after the open one, past its sub-pages', () => {
    const run = replay([page('a', 'Page 1'), page('a1', 'Sub', { parentId: 'a' }), page('b', 'Page 2')]);
    run.addPage();
    assert.deepEqual(run.order(), ['a', 'a1', 'new-1', 'b']);
    assert.equal(run.data.pageId, 'new-1');
    assert.equal(run.data.pages[2].name, 'Page 3');
});

test('a page duplicated with its layers, then renamed', () => {
    const run = replay([page('a', 'Home', { nodes: [layer('f'), layer('c', 'f')] }), page('b', 'Home copy')]);
    run.duplicatePage('a');
    assert.deepEqual(run.names(), ['Home', 'Home copy 2', 'Home copy']);
    const copy = run.data.pages[1];
    assert.deepEqual(copy.nodes.map(n => [n.id, n.parentId, n.version]), [['new-1', null, 0], ['new-2', 'new-1', 0]]);
    assert.equal(run.data.pageId, copy.id);
    run.renamePageInline(copy.id);
    run.renameTo('Login');
    assert.equal(copy.name, 'Login');
});

test('a deleted page hands its sub-pages to its parent and the open page to its neighbour', async () => {
    const run = replay([page('a', 'A'), page('b', 'B', { parentId: 'a' }), page('c', 'C', { parentId: 'b' }), page('d', 'D')]);
    run.data.pageId = 'b';
    await run.deletePage('b');
    assert.deepEqual(run.order(), ['a', 'c', 'd']);
    assert.equal(run.data.pages[1].parentId, 'a');
    assert.equal(run.data.pageId, 'c');
});

test('a page moved before, after and into another, with its sub-pages', () => {
    const run = replay([page('a', 'A'), page('a1', 'A1', { parentId: 'a' }), page('b', 'B'), page('c', 'C')]);
    run.movePage('a', 'c', 'after');
    assert.deepEqual(run.order(), ['b', 'c', 'a', 'a1']);
    run.movePage('c', 'b', 'into');
    assert.deepEqual(run.order(), ['b', 'c', 'a', 'a1']);
    assert.equal(run.data.pages[1].parentId, 'b');
    run.movePage('c', null, 'end');
    assert.deepEqual(run.order(), ['b', 'a', 'a1', 'c']);
    assert.equal(run.data.pages[3].parentId, null);
});

test('reading the guides of a page writes nothing', () => {
    const run = replay([page('a', 'A')]);
    assert.deepEqual([...run.pageGuides()], []);
    assert.equal('guides' in run.data.pages[0], false);
});
