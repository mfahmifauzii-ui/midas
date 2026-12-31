// Placing a component: an instance its slot owns (a Pagination's page items) keeps its own component, else the file fails with
// "its master has no behavior binding".
import test from 'node:test';
import assert from 'node:assert/strict';
import { copySourceId } from '@midas/builder-core';

const layers = [
    { id: 'master' },
    { id: 'box', parentId: 'master', propBind: { slot: 'pages' }, slotOwned: true },
    { id: 'item', parentId: 'box', isInstance: true, sourceId: 'itemMaster' },
    { id: 'label', parentId: 'item', sourceId: 'itemLabel' },
    { id: 'icon', parentId: 'master', isInstance: true, sourceId: 'iconMaster' },
];
const byId = new Map(layers.map(n => [n.id, n]));
const of = id => copySourceId(byId.get(id), 'master', at => byId.get(at));

test('an instance a slot owns, and what is inside it, keeps its own component; every other layer is a copy of the master layer', () => {
    assert.deepEqual(['master', 'box', 'item', 'label', 'icon'].map(of), ['master', 'box', 'itemMaster', 'itemLabel', 'icon']);
});
