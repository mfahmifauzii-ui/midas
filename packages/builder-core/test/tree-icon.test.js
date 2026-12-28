import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TREE } from '../src/templates/tree.js';
import { TREE_NODE } from '../src/templates/tree-node.js';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { validateTemplateSchema } from '../src/behavior-engine/validate-schema.js';

test('antd Tree showIcon: every node holds an icon before its title', () => {
    for (const t of [TREE, TREE_NODE]) assert.deepEqual(validateTemplateSchema(t, { templateIds: new Set(TEMPLATES.keys()) }), [], t.id);
    assert.equal(TREE.slots[0].propagate.showIcon, 'showIcon');
    assert.equal(TREE_NODE.icons[0].show, 'showIcon');
    const ids = TREE_NODE.anatomy.map(a => a.id);
    assert.ok(ids.indexOf('checkBox') < ids.indexOf('nodeIcon') && ids.indexOf('nodeIcon') < ids.indexOf('label'));
});
