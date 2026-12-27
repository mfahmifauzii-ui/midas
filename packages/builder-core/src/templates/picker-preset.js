import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder, spaceLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Picker Preset and Picker Presets (antd DatePicker presets): a column of quick choices left of the Calendar in a Date Picker's popup (the popup slot's `leading`). A preset is a row (the Select Option's look)
// with a label and its date: `today`, a count of days from today (`-1`, `+7`), an ISO date, or a range `start..end` of those. In Play a click writes the date into the picker's
// trigger, sets the calendar to it and closes the popup (prototype/date-preset.js); the exported Date Picker hands it to onChange and closes. Ant Design structure only.

/** @type {TemplateSchema} */
export const PICKER_PRESET = {
    id: 'antd-picker-preset',
    name: 'Picker Preset',
    primarySlot: 'label',
    sampleProps: { label: 'Today' },
    element: { tag: 'div', attrs: { role: 'option' }, disabledState: 'disabled', blockClickProps: [] },
    anatomy: [
        { id: 'label', kind: 'text', optional: true, managed: true, typography: 'option', shownWhen: { prop: 'label', empty: false } },
    ],
    icons: [],
    rootLayout: 'horizontal',
    rootAlign: 'center',
    rootPrimaryAlign: 'start',
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        label: { source: 'literal', type: 'string', default: 'Today', node: { key: 'label', field: 'text' } },
        // The date the preset picks, written as `data-date-preset` for Play.
        datePreset: { source: 'literal', type: 'string', default: 'today', dataAttr: true },
        disabled: { source: 'literal', type: 'boolean', default: false },
    },
    tokens: { fromSize: ['cell', 'paddingX', 'radius', 'optionTypography', 'bg', 'bg-hover', 'fg', 'fg-disabled'] },
    tokenKinds: { cell: 'length', paddingX: 'length', radius: 'length', optionTypography: 'typography', bg: 'color', 'bg-hover': 'color', fg: 'color', 'fg-disabled': 'color' },
    // antd v6's preset (date-picker/style/index.js): cellHeight high (controlHeightSM, the text and its paddingBlock), paddingXS across, borderRadiusSM, cellHoverBg on hover.
    tokenRoles: {
        cell: spaceLadder([16, 20, 24, 28, 32]),
        paddingX: spaceLadder([4, 6, 8, 10, 12]),
        radius: roleLadder(['radius-xs', 'radius-xs', 'radius-sm', 'radius-sm', 'radius']),
        optionTypography: roleLadder(['text-xs', 'text-sm', 'text-base', 'text-base', 'text-lg']),
        bg: 'transparent',
        'bg-hover': 'fill-tertiary',
        fg: 'fg',
        'fg-disabled': 'fg-disabled',
    },
    persistentStates: { disabled: { prop: 'disabled', tokens: { fg: 'fg-disabled' } } },
    previewStates: { hover: { bg: 'bg-hover' }, focus: { bg: 'bg-hover' } },
    statePseudo: { disabled: ':disabled', hover: ':hover', focus: ':focus-visible' },
    cursor: [{ value: 'pointer' }],
    parts: [],
    playOnly: [{ id: 'hover', reason: 'pointer state; the canvas shows the rest state and the Preview panel shows hover' }],
    display: {
        root: { height: 'cell', radius: 'radius', fill: 'bg', paddingX: 'paddingX' },
        label: { fill: 'fg', typography: 'optionTypography' },
    },
    events: [],
};

/** @type {TemplateSchema} */
export const PICKER_PRESETS = {
    id: 'antd-picker-presets',
    name: 'Picker Presets',
    element: { tag: 'div', attrs: { role: 'listbox' }, blockClickProps: [] },
    anatomy: [
        { id: 'presetsBox', kind: 'frame', layout: 'vertical', primaryAlign: 'start', counterAlign: 'start', fill: true },
    ],
    icons: [],
    rootLayout: 'vertical',
    rootAlign: 'start',
    rootPrimaryAlign: 'start',
    // The column's divider from the calendar: its right side only.
    rootStrokeSides: 'right',
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
    },
    slots: [
        {
            id: 'presets', name: 'Preset', description: 'The quick choices', holds: 'instance', accepts: ['antd-picker-preset'], onlyAccepts: true, min: 1, showEmpty: true,
            layout: 'vertical', box: 'presetsBox', fillCounter: true,
            seed: [
                { template: 'antd-picker-preset', props: { label: 'Today', datePreset: 'today' }, follow: { size: 'size' } },
                { template: 'antd-picker-preset', props: { label: 'Yesterday', datePreset: '-1' }, follow: { size: 'size' } },
                { template: 'antd-picker-preset', props: { label: 'Last 7 days', datePreset: '-7..today' }, follow: { size: 'size' } },
            ],
        },
    ],
    // antd v6: the list paddingXS around, marginXS between two presets, at least presetsWidth wide, a colorSplit line at its end.
    tokens: { fromSize: ['padding', 'gap', 'minWidth', 'border', 'borderWidth'] },
    tokenKinds: { padding: 'length', gap: 'length', minWidth: 'length', border: 'color', borderWidth: 'length' },
    tokenRoles: { padding: spaceLadder([4, 6, 8, 10, 12]), gap: spaceLadder([4, 6, 8, 10, 12]), minWidth: spaceLadder([80, 96, 120, 140, 160]), border: 'split', borderWidth: 'border-width' },
    persistentStates: {},
    previewStates: {},
    statePseudo: {},
    parts: [],
    playOnly: [],
    display: { root: { stroke: 'border', strokeWidth: 'borderWidth', paddingX: 'padding', paddingY: 'padding', minWidth: 'minWidth' }, presetsBox: { gap: 'gap' } },
    events: [],
};
