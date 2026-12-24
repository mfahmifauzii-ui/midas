// Select showSearch (antd): typing in the open trigger keeps the options that hold the text; none left shows notFoundContent.
import test from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { popupAttrsOf } from '../src/behavior-engine/display.js';
import { resolveProps } from '../src/index.js';
import { filterOptions } from '../src/prototype/search.js';

const option = label => {
    const attrs = new Map();
    return {
        textContent: label, style: { display: '' }, removed: false, parent: null,
        setAttribute: (n, v) => attrs.set(n, v), hasAttribute: n => attrs.has(n), getAttribute: n => attrs.get(n) ?? null, removeAttribute: n => attrs.delete(n),
        cloneNode() { return option(this.textContent); }, remove() { this.parent.children.splice(this.parent.children.indexOf(this), 1); },
        querySelector: () => null,
    };
};
const boxOf = labels => {
    const box = { children: [], getAttribute: n => (n === 'data-popup-not-found' ? 'Not Found' : null), append(c) { c.parent = this; this.children.push(c); } };
    for (const l of labels) box.append(option(l));
    return box;
};
const shown = box => box.children.filter(c => c.style.display !== 'none').map(c => c.textContent);

test('typing keeps the options holding the text, case ignored', () => {
    const box = boxOf(['Jakarta', 'Bandung', 'Bogor']);
    filterOptions(box, 'b');
    assert.deepEqual(shown(box), ['Bandung', 'Bogor']);
    filterOptions(box, '');
    assert.deepEqual(shown(box), ['Jakarta', 'Bandung', 'Bogor']);
});

test('no match shows notFoundContent, disabled, and it goes when something matches again', () => {
    const box = boxOf(['Jakarta']);
    filterOptions(box, 'zz');
    assert.deepEqual(shown(box), ['Not Found']);
    assert.equal(box.children.at(-1).hasAttribute('aria-disabled'), true);
    filterOptions(box, 'jak');
    assert.deepEqual(shown(box), ['Jakarta']);
    assert.equal(box.children.length, 1);
});

test('the popup box says it is searchable only while showSearch is on', () => {
    const select = TEMPLATES.get('antd-select');
    assert.equal(popupAttrsOf(select, 'optionsBox', resolveProps(select, { showSearch: false }))['data-popup-search'], undefined);
    const on = popupAttrsOf(select, 'optionsBox', resolveProps(select, { showSearch: true, notFoundContent: 'Kosong' }));
    assert.equal(on['data-popup-search'], '');
    assert.equal(on['data-popup-not-found'], 'Kosong');
});
