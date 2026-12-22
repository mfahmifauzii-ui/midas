import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder } from './size-modes.js';
import { presetRole } from './color-presets.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Code Cell (Modula WDS OtpInput and PinInput: one box of the row): a square that holds one character of a code. Appearance is box (a full border, a radius, a fill) or underline (the
// bottom border alone), Status (default | error | success) colours the border, Size is the five Midas steps (the box's side and the character's text style). Filled (derived: the
// character is not empty) darkens the border; the OTP or PIN Input sets the character by place (its value). Typing and focus moving between cells are not here yet. Ant Design structure only.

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
        appearance: { source: 'variable', collection: 'Appearance', modes: ['box', 'underline'], defaultMode: 'box', control: 'segmented' },
        status: { source: 'variable', collection: 'Status', modes: ['default', 'error', 'success'], defaultMode: 'default' },
        char: { source: 'literal', type: 'string', default: '', node: { key: 'char', field: 'text' } },
        // The border is darker while a character is there (never stored).
        filled: { source: 'literal', type: 'boolean', default: false, derived: { when: { prop: 'char', empty: false } } },
        disabled: { source: 'literal', type: 'boolean', default: false },
    },
    tokens: {
        fromSize: ['height', 'textTypography', 'borderWidth', 'fg', 'fg-disabled'],
        fromAppearance: ['bg', 'bg-disabled', 'radius', 'borderLeftWidth', 'borderTopWidth', 'borderRightWidth', 'borderBottomWidth'],
        fromStatus: ['border', 'border-filled', 'border-focus'],
    },
    tokenKinds: {
        height: 'length', textTypography: 'typography', borderWidth: 'length', radius: 'length',
        borderLeftWidth: 'length', borderTopWidth: 'length', borderRightWidth: 'length', borderBottomWidth: 'length',
        bg: 'color', 'bg-disabled': 'color', fg: 'color', 'fg-disabled': 'color', border: 'color', 'border-filled': 'color', 'border-focus': 'color',
    },
    tokenRoles: {
        height: { xs: 'height-xs', sm: 'height-sm', md: 'height', lg: 'height-lg', xl: 'height-xl', default: 'height' },
        textTypography: roleLadder(['text-xs', 'text-sm', 'text-base', 'text-lg', 'text-xl']),
        borderWidth: 'border-width',
        fg: 'fg',
        'fg-disabled': 'fg-disabled',
        bg: { box: 'bg', underline: 'transparent' },
        'bg-disabled': { box: 'bg-disabled', underline: 'transparent' },
        radius: { box: 'radius', underline: 'radius-none' },
        borderLeftWidth: { box: 'border-width', underline: 'border-width-none' },
        borderTopWidth: { box: 'border-width', underline: 'border-width-none' },
        borderRightWidth: { box: 'border-width', underline: 'border-width-none' },
        borderBottomWidth: 'border-width',
        border: { default: 'border', error: 'error', success: 'success' },
        'border-filled': { default: 'border-hover', error: 'error', success: 'success' },
        'border-focus': { default: presetRole('primary', 'solid'), error: 'error', success: 'success' },
    },
    persistentStates: {
        filled: { prop: 'filled', tokens: { border: 'border-filled' } },
        disabled: { prop: 'disabled', tokens: { fg: 'fg-disabled', bg: 'bg-disabled' } },
    },
    previewStates: { focus: { border: 'border-focus' } },
    statePseudo: { filled: '[data-filled]', disabled: ':disabled', focus: ':has(:focus-visible)' },
    parts: [],
    playOnly: [],
    display: {
        box: { fill: 'bg', stroke: 'border', strokeWidth: 'borderWidth', strokeLeftWidth: 'borderLeftWidth', strokeTopWidth: 'borderTopWidth', strokeRightWidth: 'borderRightWidth', strokeBottomWidth: 'borderBottomWidth', radius: 'radius', size: 'height' },
        char: { fill: 'fg', typography: 'textTypography' },
    },
    events: [],
};
