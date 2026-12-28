import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder } from './size-modes.js';
import { presetRole } from './color-presets.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Code Cell (Modula WDS OtpInput and PinInput: one box of the row): a square that holds one character of a code. Variant is outlined, filled, borderless or underlined
// (the bottom border alone), Status (default | error | warning) colours the border, Size is the five Midas steps (the box's side and the character's text style). Filled (derived: the
// character is not empty) darkens the border; the Input OTP sets the character by place (its value). In Play the box takes focus and keys (see the Input OTP). Ant Design structure only.

/** @type {TemplateSchema} */
export const CODE_CELL = {
    id: 'antd-code-cell',
    name: 'Code Cell',
    primarySlot: 'char',
    element: { tag: 'div', attrs: {}, disabledState: 'disabled', blockClickProps: [] },
    anatomy: [
        { id: 'box', kind: 'frame', layout: 'horizontal', primaryAlign: 'center', counterAlign: 'center' },
        { id: 'char', kind: 'text', parent: 'box', optional: true, managed: true, typography: 'text', shownWhen: { prop: 'char', empty: false } },
    ],
    icons: [],
    rootLayout: 'horizontal',
    rootAlign: 'center',
    rootPrimaryAlign: 'center',
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        variant: { source: 'variable', collection: 'Variant', modes: ['outlined', 'filled', 'borderless', 'underlined'], defaultMode: 'outlined' },
        status: { source: 'variable', collection: 'Status', modes: ['default', 'error', 'warning'], defaultMode: 'default' },
        char: { source: 'literal', type: 'string', default: '', node: { key: 'char', field: 'text' } },
        // The border is darker while a character is there (never stored).
        filled: { source: 'literal', type: 'boolean', default: false, derived: { when: { prop: 'char', empty: false } } },
        disabled: { source: 'literal', type: 'boolean', default: false },
    },
    tokens: {
        fromSize: ['height', 'textTypography', 'borderWidth', 'fg', 'fg-disabled'],
        fromVariant: ['bg', 'bg-hover', 'bg-focus', 'border-hover', 'bg-disabled', 'radius', 'borderLeftWidth', 'borderTopWidth', 'borderRightWidth', 'borderBottomWidth', 'border', 'border-filled', 'border-focus'],
        fromStatus: ['status-fill', 'status-fill-hover', 'status-border-hover', 'status-border', 'status-border-filled', 'status-border-focus'],
    },
    tokenKinds: {
        height: 'length', textTypography: 'typography', borderWidth: 'length', radius: 'length',
        borderLeftWidth: 'length', borderTopWidth: 'length', borderRightWidth: 'length', borderBottomWidth: 'length',
        bg: 'color', 'bg-disabled': 'color', fg: 'color', 'fg-disabled': 'color', border: 'color', 'border-filled': 'color', 'border-focus': 'color', 'status-border': 'color', 'status-border-filled': 'color', 'status-border-focus': 'color', 'bg-hover': 'color', 'bg-focus': 'color', 'border-hover': 'color', 'status-fill': 'color', 'status-fill-hover': 'color', 'status-border-hover': 'color',
    },
    tokenRoles: {
        height: { xs: 'height-xs', sm: 'height-sm', md: 'height', lg: 'height-lg', xl: 'height-xl', default: 'height' },
        textTypography: roleLadder(['text-xs', 'text-sm', 'text-base', 'text-lg', 'text-xl']),
        borderWidth: 'border-width',
        fg: 'fg',
        'fg-disabled': 'fg-disabled',
        bg: { outlined: 'bg', filled: './status-fill', borderless: 'transparent', underlined: 'transparent' },
        'bg-disabled': { outlined: 'bg-disabled', filled: 'bg-disabled', borderless: 'transparent', underlined: 'transparent' },
        radius: { outlined: 'radius', filled: 'radius', borderless: 'radius', underlined: 'radius-none' },
        borderLeftWidth: { outlined: 'border-width', filled: 'border-width', borderless: 'border-width-none', underlined: 'border-width-none' },
        borderTopWidth: { outlined: 'border-width', filled: 'border-width', borderless: 'border-width-none', underlined: 'border-width-none' },
        borderRightWidth: { outlined: 'border-width', filled: 'border-width', borderless: 'border-width-none', underlined: 'border-width-none' },
        borderBottomWidth: { outlined: 'border-width', filled: 'border-width', borderless: 'border-width-none', underlined: 'border-width' },
        // Filled and borderless show no border at rest; filled shows the status colour while focused.
        border: { outlined: './status-border', filled: 'transparent', borderless: 'transparent', underlined: './status-border' },
        'border-filled': { outlined: './status-border-filled', filled: 'transparent', borderless: 'transparent', underlined: './status-border-filled' },
        'border-focus': { outlined: './status-border-focus', filled: './status-border-focus', borderless: 'transparent', underlined: './status-border-focus' },
        'bg-hover': { outlined: 'bg', filled: './status-fill-hover', borderless: 'transparent', underlined: 'transparent' },
        'bg-focus': { outlined: 'bg', filled: 'bg', borderless: 'transparent', underlined: 'transparent' },
        'border-hover': { outlined: './status-border-hover', filled: 'transparent', borderless: 'transparent', underlined: './status-border-hover' },
        'status-fill': { default: 'fill-tertiary', error: 'danger-bg', warning: 'warning-bg' },
        'status-fill-hover': { default: 'fill-secondary', error: 'danger-bg-hover', warning: 'warning-bg-hover' },
        'status-border-hover': { default: 'border-hover', error: 'error-hover', warning: 'warning-hover' },
        'status-border': { default: 'border', error: 'error', warning: 'warning' },
        'status-border-filled': { default: 'border-hover', error: 'error', warning: 'warning' },
        'status-border-focus': { default: presetRole('primary', 'solid'), error: 'error', warning: 'warning' },
    },
    persistentStates: {
        filled: { prop: 'filled', tokens: { border: 'border-filled' } },
        disabled: { prop: 'disabled', tokens: { fg: 'fg-disabled', bg: 'bg-disabled' } },
    },
    previewStates: { hover: { bg: 'bg-hover', border: 'border-hover' }, focus: { bg: 'bg-focus', border: 'border-focus' } },
    statePseudo: { filled: '[data-filled]', disabled: ':disabled', hover: ':hover', focus: ':is(:focus-visible, :has(:focus-visible), [data-active])' },
    parts: [],
    playOnly: [{ id: 'hover', reason: 'pointer state; the canvas shows the rest state and the Preview panel shows hover' }],
    display: {
        box: { fill: 'bg', stroke: 'border', strokeWidth: 'borderWidth', strokeLeftWidth: 'borderLeftWidth', strokeTopWidth: 'borderTopWidth', strokeRightWidth: 'borderRightWidth', strokeBottomWidth: 'borderBottomWidth', radius: 'radius', size: 'height' },
        char: { fill: 'fg', typography: 'textTypography' },
    },
    events: [],
};
