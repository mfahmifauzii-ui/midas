// Anchor: a column of Anchor Links, the first active, the ink line at each link's left edge turning brand while it is active.
import test from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { validateTemplateSchema } from '../src/behavior-engine/validate-schema.js';

test('the Anchor and its link validate; the link draws its left side only and is exclusive in its box', () => {
    const opts = { templateIds: new Set(TEMPLATES.keys()), schemas: TEMPLATES };
    const anchor = TEMPLATES.get('antd-anchor'), link = TEMPLATES.get('antd-anchor-link');
    for (const t of [anchor, link]) assert.deepEqual(validateTemplateSchema(t, opts), [], t.id);
    assert.equal(link.rootStrokeSides, 'left');
    assert.deepEqual(link.toggle, { prop: 'active', once: true, exclusive: true, aria: 'selected' });
    assert.deepEqual(link.persistentStates.active.tokens, { fg: 'fg-active', indicator: 'indicator-active' });
    const [links] = anchor.slots;
    assert.deepEqual([links.accepts, links.start, links.selected], [['antd-anchor-link'], 3, 'active']);
});
