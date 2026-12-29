import test from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES, moveTreeRows, iconRoleOf } from '../src/index.js';

const row = (name, level) => ({ name, getAttribute: () => String(level) });
const rows = [row('a', 1), row('a1', 2), row('b', 1), row('c', 1), row('c1', 2)];
const names = list => list.map(r => r.name);

test('a dragged tree row takes its deeper rows, before the row it is dropped on or after that row\'s block', () => {
    assert.deepEqual(names(moveTreeRows(rows, 0, 3)), ['b', 'c', 'c1', 'a', 'a1']);
    assert.deepEqual(names(moveTreeRows(rows, 3, 0)), ['c', 'c1', 'a', 'a1', 'b']);
    assert.deepEqual(names(moveTreeRows(rows, 0, 1)), names(rows), 'a drop on its own block moves nothing');
});

test('a directory Tree gives its rows a folder or a file glyph, and passes blockNode and directory down', () => {
    const node = TEMPLATES.get('antd-tree-node'), tree = TEMPLATES.get('antd-tree');
    const def = node.icons.find(d => d.slot === 'dirIcon');
    assert.equal(def.show, 'directory');
    assert.equal(iconRoleOf(def, { hasChildren: true }), 'folder');
    assert.equal(iconRoleOf(def, { hasChildren: false }), 'fileDoc');
    assert.equal(tree.slots[0].propagate.directory, 'directory');
    assert.equal(tree.slots[0].propagate.blockNode, 'blockNode');
    assert.equal(tree.slots[0].dragBy, 'draggable');
});
