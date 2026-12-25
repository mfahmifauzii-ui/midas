import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder, spaceLadder } from './size-modes.js';

/** The page size changer shows while it is on, outside simple. */
const SIZER = { all: [{ prop: 'showSizeChanger', is: true }, { prop: 'simple', is: false }] };
/** The quick jumper shows while it is on, outside simple. */
const JUMPER = { all: [{ prop: 'showQuickJumper', is: true }, { prop: 'simple', is: false }] };

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Pagination (antd Pagination), in antd's order: the total text (showTotal), first and previous, the page numbers, next and last, the page size changer
// (showSizeChanger: a Select whose options are the page sizes), and the quick jumper. `total` and `pageSize` give the page count (derived). The page numbers
// are a box of Pagination Items that shows a window of at most 7 pages with ellipses (box-window.js); `page` is the current one. Simple swaps the numbers for a
// field over the page count. The arrows step the page in Play (`pageStep`); the ones that go back are muted on page 1, the ones that go forward on the last
// page. Disabled mutes and blocks it all; Hide on single page takes it out in Play and the export while there is one page (the canvas keeps it).

/** @type {TemplateSchema} */
export const PAGINATION = {
    id: 'antd-pagination',
    name: 'Pagination',
    primarySlot: 'totalText',
    sampleProps: { total: 50, pageSize: 10, page: 1 },
    // A row of controls: disabled says aria-disabled on the nav and mutes every part.
    element: { tag: 'nav', attrs: { 'aria-label': 'Pagination' }, disabledState: 'disabled', blockClickProps: [] },
    anatomy: [
        // The total text (showTotal): its format names {total}, {start} and {end}, written from the props on the canvas and again in Play when the page moves.
        { id: 'totalText', kind: 'text', managed: true, optional: true, typography: 'text', shownWhen: { prop: 'showTotal', is: true }, text: { range: { format: 'totalFormat', total: 'total', size: 'pageSize', page: 'page' } } },
        // The Navigation's groups sit in the root row (the root's gap is the 12px between them): a group holds its buttons, a button its icon.
        { id: 'navPrev', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center' },
        { id: 'btnFirst', kind: 'frame', layout: 'horizontal', primaryAlign: 'center', counterAlign: 'center', parent: 'navPrev', hideWhen: 'simple' },
        { id: 'first', kind: 'icon', parent: 'btnFirst', managed: true, alwaysVisible: true },
        { id: 'btnPrev', kind: 'frame', layout: 'horizontal', primaryAlign: 'center', counterAlign: 'center', parent: 'navPrev' },
        { id: 'prev', kind: 'icon', parent: 'btnPrev', managed: true, alwaysVisible: true },
        { id: 'pagesBox', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center', hideWhen: 'simple' },
        // Simple (antd's simple): the page in a field, a slash and the page count, between previous and next. The field takes a typed page in Play (`pageJump`).
        { id: 'simpleBox', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center', managed: true, shownWhen: { prop: 'simple', is: true } },
        { id: 'simpleField', kind: 'frame', layout: 'horizontal', primaryAlign: 'center', counterAlign: 'center', parent: 'simpleBox', managed: true, shownWhen: { prop: 'simple', is: true } },
        { id: 'simpleValue', kind: 'text', optional: true, parent: 'simpleField', managed: true, typography: 'text', shownWhen: { prop: 'simple', is: true } },
        { id: 'simpleSlash', kind: 'text', optional: true, parent: 'simpleBox', managed: true, typography: 'text', defaultText: '/', shownWhen: { prop: 'simple', is: true } },
        { id: 'simpleTotal', kind: 'text', optional: true, parent: 'simpleBox', managed: true, typography: 'text', shownWhen: { prop: 'simple', is: true } },
        { id: 'navNext', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center' },
        { id: 'btnNext', kind: 'frame', layout: 'horizontal', primaryAlign: 'center', counterAlign: 'center', parent: 'navNext' },
        { id: 'next', kind: 'icon', parent: 'btnNext', managed: true, alwaysVisible: true },
        { id: 'btnLast', kind: 'frame', layout: 'horizontal', primaryAlign: 'center', counterAlign: 'center', parent: 'navNext', hideWhen: 'simple' },
        { id: 'last', kind: 'icon', parent: 'btnLast', managed: true, alwaysVisible: true },
        // The page size changer (antd's showSizeChanger): a Select in its own box, its options the page sizes, the chosen one the page size.
        { id: 'sizeBox', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center', managed: true, shownWhen: SIZER },
        // The quick jumper (antd's showQuickJumper): "Go to", a field that takes a typed page in Play, "Page". Not in simple.
        { id: 'jumperBox', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center', managed: true, shownWhen: JUMPER },
        { id: 'jumpLabel', kind: 'text', optional: true, parent: 'jumperBox', managed: true, typography: 'text', defaultText: 'Go to', shownWhen: JUMPER },
        { id: 'jumpField', kind: 'frame', layout: 'horizontal', primaryAlign: 'center', counterAlign: 'center', parent: 'jumperBox', managed: true, shownWhen: JUMPER },
        { id: 'jumpUnit', kind: 'text', optional: true, parent: 'jumperBox', managed: true, typography: 'text', defaultText: 'Page', shownWhen: JUMPER },
    ],
    icons: [
        { slot: 'first', component: 'firstIcon', label: 'First icon', role: 'chevronsLeft', tokens: { colour: 'nav-start-fg', disabledColour: 'fg-disabled', size: 'iconSize' } },
        { slot: 'prev', component: 'prevIcon', label: 'Previous icon', role: 'chevronLeft', tokens: { colour: 'nav-start-fg', disabledColour: 'fg-disabled', size: 'iconSize' } },
        { slot: 'next', component: 'nextIcon', label: 'Next icon', role: 'chevronRight', tokens: { colour: 'nav-end-fg', disabledColour: 'fg-disabled', size: 'iconSize' } },
        { slot: 'last', component: 'lastIcon', label: 'Last icon', role: 'chevronsRight', tokens: { colour: 'nav-end-fg', disabledColour: 'fg-disabled', size: 'iconSize' } },
    ],
    rootLayout: 'horizontal',
    rootAlign: 'center',
    rootPrimaryAlign: 'start',
    // The bar is 1200 wide (the designer's width); align places the controls in it.
    rootWidth: 1200,
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        // The page numbers: the count of Pagination Items in the box, and the current one (its item is active).
        // antd's total and pageSize: the items and how many a page holds. The page count is read from them (never stored).
        total: { source: 'literal', type: 'number', default: 50 },
        pageSize: { source: 'literal', type: 'number', default: 10 },
        pageCount: { source: 'literal', type: 'number', default: 5, derived: { pages: { total: 'total', size: 'pageSize' } }, node: { key: 'simpleTotal', field: 'text' } },
        page: { source: 'literal', type: 'number', default: 1, node: { key: 'simpleValue', field: 'text' } },
        // Simple: previous, the page in a field over the page count, next (antd's simple); the page numbers and first and last are not drawn.
        simple: { source: 'literal', type: 'boolean', default: false },
        // The quick jumper after the arrows: type a page and press Enter (Play).
        showQuickJumper: { source: 'literal', type: 'boolean', default: false, visibleIf: { prop: 'simple', is: false } },
        // The total text and its format (antd's showTotal(total, range)): {total} the items, {start} and {end} the first and last of the page.
        showTotal: { source: 'literal', type: 'boolean', default: false },
        totalFormat: { source: 'literal', type: 'string', default: 'Total {total} items', visibleIf: { prop: 'showTotal', is: true }, remembered: true },
        // The page size changer and its sizes (antd's showSizeChanger and pageSizeOptions); the chosen size is pageSize.
        showSizeChanger: { source: 'literal', type: 'boolean', default: false, visibleIf: { prop: 'simple', is: false } },
        pageSizeOptions: { source: 'literal', type: 'string', default: '10, 20, 50, 100', visibleIf: { all: [{ prop: 'showSizeChanger', is: true }, { prop: 'simple', is: false }] }, remembered: true },
        // antd's align: where the row of controls sits in the bar.
        align: { source: 'literal', type: 'enum', options: ['start', 'center', 'end'], default: 'start', control: 'segmented', node: { key: 'root', field: 'primaryAlign', values: { start: 'start', center: 'center', end: 'end' } } },
        // antd's hideOnSinglePage: no bar in Play and the export while there is one page; the canvas keeps it.
        hideOnSinglePage: { source: 'literal', type: 'boolean', default: false },
        disabled: { source: 'literal', type: 'boolean', default: false },
        // The icons: the role glyph until the designer picks another (as Icon Button's icon does).
        firstIcon: { source: 'literal', type: 'iconComponent', default: null },
        prevIcon: { source: 'literal', type: 'iconComponent', default: null },
        nextIcon: { source: 'literal', type: 'iconComponent', default: null },
        lastIcon: { source: 'literal', type: 'iconComponent', default: null },
        // True on page 1 and on the last page: read from page and pageCount (never stored), they mute the arrows that cannot move.
        atStart: { source: 'literal', type: 'boolean', default: false, derived: { value: 'page', limit: 1, cmp: 'lte' } },
        atEnd: { source: 'literal', type: 'boolean', default: false, derived: { value: 'page', limit: 'pageCount', cmp: 'gte' } },
        // An arrow takes no click at its limit or while the bar is disabled.
        backBlocked: { source: 'literal', type: 'boolean', default: false, derived: { when: { any: [{ prop: 'atStart', is: true }, { prop: 'disabled', is: true }] } } },
        forwardBlocked: { source: 'literal', type: 'boolean', default: false, derived: { when: { any: [{ prop: 'atEnd', is: true }, { prop: 'disabled', is: true }] } } },
        onePage: { source: 'literal', type: 'boolean', default: false, derived: { value: 'pageCount', limit: 1, cmp: 'lte' } },
        singleHidden: { source: 'literal', type: 'boolean', default: false, derived: { when: { all: [{ prop: 'hideOnSinglePage', is: true }, { prop: 'onePage', is: true }] } } },
    },
    slots: [
        // The page numbers: one Pagination Item per page (`pageCount`), the current one active (`page`). Not Plus: the count decides.
        {
            id: 'pages', name: 'Page', description: 'The page numbers, one per page', holds: 'instance', accepts: ['antd-pagination-item'], onlyAccepts: true, min: 0, showEmpty: true,
            layout: 'horizontal', box: 'pagesBox', seed: [{ template: 'antd-pagination-item', props: { label: '1' }, follow: { size: 'size' } }],
            count: 'pageCount', current: 'active', window: { page: 'page' }, propagate: { disabled: 'muted' },
        },
        // The page size changer: a Select whose options the sync writes from pageSizeOptions ("10 / page"), the one of pageSize chosen. A pick in Play sets the
        // page size (window.js). It is disabled with the bar and follows its Size.
        {
            id: 'sizeChanger', name: 'Size changer', description: 'The Select of the page sizes', holds: 'instance', accepts: ['antd-select'], onlyAccepts: true, min: 1, max: 1, showEmpty: true,
            layout: 'horizontal', parent: 'sizeBox', shownWhen: SIZER, seed: [{ template: 'antd-select', follow: { size: 'size' }, width: 'sizerWidth' }],
            choices: { from: 'pageSizeOptions', format: '{n} / page', selected: 'pageSize', items: 'total' }, propagate: { disabled: 'disabled' },
        },
    ],
    tokens: {
        fromSize: ['cell', 'iconSize', 'radius', 'gap', 'gapSmall', 'paddingX', 'paddingY', 'borderWidth', 'textTypography', 'jumpWidth', 'sizerWidth', 'bg', 'bg-disabled', 'fg', 'fg-disabled', 'border', 'border-focus', 'page-hover', 'nav-start-fg', 'nav-end-fg'],
    },
    tokenKinds: {
        cell: 'length', iconSize: 'length', radius: 'length', gap: 'length', gapSmall: 'length', paddingX: 'length', paddingY: 'length', borderWidth: 'length',
        textTypography: 'typography', jumpWidth: 'length', sizerWidth: 'length',
        bg: 'color', 'bg-disabled': 'color', fg: 'color', 'fg-disabled': 'color', border: 'color', 'border-focus': 'color', 'page-hover': 'color', 'nav-start-fg': 'color', 'nav-end-fg': 'color',
    },
    tokenRoles: {
        cell: roleLadder(['height-xs', 'height-sm', 'height', 'height-lg', 'height-xl']),
        iconSize: roleLadder(['icon-xs', 'icon-sm', 'icon-md', 'icon-lg', 'icon-xl']),
        radius: roleLadder(['radius-xs', 'radius-sm', 'radius', 'radius-lg', 'radius-xl']),
        gap: roleLadder(['gap-xs', 'gap-sm', 'gap', 'gap-lg', 'gap-xl']),
        gapSmall: roleLadder(['gap-xs', 'gap-xs', 'gap-xs', 'gap-sm', 'gap']),
        paddingX: roleLadder(['padding-x-xs', 'padding-x-sm', 'button-padding-x-md', 'button-padding-x-lg', 'button-padding-x-xl']),
        paddingY: roleLadder(['padding-y-xs', 'padding-y-sm', 'gap-lg', 'gap-lg', 'gap-xl']),
        borderWidth: 'border-width',
        // antd's quick jumper and simple field: 50 wide at the middle Size.
        jumpWidth: spaceLadder([40, 40, 48, 56, 64]),
        // The size changer: as wide as "100 / page" with its chevron (antd's Select there hugs its sizes).
        sizerWidth: spaceLadder([72, 96, 120, 120, 160]),
        textTypography: roleLadder(['text-xs', 'text-sm', 'text-base', 'text-base', 'text-lg']),
        bg: 'bg',
        'bg-disabled': 'bg-disabled',
        fg: 'fg',
        'fg-disabled': 'fg-disabled',
        border: 'border',
        // A page field takes the brand border while it has the focus (antd's input).
        'border-focus': 'brand',
        'page-hover': 'bg-subtle',
        'nav-start-fg': 'fg',
        'nav-end-fg': 'fg',
    },
    // A limit mutes the arrows that cannot move: the colour token of those icons takes the disabled colour while it holds.
    persistentStates: {
        atStart: { prop: 'atStart', tokens: { 'nav-start-fg': 'fg-disabled' } },
        atEnd: { prop: 'atEnd', tokens: { 'nav-end-fg': 'fg-disabled' } },
        simple: { prop: 'simple', tokens: {}, marker: true },
        // One page with Hide on single page: no bar in Play and the export (the canvas keeps the node).
        singleHidden: { prop: 'singleHidden', tokens: {}, hide: true },
        // The arrows that take no click: a limit, or the bar disabled.
        backBlocked: { prop: 'backBlocked', tokens: {}, marker: true },
        forwardBlocked: { prop: 'forwardBlocked', tokens: {}, marker: true },
        // Disabled (declared last, so it wins): every text, arrow and field muted.
        disabled: { prop: 'disabled', tokens: { fg: 'fg-disabled', 'nav-start-fg': 'fg-disabled', 'nav-end-fg': 'fg-disabled', bg: 'bg-disabled' } },
    },
    previewStates: {},
    statePseudo: { atStart: '[data-at-start]', atEnd: '[data-at-end]', simple: '[data-simple]', singleHidden: '[data-single-hidden]', disabled: ':disabled', backBlocked: '[data-back-blocked]', forwardBlocked: '[data-forward-blocked]' },
    // The fields that take a typed page in Play: Enter goes to it, held within the pages; the simple field shows the current page (`mirror`). The typed text takes the
    // look of `text` (the empty quick jumper has no text layer: an empty text has no box to match the canvas).
    pageJump: [{ box: 'jumpField', text: 'jumpLabel', focus: 'border-focus' }, { box: 'simpleField', text: 'simpleValue', mirror: true, focus: 'border-focus' }],
    // Each arrow steps the page in Play and takes a fill on hover (the page numbers are Pagination Items, which hover themselves); at its limit it is muted and takes no click.
    press: [
        { slot: 'btnFirst', pageStep: 'first', hoverFill: 'page-hover', blockedBy: 'backBlocked' },
        { slot: 'btnPrev', pageStep: 'prev', hoverFill: 'page-hover', blockedBy: 'backBlocked' },
        { slot: 'btnNext', pageStep: 'next', hoverFill: 'page-hover', blockedBy: 'forwardBlocked' },
        { slot: 'btnLast', pageStep: 'last', hoverFill: 'page-hover', blockedBy: 'forwardBlocked' },
    ],
    parts: [],
    playOnly: [],
    display: {
        root: { gap: 'gap', paddingX: 'paddingX', paddingY: 'paddingY' },
        totalText: { fill: 'fg', typography: 'textTypography' },
        navPrev: { gap: 'gapSmall' },
        navNext: { gap: 'gapSmall' },
        simpleBox: { gap: 'gap' },
        simpleField: { fill: 'bg', stroke: 'border', strokeWidth: 'borderWidth', radius: 'radius', height: 'cell', width: 'jumpWidth', paddingX: 'gapSmall' },
        simpleValue: { fill: 'fg', typography: 'textTypography' },
        simpleSlash: { fill: 'fg', typography: 'textTypography' },
        simpleTotal: { fill: 'fg', typography: 'textTypography' },
        jumperBox: { gap: 'gap' },
        jumpLabel: { fill: 'fg', typography: 'textTypography' },
        jumpField: { fill: 'bg', stroke: 'border', strokeWidth: 'borderWidth', radius: 'radius', height: 'cell', width: 'jumpWidth', paddingX: 'gapSmall' },
        jumpUnit: { fill: 'fg', typography: 'textTypography' },
        btnFirst: { size: 'cell', radius: 'radius' },
        btnPrev: { size: 'cell', radius: 'radius' },
        btnNext: { size: 'cell', radius: 'radius' },
        btnLast: { size: 'cell', radius: 'radius' },
        first: { size: 'iconSize' },
        prev: { size: 'iconSize' },
        next: { size: 'iconSize' },
        last: { size: 'iconSize' },
    },
    events: [],
};
