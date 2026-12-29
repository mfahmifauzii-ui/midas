import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder, spaceLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Day Cell (antd v6 picker cell, date-picker/style/panel.js): one cell of a Calendar's grid, a day (or a month, or a year). The cell fills its share of the row; in its middle the
// inner box (cellHeight high and at least as wide, borderRadiusSM) holds the label, and a band on each side (the cell's ::before in antd) carries a range. Selected is a primary
// inner box with colorTextLightSolid; In range fills the bands and the inner box with controlItemBgActive, and a range's start fills only the band after it, its end only the one
// before it; Today is a 1px primary border on the inner box; hover is controlItemBgHover on it. Outside (a day of the neighbouring month) shows none of these (antd draws them
// in view only) and takes colorTextDisabled; Disabled is colorBgContainerDisabled across the whole cell, and a disabled cell ignores the click. Wide (the month and year views)
// makes the inner box pickerYearMonthCellWidth wide and the cell withoutTimeCellHeight high. Selecting is exclusive in its grid. The Calendar writes each cell's label, ISO
// value and flags from the date it shows (calendar-grid.js). Size is the five Midas steps, md antd's.
// Full (a fullscreen Calendar alone, antd calendar/style `-full`): the cell is antd's date block instead, marginXS / 2 in from each side: a lineWidthBold colorSplit line
// on top (colorPrimary for today), paddingXS / 2 under it and paddingXS across, the value at the end in a row of controlHeightSM, then a dateContentHeight area; hover is
// controlItemBgHover on the block, and a selected block is controlItemBgActive with a colorPrimary value. The bands and the small inner box are not drawn.

/** The picker's small cell, or a fullscreen Calendar's date block (antd's `-full`). */
const FULL = { prop: 'full', is: true };
const SMALL = { prop: 'full', is: false };

/** @type {TemplateSchema} */
export const DAY_CELL = {
    id: 'antd-day-cell',
    name: 'Day Cell',
    primarySlot: 'label',
    sampleProps: { label: '1' },
    element: { tag: 'div', attrs: { role: 'gridcell', 'data-cal-cell': '' }, disabledState: 'disabled', blockClickProps: [], cellExtra: true },
    anatomy: [
        { id: 'bandStart', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center', fill: true, managed: true, shownWhen: SMALL },
        { id: 'dayInner', kind: 'frame', layout: 'horizontal', primaryAlign: 'center', counterAlign: 'center', managed: true, shownWhen: SMALL },
        { id: 'label', kind: 'text', parent: 'dayInner', optional: true, managed: true, typography: 'text', shownWhen: { all: [SMALL, { prop: 'label', empty: false }] } },
        { id: 'bandEnd', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center', fill: true, managed: true, shownWhen: SMALL },
        // The fullscreen date block: the value's row over the content area.
        { id: 'fullDate', kind: 'frame', layout: 'vertical', primaryAlign: 'start', counterAlign: 'start', strokeSides: 'top', fill: true, managed: true, shownWhen: FULL },
        { id: 'fullValue', kind: 'frame', parent: 'fullDate', layout: 'horizontal', primaryAlign: 'end', counterAlign: 'center', fill: true, managed: true, shownWhen: FULL },
        { id: 'fullLabel', kind: 'text', parent: 'fullValue', optional: true, managed: true, typography: 'text', shownWhen: { all: [FULL, { prop: 'label', empty: false }] } },
        { id: 'fullContent', kind: 'frame', parent: 'fullDate', layout: 'vertical', primaryAlign: 'start', counterAlign: 'start', fill: true, managed: true, shownWhen: FULL },
    ],
    icons: [],
    rootLayout: 'horizontal',
    rootAlign: 'center',
    rootPrimaryAlign: 'center',
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        label: { source: 'literal', type: 'string', default: '1', node: { key: 'label', field: 'text' }, nodes: [{ key: 'fullLabel', field: 'text' }] },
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
        // A fullscreen Calendar's cell (set by the Calendar Row): antd's date block.
        full: { source: 'literal', type: 'boolean', default: false },
        fullSelected: { source: 'literal', type: 'boolean', default: false, derived: { when: { all: [FULL, { prop: 'selected', is: true }] } } },
        fullToday: { source: 'literal', type: 'boolean', default: false, derived: { when: { all: [FULL, { prop: 'today', is: true }] } } },
    },
    tokens: {
        fromSize: ['textTypography', 'cellHeight', 'rowHeight', 'wideHeight', 'innerWidth', 'wideWidth', 'radius', 'borderWidth', 'bg', 'bg-hover', 'bg-selected', 'bg-range', 'bg-disabled', 'band', 'bandStart', 'bandEnd', 'band-range', 'band-disabled', 'border', 'border-today', 'fg', 'fg-selected', 'fg-outside', 'fg-disabled', 'padX', 'padXFull', 'fullLine', 'fullLineToday', 'fullLineWidth', 'fullPadTop', 'fullPadX', 'fullValueHeight', 'fullContentHeight', 'bg-full-selected', 'fg-full-selected', 'fg-full-today'],
    },
    tokenKinds: {
        textTypography: 'typography', cellHeight: 'length', rowHeight: 'length', wideHeight: 'length', innerWidth: 'length', wideWidth: 'length', radius: 'length', borderWidth: 'length',
        bg: 'color', 'bg-hover': 'color', 'bg-selected': 'color', 'bg-range': 'color', 'bg-disabled': 'color', band: 'color', bandStart: 'color', bandEnd: 'color', 'band-range': 'color', 'band-disabled': 'color',
        border: 'color', 'border-today': 'color', fg: 'color', 'fg-selected': 'color', 'fg-outside': 'color', 'fg-disabled': 'color',
        padX: 'length', padXFull: 'length', fullLine: 'color', fullLineToday: 'color', fullLineWidth: 'length', fullPadTop: 'length', fullPadX: 'length', fullValueHeight: 'length', fullContentHeight: 'length',
        'bg-full-selected': 'color', 'fg-full-selected': 'color', 'fg-full-today': 'color',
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
        // antd's full cell: marginXS / 2 in from each side, a lineWidthBold colorSplit line, paddingXS / 2 under it (the line inside it: 6), paddingXS across, the value
        // controlHeightSM high, dateContentHeight ((fontHeightSM + marginXS) x 3 + 2 lineWidth) under it.
        padX: 'space-0',
        padXFull: spaceLadder([2, 3, 4, 5, 6]),
        fullLine: 'split',
        fullLineToday: 'brand',
        fullLineWidth: spaceLadder([2, 2, 2, 2, 2]),
        fullPadTop: spaceLadder([4, 5, 6, 6, 8]),
        fullPadX: spaceLadder([4, 6, 8, 10, 12]),
        fullValueHeight: spaceLadder([16, 20, 24, 28, 32]),
        fullContentHeight: spaceLadder([60, 72, 86, 96, 111]),
        'bg-full-selected': 'brand-bg',
        'fg-full-selected': 'brand',
        'fg-full-today': 'fg',
    },
    // Later states win a shared token: the range fills come before the ends, the ends and the choice before Outside, which clears them all, and Disabled is last.
    persistentStates: {
        wide: { prop: 'wide', marker: true, tokens: { rowHeight: 'wideHeight', innerWidth: 'wideWidth' } },
        full: { prop: 'full', marker: true, tokens: { padX: 'padXFull' } },
        today: { prop: 'today', tokens: { border: 'border-today' } },
        focused: { prop: 'focused', tokens: { border: 'border-today' } },
        inRange: { prop: 'inRange', tokens: { bg: 'bg-range', bandStart: 'band-range', bandEnd: 'band-range' } },
        rangeStart: { prop: 'rangeStart', tokens: { bandEnd: 'band-range' } },
        rangeEnd: { prop: 'rangeEnd', tokens: { bandStart: 'band-range' } },
        selected: { prop: 'selected', tokens: { bg: 'bg-selected', fg: 'fg-selected' } },
        // A full block's choice and today are its own (antd's itemActiveBg under a colorPrimary value, a colorPrimary line): before Outside and Disabled, which still win.
        fullToday: { prop: 'fullToday', tokens: { fullLine: 'fullLineToday', fg: 'fg-full-today' } },
        fullSelected: { prop: 'fullSelected', tokens: { bg: 'bg-full-selected', fg: 'fg-full-selected' } },
        outside: { prop: 'outside', tokens: { fg: 'fg-outside', bg: 'bg', border: 'border', bandStart: 'band', bandEnd: 'band' } },
        disabled: { prop: 'disabled', tokens: { fg: 'fg-disabled', bg: 'bg-disabled', bandStart: 'band-disabled', bandEnd: 'band-disabled' } },
    },
    previewStates: {
        hover: { bg: 'bg-hover' },
    },
    statePseudo: { wide: '[data-wide]', full: '[data-full]', fullToday: '[data-full-today]', fullSelected: '[data-full-selected]', today: '[data-today]', focused: '[data-focused]', inRange: '[data-in-range]', rangeStart: '[data-range-start]', rangeEnd: '[data-range-end]', outside: '[data-outside]', selected: '[data-selected]', disabled: ':disabled', hover: ':hover' },
    // A click selects this cell and deselects the others in its grid; a disabled one ignores it.
    toggle: { prop: 'selected', once: true, exclusive: true },
    cursor: [{ value: 'pointer' }],
    parts: [],
    playOnly: [
        { id: 'hover', reason: 'pointer state; the canvas shows the rest state and the Preview panel shows hover' },
    ],
    display: {
        root: { minHeight: 'rowHeight', paddingX: 'padX' },
        bandStart: { fill: 'bandStart', height: 'cellHeight' },
        dayInner: { fill: 'bg', stroke: 'border', strokeWidth: 'borderWidth', radius: 'radius', minWidth: 'innerWidth', height: 'cellHeight' },
        bandEnd: { fill: 'bandEnd', height: 'cellHeight' },
        label: { fill: 'fg', typography: 'textTypography' },
        fullDate: { fill: 'bg', stroke: 'fullLine', strokeWidth: 'fullLineWidth', paddingTop: 'fullPadTop', paddingX: 'fullPadX' },
        fullValue: { height: 'fullValueHeight' },
        fullLabel: { fill: 'fg', typography: 'textTypography' },
        fullContent: { height: 'fullContentHeight' },
    },
    events: [],
};
