// TreeSelect (antd TreeSelect): the Select over Tree Nodes; treeCheckable gives every node a checkbox that picks it, several at a time.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { validateTemplateSchema } from '../src/behavior-engine/validate-schema.js';
import { resolveProps } from '../src/behavior-engine/instance-props.js';

const treeSelect = TEMPLATES.get('antd-tree-select'), node = TEMPLATES.get('antd-tree-node');

test('treeCheckable gives the nodes a checkbox that picks them, and picks several', () => {
    for (const t of [treeSelect, node]) assert.deepEqual(validateTemplateSchema(t, { templateIds: new Set(TEMPLATES.keys()) }), [], t.id);
    assert.deepEqual(treeSelect.slots.find(s => s.id === 'options').propagate, { treeCheckable: 'checkable', checksPick: 'checkSelects' });
    assert.equal(resolveProps(treeSelect, { treeCheckable: true }).multi, true);
    assert.equal(resolveProps(treeSelect, {}).multi, false);
    assert.deepEqual(node.link, { prop: 'selected', within: 'checkSelects', when: 'checkSelects' });
    assert.ok(validateTemplateSchema({ ...node, link: { ...node.link, when: 'nope' } }).some(p => /link when/.test(p)));
});

test('the export takes treeData: the nested nodes as one list, each at its depth\'s Level, with its chevron when it has children', async () => {
    const { generateComponent } = await import('../src/behavior-engine/codegen.js');
    const { modelFor } = await import('./helpers/box-template.js');
    assert.deepEqual(treeSelect.slots.find(s => s.id === 'options').tree, { level: 'level', parent: 'hasChildren' });
    const m = modelFor(treeSelect);
    const tsx = generateComponent(treeSelect, m.binding, m.variables, 'TreeSelect', m.frame, x => m.created.filter(n => n.parentId === x), { composed: x => modelFor(TEMPLATES.get(x)).binding }).files['TreeSelect.tsx'];
    assert.match(tsx, /treeData\?: TreeSelectTreeItem\[\];/);
    assert.match(tsx, /export type TreeSelectTreeItem = \{ value: string; title: ReactNode; disabled\?: boolean; isLeaf\?: boolean; children\?: TreeSelectTreeItem\[\] \};/);
    assert.match(tsx, /const options: TreeSelectItem\[\] \| undefined = treeData \? \(function walk/);
    // Only the open nodes' children are drawn; a node that is no leaf asks for its children when it opens (antd's loadData).
    assert.match(tsx, /\.\.\.\(expanded\.includes\(n\.value\) \? walk\(n\.children \?\? \[\], depth \+ 1\) : \[\]\)/);
    assert.match(tsx, /if \(open && n\.isLeaf === false && !n\.children\?\.length\) void loadData\?\.\(n\);/);
    assert.match(tsx, /collapsed=\{o\.node \? !expanded\.includes\(o\.value\) : undefined\} onCollapsedChange=/);
    assert.match(tsx, /<TreeNode key=\{o\.value\} level=\{o\.depth === undefined \? undefined : ITEM_LEVELS\[/);
    assert.ok(validateTemplateSchema({ ...treeSelect, slots: treeSelect.slots.map(s => (s.id === 'options' ? { ...s, tree: { level: 'size', parent: 'nope' } } : s)) }, { schemas: TEMPLATES }).some(p => /tree must name/.test(p)));
});
