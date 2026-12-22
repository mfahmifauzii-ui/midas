// A chip field in Play: Enter or a comma makes a chip of the typed word, Backspace in an empty field takes the last chip away, the limit and repeats are the box's.
import test from 'node:test';
import assert from 'node:assert/strict';
import { chipsKey } from '../src/prototype/chips.js';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { validateTemplateSchema } from '../src/behavior-engine/validate-schema.js';

function chip(text) {
    const attrs = new Map();
    const style = new Map();
    const label = { children: [], textContent: text };
    const el = {
        label, children: [],
        hasAttribute: n => attrs.has(n), setAttribute: (n, v) => attrs.set(n, v), removeAttribute: n => attrs.delete(n),
        style: { removeProperty: n => style.delete(n) },
        querySelectorAll: () => [label],
        cloneNode() { return chip(label.textContent); },
        remove() { const i = el.parent.children.indexOf(el); if (i >= 0) el.parent.children.splice(i, 1); },
    };
    return el;
}
function field({ texts = ['a', 'b'], max, duplicates, value = '' } = {}) {
    const boxAttrs = new Map([['data-chips', '']]);
    if (max !== undefined) boxAttrs.set('data-chips-max', String(max));
    if (duplicates) boxAttrs.set('data-chips-duplicates', '');
    const box = { children: [], hasAttribute: n => boxAttrs.has(n), getAttribute: n => boxAttrs.get(n) ?? null, appendChild(c) { c.parent = box; box.children.push(c); } };
    for (const t of texts) box.appendChild(chip(t));
    const root = { querySelector: () => box };
    const input = { tagName: 'INPUT', value, closest: () => root, hasAttribute: () => false };
    return { input, box, texts: () => box.children.map(c => c.label.textContent) };
}

test('Enter or a comma turns the typed word into a chip and clears the field', () => {
    const f = field({ value: ' c ' });
    assert.equal(chipsKey(f.input, 'Enter'), true);
    assert.deepEqual(f.texts(), ['a', 'b', 'c']);
    assert.equal(f.input.value, '');
    f.input.value = 'd';
    assert.equal(chipsKey(f.input, ','), true);
    assert.deepEqual(f.texts(), ['a', 'b', 'c', 'd']);
});

test('Enter with nothing typed is left to the browser; a comma with nothing typed is swallowed', () => {
    const f = field();
    assert.equal(chipsKey(f.input, 'Enter'), false);
    assert.equal(chipsKey(f.input, ','), true);
    assert.deepEqual(f.texts(), ['a', 'b']);
});

test('Max chips stops the adding, a repeat needs Allow duplicates', () => {
    const full = field({ max: 2, value: 'c' });
    chipsKey(full.input, 'Enter');
    assert.deepEqual(full.texts(), ['a', 'b']);
    const again = field({ value: 'a' });
    chipsKey(again.input, 'Enter');
    assert.deepEqual(again.texts(), ['a', 'b']);
    const allowed = field({ duplicates: true, value: 'a' });
    chipsKey(allowed.input, 'Enter');
    assert.deepEqual(allowed.texts(), ['a', 'b', 'a']);
});

test('Backspace in an empty field takes the last chip; with a word typed it is an ordinary key; a dismissed chip is not counted', () => {
    const f = field();
    assert.equal(chipsKey(f.input, 'Backspace'), true);
    assert.deepEqual(f.texts(), ['a']);
    f.input.value = 'x';
    assert.equal(chipsKey(f.input, 'Backspace'), false);
    const gone = field({ max: 2, value: 'c' });
    gone.box.children[0].setAttribute('data-dismissed', '');
    chipsKey(gone.input, 'Enter');
    assert.deepEqual(gone.texts(), ['a', 'b', 'c']);
});

test('a box emptied by Backspace still grows from the chip it last held', () => {
    const f = field({ texts: ['a'] });
    chipsKey(f.input, 'Backspace');
    assert.deepEqual(f.texts(), []);
    f.input.value = 'z';
    chipsKey(f.input, 'Enter');
    assert.deepEqual(f.texts(), ['z']);
});

test('the ChipInput names its chips box and validates', () => {
    const t = TEMPLATES.get('antd-chip-input');
    assert.deepEqual(t.slots.find(s => s.id === 'chips').chips, { max: 'maxChips', duplicates: 'allowDuplicates' });
    assert.deepEqual(validateTemplateSchema(t, { templateIds: new Set(TEMPLATES.keys()), schemas: TEMPLATES }), []);
});
