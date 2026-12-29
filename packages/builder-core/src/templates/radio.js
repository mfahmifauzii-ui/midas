import { ACCENT, ACCENT_ACTIVE, ACCENT_HOVER } from './accent.js';
import { DEFAULT_SIZE_MODE, SIZE_MODES } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Radio (standalone; Radio.Group belongs to a later tier): a round box and, beside it, its label. The box is a container of the anatomy (a group frame): it
// draws the one border, the fill, the radius (the full radius, clamped to a circle) and its size, and holds the dot (checked), a managed icon slot. The label is
// a managed text layer, made while the text is not empty and the switch is on. Checked fills the box with the accent under a light dot (antd v6); Disabled is declared last, so it wins. Structure follows Ant Design (components/radio: checked, disabled); every value is a token.
// Radio.Button (antd): `button` draws the radio as a button: no box, the root a bordered box of the control height with its label; checked recolours its border and
// text (outline) or fills it (`solid`, antd's buttonStyle solid). A Radio Group with optionType button sets both on its radios and joins them (`joint`). `block` fills
// the row and centres the label (a Group's block).

/** @type {TemplateSchema} */
export const RADIO = {
    id: 'radio',
    name: 'Radio',
    isControl: true,
    // The primary text part: the label.
    primarySlot: 'label',
    // What Generate Design System builds the demo instance with: a label that reads.
    sampleProps: { label: 'Radio label' },
    // Tells its FormItem its value in the export.
    reportsValue: true,
    element: { nativeInput: 'radio', tag: 'label', attrs: { role: 'radio', tabindex: '0' }, disabledState: 'disabled', blockClickProps: [] },
    anatomy: [
        { id: 'box', kind: 'frame', layout: 'horizontal', primaryAlign: 'center', counterAlign: 'center', hideWhen: 'button' },
        // The dot is a built-in outline (see glyphs.js), not an icon: a managed layer made while Checked is on, drawn in a colour token at a token's size.
        { id: 'dot', kind: 'glyph', glyph: 'dot', parent: 'box', optional: true, managed: true, shownWhen: { prop: 'checked', is: true } },
        { id: 'label', kind: 'text', optional: true, managed: true, typography: 'label', shownWhen: { all: [{ prop: 'hasLabel', is: true }, { prop: 'label', empty: false }] } },
    ],
    icons: [],
    // The row is left aligned and centred: the box and the label sit on one line.
    rootAlign: 'center',
    rootPrimaryAlign: 'start',
    props: {
        // The colours, as Button's Color collection holds its own: default is the text colour, primary the brand colour, danger the error colour. Only the accent follows
        // the mode (the checked fill and border, the glyph, the hover and focus border); the rest is the same in every mode. A new instance takes primary.
        color: { source: 'variable', collection: 'Color', modes: ['default', 'primary', 'danger'], defaultMode: 'primary' },
        // The Size collection holds sizes and typography only; the antd box has one size, so only the label's type follows the mode.
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        checked: { source: 'literal', type: 'boolean', default: false },
        hasLabel: { source: 'literal', type: 'boolean', default: true },
        label: { source: 'literal', type: 'string', default: 'Radio', node: { key: 'label', field: 'text' }, visibleIf: { prop: 'hasLabel', is: true }, remembered: true },
        // Radio.Button: drawn as a button (antd's optionType button); solid fills it while checked (buttonStyle solid).
        button: { source: 'literal', type: 'boolean', default: false },
        solid: { source: 'literal', type: 'boolean', default: false, visibleIf: { prop: 'button', is: true } },
        // A Group's block: the radio fills its share of the row, its label centred.
        block: { source: 'literal', type: 'boolean', default: false, visibleIf: { prop: 'button', is: true }, node: { key: 'root', field: 'widthSizing', values: { true: 'fill', false: 'hug' } }, nodes: [{ key: 'root', field: 'primaryAlign', values: { true: 'center', false: 'start' } }] },
        buttonChecked: { source: 'literal', type: 'boolean', default: false, derived: { when: { all: [{ prop: 'button', is: true }, { prop: 'checked', is: true }] } } },
        solidChecked: { source: 'literal', type: 'boolean', default: false, derived: { when: { all: [{ prop: 'button', is: true }, { prop: 'solid', is: true }, { prop: 'checked', is: true }] } } },
        disabled: { source: 'literal', type: 'boolean', default: false },
        buttonDisabledChecked: { source: 'literal', type: 'boolean', default: false, derived: { when: { all: [{ prop: 'button', is: true }, { prop: 'checked', is: true }, { prop: 'disabled', is: true }] } } },
    },
    tokens: {
        fromColor: ['box-bg', 'box-border', 'box-bg-checked', 'box-border-checked', 'box-bg-checked-hover', 'box-border-checked-hover', 'box-border-hover', 'box-border-focus', 'box-bg-disabled', 'box-border-disabled', 'dot-fg', 'dot-fg-disabled', 'fg', 'fg-disabled', 'root-bg', 'root-border', 'button-bg', 'button-border', 'accent', 'accent-text', 'accent-hover', 'accent-active', 'button-bg-disabled', 'button-bg-disabled-checked'],
        fromSize: ['boxSize', 'boxRadius', 'borderWidth', 'indicatorSize', 'gap', 'labelTypography', 'rootBorderWidth', 'rootPaddingX', 'rootMinHeight', 'rootRadius', 'buttonPaddingX', 'buttonHeight', 'buttonRadius'],
    },
    tokenKinds: {
        'box-bg': 'color', 'box-border': 'color', 'box-bg-checked': 'color', 'box-border-checked': 'color', 'box-bg-checked-hover': 'color', 'box-border-checked-hover': 'color', 'box-border-hover': 'color', 'box-border-focus': 'color', 'box-bg-disabled': 'color', 'box-border-disabled': 'color',
        boxSize: 'length', boxRadius: 'length', borderWidth: 'length', indicatorSize: 'length', gap: 'length', labelTypography: 'typography',
        'dot-fg': 'color', 'dot-fg-disabled': 'color', fg: 'color', 'fg-disabled': 'color',
        'root-bg': 'color', 'root-border': 'color', 'button-bg': 'color', 'button-border': 'color', accent: 'color', 'accent-text': 'color', 'button-bg-disabled': 'color', 'accent-hover': 'color', 'accent-active': 'color', 'button-bg-disabled-checked': 'color',
        rootBorderWidth: 'length', rootPaddingX: 'length', rootMinHeight: 'length', rootRadius: 'length', buttonPaddingX: 'length', buttonHeight: 'length', buttonRadius: 'length',
    },
    tokenRoles: {
        'box-bg': 'bg', 'box-border': 'border', 'box-bg-checked': ACCENT, 'box-border-checked': ACCENT, 'box-bg-checked-hover': ACCENT_HOVER, 'box-border-checked-hover': 'transparent', 'box-border-hover': ACCENT, 'box-border-focus': ACCENT, 'box-bg-disabled': 'bg-disabled', 'box-border-disabled': 'border',
        boxSize: 'box-size', boxRadius: 'radius-full', borderWidth: 'border-width', indicatorSize: 'dot-size', gap: 'gap',
        labelTypography: { xs: 'text-xs', sm: 'text-sm', md: 'text-base', lg: 'text-lg', xl: 'text-xl', default: 'text-base' },
        'dot-fg': 'bg', 'dot-fg-disabled': 'fg-disabled', fg: 'fg', 'fg-disabled': 'fg-disabled',
        // The root as a plain radio: no box of its own. As a button: antd's Radio.Button, a bordered box of the control height (Button's Size roles).
        'root-bg': 'transparent', 'root-border': 'transparent', 'button-bg': 'bg', 'button-border': 'border', accent: ACCENT, 'accent-text': 'solid-text', 'button-bg-disabled': 'bg-disabled', 'accent-hover': ACCENT_HOVER, 'accent-active': ACCENT_ACTIVE, 'button-bg-disabled-checked': 'fill',
        rootBorderWidth: 'space-0', rootPaddingX: 'space-0', rootMinHeight: 'space-0', rootRadius: 'space-0', buttonPaddingX: { xs: 'padding-x-xs', sm: 'padding-x-sm', md: 'button-padding-x-md', lg: 'button-padding-x-lg', xl: 'button-padding-x-xl', default: 'button-padding-x-md' },
        buttonHeight: { xs: 'height-xs', sm: 'height-sm', md: 'height', lg: 'height-lg', xl: 'height-xl', default: 'height' },
        buttonRadius: { xs: 'radius-xs', sm: 'radius-sm', md: 'radius', lg: 'radius-lg', xl: 'radius-xl', default: 'radius' },
    },
    // Checked fills the box and its border (antd); Disabled is declared last, so it wins over Checked. The dot colours are the icon slot's own tokens.
    persistentStates: {
        checked: { prop: 'checked', tokens: { 'box-bg': 'box-bg-checked', 'box-border': 'box-border-checked' }, previews: { hover: { 'box-bg': 'box-bg-checked-hover', 'box-border': 'box-border-checked-hover' } } },
        // Radio.Button: the root is the box; hover recolours its text (antd's buttonColor hover).
        button: { prop: 'button', marker: true, tokens: { 'root-bg': 'button-bg', 'root-border': 'button-border', rootBorderWidth: 'borderWidth', rootPaddingX: 'buttonPaddingX', rootMinHeight: 'buttonHeight', rootRadius: 'buttonRadius' }, previews: { hover: { fg: 'accent' }, active: { fg: 'accent-active' } } },
        // Checked outline: the accent border and text; solid: the accent fill and border, the light text.
        buttonChecked: { prop: 'buttonChecked', marker: true, tokens: { 'root-border': 'accent', fg: 'accent' }, previews: { hover: { 'root-border': 'accent-hover', fg: 'accent-hover' }, active: { 'root-border': 'accent-active', fg: 'accent-active' } } },
        solidChecked: { prop: 'solidChecked', marker: true, tokens: { 'root-bg': 'accent', 'root-border': 'accent', fg: 'accent-text' }, previews: { hover: { 'root-bg': 'accent-hover', 'root-border': 'accent-hover', fg: 'accent-text' }, active: { 'root-bg': 'accent-active', 'root-border': 'accent-active', fg: 'accent-text' } } },
        block: { prop: 'block', marker: true, tokens: {} },
        disabled: { prop: 'disabled', tokens: { 'box-bg': 'box-bg-disabled', 'box-border': 'box-border-disabled', fg: 'fg-disabled', 'dot-fg': 'dot-fg-disabled', 'root-bg': 'button-bg-disabled', 'root-border': 'button-border' } },
        // A disabled checked button (antd): the neutral fill, declared after Disabled so it wins.
        buttonDisabledChecked: { prop: 'buttonDisabledChecked', marker: true, tokens: { 'root-bg': 'button-bg-disabled-checked' } },
    },
    // A click selects the radio; it does not unselect it.
    // Exclusive within a box slot (a Radio Group's options): one option is selected at a time; a loose Radio is independent.
    toggle: { prop: 'checked', once: true, exclusive: true },
    // Motion (antd, timings and easings only): the ring recolours over 0.2s (ease); the dot scales in
    // from 0 over 0.3s (motionEaseInOutCirc). No click wave: the generic wave targets the host box,
    // while this host is the label row, so it would ripple the row, not the circle. Play and the
    // export read it; the canvas stays static.
    motion: {
        transitions: [
            { key: 'box', props: ['border-color'], duration: '0.2s', timing: 'ease' },
        ],
        appearances: [
            { key: 'dot', states: ['checked'], from: { transform: 'scale(0)', opacity: '0' }, duration: '0.3s', timing: 'cubic-bezier(0.78, 0.14, 0.15, 0.86)' },
        ],
    },
    // Hover and focus draw the box border in the brand colour while nothing replaces it (the checked look wins, as a persistent state does over a preview).
    previewStates: {
        hover: { 'box-border': 'box-border-hover' },
        focus: { 'box-border': 'box-border-focus' },
        active: { 'box-border': 'box-border-hover' },
    },
    statePseudo: { hover: ':hover', focus: ':focus-visible', active: ':active', checked: '[data-checked]', button: '[data-button]', buttonChecked: '[data-button-checked]', solidChecked: '[data-solid-checked]', block: '[data-block]', disabled: ':disabled', buttonDisabledChecked: '[data-button-disabled-checked]' },
    parts: [],
    playOnly: [],
    cursor: [{ value: 'pointer' }, { when: 'disabled', value: 'not-allowed' }],
    display: {
        root: { gap: 'gap', fill: 'root-bg', stroke: 'root-border', strokeWidth: 'rootBorderWidth', paddingX: 'rootPaddingX', minHeight: 'rootMinHeight', radius: 'rootRadius' },
        box: { fill: 'box-bg', stroke: 'box-border', strokeWidth: 'borderWidth', radius: 'boxRadius', size: 'boxSize' },
        dot: { fill: 'dot-fg', size: 'indicatorSize' },
        label: { fill: 'fg', typography: 'labelTypography' },
    },
    events: [{ name: 'onClick', exposeAsTrigger: true }],
};
