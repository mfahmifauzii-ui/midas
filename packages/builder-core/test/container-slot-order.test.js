// In a container, a content slot comes after every part of the anatomy, as Play and the export draw it: the rank of a Leaderboard Entry is before its avatar.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { modelFor, instanceFor } from './helpers/box-template.js';
import { planAnatomy } from '../src/behavior-engine/anatomy.js';
import { resolveProps } from '../src/behavior-engine/instance-props.js';

test('a managed text goes before the content slot of its container', () => {
    const nodes = instanceFor(modelFor(TEMPLATES.get('antd-leaderboard-entry')), {});
    const lead = nodes.find(n => (n.behavior?.group ?? n.name) === 'lead');
    const inside = nodes.filter(n => n.parentId === lead.id).map(n => n.behavior?.slot ?? n.propBind?.slot);
    assert.deepEqual(inside, ['rankBox', 'avatar']);
});

test('a content slot the props add lands among its container\'s slots in the template\'s order', () => {
    const template = TEMPLATES.get('antd-filter-bar');
    const values = resolveProps(template, { withDateRange: true, withCompare: true, withRefresh: true });
    const children = [{ id: 'box', slot: null, name: 'controlsBox' }, { id: 'p', slot: 'presets', name: 'Presets', parent: 'controlsBox' }, { id: 'a', slot: 'actions', name: 'Actions', parent: 'controlsBox' }];
    // The ops run in order: each index is a place in the container as it stands then.
    const inside = ['presets', 'actions'];
    for (const op of planAnatomy(template, values, children)) if (op.op === 'insert' && op.parent === 'controlsBox') inside.splice(op.index, 0, op.slot);
    assert.deepEqual(inside, ['lastUpdated', 'presets', 'dateRange', 'compare', 'refresh', 'actions']);
});
