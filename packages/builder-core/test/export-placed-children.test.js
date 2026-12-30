import assert from 'node:assert/strict';
import { test } from 'node:test';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { generateComponent } from '../src/behavior-engine/codegen.js';
import { modelFor } from './helpers/box-template.js';

const jsxOf = id => {
    const template = TEMPLATES.get(id), m = modelFor(template);
    const files = generateComponent(m.template ?? template, m.binding, m.variables, 'X', m.frame, pid => m.created.filter(n => n.parentId === pid)).files;
    return files['X.jsx'] ?? files['X.tsx'];
};

test('the export gives a host\'s items what the box gives its own: the owner\'s props and the value of their place', () => {
    const steps = jsxOf('antd-steps');
    assert.match(steps, /placed\(children, /);
    assert.match(steps, /dot: progressDot/);
    assert.match(steps, /last: i === count - 1/);
    assert.match(steps, /first: i === 0/);
    assert.match(steps, /number: numbered \? String\(i \+ Number\(initial\) \+ 1\) : undefined/);
    assert.match(steps, /status: i < current \? 'finish' : i === current \? status : 'wait'/);
    assert.match(jsxOf('antd-timeline'), /last: !pending && i === count - 1/);
    assert.match(jsxOf('antd-leaderboard'), /highlighted: i < Number\(highlightTop\)/);
});

test('a box that writes nothing on its items draws them as given', () => {
    assert.doesNotMatch(jsxOf('antd-card'), /placed\(/);
});

test('a Calendar still draws its own grid when the host gives no rows', () => {
    const template = TEMPLATES.get('antd-calendar'), m = modelFor(template);
    const rowModels = new Map(['antd-calendar-row', 'antd-day-cell'].map(id => [id, modelFor(TEMPLATES.get(id))]));
    const composed = id => { const own = rowModels.get(id); return own && { binding: own.binding, variables: own.variables }; };
    const files = generateComponent(m.template ?? template, m.binding, m.variables, 'Calendar', m.frame, pid => m.created.filter(n => n.parentId === pid), { composed }).files;
    assert.match(files['Calendar.jsx'] ?? files['Calendar.tsx'], /\?\? calendarRows\}/);
});
