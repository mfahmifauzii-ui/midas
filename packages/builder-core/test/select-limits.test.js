// Select maxCount and listHeight (antd).
import test from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { popupAttrsOf } from '../src/behavior-engine/display.js';
import { resolveProps } from '../src/index.js';
import { capChoices } from '../src/prototype/mirror.js';

const attrsOf = values => popupAttrsOf(TEMPLATES.get('antd-select'), 'optionsBox', resolveProps(TEMPLATES.get('antd-select'), values));

test('maxCount is said by a box that holds many only, listHeight by every list', () => {
    assert.equal(attrsOf({ mode: 'multiple', maxCount: 2 })['data-max-count'], '2');
    assert.equal(attrsOf({ mode: 'multiple' })['data-max-count'], undefined);
    assert.equal(attrsOf({ maxCount: 2 })['data-max-count'], undefined);
    assert.equal(attrsOf({})['data-popup-height'], '256');
});

test('at maxCount the options not chosen are disabled, and freed when one is dropped', () => {
    const option = chosen => {
        const attrs = new Map([['data-toggle', 'data-active'], ...(chosen ? [['data-active', '']] : [])]);
        return { setAttribute: (n, v) => attrs.set(n, v), getAttribute: n => attrs.get(n) ?? null, hasAttribute: n => attrs.has(n), removeAttribute: n => attrs.delete(n) };
    };
    const box = { children: [option(true), option(false)], getAttribute: n => (n === 'data-max-count' ? '1' : null) };
    capChoices(box);
    assert.equal(box.children[1].hasAttribute('disabled'), true);
    assert.equal(box.children[0].hasAttribute('disabled'), false);
    box.children[0].removeAttribute('data-active');
    capChoices(box);
    assert.equal(box.children[1].hasAttribute('disabled'), false);
});
