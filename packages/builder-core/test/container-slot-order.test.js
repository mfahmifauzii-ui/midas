// In a container, a content slot comes after every part of the anatomy, as Play and the export draw it: the rank of a Leaderboard Entry is before its avatar.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { modelFor, instanceFor } from './helpers/box-template.js';

test('a managed text goes before the content slot of its container', () => {
    const nodes = instanceFor(modelFor(TEMPLATES.get('antd-leaderboard-entry')), {});
    const lead = nodes.find(n => (n.behavior?.group ?? n.name) === 'lead');
    const inside = nodes.filter(n => n.parentId === lead.id).map(n => n.behavior?.slot ?? n.propBind?.slot);
    assert.deepEqual(inside, ['rank', 'avatar']);
});
