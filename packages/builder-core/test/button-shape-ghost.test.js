// Button shape (default | circle | round) and ghost, as antd: markers that swap the radius, the padding across and the least width, and the fill, text and border colours.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { generateComponent } from '../src/behavior-engine/codegen.js';
import { buttonModel } from '../../../scripts/button-model.mjs';

const button = TEMPLATES.get('button');
const bm = buttonModel();
const files = generateComponent(button, bm.binding, { collections: bm.collections, items: bm.items }, 'Button', { id: 'm', name: 'Button', type: 'frame', layout: 'horizontal' }, () => []).files;

test('shape is antd\'s enum; round and circle are markers of the full radius, round half the height across, circle no padding and the height as its least width', () => {
    assert.deepEqual([button.props.shape.options, button.props.shape.default], [['default', 'circle', 'round'], 'default']);
    assert.deepEqual(button.persistentStates.isRound.tokens, { radius: 'radiusRound', paddingX: 'paddingXRound' });
    assert.deepEqual(button.persistentStates.isCircle.tokens, { radius: 'radiusRound', paddingX: 'paddingXNone', minWidth: 'height' });
    assert.equal(button.display.root.minWidth, 'minWidth');
    const css = files['Button.css'];
    assert.match(css, /\[data-size="md"\]\[data-is-round\] \{\n  --button-padding-x: 16px;\n  --button-radius: 9999px;\n\}/);
    assert.match(css, /\[data-size="md"\]\[data-is-circle\] \{\n  --button-padding-x: 0px;\n  --button-radius: 9999px;\n  --button-min-width: 32px;\n\}/);
    assert.match(files['Button.tsx'], /data-is-circle=\{isCircle \|\| undefined\}/);
});

test('ghost clears the fill and takes the Color\'s ghost colour for the text and the border; hover and press recolour the text and border only, disabled still wins', () => {
    assert.deepEqual(button.persistentStates.ghost.tokens, { bg: 'ghost-bg', fg: 'ghost-fg', border: 'ghost-border', shadow: 'shadow-off' });
    assert.deepEqual(Object.keys(button.persistentStates).at(-1), 'disabled');
    assert.deepEqual(button.tokenRoles['color-ghost'], { default: 'bg', primary: 'brand', danger: 'danger' });
    const css = files['Button.css'];
    assert.match(css, /\[data-variant="solid"\]\[data-color="primary"\]\[data-size="md"\]\[data-ghost\] \{\n  --button-bg: #00000000;\n  --button-fg: #4338ca;\n  --button-border: #4338ca;\n  --button-shadow: none;\n\}/);
    assert.match(css, /:hover:not\(\[data-ghost\]\):not\(:disabled\)/);
    assert.match(css, /\[data-size="md"\]\[data-ghost\]:hover:not\(:disabled\):not\(\[data-blocked\]\) \{\n  --button-fg: var\(--button-ghost-fg-hover\);\n  --button-border: var\(--button-ghost-fg-hover\);\n\}/);
    assert.match(css, /\[data-ghost\]:active:not\(:disabled\):not\(\[data-blocked\]\) \{\n  --button-fg: var\(--button-ghost-fg-active\);/);
    assert.match(css, /--button-ghost-fg-hover: #3730a3;/);
    assert.match(files['Button.tsx'], /ghost = false/);
});
