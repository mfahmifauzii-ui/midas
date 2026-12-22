// Play draws what the chart sync put in the chart's frames: the marks of the plot and the legend's entries are layers no anatomy slot names.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { toDomTree } from '../src/prototype/dom-tree.js';
import { modelFor, instanceFor } from './helpers/box-template.js';

test('the layers of the plot and of the legend are drawn in Play', () => {
    const model = modelFor(TEMPLATES.get('antd-chart'));
    const [root, ...copies] = instanceFor(model, { legend: 'bottom', title: 'Orders' });
    const inst = { ...root, id: 'inst', x: 0, y: 0, w: 400, h: 240 };
    const kids = copies.map(n => (n.parentId === root.id ? { ...n, parentId: 'inst' } : n));
    const made = ['plotBox', 'legendBottom'].map(group => {
        const holder = kids.find(n => (n.behavior?.group ?? n.behavior?.slot) === group);
        assert.ok(holder, `${group} is made`);
        return { id: `mark-${group}`, type: 'frame', name: 'mark', parentId: holder.id, x: 0, y: 0, w: 10, h: 10, fills: [] };
    });
    const { root: tree } = toDomTree({ pages: [{ id: 'p', name: 'Screens', nodes: [model.frame, ...model.created, inst, ...kids, ...made] }], variables: model.variables }, 'inst');
    const drawn = new Set();
    const walk = el => { drawn.add(el.nodeId); el.children.forEach(walk); };
    walk(tree);
    for (const n of made) assert.ok(drawn.has(n.id), `${n.id} is drawn`);
    // The marks are placed absolutely: the plot is what they are placed against.
    const find = el => (el.attrs.class === 'antd-chart-plotBox' ? el : el.children.map(find).find(Boolean));
    assert.equal(find(tree).style.position, 'relative');
});
