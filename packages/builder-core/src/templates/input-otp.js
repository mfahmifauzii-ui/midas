import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Input OTP (antd Input.OTP; with Mask on it is the PIN input): a row of Code Cells, `length` of them (a count box: no Plus), each showing the character of its place in `value`.
// Variant, Status and Size are the root's and the cells follow them (seed follow); Disabled reaches every cell; `separator` puts a text between two cells. In Play a cell takes
// the keys: a character fills it and moves on, Backspace clears it or the one before, the arrows move, and a paste spreads over the cells (see prototype/otp.js).

/** @type {TemplateSchema} */
export const INPUT_OTP = {
    id: 'antd-input-otp',
    name: 'Input OTP',
    // Takes its FormItem's status in the export.
    formControl: true,
    // Tells its FormItem its value in the export.
    reportsValue: true,
    element: { tag: 'div', attrs: { role: 'group' }, blockClickProps: [] },
    anatomy: [
        { id: 'cellsBox', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center' },
        // Made by the box between two cells (never a stub on the instance).
        { id: 'separator', kind: 'text', optional: true, managed: true, parent: 'cellsBox', typography: 'text', shownWhen: { prop: 'separator', empty: false } },
    ],
    icons: [],
    rootLayout: 'horizontal',
    rootAlign: 'center',
    rootPrimaryAlign: 'start',
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        variant: { source: 'variable', collection: 'Variant', modes: ['outlined', 'filled', 'borderless', 'underlined'], defaultMode: 'outlined' },
        status: { source: 'variable', collection: 'Status', modes: ['default', 'error', 'warning'], defaultMode: 'default' },
        length: { source: 'literal', type: 'number', default: 6 },
        value: { source: 'literal', type: 'string', default: '' },
        mask: { source: 'literal', type: 'boolean', default: false },
        separator: { source: 'literal', type: 'string', default: '' },
        disabled: { source: 'literal', type: 'boolean', default: false },
    },
    slots: [
        {
            id: 'cells', name: 'Cell', description: 'The cells of the row, one per character', holds: 'instance', accepts: ['antd-code-cell'], onlyAccepts: true, min: 1, showEmpty: true,
            layout: 'horizontal', box: 'cellsBox', seed: [{ template: 'antd-code-cell', follow: { size: 'size', variant: 'variant', status: 'status' } }], count: 'length',
            propagate: { disabled: 'disabled' },
            between: { layer: 'separator', text: 'separator' },
            // Each cell shows the character of its place in the value (a dot while masked).
            charBy: { prop: 'char', value: 'value', mask: 'mask' },
        },
    ],
    tokens: { fromSize: ['gap', 'textTypography', 'fg'] },
    tokenKinds: { gap: 'length', textTypography: 'typography', fg: 'color' },
    tokenRoles: {
        gap: roleLadder(['gap-xs', 'gap-sm', 'gap', 'gap-lg', 'gap-xl']),
        textTypography: roleLadder(['text-xs', 'text-sm', 'text-base', 'text-lg', 'text-xl']),
        fg: 'fg-secondary',
    },
    persistentStates: {},
    previewStates: {},
    statePseudo: {},
    parts: [],
    playOnly: [{ id: 'typing', reason: 'typing and pasting fill the cells live; the canvas shows the Value prop' }],
    display: { cellsBox: { gap: 'gap' }, separator: { fill: 'fg', typography: 'textTypography' } },
    events: [],
};
