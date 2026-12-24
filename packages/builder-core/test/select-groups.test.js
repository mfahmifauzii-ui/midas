// Select option groups (antd): a heading names the options after it; it is never chosen, and it stays while one of them matches a search.
import test from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { validateTemplateSchema } from '../src/index.js';
import { filterOptions } from '../src/prototype/search.js';
import { capChoices } from '../src/prototype/mirror.js';

const option = (text, heading = false) => {
    const attrs = new Map([['data-toggle', 'data-active'], ...(heading ? [['data-heading', '']] : [])]);
    return { textContent: text, style: { display: '' }, hasAttribute: n => attrs.has(n), getAttribute: n => attrs.get(n) ?? null, setAttribute: (n, v) => attrs.set(n, v), removeAttribute: n => attrs.delete(n) };
};
const boxOf = (children, max = null) => ({ children, getAttribute: n => (n === 'data-max-count' ? max : null), hasAttribute: () => false, closest: () => null });
const shown = box => box.children.filter(c => c.style.display !== 'none').map(c => c.textContent);

test('an option can be a heading, which a click does not choose', () => {
    const template = TEMPLATES.get('antd-select-option');
    assert.deepEqual(validateTemplateSchema(template), []);
    assert.equal(template.props.heading.default, false);
    assert.equal(template.toggle.unless, 'heading');
});

test('a search keeps a heading only while an option under it matches', () => {
    const box = boxOf([option('Asia', true), option('Jakarta'), option('Tokyo'), option('Europe', true), option('Paris')]);
    filterOptions(box, 'par');
    assert.deepEqual(shown(box), ['Europe', 'Paris']);
    filterOptions(box, '');
    assert.equal(shown(box).length, 5);
});

test('maxCount never blocks a heading', () => {
    const chosen = option('Jakarta');
    chosen.setAttribute('data-active', '');
    const box = boxOf([option('Asia', true), chosen], '1');
    capChoices(box);
    assert.equal(box.children[0].hasAttribute('disabled'), false);
});
