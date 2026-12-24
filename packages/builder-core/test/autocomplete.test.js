// Autocomplete: the Input family with a suggestion list; typing opens it and keeps the matching items, a pick writes the label into the field.
import test from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { validateTemplateSchema } from '../src/behavior-engine/validate-schema.js';
import { popupAttrsOf } from '../src/behavior-engine/display.js';
import { suggestInput, suggestPick } from '../src/prototype/suggest.js';

test('the Autocomplete validates, its popup opens on input, and the export keeps no state for it', async () => {
    const t = TEMPLATES.get('antd-autocomplete');
    assert.deepEqual(validateTemplateSchema(t, { templateIds: new Set(TEMPLATES.keys()), schemas: TEMPLATES }), []);
    assert.equal(t.popups[0].openOn, 'input');
    assert.equal(t.slots.find(s => s.id === 'options').suggest, true);
    const attrs = popupAttrsOf(t, 'optionsBox');
    assert.equal('data-popup-hover' in attrs, false);
    assert.equal('data-popup-input' in attrs, true);
    const { modelFor } = await import('./helpers/box-template.js');
    const { generateComponent, componentNameOf } = await import('../src/behavior-engine/codegen.js');
    const model = modelFor(t);
    const out = generateComponent(t, model.binding, model.variables, componentNameOf(t), model.frame, id => model.created.filter(n => n.parentId === id));
    assert.deepEqual(out.problems, []);
    const tsx = Object.entries(out.files).find(([name]) => /\.(tsx|jsx)$/.test(name))[1];
    assert.doesNotMatch(tsx, /setOpen|addEventListener/);
});

function item(text) {
    const attrs = new Map([['data-active', '']]);
    const label = { textContent: text };
    const style = new Map();
    return {
        hasAttribute: n => attrs.has(n), getAttribute: n => (n === 'data-toggle' ? 'data-active' : null), removeAttribute: n => attrs.delete(n),
        querySelector: () => label, parentElement: null, attrs,
        style: { set display(v) { style.set('display', v); }, get display() { return style.get('display') ?? ''; }, removeProperty: n => style.delete(n) },
    };
}
function field(texts) {
    const items = texts.map(item);
    const rootAttrs = new Map();
    const boxAttrs = new Map([['data-popup-input', ''], ['data-suggest-label', 'label'], ['data-popup', 'data-open']]);
    const root = { setAttribute: (n, v) => rootAttrs.set(n, v), removeAttribute: n => rootAttrs.delete(n), hasAttribute: n => rootAttrs.has(n), querySelector: sel => (sel === 'input' ? input : box) };
    const box = { children: items, hasAttribute: n => boxAttrs.has(n), getAttribute: n => boxAttrs.get(n) ?? null, closest: () => root };
    const input = { tagName: 'INPUT', value: '', closest: () => root, hasAttribute: () => false };
    for (const i of items) i.parentElement = box;
    return { input, items, root };
}

test('typing keeps the items that hold the text, ignoring case, and opens the list; no text or no match closes it', () => {
    const f = field(['Apple', 'Banana', 'Pineapple']);
    f.input.value = 'APP';
    assert.equal(suggestInput(f.input), true);
    assert.deepEqual(f.items.map(i => i.style.display), ['', 'none', '']);
    assert.equal(f.root.hasAttribute('data-open'), true);
    f.input.value = 'zzz';
    suggestInput(f.input);
    assert.equal(f.root.hasAttribute('data-open'), false);
    f.input.value = '';
    suggestInput(f.input);
    assert.equal(f.root.hasAttribute('data-open'), false);
});

test('a pick writes the label into the field, closes the list and leaves no item chosen', () => {
    const f = field(['Apple', 'Banana']);
    f.input.value = 'a';
    suggestInput(f.input);
    assert.equal(suggestPick(f.items[1]), true);
    assert.equal(f.input.value, 'Banana');
    assert.equal(f.root.hasAttribute('data-open'), false);
    assert.equal(f.items.some(i => i.hasAttribute('data-active')), false);
    assert.equal(suggestPick({ parentElement: { hasAttribute: () => false } }), false);
});
