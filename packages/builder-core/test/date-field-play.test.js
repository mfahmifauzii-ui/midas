// A picker writes the chosen date into its trigger's text, which Play finds by the class its root names (`data-date-text`).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { playRootOf } from './helpers/play-root.js';

test('the text a picker writes into carries the class the picker names', () => {
    for (const id of ['antd-date-picker', 'antd-time-picker']) {
        const { root } = playRootOf(TEMPLATES.get(id), {});
        const classes = [];
        const walk = el => { classes.push(...String(el.attrs.class ?? '').split(' ')); el.children.forEach(walk); };
        root.children.forEach(walk);
        assert.ok(classes.includes(root.attrs['data-date-text']), `${id}: ${root.attrs['data-date-text']}`);
    }
});
