// Select mode tags (antd): the typed text is an option of its own; choosing it keeps it, dropping it removes it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { popupAttrsOf } from '../src/behavior-engine/display.js';
import { resolveProps } from '../src/index.js';
import { filterOptions } from '../src/prototype/search.js';

const element = (text, children = []) => {
    const attrs = new Map();
    const el = {
        text, children, style: { display: '' }, parent: null,
        get textContent() { return this.children.length ? this.children.map(c => c.textContent).join('') : this.text; },
        set textContent(v) { this.text = v; },
        setAttribute: (n, v) => attrs.set(n, v), hasAttribute: n => attrs.has(n), getAttribute: n => attrs.get(n) ?? null, removeAttribute: n => attrs.delete(n),
        append(c) { c.parent = this; this.children.push(c); },
        remove() { this.parent.children.splice(this.parent.children.indexOf(this), 1); },
        cloneNode() { const copy = element(this.text, []); for (const c of this.children) copy.append(c.cloneNode()); for (const [n, v] of attrs) copy.setAttribute(n, v); return copy; },
        querySelector() { return this.children[0] ?? null; },
    };
    for (const c of [...children]) c.parent = el;
    return el;
};
const setup = () => {
    const option = label => { const o = element('', [element(label)]); o.setAttribute('data-toggle', 'data-active'); return o; };
    const box = element('', [option('One'), option('Two')]);
    const chips = element('', [element('', [element('One')]), element('', [element('Two')])]);
    const root = { querySelector: s => (s === '[data-chips-of]' ? chips : null) };
    box.closest = () => root;
    box.setAttribute('data-popup-tags', '');
    return { box, chips };
};
const shown = box => box.children.filter(c => c.style.display !== 'none').map(c => c.textContent);

test('mode tags holds many, is searchable and says so on its box', () => {
    const select = TEMPLATES.get('antd-select');
    const props = resolveProps(select, { mode: 'tags' });
    assert.equal(props.multi, true);
    const attrs = popupAttrsOf(select, 'optionsBox', props);
    assert.equal(attrs['data-popup-search'], '');
    assert.equal(attrs['data-popup-tags'], '');
    assert.equal(popupAttrsOf(select, 'optionsBox', resolveProps(select, { mode: 'multiple' }))['data-popup-tags'], undefined);
});

test('a typed text that is no option becomes one, with its chip, and goes when the text changes', () => {
    const { box, chips } = setup();
    filterOptions(box, 'On');
    assert.deepEqual(shown(box), ['One', 'On']);
    assert.equal(chips.children.length, 3);
    assert.equal(chips.children[2].textContent, 'On');
    filterOptions(box, 'One');
    assert.deepEqual(shown(box), ['One']);
    assert.equal(chips.children.length, 2);
});

test('a chosen tag stays; dropped, it goes', () => {
    const { box, chips } = setup();
    filterOptions(box, 'New');
    box.children[2].setAttribute('data-active', '');
    filterOptions(box, '');
    assert.deepEqual(shown(box), ['One', 'Two', 'New']);
    box.children[2].removeAttribute('data-active');
    filterOptions(box, '');
    assert.deepEqual(shown(box), ['One', 'Two']);
    assert.equal(chips.children.length, 2);
});
