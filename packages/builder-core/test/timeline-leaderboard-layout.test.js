import assert from 'node:assert/strict';
import { test } from 'node:test';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { generateComponent } from '../src/behavior-engine/codegen.js';
import { modelFor } from './helpers/box-template.js';

const cssOf = id => {
    const template = TEMPLATES.get(id), m = modelFor(template);
    return generateComponent(m.template ?? template, m.binding, m.variables, 'X', m.frame, pid => m.created.filter(n => n.parentId === pid)).files['X.css'];
};

test('a Timeline dot sits in the middle of the title line: an inset per Size, none for a dot of your own', () => {
    const t = TEMPLATES.get('antd-timeline-item');
    assert.equal(t.display.dotBox.paddingTop, 'dotInset');
    // (line height - dot) / 2 over the five Sizes: (16-6), (20-8), (20-10), (24-12), (24-14).
    assert.deepEqual(['xs', 'sm', 'md', 'lg', 'xl'].map(s => t.tokenRoles.dotInset[s]), ['space-5', 'space-6', 'space-5', 'space-6', 'space-5']);
    assert.deepEqual(t.persistentStates.customDot.tokens, { dotInset: 'noInset' });
    assert.match(cssOf('antd-timeline-item'), /padding-block-start/);
});

test('a Leaderboard\'s entries fill its width, with a gap between them', () => {
    const t = TEMPLATES.get('antd-leaderboard');
    assert.equal(t.anatomy[0].fill, true);
    assert.equal(t.slots[0].fillCounter, true);
    assert.equal(t.display.itemsBox.gap, 'listGap');
    assert.match(cssOf('antd-leaderboard'), /\.antd-leaderboard \.antd-leaderboard-itemsBox > \* \{\n  align-self: stretch;\n  width: auto;\n\}/);
});

test('a Leaderboard entry\'s place has one width, so the avatars line up', () => {
    assert.equal(TEMPLATES.get('antd-leaderboard-entry').display.rankBox.minWidth, 'rankWidth');
});
