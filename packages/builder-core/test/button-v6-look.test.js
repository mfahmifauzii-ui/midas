// Button's look as antd v6 (button/style): the resting shadow of solid and bordered buttons, the disabled border, the text variant's hover fill and the default Color's hovers.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { generateComponent } from '../src/behavior-engine/codegen.js';
import { buttonModel } from '../../../scripts/button-model.mjs';

const button = TEMPLATES.get('button');
const roles = button.tokenRoles;
const bm = buttonModel();
const css = generateComponent(button, bm.binding, { collections: bm.collections, items: bm.items }, 'Button', { id: 'm', name: 'Button', type: 'frame', layout: 'horizontal' }, () => []).files['Button.css'];

test('solid, outlined and dashed cast the Color\'s 2px shadow; filled, text, link, ghost and disabled cast none', () => {
    assert.equal(button.display.root.shadow, 'shadow');
    for (const v of ['outlined', 'dashed', 'solid']) assert.equal(roles.shadow[v], './color-shadow', v);
    for (const v of ['filled', 'text', 'link']) assert.equal(roles.shadow[v] ?? roles.shadow.default, 'shadow-none', v);
    assert.deepEqual(roles['color-shadow'], { default: 'shadow-button-default', primary: 'shadow-button-primary', danger: 'shadow-button-danger' });
    assert.equal(button.persistentStates.ghost.tokens.shadow, 'shadow-off');
    assert.equal(button.persistentStates.disabled.tokens.shadow, 'shadow-off');
    assert.match(css, /box-shadow: var\(--button-shadow\)/);
    assert.match(css, /--button-shadow: 0px 2px 0px 0px #00000005/);
});

test('disabled draws the neutral border, and text and link stay clear', () => {
    assert.equal(button.persistentStates.disabled.tokens.border, 'border-disabled');
    for (const v of ['outlined', 'dashed', 'solid', 'filled']) {
        assert.equal(roles['border-disabled'][v] ?? roles['border-disabled'].default, 'border', v);
        assert.equal(roles['bg-disabled'][v] ?? roles['bg-disabled'].default, 'bg-disabled', v);
    }
    for (const v of ['text', 'link']) {
        assert.equal(roles['border-disabled'][v], 'transparent', v);
        assert.equal(roles['bg-disabled'][v], 'transparent', v);
    }
});

test('the text variant hovers and presses on the Color\'s light fill; default keeps its text colour there, outlined and link turn brand', () => {
    assert.equal(roles['bg-hover'].text, './color-text-bg-hover');
    assert.equal(roles['bg-active'].text, './color-text-bg-active');
    assert.equal(roles['bg-active'].filled, './color-bg-active');
    assert.deepEqual([roles['fg-hover'].outlined, roles['fg-hover'].link, roles['fg-hover'].text], ['./color-hover', './color-hover', './color-text-hover']);
    assert.deepEqual([roles['fg-active'].outlined, roles['fg-active'].link, roles['fg-active'].text], ['./color-active', './color-active', './color-text-active']);
    assert.equal(roles['color-text-hover'].default, 'text');
    assert.equal(roles['color-text-active'].default, 'text');
});

test('the default Color fills as antd: neutral fills when filled or text, a neutral solid on hover and press', () => {
    const pick = token => roles[token].default;
    assert.deepEqual(['color-bg', 'color-bg-hover', 'color-bg-active'].map(pick), ['fill-tertiary', 'fill-secondary', 'fill']);
    assert.deepEqual(['color-text-bg-hover', 'color-text-bg-active'].map(pick), ['fill-tertiary', 'fill']);
    assert.deepEqual(['color-solid-hover', 'color-solid-active'].map(pick), ['solid-hover', 'solid-active']);
    assert.deepEqual(['color-bg-active', 'color-text-bg-active'].map(t => [roles[t].primary, roles[t].danger]), [['preset-primary-border', 'preset-danger-border'], ['preset-primary-border', 'preset-danger-border']]);
});
