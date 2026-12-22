// Multi Select: the Select's trigger and popup with any number of options active; the trigger text joins their labels, a pick leaves the list open.
import test from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { validateTemplateSchema } from '../src/behavior-engine/validate-schema.js';
import { applyMirror } from '../src/prototype/mirror.js';

test('the Multi Select and its option validate; the option toggles freely and the list stays open on a pick', () => {
    const select = TEMPLATES.get('antd-multi-select'), option = TEMPLATES.get('antd-multi-select-option');
    for (const t of [select, option]) assert.deepEqual(validateTemplateSchema(t, { templateIds: new Set(TEMPLATES.keys()), schemas: TEMPLATES }), [], t.id);
    assert.deepEqual(option.toggle, { prop: 'active', aria: 'selected' });
    const [options] = select.slots;
    assert.deepEqual(options.accepts, ['antd-multi-select-option']);
    assert.deepEqual(options.multiple, { separator: ', ', empty: 'Select options' });
    assert.equal(select.popups[0].closeOnPick, false);
    assert.equal(TEMPLATES.get('antd-select').slots[0].multiple, undefined);
    assert.equal(TEMPLATES.get('antd-select').popups[0].closeOnPick, true);
});

function option(text, on) {
    const attrs = new Map(on ? [['data-active', '']] : []);
    const label = { textContent: text };
    return { hasAttribute: n => attrs.has(n), getAttribute: n => (n === 'data-toggle' ? 'data-active' : null), setAttribute: (n, v) => attrs.set(n, v), removeAttribute: n => attrs.delete(n), querySelector: () => label, parentElement: null };
}
function list(items) {
    const target = { textContent: '' };
    const attrs = { 'data-mirror-label': 'label', 'data-mirror-join': ', ', 'data-mirror-empty': 'Select options' };
    const box = { children: items, getAttribute: n => attrs[n] ?? null, hasAttribute: n => n in attrs, parentElement: { querySelector: () => target } };
    for (const item of items) item.parentElement = box;
    return { target };
}

test('the trigger shows every selected label in order, or the empty text while none is', () => {
    const items = [option('A', false), option('B', true), option('C', true)];
    const { target } = list(items);
    applyMirror(items[1]);
    assert.equal(target.textContent, 'B, C');
    items[1].removeAttribute('data-active'); items[2].removeAttribute('data-active');
    applyMirror(items[1]);
    assert.equal(target.textContent, 'Select options');
});
