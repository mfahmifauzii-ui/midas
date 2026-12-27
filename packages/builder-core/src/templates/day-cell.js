import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder, spaceLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Day Cell (antd v6 picker cell, date-picker/style/panel.js): one cell of a Calendar's grid, a day (or a month, or a year). The cell fills its share of the row; in its middle the
// inner box (cellHeight high and at least as wide, borderRadiusSM) holds the label, and a band on each side (the cell's ::before in antd) carries a range. Selected is a primary
// inner box with colorTextLightSolid; In range fills the bands and the inner box with controlItemBgActive, and a range's start fills only the band after it, its end only the one
// before it; Today is a 1px primary border on the inner box; hover is controlItemBgHover on it. Outside (a day of the neighbouring month) shows none of these (antd draws them
// in view only) and takes colorTextDisabled; Disabled is colorBgContainerDisabled across the whole cell, and a disabled cell ignores the click. Wide (the month and year views)
// makes the inner box pickerYearMonthCellWidth wide and the cell withoutTimeCellHeight high. Selecting is exclusive in its grid. The Calendar writes each cell's label, ISO
// value and flags from the date it shows (calendar-grid.js). Size is the five Midas steps, md antd's.

/** @type {TemplateSchema} */
export const DAY_CELL = {
    id: 'antd-day-cell',
    name: 'Day Cell',
    primarySlot: 'label',
    sampleProps: { label: '1' },
    element: { tag: 'div', attrs: { role: 'gridcell', 'data-cal-cell': '' }, disabledState: 'disabled', blockClickProps: [] },
    anatomy: [
        { id: 'bandStart', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center', fill: true },
        { id: 'dayInner', kind: 'frame', layout: 'horizontal', primaryAlign: 'center', counterAlign: 'center' },
        { id: 'label', kind: 'text', parent: 'dayInner', optional: true, managed: true, typography: 'text', shownWhen: { prop: 'label', empty: false } },
        { id: 'bandEnd', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center', fill: true },
    ],
    icons: [],
    rootLayout: 'horizontal',
    rootAlign: 'center',
    rootPrimaryAlign: 'center',
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        label: { source: 'literal', type: 'string', default: '1', node: { key: 'label', field: 'text' } },
        // The date this cell stands for (an ISO text), written by the Calendar: Play reads it for the field of a Date Picker.
        value: { source: 'literal', type: 'string', default: '', dataAttr: true },
        selected: { source: 'literal', type: 'boolean', default: false },
        today: { source: 'literal', type: 'boolean', default: false },
        // The cell the keyboard has reached (Play): the today border.
        focused: { source: 'literal', type: 'boolean', default: false },
        // Between the two ends of a range, and the two ends themselves.
        inRange: { source: 'literal', type: 'boolean', default: false },
        rangeStart: { source: 'literal', type: 'boolean', default: false },
        rangeEnd: { source: 'literal', type: 'boolean', default: false },
        outside: { source: 'literal', type: 'boolean', default: false },
        disabled: { source: 'literal', type: 'boolean', default: false },
        // A month or a year (set by the Calendar Row from its Calendar's view).
        wide: { source: 'literal', type: 'boolean', default: false },
    },
    tokens: {
        fromSize: ['textTypography', 'cellHeight', 'rowHeight', 'wideHeight', 'innerWidth', 'wideWidth', 'radius', 'borderWidth', 'bg', 'bg-hover', 'bg-selected', 'bg-range', 'bg-disabled', 'band', 'bandStart', 'bandEnd', 'band-range', 'band-disabled', 'border', 'border-today', 'fg', 'fg-selected', 'fg-outside', 'fg-disabled'],
    },
    tokenKinds: {
        textTypography: 'typography', cellHeight: 'length', rowHeight: 'length', wideHeight: 'length', innerWidth: 'length', wideWidth: 'length', radius: 'length', borderWidth: 'length',
        bg: 'color', 'bg-hover': 'color', 'bg-selected': 'color', 'bg-range': 'color', 'bg-disabled': 'color', band: 'color', bandStart: 'color', bandEnd: 'color', 'band-range': 'color', 'band-disabled': 'color',
        border: 'color', 'border-today': 'color', fg: 'color', 'fg-selected': 'color', 'fg-outside': 'color', 'fg-disabled': 'color',
    },
    // antd v6 at md: cellHeight 24 (controlHeightSM), the row 36 (24 and pickerCellPaddingVertical 6 above and below), a month or year 60 wide (controlHeightLG x 1.5) in a row 66
    // high (controlHeightLG x 1.65), borderRadiusSM, fontSize.
    tokenRoles: {
        textTypography: roleLadder(['text-xs', 'text-sm', 'text-base', 'text-base', 'text-lg']),
        cellHeight: spaceLadder([16, 20, 24, 28, 32]),
        rowHeight: spaceLadder([24, 28, 36, 40, 48]),
        wideHeight: spaceLadder([44, 56, 66, 72, 80]),
        innerWidth: spaceLadder([16, 20, 24, 28, 32]),
        wideWidth: spaceLadder([40, 48, 60, 64, 72]),
        radius: roleLadder(['radius-xs', 'radius-xs', 'radius-sm', 'radius-sm', 'radius']),
        borderWidth: 'border-width',
        bg: 'transparent',
        'bg-hover': 'fill-tertiary',
        'bg-selected': 'brand',
        'bg-range': 'brand-bg',
        'bg-disabled': 'bg-disabled',
        band: 'transparent',
        bandStart: 'transparent',
        bandEnd: 'transparent',
        'band-range': 'brand-bg',
        'band-disabled': 'bg-disabled',
        border: 'transparent',
        'border-today': 'brand',
        fg: 'fg',
        'fg-selected': 'solid-text',
        'fg-outside': 'fg-disabled',
        'fg-disabled': 'fg-disabled',
    },
    // Later states win a shared token: the range fills come before the ends, the ends and the choice before Outside, which clears them all, and Disabled is last.
    persistentStates: {
        wide: { prop: 'wide', marker: true, tokens: { rowHeight: 'wideHeight', innerWidth: 'wideWidth' } },
        today: { prop: 'today', tokens: { border: 'border-today' } },
        focused: { prop: 'focused', tokens: { border: 'border-today' } },
        inRange: { prop: 'inRange', tokens: { bg: 'bg-range', bandStart: 'band-range', bandEnd: 'band-range' } },
        rangeStart: { prop: 'rangeStart', tokens: { bandEnd: 'band-range' } },
        rangeEnd: { prop: 'rangeEnd', tokens: { bandStart: 'band-range' } },
        selected: { prop: 'selected', tokens: { bg: 'bg-selected', fg: 'fg-selected' } },
        outside: { prop: 'outside', tokens: { fg: 'fg-outside', bg: 'bg', border: 'border', bandStart: 'band', bandEnd: 'band' } },
        disabled: { prop: 'disabled', tokens: { fg: 'fg-disabled', bg: 'bg-disabled', bandStart: 'band-disabled', bandEnd: 'band-disabled' } },
    },
    previewStates: {
        hover: { bg: 'bg-hover' },
    },
    statePseudo: { wide: '[data-wide]', today: '[data-today]', focused: '[data-focused]', inRange: '[data-in-range]', rangeStart: '[data-range-start]', rangeEnd: '[data-range-end]', outside: '[data-outside]', selected: '[data-selected]', disabled: ':disabled', hover: ':hover' },
    // A click selects this cell and deselects the others in its grid; a disabled one ignores it.
    toggle: { prop: 'selected', once: true, exclusive: true },
    cursor: [{ value: 'pointer' }],
    parts: [],
    playOnly: [
        { id: 'hover', reason: 'pointer state; the canvas shows the rest state and the Preview panel shows hover' },
    ],
    display: {
        root: { minHeight: 'rowHeight' },
        bandStart: { fill: 'bandStart', height: 'cellHeight' },
        dayInner: { fill: 'bg', stroke: 'border', strokeWidth: 'borderWidth', radius: 'radius', minWidth: 'innerWidth', height: 'cellHeight' },
        bandEnd: { fill: 'bandEnd', height: 'cellHeight' },
        label: { fill: 'fg', typography: 'textTypography' },
    },
    events: [],
};
