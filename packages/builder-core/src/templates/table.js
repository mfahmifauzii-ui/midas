import { DEFAULT_SIZE_MODE, SIZE_MODES } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Table (antd Table, the grid of rows): a head box holding one header row, and a rows box holding the body rows. A new Table starts with its header row
// (Header on) and two body rows; each box takes Table Row instances only. Size is the one variable dimension: each row takes it through its seed (a Size
// change on the Table is not copied to the rows yet). The root is 720 wide at bind, then the designer's. Columns, sorting, selection, striped rows and sticky
// header are not here yet (see AGENTS.md, Antrean: Table).

/** @type {TemplateSchema} */
export const TABLE = {
    id: 'antd-table',
    data: { head: 'head', rows: 'rows', pagination: 'pagination', loading: 'loadingView', empty: 'emptyView' },
    name: 'Table',
    element: { tag: 'div', attrs: { role: 'table' }, blockClickProps: [] },
    anatomy: [
        { id: 'headBox', kind: 'frame', layout: 'vertical', primaryAlign: 'start', counterAlign: 'start', fill: true },
        { id: 'rowsBox', kind: 'frame', layout: 'vertical', primaryAlign: 'start', counterAlign: 'start', fill: true },
    ],
    icons: [],
    rootLayout: 'vertical',
    rootAlign: 'start',
    rootPrimaryAlign: 'start',
    rootWidth: 720,
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        // One switch for every column: on, the header cells show a sort indicator and Play sorts the rows by the column clicked.
        sortable: { source: 'literal', type: 'boolean', default: false },
        // A checkbox column: every row starts with a selection cell. In Play a click on a row or its checkbox selects it, and the header's checkbox selects them all.
        selectable: { source: 'literal', type: 'boolean', default: false },
        // Striped body rows: every second row takes the subtle fill (the rows' own `striped`, set by place).
        striped: { source: 'literal', type: 'boolean', default: false },
        // The header row takes the page fill instead of the subtle grey (the header cells' own `plainHeader`, set through the header row).
        plainHeader: { source: 'literal', type: 'boolean', default: false },
        // A "No" column: every row starts with a number cell (the header row's says No; each body row is its place from 1, set by the rows slot).
        rowNumbers: { source: 'literal', type: 'boolean', default: false },
        // How many body rows, from the first, show the highlighted fill (Modula's highlightFirst / highlightRowCount).
        highlightRows: { source: 'literal', type: 'number', default: 0 },
        // A Pagination under the rows (Modula's table pages; off by default: a table without one stays as it was).
        hasPagination: { source: 'literal', type: 'boolean', default: false },
        // Pinned columns (Modula's actionPosition and stickyAction, for any column): the first or the last cell of every row stays at that edge while the table scrolls sideways.
        pinFirst: { source: 'literal', type: 'boolean', default: false },
        pinLast: { source: 'literal', type: 'boolean', default: false },
        // Equal columns whatever the content (Modula's fixedLayout), and a horizontal scrollbar that shows with nothing to scroll (alwaysShowScrollbar). Play and the export only.
        fixedLayout: { source: 'literal', type: 'boolean', default: false },
        alwaysShowScrollbar: { source: 'literal', type: 'boolean', default: false },
        // The header row stays at the top while the body scrolls under it (Play and the export: the Table needs a height of its own).
        stickyHeader: { source: 'literal', type: 'boolean', default: false },
        // One switch for every column, as Sortable: on, the header cells have a filter (antd's column filter), whose panel's checked values keep the matching rows in Play.
        filterable: { source: 'literal', type: 'boolean', default: false },
        // Expandable rows (antd's expandable): every row starts with the expand column, and each body row has an expanded area under its line.
        expandable: { source: 'literal', type: 'boolean', default: false },
        // What the table shows under its rows while it loads, has no data or failed: one view at a time. The rows stay as they are (a designer clears them for an empty table).
        view: { source: 'literal', type: 'enum', options: ['default', 'loading', 'empty', 'error'], default: 'default' },
    },
    slots: [
        // The header: exactly one Table Row, with its Header on. Sortable reaches the header row, and through it the header cells.
        {
            id: 'head', name: 'Header', description: 'The header row', holds: 'instance', accepts: ['antd-table-row'], onlyAccepts: true, min: 1, max: 1, start: 1, showEmpty: true,
            layout: 'vertical', box: 'headBox', fill: true, columns: 'cells', seed: [{ template: 'antd-table-row', props: { header: true, cellValues: false }, follow: { size: 'size' } }],
            propagate: { filterable: 'filterable', sortable: 'sortable', selectable: 'selectable', plainHeader: 'plainHeader', rowNumbers: 'rowNumbers', pinFirst: 'pinFirst', pinLast: 'pinLast', fixedLayout: 'fixedLayout', expandable: 'expandable' },
        },
        // The body rows: Table Rows, two to start, and the Plus row adds one.
        {
            id: 'rows', name: 'Row', description: 'The body rows of the table', holds: 'instance', accepts: ['antd-table-row'], onlyAccepts: true, min: 0, start: 2, showEmpty: true,
            layout: 'vertical', box: 'rowsBox', fill: true, columns: 'cells', seed: [{ template: 'antd-table-row', props: {}, follow: { size: 'size' } }],
            propagate: { selectable: 'selectable', rowNumbers: 'rowNumbers', pinFirst: 'pinFirst', pinLast: 'pinLast', fixedLayout: 'fixedLayout', expandable: 'expandable' },
            stripeBy: { prop: 'striped', when: 'striped' },
            highlightBy: { prop: 'highlighted', count: 'highlightRows' },
            numberBy: { prop: 'numberLabel', when: 'rowNumbers' },
        },
        // The views under the rows, each a conditional slot of its own template, centred across the table: loading (a Spin), empty (an Empty) and error (an Alert of the error Type).
        { id: 'loadingView', name: 'Loading view', description: 'A Spin under the rows while the table loads', holds: 'instance', accepts: ['antd-spin'], onlyAccepts: true, min: 0, max: 1, showEmpty: true, layout: 'horizontal', fill: true, align: 'center', shownWhen: { prop: 'view', is: 'loading' }, seed: [{ template: 'antd-spin', follow: { size: 'size' } }] },
        { id: 'emptyView', name: 'Empty view', description: 'An Empty under the header while the table has no data', holds: 'instance', accepts: ['antd-empty'], onlyAccepts: true, min: 0, max: 1, showEmpty: true, layout: 'horizontal', fill: true, align: 'center', shownWhen: { prop: 'view', is: 'empty' }, seed: [{ template: 'antd-empty', follow: { size: 'size' } }] },
        { id: 'errorView', name: 'Error view', description: 'An Alert of the error Type when the table failed to load', holds: 'instance', accepts: ['antd-alert'], onlyAccepts: true, min: 0, max: 1, showEmpty: true, layout: 'horizontal', fill: true, align: 'center', shownWhen: { prop: 'view', is: 'error' }, seed: [{ template: 'antd-alert', modes: { type: 'error' }, follow: { size: 'size' } }] },
        // The page bar under the rows and views, present while Pagination is on: a Pagination in the table's Size (its own Show rows per page and page count are its props).
        { id: 'pagination', name: 'Pagination', description: 'The page bar under the table', holds: 'instance', accepts: ['antd-pagination'], onlyAccepts: true, min: 0, max: 1, showEmpty: true, layout: 'vertical', fill: true, fillCounter: true, shownWhen: { prop: 'hasPagination', is: true }, seed: [{ template: 'antd-pagination', follow: { size: 'size' } }] },
    ],
    tokens: {},
    tokenKinds: {},
    tokenRoles: {},
    persistentStates: { stickyHeader: { prop: 'stickyHeader', tokens: {}, marker: true }, pinFirst: { prop: 'pinFirst', tokens: {}, marker: true }, pinLast: { prop: 'pinLast', tokens: {}, marker: true }, alwaysShowScrollbar: { prop: 'alwaysShowScrollbar', tokens: {}, marker: true } },
    previewStates: {},
    statePseudo: { stickyHeader: '[data-sticky-header]', pinFirst: '[data-pin-first]', pinLast: '[data-pin-last]', alwaysShowScrollbar: '[data-always-show-scrollbar]' },
    // A row wider than the table scrolls the table sideways under the pinned columns.
    scrollX: { when: ['pinFirst', 'pinLast'], always: 'alwaysShowScrollbar', boxes: ['headBox', 'rowsBox'] },
    sticky: { box: 'headBox', when: 'stickyHeader' },
    parts: [],
    playOnly: [{ id: 'stickyHeader', reason: 'scrolling: the canvas draws every row, so the header is where it is' }, { id: 'pin', reason: 'scrolling: the canvas draws every column in place' }, { id: 'fixedLayout', reason: 'equal columns are drawn by Play and the export; the canvas keeps the content share' }],
    display: {},
    events: [],
};
