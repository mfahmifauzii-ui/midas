// The builder-core functions that write layers (bind tokens, a panel plan, the template master, managed containers, slot claims)
// run over drafts, and what they change is written through the document only (docs/rust-plan.md, 3b). The layers are guarded.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as core from '@midas/builder-core';
import { guard, raw, guardedWrites } from './helpers/writeGuard.js';

const source = fs.readFileSync(new URL('../src/engine/midas.js', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
function cut(name) {
    const head = source.indexOf(`\nfunction ${name}(`) + 1;
    assert.ok(head > 0, `midas.js has no function ${name}`);
    const line = source.slice(head, source.indexOf('\n', head));
    if (/\}\s*$/.test(line) && line.split('{').length === line.split('}').length) return line;
    return source.slice(head, source.indexOf('\n}\n', head) + 2);
}

function replay(layers = []) {
    const nodes = layers.map(guard);
    const doc = {
        ...guardedWrites,
        add(n) { const layer = guard(n); nodes.push(layer); return layer; },
        get: id => nodes.find(n => n.id === id),
        children: id => nodes.filter(n => n.parentId === id),
        descendants(id) { return this.children(id).flatMap(c => [c, ...this.descendants(c.id)]); },
        touch() {}
    };
    let serial = 0;
    const variables = { collections: [], items: [] };
    const stubs = {
        doc, uid: () => `new-${(serial += 1)}`, varStore: () => variables, placeAmongChildren() {}, bindMasterTokens() {},
        applyBindTokens: core.applyBindTokens, applyPlan: core.applyPlan, applyTemplateToFrame: core.applyTemplateToFrame,
        setMasterTemplate: core.setMasterTemplate, childOrderAfterBind: core.childOrderAfterBind
    };
    const names = ['bindTokens', 'writePlan', 'applyTemplateNodes'];
    const lib = new Function(...Object.keys(stubs), `${names.map(cut).join('\n')}\nreturn { ${names.join(', ')} };`)(...Object.values(stubs));
    return { ...lib, doc, nodes };
}

const frame = (id, props = {}) => ({ id, type: 'frame', name: id, parentId: null, x: 0, y: 0, w: 100, h: 40, ...props });

test('token bindings are written on the layers, a bound size fixing its axis', () => {
    const run = replay([frame('a', { layoutSizingH: 'hug' })]);
    const [a] = run.nodes;
    const touched = run.bindTokens([{ key: 'root', node: a }], [{ key: 'root', varKey: 'w', itemId: 'v1' }, { key: 'root', varKey: 'stroke', itemId: 'v2' }]);
    assert.ok(touched.length && touched.every(n => n === a));
    assert.deepEqual([raw(a).vars, raw(a).layoutSizingH, raw(a).strokeWidth, raw(a).strokeAlign], [{ w: 'v1', stroke: 'v2' }, 'fixed', 1, 'inside']);
});

test('a plan writes the master and the layers it names, one layer twice included', () => {
    const run = replay([frame('m'), frame('c', { parentId: 'm', behavior: { slot: 'x' } })]);
    const [m, c] = run.nodes;
    run.writePlan(m, { changed: true, binding: { templateId: 't' }, size: { w: 200 }, updates: [{ node: c, behavior: undefined }, { node: m, behavior: { templateId: 'u' } }] });
    assert.deepEqual([raw(m).behavior, raw(m).w, 'behavior' in raw(c)], [{ templateId: 'u' }, 200, false]);
});

test('a frame bound to a template is made a master with its layers', () => {
    const run = replay([frame('m')]);
    const [m] = run.nodes;
    const out = run.applyTemplateNodes(m, core.BUILT_IN_TEMPLATES.get('button'));
    assert.equal(raw(m).component, true);
    assert.equal(raw(m).behavior.templateId, 'button');
    assert.ok(out.created.length && out.created.every(n => n.parentId === 'm'));
});
