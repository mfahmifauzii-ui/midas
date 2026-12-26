// Search (antd Input.Search): an Input joined to its search button in one compact bar; enterButton makes the button the primary one.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { validateTemplateSchema } from '../src/behavior-engine/validate-schema.js';
import { generateComponent } from '../src/behavior-engine/codegen.js';
import { modelFor } from './helpers/box-template.js';

const search = TEMPLATES.get('antd-search');

test('Search is registered and valid: an Input and a search button in one joined bar, the Input filling the row', () => {
    assert.equal(search.name, 'Search Field');
    assert.deepEqual(validateTemplateSchema(search, { templateIds: new Set(TEMPLATES.keys()) }), []);
    const content = search.slots[0];
    assert.deepEqual(content.seed.map(s => [s.template, s.fill ?? false, s.icon ?? null]), [['input', true, null], ['icon-button', false, 'search']]);
    assert.deepEqual(search.joint, { box: 'searchBar', inner: [] });
    assert.equal(search.tokenRoles.gap, 'gap-overlap');
});

test('enterButton makes the button antd\'s primary one; placeholder and clear reach the Input, loading the button, disabled both', () => {
    const p = search.slots[0].propagate;
    assert.deepEqual(p.enterButton, { prop: 'variant', map: { true: 'solid', false: 'outlined' }, only: ['icon-button', 'button'] });
    assert.deepEqual(p.enterColor, { from: 'enterButton', prop: 'color', map: { true: 'primary', false: 'default' }, only: ['icon-button', 'button'] });
    assert.equal(p.placeholder, 'placeholder');
    assert.deepEqual(p.disabled.map, { true: true, false: false });
});

test('the joined bar squares the corners where the Input and the button meet, always across', () => {
    const model = modelFor(search);
    const css = generateComponent(search, model.binding, model.variables, 'Search', model.frame, id => model.created.filter(n => n.parentId === id)).files['Search.css'];
    assert.match(css, /\.antd-search > \.antd-search-searchBar > \*:not\(:first-child\) \{\n  border-top-left-radius: 0 !important;/);
    assert.doesNotMatch(css, /data-undefined/);
});
