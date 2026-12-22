// What was left of the Modula list: the Leaderboard ranks by score, the Goal Card derives its share from its figures, the Stat Card's trend starts with a Chart.
import test from 'node:test';
import assert from 'node:assert/strict';
import { numberIn, orderByScore, shareOfText } from '../src/behavior-engine/box-status.js';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { validateTemplateSchema } from '../src/behavior-engine/validate-schema.js';

test('the number in a score text is the first one, with thousands separators and a sign', () => {
    assert.equal(numberIn('1,240 pts'), 1240);
    assert.equal(numberIn('of 120'), 120);
    assert.equal(numberIn('-3.5%'), -3.5);
    assert.equal(numberIn('n/a'), null);
    assert.equal(numberIn(undefined), null);
});

test('the order of a ranking is the highest score first; equal scores and texts with no number keep their place', () => {
    assert.deepEqual(orderByScore(['10', '300', '20']), [1, 2, 0]);
    assert.deepEqual(orderByScore(['5', '5', '9']), [2, 0, 1]);
    assert.deepEqual(orderByScore(['n/a', '1', 'n/a']), [1, 0, 2]);
    assert.deepEqual(orderByScore([]), []);
});

test('a share is the current number over the target number as a whole percent, null without two usable numbers', () => {
    assert.deepEqual(shareOfText('48', 'of 120'), { percent: 40, text: '40%' });
    assert.deepEqual(shareOfText('1,500', 'of 1,000'), { percent: 150, text: '150%' });
    assert.equal(shareOfText('48', 'of 0'), null);
    assert.equal(shareOfText('', 'of 120'), null);
    assert.equal(shareOfText('48', ''), null);
});

test('the Leaderboard sorts its entries by their value, the Goal Card derives its share, the Stat Card trend is seeded with a Chart; all validate', () => {
    const opts = { templateIds: new Set(TEMPLATES.keys()), schemas: TEMPLATES };
    const board = TEMPLATES.get('antd-leaderboard'), goal = TEMPLATES.get('antd-goal-card'), stat = TEMPLATES.get('antd-stat-card');
    for (const t of [board, goal, stat]) assert.deepEqual(validateTemplateSchema(t, opts), [], t.id);
    assert.deepEqual(board.slots[0].sortBy, { prop: 'value', when: 'sortByScore' });
    assert.equal(board.props.sortByScore.default, true);
    assert.deepEqual(goal.share, { from: 'current', of: 'target', text: 'percent', slot: 'progress', prop: 'value', when: 'autoShare' });
    assert.equal(stat.slots.find(s => s.id === 'trend').seed[0].template, 'antd-chart');
});

test('a share that names a text prop that is not one is refused', () => {
    const goal = structuredClone(TEMPLATES.get('antd-goal-card'));
    goal.share = { ...goal.share, from: 'autoShare' };
    assert.match(validateTemplateSchema(goal, { templateIds: new Set(TEMPLATES.keys()), schemas: TEMPLATES }).join('\n'), /share from "autoShare" is not a text prop/);
});
