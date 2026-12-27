// The Input's variants follow antd v6 (components/input/style/variants.ts): outlined, filled, borderless and underlined.
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateComponent } from '../src/behavior-engine/codegen.js';
import { BUILT_IN_TEMPLATES } from '../src/behavior-engine/registry.js';
import { inputModel } from '../../../scripts/input-model.mjs';

const input = BUILT_IN_TEMPLATES.get('input');
const model = inputModel({});
const css = generateComponent(input, model.binding, { collections: model.collections, items: model.items }, 'Input', { id: 'm', name: 'Input', type: 'frame', layout: 'horizontal' }, () => []).files['Input.css'];
const combo = variant => `.input[data-variant="${variant}"][data-status="default"][data-size="md"]`;
const block = selector => css.split('\n\n').find(b => b.startsWith(`${selector} {`)) ?? '';
const guard = ':not(:has(:disabled)):not(:has([readonly]))';

test('Variant has antd v6 four modes, outlined first', () => {
    assert.deepEqual(input.props.variant.modes, ['outlined', 'filled', 'borderless', 'underlined']);
    assert.equal(input.props.variant.defaultMode, 'outlined');
});

test('each side draws its own width and takes it out of its own padding, so an underlined box is as tall as an outlined one', () => {
    const root = block('.input');
    assert.match(root, /border-width: var\(--input-border-top-width\) var\(--input-border-right-width\) var\(--input-border-bottom-width\) var\(--input-border-left-width\);/);
    for (const side of ['top', 'right', 'bottom', 'left']) {
        const pad = side === 'top' || side === 'bottom' ? 'padding-y' : 'padding-x';
        assert.match(root, new RegExp(`padding-${side}: max\\(0px, calc\\(var\\(--input-${pad}\\) - var\\(--input-border-${side}-width\\)\\)\\);`));
    }
    const under = block(combo('underlined'));
    assert.match(under, /--input-border-top-width: 0px;/);
    assert.match(under, /--input-border-left-width: 0px;/);
    assert.match(under, /--input-border-bottom-width: 1px;/);
    assert.match(under, /--input-radius: 0px;/, 'no corner');
    assert.match(block(combo('outlined')), /--input-border-top-width: 1px;/);
});

test('filled: the hover fill, then white with the focus border on focus, and no halo', () => {
    assert.match(block(`${combo('filled')}:hover${guard}`), /--input-bg: #0000000f;/);
    const focus = block(`${combo('filled')}:focus-within${guard}`);
    assert.match(focus, /--input-bg: #ffffff;/);
    assert.match(focus, /--input-border: #4096ff;/);
    assert.doesNotMatch(focus, /--input-outline-color/, 'no halo');
});

test('borderless rings for the keyboard alone, in the focus colour; outlined keeps its halo on any focus', () => {
    assert.equal(block(`${combo('borderless')}:focus-within${guard}`), '', 'a pointer focus draws nothing');
    assert.match(block(`${combo('borderless')}:has(:focus-visible)${guard}`), /--input-outline-color: var\(--input-outline-color-visible\);/);
    assert.match(block(combo('borderless')), /--input-outline-color-visible: #4096ff;/);
    assert.match(block(`${combo('outlined')}:focus-within${guard}`), /--input-outline-color: var\(--input-outline-color-active\);/);
});

test('a status colours the sides in every variant and the text in filled and borderless; filled rests on the status fill', () => {
    const at = (variant, status) => block(`.input[data-variant="${variant}"][data-status="${status}"][data-size="md"]`);
    assert.match(at('outlined', 'error'), /--input-affix-fg: #ff4d4f;/);
    assert.match(at('outlined', 'error'), /--input-fg: #18181b;/);
    assert.match(at('filled', 'error'), /--input-fg: #ff4d4f;/);
    assert.match(at('filled', 'error'), /--input-bg: #fff2f0;/);
    assert.match(at('borderless', 'warning'), /--input-fg: #faad14;/);
    assert.match(css, /\.input-prefixText \{[^}]*color: var\(--input-affix-fg\);/);
    assert.match(css, /\.input-count \{[^}]*color: var\(--input-count-fg\);/);
});
