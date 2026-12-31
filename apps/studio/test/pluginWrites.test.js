// The plugin API and the insert at the centre write a layer of the document through the document only (docs/rust-plan.md, 3b).
// The class and functions are the real ones, cut out of midas.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { getFills, withTopColor } from '@midas/builder-core';
import { guard, raw, guardedWrites } from './helpers/writeGuard.js';

const source = fs.readFileSync(new URL('../src/engine/midas.js', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const cut = head => {
    const at = source.indexOf(`\n${head}`) + 1;
    assert.ok(at > 0, `midas.js has no ${head}`);
    const line = source.slice(at, source.indexOf('\n', at));
    if (/\}\s*$/.test(line) && line.split('{').length === line.split('}').length) return line;
    return source.slice(at, source.indexOf('\n}\n', at) + 2);
};

function replay() {
    const nodes = [];
    const doc = {
        ...guardedWrites,
        add(n) { const layer = guard(n); nodes.push(layer); return layer; },
        get: id => nodes.find(n => n.id === id),
        touch() {}
    };
    let serial = 0;
    const stubs = {
        doc, pluginBegin() {}, pluginDirty() {}, constrainChildren() {}, writeBackCanvasText() {}, hugText() {}, getFills, withTopColor,
        layoutText: () => ({ height: 40 }), node: (type, props) => ({ id: `n${(serial += 1)}`, type, x: 0, y: 0, w: 100, h: 100, fontSize: 16, lineHeight: 1.2, ...props }),
        screenToWorld: () => ({ x: 500, y: 300 }), area: { clientWidth: 0, clientHeight: 0 }, select() {}, transaction: (label, fn) => fn(), changed() {},
        newLayerName: name => name, layerLabelOf: type => type, paintOf: color => [{ type: 'solid', color }], contrastTextColor: () => '#000000'
    };
    const body = `${cut('class PluginNode {')}\n${cut('function createAtCenter(')}\n${cut('function createTextAtCenter(')}\nreturn { PluginNode, createTextAtCenter };`;
    const lib = new Function(...Object.keys(stubs), body)(...Object.values(stubs));
    return { ...lib, doc, nodes };
}

test('the plugin API sets, resizes and recolours a layer', () => {
    const run = replay();
    const n = run.doc.add({ id: 'a', type: 'text', text: 'x', x: 0, y: 0, w: 10, h: 10, fontSize: 16, lineHeight: 1.2, autoW: true });
    const api = new run.PluginNode(n);
    api.x = 5;
    api.name = 'Title';
    api.set('opacity', 0.5);
    api.resize(200, 80);
    api.fill = '#ff0000ff';
    const { x, name, opacity, w, h, autoW, layoutSizingH, fills } = raw(n);
    assert.deepEqual([x, name, opacity, w, h, autoW, layoutSizingH, fills[0].color], [5, 'Title', 0.5, 200, 80, false, 'fixed', '#ff0000ff']);
});

test('a text made at the centre takes its measured height', () => {
    const run = replay();
    run.createTextAtCenter('Hello');
    const [n] = run.nodes;
    assert.deepEqual([n.x, n.y, n.w, n.h], [320, 265, 360, 40]);
});
