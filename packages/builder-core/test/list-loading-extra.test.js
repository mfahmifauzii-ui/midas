import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LIST } from '../src/templates/list.js';
import { LIST_ITEM } from '../src/templates/list-item.js';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { validateTemplateSchema } from '../src/behavior-engine/validate-schema.js';

const ids = new Set(TEMPLATES.keys());
const slot = (t, id) => t.slots.find(s => s.id === id);

test('List has antd loading and loadMore; List Item has extra', () => {
    for (const t of [LIST, LIST_ITEM]) assert.deepEqual(validateTemplateSchema(t, { templateIds: ids }), []);
    assert.equal(LIST.props.loading.default, false);
    assert.deepEqual(slot(LIST, 'skeleton').accepts, ['antd-skeleton']);
    assert.equal(LIST.anatomy.find(a => a.id === 'listBox').hideWhen, 'loading');
    assert.deepEqual(slot(LIST, 'loadMore').accepts, ['button']);
    assert.deepEqual(slot(LIST, 'loadMore').shownWhen, { prop: 'hasLoadMore', is: true });
    assert.equal(slot(LIST_ITEM, 'extra').holds, 'content');
    assert.equal(LIST_ITEM.props.hasExtra.default, false);
});
