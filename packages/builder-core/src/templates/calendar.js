import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder, spaceLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Calendar (antd v6 picker panel, date-picker/style/panel.js): a header (super-previous and previous arrows, the title, next and super-next arrows) over the body: the weekday
// labels (the day view only) and a grid of Calendar Rows of Day Cells. Type is the view: date (6 weeks of 7 days), month (4 rows of 3) or year (4 rows of 3 years); the rows and
// their columns follow it (derived props), and the month and year views have the super arrows only, wide cells and a narrower body padding, as antd's. The studio writes the
// title, and each cell's label, ISO value and flags, from Year, Month, Value (the chosen date), Today and the Min and Max dates (calendar-grid.js). Size sets the panel; md is
// antd's: 288 wide (7 cells of 36 and 18 on each side), a 40 high header under a colorSplit line, 8 x 18 around the days. In Play the arrows move the view (a month, or a year
// for the super arrows) and the title switches it (date, month, year), picking a month or a year goes back down (calendar-play.js); the export draws the date its props say.

/** The arrows are colorIcon and darken to colorIconHover (Play and the export only). */
const ARROW_TOKENS = { colour: 'fg-icon', disabledColour: 'fg-icon', size: 'arrowSize', hoverColour: 'fg-icon-hover' };
/** A weekday label: an equal share of the row that centres its text (a text takes no width of its own). */
const weekday = (i, text) => [
    { id: `weekday${i}`, kind: 'frame', parent: 'weekdays', layout: 'horizontal', primaryAlign: 'center', counterAlign: 'center', fill: true },
    { id: `weekdayText${i}`, kind: 'text', parent: `weekday${i}`, typography: 'weekday', defaultText: text },
];
/** An arrow of the header: an icon in a box of its own, since a press names a frame; the day view's single arrows only show there. */
const arrow = (id, dayOnly) => [
    { id: `${id}Box`, kind: 'frame', parent: 'header', layout: 'horizontal', primaryAlign: 'center', counterAlign: 'center', ...(dayOnly ? { managed: true, shownWhen: { prop: 'type', is: 'date' } } : {}) },
    { id, kind: 'icon', parent: `${id}Box`, managed: true, alwaysVisible: true },
];

/** @type {TemplateSchema} */
export const CALENDAR = {
    id: 'antd-calendar',
    name: 'Calendar',
    primarySlot: 'title',
    sampleProps: { title: 'December 2026', value: '2026-12-13', today: '2026-12-13' },
    element: { tag: 'div', attrs: { role: 'grid' }, blockClickProps: [] },
    anatomy: [
        { id: 'header', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center', strokeSides: 'bottom', fill: true },
        ...arrow('superPrev', false),
        ...arrow('prev', true),
        { id: 'titleBox', kind: 'frame', parent: 'header', layout: 'horizontal', primaryAlign: 'center', counterAlign: 'center', fill: true },
        { id: 'title', name: 'Title', kind: 'text', parent: 'titleBox', optional: true, managed: true, typography: 'title', shownWhen: { prop: 'title', empty: false } },
        ...arrow('next', true),
        ...arrow('superNext', false),
        // The weekday labels head the day view only.
        { id: 'weekdays', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center', managed: true, fill: true, shownWhen: { prop: 'type', is: 'date' } },
        ...['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].flatMap((d, i) => weekday(i, d)),
        { id: 'weeksBox', kind: 'frame', layout: 'vertical', primaryAlign: 'start', counterAlign: 'start', fill: true },
        // antd's picker footer (a Date Picker's showNow): a colorSplit line, then Today as a link, centred.
        { id: 'footer', kind: 'frame', layout: 'horizontal', primaryAlign: 'center', counterAlign: 'center', strokeSides: 'top', fill: true, managed: true, shownWhen: { prop: 'showToday', is: true } },
        { id: 'todayBox', kind: 'frame', parent: 'footer', layout: 'horizontal', primaryAlign: 'center', counterAlign: 'center', managed: true, shownWhen: { prop: 'showToday', is: true } },
        { id: 'todayText', kind: 'text', parent: 'todayBox', optional: true, managed: true, typography: 'weekday', shownWhen: { all: [{ prop: 'showToday', is: true }, { prop: 'todayText', empty: false }] } },
    ],
    icons: [
        { slot: 'superPrev', component: 'superPrevIcon', role: 'chevronsLeft', label: 'Super previous icon', tokens: ARROW_TOKENS },
        { slot: 'prev', component: 'prevIcon', role: 'chevronLeft', label: 'Previous icon', tokens: ARROW_TOKENS },
        { slot: 'next', component: 'nextIcon', role: 'chevronRight', label: 'Next icon', tokens: ARROW_TOKENS },
        { slot: 'superNext', component: 'superNextIcon', role: 'chevronsRight', label: 'Super next icon', tokens: ARROW_TOKENS },
    ],
    rootLayout: 'vertical',
    rootAlign: 'start',
    rootPrimaryAlign: 'start',
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        type: { source: 'literal', type: 'enum', options: ['date', 'month', 'year'], labels: { date: 'Date', month: 'Month', year: 'Year' }, default: 'date', control: 'segmented' },
        // The view a pick is made in (antd DatePicker's picker): a day, a month or a year is the value; the views above it only lead down to it.
        picker: { source: 'literal', type: 'enum', options: ['date', 'month', 'year'], labels: { date: 'Date', month: 'Month', year: 'Year' }, default: 'date' },
        year: { source: 'literal', type: 'number', default: 2026 },
        month: { source: 'literal', type: 'number', default: 12 },
        // The dates are ISO texts ('yyyy-mm-dd'); empty means none.
        value: { source: 'literal', type: 'string', default: '' },
        // A range: Value is its start and End its end; the days between them are in range, and Max days limits it (Play).
        range: { source: 'literal', type: 'boolean', default: false },
        valueEnd: { source: 'literal', type: 'string', default: '', visibleIf: { prop: 'range', is: true } },
        maxRangeDays: { source: 'literal', type: 'number', default: null, visibleIf: { prop: 'range', is: true } },
        today: { source: 'literal', type: 'string', default: '' },
        minDate: { source: 'literal', type: 'string', default: '' },
        maxDate: { source: 'literal', type: 'string', default: '' },
        // The title and the grid's shape come from the view and the date: written by the studio, read from the others.
        title: { source: 'literal', type: 'string', default: 'December 2026', node: { key: 'title', field: 'text' } },
        weeks: { source: 'literal', type: 'number', default: 6, derived: { map: { prop: 'type', values: { date: 6, month: 4, year: 4 } } } },
        columns: { source: 'literal', type: 'number', default: 7, derived: { map: { prop: 'type', values: { date: 7, month: 3, year: 3 } } } },
        // The month and year views: wide cells and antd's 0 x 8 body padding.
        wideView: { source: 'literal', type: 'boolean', default: false, derived: { when: { any: [{ prop: 'type', is: 'month' }, { prop: 'type', is: 'year' }] } } },
        // Set by the picker that holds it (propagate): in its popup the panel is the popup's (antd), with no card of its own: no border, corner or fill.
        embedded: { source: 'literal', type: 'boolean', default: false },
        // Set by a Date Picker (its showNow): the footer with Today, which picks today.
        showToday: { source: 'literal', type: 'boolean', default: false },
        // antd's locale.today.
        todayText: { source: 'literal', type: 'string', default: 'Today', node: { key: 'todayText', field: 'text' }, visibleIf: { prop: 'showToday', is: true } },
        superPrevIcon: { source: 'literal', type: 'iconComponent', default: null },
        prevIcon: { source: 'literal', type: 'iconComponent', default: null },
        nextIcon: { source: 'literal', type: 'iconComponent', default: null },
        superNextIcon: { source: 'literal', type: 'iconComponent', default: null },
    },
    slots: [
        {
            id: 'rows', name: 'Row', description: 'The rows of the grid', holds: 'instance', accepts: ['antd-calendar-row'], onlyAccepts: true, min: 1, showEmpty: true,
            layout: 'vertical', box: 'weeksBox', seed: [{ template: 'antd-calendar-row', follow: { size: 'size' } }], count: 'weeks', fillCounter: true,
            // Every row takes the view's number of columns, and its cells are wide in the month and year views.
            propagate: { columns: 'columns', wideView: 'wide' },
        },
    ],
    // The title, the cells' text and flags are written from these.
    calendar: { type: 'type', picker: 'picker', year: 'year', month: 'month', value: 'value', end: 'valueEnd', maxDays: 'maxRangeDays', range: 'range', today: 'today', min: 'minDate', max: 'maxDate', title: 'title', rows: 'rows', titleSlot: 'title', weekdaysSlot: 'weekdays' },
    // The arrows move the view (a month, or a year for the super arrows); the title switches it.
    press: [{ slot: 'superPrevBox', calendar: 'superPrev' }, { slot: 'prevBox', calendar: 'prev' }, { slot: 'nextBox', calendar: 'next' }, { slot: 'superNextBox', calendar: 'superNext' }, { slot: 'titleBox', calendar: 'view' }, { slot: 'todayBox', calendar: 'today', glyph: 'todayText', hoverFill: 'link-hover' }],
    tokens: {
        fromSize: ['bg', 'bgEmbedded', 'borderWidthEmbedded', 'radiusEmbedded', 'radius', 'border', 'borderWidth', 'split', 'splitWidth', 'panelWidth', 'headerHeight', 'headerPadX', 'arrowBox', 'arrowSize', 'bodyPadX', 'bodyPadY', 'widePadX', 'widePadY', 'weekHeight', 'fg', 'fg-icon', 'fg-icon-hover', 'fg-weekday', 'link', 'link-hover', 'footPadY', 'titleTypography', 'weekdayTypography'],
    },
    tokenKinds: {
        bg: 'color', bgEmbedded: 'color', border: 'color', split: 'color', fg: 'color', 'fg-icon': 'color', 'fg-icon-hover': 'color', 'fg-weekday': 'color', link: 'color', 'link-hover': 'color', footPadY: 'length',
        borderWidthEmbedded: 'length', radiusEmbedded: 'length', radius: 'length', borderWidth: 'length', splitWidth: 'length', panelWidth: 'length', headerHeight: 'length', headerPadX: 'length', arrowBox: 'length', arrowSize: 'length',
        bodyPadX: 'length', bodyPadY: 'length', widePadX: 'length', widePadY: 'length', weekHeight: 'length',
        titleTypography: 'typography', weekdayTypography: 'typography',
    },
    // antd v6 at md: the panel 288 wide (cellWidth 36 x 7 and pickerDatePanelPaddingHorizontal 18 on each side), the header textHeight 40 high with paddingXS across and a
    // colorSplit line under it, the arrows colorIcon (colorIconHover on hover) about 1.6em wide, the title fontWeightStrong, the body paddingXS x 18 (0 x paddingXS in the month
    // and year views), the weekdays colorText at fontSize in a row of cellHeight and twice pickerCellPaddingVertical; a calendar alone is a card of borderRadiusLG.
    tokenRoles: {
        bg: 'bg',
        bgEmbedded: 'transparent', borderWidthEmbedded: 'border-width-none', radiusEmbedded: 'radius-none',
        border: 'border-secondary',
        split: 'border-secondary',
        // The header's line stays when the card's border goes (embedded in a picker).
        splitWidth: 'border-width',
        fg: 'fg',
        'fg-icon': 'fg-tertiary',
        'fg-icon-hover': 'fg',
        'fg-weekday': 'fg',
        link: 'link',
        'link-hover': 'link-hover',
        // The footer: Today's line textHeight less the line above it, 38 at md.
        footPadY: spaceLadder([5, 6, 9, 10, 12]),
        radius: roleLadder(['radius-sm', 'radius', 'radius-lg', 'radius-lg', 'radius-xl']),
        borderWidth: 'border-width',
        panelWidth: spaceLadder([192, 240, 288, 336, 384]),
        headerHeight: spaceLadder([24, 32, 40, 48, 56]),
        headerPadX: spaceLadder([4, 6, 8, 10, 12]),
        arrowBox: spaceLadder([16, 18, 22, 24, 28]),
        arrowSize: spaceLadder([10, 12, 14, 16, 18]),
        bodyPadX: spaceLadder([12, 16, 18, 20, 24]),
        bodyPadY: spaceLadder([4, 6, 8, 10, 12]),
        widePadX: spaceLadder([4, 6, 8, 10, 12]),
        widePadY: 'space-0',
        weekHeight: spaceLadder([24, 28, 36, 40, 48]),
        titleTypography: roleLadder(['text-xs-strong', 'text-sm-strong', 'text-base-strong', 'text-lg-strong', 'text-xl-strong']),
        weekdayTypography: roleLadder(['text-xs', 'text-sm', 'text-base', 'text-base', 'text-lg']),
    },
    persistentStates: {
        embedded: { prop: 'embedded', marker: true, tokens: { bg: 'bgEmbedded', borderWidth: 'borderWidthEmbedded', radius: 'radiusEmbedded' } },
        wideView: { prop: 'wideView', marker: true, tokens: { bodyPadX: 'widePadX', bodyPadY: 'widePadY' } },
    },
    previewStates: {},
    statePseudo: { embedded: '[data-embedded]', wideView: '[data-wide-view]' },
    parts: [],
    playOnly: [],
    display: {
        root: { fill: 'bg', stroke: 'border', strokeWidth: 'borderWidth', radius: 'radius', width: 'panelWidth' },
        header: { stroke: 'split', strokeWidth: 'splitWidth', paddingX: 'headerPadX', minHeight: 'headerHeight' },
        ...Object.fromEntries(['superPrevBox', 'prevBox', 'nextBox', 'superNextBox'].map(id => [id, { minWidth: 'arrowBox' }])),
        ...Object.fromEntries(['superPrev', 'prev', 'next', 'superNext'].map(id => [id, { size: 'arrowSize' }])),
        title: { fill: 'fg', typography: 'titleTypography' },
        weekdays: { paddingX: 'bodyPadX', paddingTop: 'bodyPadY' },
        ...Object.fromEntries(Array.from({ length: 7 }, (_, i) => [`weekday${i}`, { minHeight: 'weekHeight' }])),
        ...Object.fromEntries(Array.from({ length: 7 }, (_, i) => [`weekdayText${i}`, { fill: 'fg-weekday', typography: 'weekdayTypography' }])),
        weeksBox: { paddingX: 'bodyPadX', paddingBottom: 'bodyPadY' },
        footer: { stroke: 'split', strokeWidth: 'splitWidth', paddingY: 'footPadY' },
        todayText: { fill: 'link', typography: 'weekdayTypography' },
    },
    events: [],
};
