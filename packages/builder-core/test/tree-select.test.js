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
