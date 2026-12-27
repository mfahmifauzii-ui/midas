// The look of Checkbox, Radio and Switch as antd v6 (checkbox, radio and switch styles): the checked hovers, the filled checked radio, the disabled Switch and Radio.Button.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES } from '../src/index.js';
import { generateComponent } from '../src/behavior-engine/codegen.js';
import { modelFor } from './helpers/box-template.js';

const [checkbox, radio, sw] = ['checkbox', 'radio', 'switch'].map(id => TEMPLATES.get(id));
const HOVER = { default: 'solid-hover', primary: 'brand-hover', danger: 'danger-hover' };
const cssOf = (template, name) => {
    const m = modelFor(template);
    const out = generateComponent(template, m.binding, m.variables, name, m.frame, id => m.created.filter(n => n.parentId === id));
    assert.deepEqual(out.problems, []);
    return out.files[`${name}.css`];
};

test('a checked Checkbox hovers on the lighter accent with no border', () => {
    assert.deepEqual(checkbox.persistentStates.checked.previews, { hover: { 'box-bg': 'box-bg-checked-hover', 'box-border': 'box-border-checked-hover' } });
    assert.deepEqual(checkbox.tokenRoles['box-bg-checked-hover'], HOVER);
    assert.equal(checkbox.tokenRoles['box-border-checked-hover'], 'transparent');
    assert.match(cssOf(checkbox, 'Checkbox'), /\[data-checked\]:hover:not\(\[aria-disabled="true"\]\) \{\n  --checkbox-box-bg: var\(--checkbox-box-bg-checked-hover\)/);
});

test('a checked Radio is filled with the accent under a light 6px dot, and hovers lighter', () => {
    assert.deepEqual(radio.persistentStates.checked.tokens, { 'box-bg': 'box-bg-checked', 'box-border': 'box-border-checked' });
    assert.deepEqual(radio.tokenRoles['box-bg-checked'], radio.tokenRoles['box-border-checked']);
    assert.equal(radio.tokenRoles['dot-fg'], 'bg');
    assert.equal(radio.tokenRoles.indicatorSize, 'dot-size');
    assert.deepEqual(radio.tokenRoles['box-bg-checked-hover'], HOVER);
    assert.deepEqual(radio.persistentStates.checked.previews, { hover: { 'box-bg': 'box-bg-checked-hover', 'box-border': 'box-border-checked-hover' } });
});

test('a checked Radio.Button hovers in the accent hover, and a disabled one is neutral', () => {
    const { buttonChecked, solidChecked, disabled, buttonDisabledChecked } = radio.persistentStates;
    assert.deepEqual(buttonChecked.previews, { hover: { 'root-border': 'accent-hover', fg: 'accent-hover' } });
    assert.deepEqual(solidChecked.previews, { hover: { 'root-bg': 'accent-hover', 'root-border': 'accent-hover', fg: 'accent-text' } });
    assert.equal(disabled.tokens['root-border'], 'button-border');
    assert.deepEqual(buttonDisabledChecked.tokens, { 'root-bg': 'button-bg-disabled-checked' });
    assert.equal(radio.tokenRoles['button-bg-disabled-checked'], 'fill');
    const names = Object.keys(radio.persistentStates);
    assert.ok(names.indexOf('buttonDisabledChecked') > names.indexOf('disabled'));
});

test('a checked Switch hovers lighter; a disabled one keeps its colours and dims as antd, without the handle shadow', () => {
    assert.deepEqual(sw.persistentStates.checked.previews, { hover: { 'track-bg': 'track-bg-checked-hover' } });
    assert.deepEqual(sw.tokenRoles['track-bg-checked-hover'], HOVER);
    assert.deepEqual(sw.persistentStates.disabled.tokens, { 'handle-shadow': 'handle-shadow-off' });
    assert.deepEqual(sw.persistentStates.checkedDisabled.tokens, { 'track-bg': 'track-bg-checked' });
    assert.equal(sw.tokenRoles['handle-shadow-off'], 'shadow-none');
    assert.equal(sw.tokenRoles.textTypography, 'text-xs');
    assert.deepEqual(sw.element.dimmedBy, ['disabled']);
    const css = cssOf(sw, 'Switch');
    assert.match(css, /\.switch\[data-blocked\]:not\(:disabled\), \.switch:disabled \{\n {2}background-color: color-mix\(in srgb, var\(--switch-track-bg\) 65%, #ffffff\);/);
    assert.match(css, /\.switch\[data-blocked\]:not\(:disabled\) > \*, \.switch:disabled > \* \{\n {2}opacity: 0.65;/);
});

test('a disabled Switch is dimmed on the canvas, a loading one too', () => {
    assert.deepEqual(sw.props.dimmed.derived, { when: { any: [{ prop: 'loading', is: true }, { prop: 'disabled', is: true }] } });
    assert.deepEqual(sw.props.dimmed.node, { key: 'root', field: 'opacity' });
    assert.equal(sw.props.loading.node, undefined);
});
