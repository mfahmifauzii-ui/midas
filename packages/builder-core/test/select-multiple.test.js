// Select mode multiple (antd): any number of options active; the trigger text joins their labels, a pick leaves the list open.
import test from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { validateTemplateSchema } from '../src/behavior-engine/validate-schema.js';
import { resolveProps } from '../src/behavior-engine/instance-props.js';
import { applyMirror } from '../src/prototype/mirror.js';
import { applyToggle } from '../src/prototype/toggle.js';
import { closeOnPick } from '../src/prototype/popup.js';

test('the Select takes any number of options in mode multiple', () => {
    const select = TEMPLATES.get('antd-select');
    assert.deepEqual(validateTemplateSchema(select, { templateIds: new Set(TEMPLATES.keys()), schemas: TEMPLATES }), []);
    const [options] = select.slots;
    assert.deepEqual(options.multiple, { when: 'multi', separator: ', ' });
    assert.equal(resolveProps(select, {}).multi, false);
    assert.equal(resolveProps(select, { mode: 'multiple' }).multi, true);
    assert.equal(TEMPLATES.has('antd-multi-select'), false);
});

test('an option of a multiple box toggles off again and leaves the others on', () => {
    const items = [option('A', true), option('B', false)];
    list(items);
    applyToggle(items[1]);
    assert.equal(items[0].hasAttribute('data-active'), true);
    assert.equal(items[1].hasAttribute('data-active'), true);
    applyToggle(items[1]);
    assert.equal(items[1].hasAttribute('data-active'), false);
});

test('a pick in a multiple box leaves it open', () => {
    const items = [option('A', true)];
    const { box } = list(items);
    box.getAttribute = n => (n === 'data-popup-pick' ? 'close' : n === 'data-mirror-many' ? '' : null);
    box.hasAttribute = n => n === 'data-mirror-many';
    closeOnPick(items[0]);
    assert.equal(box.closed, undefined);
});

function option(text, on) {
    const attrs = new Map([['data-toggle', 'data-active'], ['data-toggle-once', ''], ['data-toggle-exclusive', ''], ...(on ? [['data-active', '']] : [])]);
    const label = { textContent: text };
    return { hasAttribute: n => attrs.has(n), getAttribute: n => attrs.get(n) ?? null, style: {}, setAttribute: (n, v) => attrs.set(n, v), removeAttribute: n => attrs.delete(n), querySelector: () => label, parentElement: null };
}
function list(items) {
    const target = { textContent: '' };
    const attrs = { 'data-mirror-many': '', 'data-mirror-label': 'label', 'data-mirror-join': ', ', 'data-mirror-empty': 'Select options' };
    const box = { children: items, getAttribute: n => attrs[n] ?? null, hasAttribute: n => n in attrs, parentElement: { querySelector: () => target } };
    for (const item of items) item.parentElement = box;
    return { target, box };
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

function chipSetup() {
    const items = [option('A', true), option('B', false)];
    const chips = [{ style: { display: '' } }, { style: { display: 'none' } }];
    const { box } = list(items);
    box.parentElement.querySelector = q => (q === '[data-chips-of]' ? { children: chips } : { textContent: '' });
    return { items, chips, box };
}

test('the chip of an option shows while the option is chosen', () => {
    const { items, chips } = chipSetup();
    items[1].setAttribute('data-active', '');
    applyMirror(items[1]);
    assert.deepEqual(chips.map(c => c.style.display), ['', '']);
    items[0].removeAttribute('data-active');
    applyMirror(items[0]);
    assert.deepEqual(chips.map(c => c.style.display), ['none', '']);
});

test('the Select holds a chips box in mode multiple, and the Cascader while multiple, its chips following the checkboxes', () => {
    const select = TEMPLATES.get('antd-select');
    assert.equal(select.slots.find(s => s.chipsOf === 'options').box, 'chipsBox');
    const cascader = TEMPLATES.get('antd-cascader');
    assert.deepEqual(cascader.anatomy.find(a => a.id === 'chipsBox').shownWhen, { prop: 'multi', is: true });
    assert.deepEqual(cascader.props.multi.derived, { when: { prop: 'multiple', is: true } });
    assert.equal(cascader.slots.find(s => s.chipsOf === 'options').checkedBy, 'check');
    assert.deepEqual(validateTemplateSchema(TEMPLATES.get('antd-cascader'), { templateIds: new Set(TEMPLATES.keys()), schemas: TEMPLATES }), []);
});
