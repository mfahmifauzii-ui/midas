// The Rust document commands (crates/midas-core `edit` and `history`) against the editor's own DocumentModel and History, cut out of
// midas.js: the same seeded sequence of writes gives the same saved bytes, commits the same steps, and undo gives the first bytes back.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { documentMirror, openDocument, persistedDocumentOf } from '@midas/builder-core';
import { generatedDesignSystem } from './helpers/studioReplay.js';

const src = fs.readFileSync(new URL('../src/engine/midas.js', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const sliceClass = name => {
    const head = src.indexOf(`\nclass ${name} {`) + 1;
    assert.ok(head > 0, name);
    return src.slice(head, src.indexOf('\n}\n', head) + 2);
};
const { DocumentModel, History } = new Function('activateDocumentTemplates', 'cleanVariables', 'emptyChanges', 'layerFlagsOf', 'isContentSlot', 'claimSlot', 'pruneGuides', 'persistedDocumentOf',
    `${sliceClass('DocumentModel')}\n${sliceClass('History')}\nreturn { DocumentModel, History };`)(
    () => {}, v => v, () => ({ added: [], changed: [], removed: [] }), () => 0, () => false, () => {}, g => g, persistedDocumentOf);

const bytes = data => JSON.stringify({ ...persistedDocumentOf(data), format: 'midas', version: 1 });
/** What a History snapshot carries, in one text. A JS restore writes a page's `nodes` last and moves or adds a few document keys, so
 * only the content is compared after one. */
const content = data => {
    const d = persistedDocumentOf(data);
    return JSON.stringify([d.name, d.pageId, d.pages.map(({ nodes, ...page }) => ({ ...page, nodes })), d.variables]);
};

function random(seed) {
    let s = seed;
    const next = () => (s = (s * 48271) % 2147483647) / 2147483647;
    const int = n => Math.floor(next() * n);
    return { next, int, pick: list => list[int(list.length)] };
}

const VALUES = [0, -0, 12.5, 0.1 + 0.2, 1e21, -1.5e-7, '', 'é \u2028 "\\', true, false, null, [], [1, [2]], {}, { b: 1, a: { c: 'd' } }];
const KEYS = ['x', 'y', 'name', 'opacity', 'overrides', 'vars', 'fills', 'extra', 'radius'];

/** One write, as the command for the core and as what the editor does to its own objects. `null` when this one cannot be made. */
function write(r, model, serial) {
    const data = model.data, page = model.page, nodes = page.nodes, items = data.variables.items;
    const node = nodes.length ? r.pick(nodes) : null;
    const value = () => structuredClone(r.pick(VALUES));
    switch (r.int(10)) {
        case 0: case 1: {
            if (!node) return null;
            const key = r.pick(KEYS), v = value();
            return { command: { op: 'set', on: ['node', node.id], path: [key], value: v }, js: () => { node[key] = structuredClone(v); } };
        }
        case 2: {
            if (!node) return null;
            const key = r.pick(Object.keys(node).filter(k => k !== 'id' && k !== 'parentId'));
            return { command: { op: 'remove', on: ['node', node.id], path: [key] }, js: () => { delete node[key]; } };
        }
        case 3: {
            const into = nodes.filter(n => n.overrides && typeof n.overrides === 'object' && !Array.isArray(n.overrides));
            if (!into.length) return null;
            const target = r.pick(into), key = r.pick(['text', 'fill', 'w']), v = value();
            return { command: { op: 'set', on: ['node', target.id], path: ['overrides', key], value: v }, js: () => { target.overrides[key] = structuredClone(v); } };
        }
        case 4: {
            const n = { id: `new${serial}`, type: 'rect', name: 'New', parentId: node && r.next() < .7 ? node.id : null, x: r.int(100), y: 0, w: 1, h: 1 };
            // DocumentModel.add stamps a new layer's `version`.
            return { command: { op: 'insert', list: ['nodes', page.id], value: { ...n, version: 1 } }, js: () => { model.add(structuredClone(n)); } };
        }
        case 5:
            return node && { command: { op: 'delete', list: ['nodes', page.id], id: node.id }, js: () => { model.remove([node.id]); } };
        case 6: {
            if (!node) return null;
            const index = r.int(nodes.length);
            return { command: { op: 'reorder', list: ['nodes', page.id], id: node.id, index }, js: () => { const [n] = page.nodes.splice(page.nodes.indexOf(node), 1); page.nodes.splice(index, 0, n); model.refresh(); } };
        }
        case 7: {
            if (!node) return null;
            const inside = new Set([node.id, ...model.descendants(node.id).map(n => n.id)]);
            const others = nodes.filter(n => !inside.has(n.id));
            const parent = others.length && r.next() < .8 ? r.pick(others).id : null;
            return { command: { op: 'move', id: node.id, parent }, js: () => { if ((node.parentId ?? null) !== parent) node.parentId = parent; model.refresh(); } };
        }
        case 8: {
            if (!items.length) return null;
            const item = r.pick(items), mode = r.pick(Object.keys(item.values)) ?? 'm', v = value();
            return { command: { op: 'set', on: ['variable', item.id], path: ['values', mode], value: v }, js: () => { item.values[mode] = structuredClone(v); } };
        }
        default: {
            if (items.length && r.next() < .4) {
                const item = r.pick(items);
                return { command: { op: 'delete', list: ['variables'], id: item.id }, js: () => { data.variables.items.splice(data.variables.items.indexOf(item), 1); } };
            }
            const item = { id: `var${serial}`, name: `v ${serial}`, type: 'number', collectionId: 'c', values: { m: r.int(9) } };
            return { command: { op: 'insert', list: ['variables'], value: item }, js: () => { data.variables.items.push(structuredClone(item)); } };
        }
    }
}

/** The editor keeps a layer's JSON until its version moves; these writes go round `touch`. */
const forget = model => { model._layerJson = new WeakMap(); model._pageSnapshots.clear(); };

function replay(text, seed, steps) {
    const first = JSON.stringify(JSON.parse(text));
    const model = new DocumentModel(JSON.parse(first)), history = new History(model);
    const core = openDocument(first), mirrored = JSON.parse(first), mirror = documentMirror(mirrored);
    const r = random(seed);
    const check = (what, exact) => {
        const saved = core.save();
        assert.ok(JSON.stringify(mirrored) === saved, `${what}: the mirror differs from the core`);
        if (exact) assert.ok(bytes(model.data) === saved, `${what}: the core differs from the editor`);
        else assert.ok(content(model.data) === content(JSON.parse(saved)), `${what}: the core differs from the editor`);
    };
    let serial = 0, kept = 0;
    // Once the editor has restored a snapshot, its document keys are not in the file's order any more.
    let exact = true;
    for (let step = 0; step < steps; step++) {
        history.begin('Step');
        core.begin('Step');
        for (let i = 1 + r.int(4); i > 0; i--) {
            const w = write(r, model, serial++);
            if (!w) continue;
            mirror.apply(core.apply([w.command]));
            w.js();
            forget(model);
        }
        if (r.next() < .15) {
            history.cancel();
            mirror.apply(core.cancel());
            exact = false;
        }
        else {
            const committed = history.commit();
            assert.equal(core.commit(), committed, `step ${step}: committed`);
            if (committed) kept++;
        }
        check(`step ${step}`, exact);
    }
    const edited = core.save();
    const undone = Math.min(kept, 40);
    for (let i = 0; i < undone; i++) {
        assert.equal(history.undo(), 'Step');
        mirror.apply(core.undo());
        check(`undo ${i}`, false);
    }
    assert.equal(core.undo(), null);
    assert.equal(history.undo(), null);
    if (kept <= 40) assert.ok(core.save() === first, 'undo gives the first bytes back');
    for (let i = 0; i < undone; i++) {
        history.redo();
        mirror.apply(core.redo());
    }
    assert.equal(core.redo(), null);
    assert.ok(core.save() === edited, 'redo gives the edited bytes back');
    check('redo', false);
    core.free();
    return kept;
}

test('seeded write sequences on testing.midas save as the editor saves them', () => {
    const text = fs.readFileSync(new URL('../../../testing.midas', import.meta.url), 'utf8');
    for (let seed = 1; seed <= 40; seed++) assert.ok(replay(text, seed, 25) > 0, `seed ${seed}`);
});

test('a seeded write sequence on a generated Design System saves as the editor saves it', () => {
    const { doc } = generatedDesignSystem();
    assert.ok(replay(bytes(doc.data), 7, 15) > 0);
});

test('an unrecorded write reaches the mirror and is no undo step', () => {
    const first = JSON.stringify(JSON.parse(fs.readFileSync(new URL('../../../testing.midas', import.meta.url), 'utf8')));
    const core = openDocument(first), mirrored = JSON.parse(first), mirror = documentMirror(mirrored);
    const id = mirrored.pages[0].nodes[0].id;
    mirror.apply(core.applyUnrecorded([{ op: 'set', on: ['node', id], path: ['x'], value: 123.5 }]));
    assert.equal(mirrored.pages[0].nodes[0].x, 123.5);
    assert.ok(JSON.stringify(mirrored) === core.save(), 'mirror equals core');
    assert.equal(core.undo(), null);
    core.free();
});
