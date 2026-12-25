// An icon whose colour token the disabled state does not swap (a Select's chevron) takes its disabled colour from the stylesheet while the component is disabled,
// as the canvas binds it; an icon whose colour the state already swaps (a Button's) gets no rule of its own.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { generateComponent, componentNameOf } from '../src/behavior-engine/codegen.js';
import { modelFor } from './helpers/box-template.js';

const cssOf = id => {
    const template = TEMPLATES.get(id), model = modelFor(template);
    return generateComponent(template, model.binding, model.variables, componentNameOf(template), model.frame, () => []).files[`${componentNameOf(template)}.css`];
};

test('a disabled Select draws its chevron, clear and prefix icons in the icon disabled colour', () => {
    const css = cssOf('antd-select');
    for (const slot of ['chevron', 'clear', 'prefixIcon']) assert.match(css, new RegExp(`\\.antd-select\\[aria-disabled="true"\\] \\.antd-select-${slot} \\{\\n  color: var\\(--antd-select-fg-disabled\\);`), slot);
});

test('an Input disables its clear icon through the inner control; a Button gets no icon rule, its disabled state already swaps the colour', () => {
    assert.match(cssOf('input'), /\.input:has\(:disabled\) \.input-clear \{\n  color: var\(--input-fg-disabled\);/);
    assert.doesNotMatch(cssOf('button'), /:disabled \.button-(iconStart|iconEnd) \{\n  color/);
});
