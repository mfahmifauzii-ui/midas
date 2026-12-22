import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Quantity Selector (Modula WDS QuantitySelector): a number between a minus button and a plus button. Appearance is outlined (a border), filled (a subtle fill, no border) or ghost (neither);
// Size is the five Midas steps (the control's height, which is also the width of each button). min, max and step are props: in Play a click on a button steps the value within the limits (the same
// press the InputNumber's arrows use), the button at a limit is muted and takes no click, and a blur commits the typed number. Controls off leaves the number alone. The export reports the press
// (`onStep`). Full width is the node's own sizing: set the root to Fill. Ant Design structure only.

/** The buttons are there: `noButtons` is read from the Controls prop, so the containers and the glyphs follow one switch. */
const BUTTONS_ON = { prop: 'noButtons', is: false };
/** A button: a square the height of the control that centres its glyph. */
const BUTTON = { kind: 'frame', layout: 'horizontal', primaryAlign: 'center', counterAlign: 'center', managed: true, shownWhen: BUTTONS_ON };

/** @type {TemplateSchema} */
export const QUANTITY_SELECTOR = {
    id: 'antd-quantity-selector',
    name: 'Quantity Selector',
    primarySlot: 'value',
    sampleProps: { value: '1' },
    isControl: true,
    element: { tag: 'div', attrs: { role: 'group' }, disabledState: 'disabled', blockClickProps: [] },
    anatomy: [
        { id: 'minusBox', ...BUTTON },
        { id: 'minus', kind: 'glyph', glyph: 'minus', parent: 'minusBox', optional: true, managed: true, shownWhen: BUTTONS_ON },
        { id: 'value', kind: 'control', optional: true, managed: true, typography: 'value', fill: true, shownWhen: { prop: 'value', empty: false } },
        { id: 'plusBox', ...BUTTON },
        { id: 'plus', kind: 'glyph', glyph: 'plus', parent: 'plusBox', optional: true, managed: true, shownWhen: BUTTONS_ON },
    ],
    icons: [],
    rootLayout: 'horizontal',
    rootAlign: 'center',
    rootPrimaryAlign: 'start',
    rootWidth: 140,
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        appearance: { source: 'variable', collection: 'Appearance', modes: ['outlined', 'filled', 'ghost'], defaultMode: 'outlined' },
        value: { source: 'literal', type: 'string', default: '1', node: { key: 'value', field: 'text' } },
        min: { source: 'literal', type: 'number', decimal: true, default: 0, atMost: 'max' },
        max: { source: 'literal', type: 'number', decimal: true, default: null },
        step: { source: 'literal', type: 'number', decimal: true, default: 1 },
        precision: { source: 'literal', type: 'number', default: null },
        controls: { source: 'literal', type: 'boolean', default: true },
        // True while the buttons are off (never stored): one switch drives the containers and the glyphs.
        noButtons: { source: 'literal', type: 'boolean', default: false, derived: { when: { prop: 'controls', is: false } } },
        // True while the value has reached a limit: it mutes the button, and is read from the value, never stored.
        atMin: { source: 'literal', type: 'boolean', default: false, derived: { value: 'value', limit: 'min', cmp: 'lte' } },
        atMax: { source: 'literal', type: 'boolean', default: false, derived: { value: 'value', limit: 'max', cmp: 'gte' } },
        disabled: { source: 'literal', type: 'boolean', default: false },
        readOnly: { source: 'literal', type: 'boolean', default: false },
    },
    tokens: {
        fromSize: ['height', 'valueTypography', 'glyphSize', 'borderWidth', 'radius', 'fg', 'fg-disabled', 'glyph-fg', 'glyph-fg-disabled', 'glyph-hover-fg', 'glyph-active-fg'],
        fromAppearance: ['bg', 'bg-disabled', 'border'],
    },
    tokenKinds: {
        height: 'length', valueTypography: 'typography', glyphSize: 'length', borderWidth: 'length', radius: 'length',
        fg: 'color', 'fg-disabled': 'color', 'glyph-fg': 'color', 'glyph-fg-disabled': 'color', 'glyph-hover-fg': 'color', 'glyph-active-fg': 'color',
        bg: 'color', 'bg-disabled': 'color', border: 'color',
    },
    tokenRoles: {
        height: { xs: 'height-xs', sm: 'height-sm', md: 'height', lg: 'height-lg', xl: 'height-xl', default: 'height' },
        valueTypography: roleLadder(['text-xs', 'text-sm', 'text-base', 'text-lg', 'text-xl']),
        glyphSize: roleLadder(['icon-xs', 'icon-sm', 'icon-md', 'icon-lg', 'icon-xl']),
        borderWidth: 'border-width',
        radius: 'radius',
        fg: 'fg',
        'fg-disabled': 'fg-disabled',
        'glyph-fg': 'fg-secondary',
        'glyph-fg-disabled': 'fg-disabled',
        'glyph-hover-fg': 'brand',
        'glyph-active-fg': 'brand-active',
        bg: { outlined: 'bg', filled: 'bg-subtle', ghost: 'transparent' },
        'bg-disabled': { outlined: 'bg-disabled', filled: 'bg-disabled', ghost: 'transparent' },
        border: { outlined: 'border', filled: 'transparent', ghost: 'transparent' },
    },
    persistentStates: {
        // Only says an attribute on the root: the buttons are off.
        noButtons: { prop: 'noButtons', tokens: {}, marker: true },
        // A button at its limit is muted (its glyph takes the disabled colour) and takes no click.
        atMin: { prop: 'atMin', tokens: { 'glyph-fg': 'glyph-fg-disabled' } },
        atMax: { prop: 'atMax', tokens: { 'glyph-fg': 'glyph-fg-disabled' } },
        disabled: { prop: 'disabled', tokens: { fg: 'fg-disabled', bg: 'bg-disabled', 'glyph-fg': 'glyph-fg-disabled' } },
        readOnly: { prop: 'readOnly', as: 'disabled', inert: true, tokens: { bg: 'bg-disabled', 'glyph-fg': 'glyph-fg-disabled' } },
    },
    previewStates: {},
    statePseudo: { noButtons: '[data-no-buttons]', atMin: '[data-at-min]', atMax: '[data-at-max]', disabled: ':disabled', readOnly: '[readonly]' },
    control: { slot: 'value', value: 'value', readonly: 'readOnly', number: { min: 'min', max: 'max', step: 'step', precision: 'precision' } },
    // A click on a button steps; the button is muted and takes no click at its limit, and colours its glyph on hover and press.
    press: [
        { slot: 'minusBox', step: -1, glyph: 'minus', hoverFill: 'glyph-hover-fg', activeFill: 'glyph-active-fg', blockedBy: 'atMin' },
        { slot: 'plusBox', step: 1, glyph: 'plus', hoverFill: 'glyph-hover-fg', activeFill: 'glyph-active-fg', blockedBy: 'atMax' },
    ],
    parts: [],
    playOnly: [{ id: 'press', reason: 'a click steps the value; the canvas keeps the value it has' }],
    display: {
        root: { fill: 'bg', stroke: 'border', strokeWidth: 'borderWidth', radius: 'radius', height: 'height' },
        minusBox: { width: 'height', height: 'height' },
        plusBox: { width: 'height', height: 'height' },
        minus: { fill: 'glyph-fg', size: 'glyphSize' },
        plus: { fill: 'glyph-fg', size: 'glyphSize' },
        value: { fill: 'fg', typography: 'valueTypography' },
    },
    events: [],
};
