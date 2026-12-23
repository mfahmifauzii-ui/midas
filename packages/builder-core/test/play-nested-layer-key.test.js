// Play finds a template's layers among its own: a layer of a nested instance with the same anatomy id (a Select option's label under a
// FormItem) is that instance's.
import test from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { toDomTree } from '../src/prototype/dom-tree.js';
import { modelFor, instanceFor } from './helpers/box-template.js';
import { elementsOf } from './helpers/play-compute.js';

const model = modelFor(TEMPLATES.get('formitem'));

test('a FormItem draws its own label, not the label of a component in its control', () => {
    const nodes = instanceFor(model, {});
    nodes[0].parentId = 'top';
    const label = nodes.find(n => n.name === 'label');
    const control = nodes.find(n => n.propBind?.slot === 'control');
    assert.ok(label && control);
    const inner = { id: 'inner', name: 'Option', type: 'frame', parentId: control.id, isInstance: true, x: 0, y: 0, w: 100, h: 20, fills: [] };
    const innerLabel = { ...structuredClone(label), id: 'inner-label', parentId: 'inner', text: 'Option', behavior: { slot: 'label' } };
    const top = { id: 'top', name: 'Top', type: 'frame', parentId: null, layout: 'vertical', x: 0, y: 0, w: 400, h: 400, fills: [] };
    const { root, problems } = toDomTree({ pages: [{ id: 'p', name: 'S', nodes: [top, model.frame, ...model.created, ...nodes, inner, innerLabel] }], variables: model.variables }, 'top');
    assert.deepEqual(problems, []);
    const drawn = elementsOf(root).find(({ el }) => el.attrs?.class === 'formitem-label').el;
    assert.equal(drawn.nodeId, label.id);
});
