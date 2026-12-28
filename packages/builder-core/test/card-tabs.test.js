import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CARD } from '../src/templates/card.js';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { validateTemplateSchema } from '../src/behavior-engine/validate-schema.js';

test('antd Card tabList: a Tabs under the head while Has tabs is on', () => {
    assert.deepEqual(validateTemplateSchema(CARD, { templateIds: new Set(TEMPLATES.keys()) }), []);
    assert.equal(CARD.props.hasTabs.default, false);
    const slot = CARD.slots.find(s => s.id === 'tabs');
    assert.deepEqual([slot.accepts, slot.parent, slot.seed[0].template], [['antd-tabs'], 'tabsBox', 'antd-tabs']);
    const ids = CARD.anatomy.map(a => a.id);
    assert.ok(ids.indexOf('header') < ids.indexOf('tabsBox') && ids.indexOf('tabsBox') < ids.indexOf('bodyBox'));
});
