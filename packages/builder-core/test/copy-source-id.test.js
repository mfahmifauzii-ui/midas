// Placing a component: an instance its slot owns (a Pagination's page items) keeps its own component, else the file fails with
// "its master has no behavior binding".
import test from 'node:test';
import assert from 'node:assert/strict';
import { copyLink, copySourceId } from '@midas/builder-core';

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

test("a nested instance with a behaviour of its own keeps its component and takes the layer's place as a swap", () => {
    const own = [
        { id: 'master' },
        { id: 'rate', parentId: 'master', isInstance: true, sourceId: 'rateMaster', behavior: { props: {} } },
        { id: 'box', parentId: 'rate', sourceId: 'rateBox' },
    ];
    const map = new Map(own.map(n => [n.id, n]));
    const link = id => copyLink(map.get(id), 'master', at => map.get(at));
    assert.deepEqual(['rate', 'box'].map(link), [{ sourceId: 'rateMaster', swapOf: 'rate' }, { sourceId: 'rateBox' }]);
});
