import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cascadeRuntime } from '../src/behavior-engine/cascade-data.js';

const c = cascadeRuntime();
// Asia > (China, Japan > (Tokyo, Osaka)), Europe > (France)
const OPTIONS = [
    { value: 'asia', label: 'Asia', children: [{ value: 'china', label: 'China' }, { value: 'japan', label: 'Japan', children: [{ value: 'tokyo', label: 'Tokyo' }, { value: 'osaka', label: 'Osaka' }] }] },
    { value: 'europe', label: 'Europe', children: [{ value: 'france', label: 'France' }] },
];
const values = list => list.map(o => o.value);

test('columns: the first level, then the children of each node of the open path', () => {
    assert.deepEqual(c.columns(OPTIONS, []).map(values), [['asia', 'europe']]);
    assert.deepEqual(c.columns(OPTIONS, ['asia', 'japan']).map(values), [['asia', 'europe'], ['china', 'japan'], ['tokyo', 'osaka']]);
    assert.deepEqual(c.columns(OPTIONS, ['asia', 'china']).map(values), [['asia', 'europe'], ['china', 'japan']], 'a leaf opens nothing');
});

test('search: the leaf paths whose labels hold the query, case ignored', () => {
    assert.deepEqual(c.search(OPTIONS, 'TOK').map(r => r.labels.join(' / ')), ['Asia / Japan / Tokyo']);
    assert.deepEqual(c.search(OPTIONS, 'japan').map(r => r.path), [['asia', 'japan', 'tokyo'], ['asia', 'japan', 'osaka']]);
    assert.deepEqual(c.search(OPTIONS, ' '), []);
});

test('checks: a node is checked while all its leaves are, mixed while some are; a toggle checks or clears every leaf under it', () => {
    let set = c.toggle(OPTIONS, ['asia', 'japan', 'tokyo'], new Set());
    assert.equal(c.stateOf(OPTIONS, ['asia', 'japan'], set), 'mixed');
    assert.equal(c.stateOf(OPTIONS, ['asia'], set), 'mixed');
    set = c.toggle(OPTIONS, ['asia'], set);
    assert.equal(c.stateOf(OPTIONS, ['asia'], set), 'on');
    set = c.toggle(OPTIONS, ['asia'], set);
    assert.equal(set.size, 0);
});

test("value: SHOW_PARENT lists a fully checked node for its children, SHOW_CHILD lists the leaves; a value reads back as its leaves", () => {
    const set = c.toggle(OPTIONS, ['asia', 'japan'], c.toggle(OPTIONS, ['europe'], new Set()));
    assert.deepEqual(c.valueOf(OPTIONS, set, 'parent'), [['asia', 'japan'], ['europe']]);
    assert.deepEqual(c.valueOf(OPTIONS, set, 'child'), [['asia', 'japan', 'tokyo'], ['asia', 'japan', 'osaka'], ['europe', 'france']]);
    assert.deepEqual([...c.leafSet(OPTIONS, [['asia', 'japan'], ['europe']])].sort(), [...set].sort());
    assert.deepEqual(c.labelsOf(OPTIONS, ['asia', 'japan', 'tokyo']), ['Asia', 'Japan', 'Tokyo']);
});
