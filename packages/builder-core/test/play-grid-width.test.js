// A child of a grid frame takes its width from the columns it spans, as on the canvas: the width its component class carries from a fixed
// master is dropped in Play (the Card and the Divider drew at 300 and 343 px in a Layout's Content).
import test from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { toDomTree } from '../src/prototype/dom-tree.js';
import { modelFor, instanceFor } from './helpers/box-template.js';
import { elementsOf } from './helpers/play-compute.js';

const model = modelFor(TEMPLATES.get('antd-card'));

test('a fixed-width component in a grid takes no class width', () => {
    const nodes = instanceFor(model, {});
    Object.assign(nodes[0], { parentId: 'top', layoutSizingH: 'fixed', w: 300 });
    const top = { id: 'top', name: 'Top', type: 'frame', parentId: null, layout: 'grid', x: 0, y: 0, w: 960, h: 400, fills: [], layoutSizingH: 'fixed', layoutSizingV: 'hug' };
    const master = { ...model.frame, w: 300, layoutSizingH: 'fixed' };
    const { root, problems } = toDomTree({ pages: [{ id: 'p', name: 'S', nodes: [top, master, ...model.created, ...nodes] }], variables: model.variables }, 'top');
    assert.deepEqual(problems, []);
    const card = elementsOf(root).find(({ el }) => String(el.attrs?.class).split(' ').includes('antd-card')).el;
    assert.equal(card.style.width, 'auto');
});
