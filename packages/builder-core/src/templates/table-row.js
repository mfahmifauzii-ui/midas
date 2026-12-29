import { DEFAULT_SIZE_MODE, SIZE_MODES, spaceLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Table Row (one row of an antd Table): a row of Table Cell instances. The cells box holds the cells only; a new row starts with three, and the Plus row
// adds one more to this row. The cells fill the row, so equal cells share its width (the Auto width). Header is the row's own prop: it is copied to every
// cell (propagate), so a header row's cells take the header fill and strong text. Size is the one variable dimension and reaches the cells as theirs.
// A click on a body row selects it (Play). The row is its line (the cells and the columns before them) over the expanded area (antd's expandable): while Expandable is on,
// the line starts with the expand cell, whose chevron opens and closes the area under the line in Play; Expanded shows it on the canvas and opens it at the start of Play.

/** @type {TemplateSchema} */
export const TABLE_ROW = {
    id: 'antd-table-row',
    name: 'Table Row',
    element: { expandReport: true, tag: 'div', attrs: { role: 'row' }, blockClickProps: [] },
    anatomy: [
        // The line: the columns of the row, side by side.
        { id: 'lineBox', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'start', fill: true },
        // The expand column (antd's, before the selection column): a container holding the expand cell, there while Expandable is on. A click on it opens the expanded area.
        { id: 'expandBox', kind: 'frame', parent: 'lineBox', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'start', managed: true, fillV: true, shownWhen: { prop: 'expandable', is: true } },
        // The selection column: a container before the cells, there while Selectable is on.
        { id: 'selectBox', kind: 'frame', parent: 'lineBox', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'start', managed: true, fillV: true, shownWhen: { prop: 'selectable', is: true } },
        // The number column: a container after the selection column, there while Row numbers is on.
        { id: 'numberBox', kind: 'frame', parent: 'lineBox', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'start', managed: true, fillV: true, shownWhen: { prop: 'rowNumbers', is: true } },
        // The cells share the row as antd's columns do: each takes its content, and the free width is split equally (contentShare).
        // Every cell takes the line's height, so a taller column (a number cell) leaves no gap under the others.
        { id: 'cellsBox', kind: 'frame', parent: 'lineBox', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'start', fill: true, fillV: true, contentShare: true },
        // The expanded area under the line (antd's expanded row): a body row's, there while Expandable is on. It starts hidden; Expanded shows it on the canvas, the expand cell in Play.
        { id: 'expandedBox', kind: 'frame', layout: 'vertical', primaryAlign: 'start', counterAlign: 'start', fill: true, managed: true, startHidden: true, shownWhen: { all: [{ prop: 'expandable', is: true }, { prop: 'header', is: false }] } },
    ],
    icons: [],
    rootLayout: 'vertical',
    rootAlign: 'start',
    rootPrimaryAlign: 'start',
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        header: { source: 'literal', type: 'boolean', default: false },
        // Set by the Table's header row (propagate): the header cells of the column show the sort indicator.
        sortable: { source: 'literal', type: 'boolean', default: false },
        // Set by the Table (propagate) on the header row: its cells draw the plain fill, not the subtle grey.
        plainHeader: { source: 'literal', type: 'boolean', default: false, visibleIf: { prop: 'header', is: true } },
        // On (a body row): each cell holds a CellValue. The Table's header row turns it off, so its cells keep their titles.
        cellValues: { source: 'literal', type: 'boolean', default: true },
        // A selected row: every cell takes the selected fill (propagate). The header row is never selected.
        selected: { source: 'literal', type: 'boolean', default: false, visibleIf: { prop: 'header', is: false } },
        // Set by the Table (propagate): the row starts with the selection cell, a Table Cell holding a Checkbox (the Table's checkbox column).
        selectable: { source: 'literal', type: 'boolean', default: false },
        // Set by the Table (propagate): the row starts with the number cell.
        rowNumbers: { source: 'literal', type: 'boolean', default: false },
        // The number cell's text: No on the header row, the row's place from 1 on a body row (numberBy, set by the Table).
        numberLabel: { source: 'literal', type: 'string', default: 'No', visibleIf: { prop: 'rowNumbers', is: true } },
        // A highlighted row: its cells take the highlighted fill. Set by the Table by place (highlightBy), never on the header row.
        highlighted: { source: 'literal', type: 'boolean', default: false, visibleIf: { prop: 'header', is: false } },
        // Set by the Table (propagate): the first or the last cell sticks to its edge while the table scrolls sideways (Play and the export).
        pinFirst: { source: 'literal', type: 'boolean', default: false },
        pinLast: { source: 'literal', type: 'boolean', default: false },
        // Set by the Table (propagate): every cell takes the same share of the row (Play and the export).
        fixedLayout: { source: 'literal', type: 'boolean', default: false },
        // The row's checkbox cannot be changed (Modula's isRowSelectable off).
        selectDisabled: { source: 'literal', type: 'boolean', default: false, visibleIf: { prop: 'selectable', is: true } },
        // Set by the Table by place (stripeBy): a striped row takes the subtle fill on its cells.
        striped: { source: 'literal', type: 'boolean', default: false },
        // Set by the Table's header row (propagate): its cells have the column filter.
        filterable: { source: 'literal', type: 'boolean', default: false },
        // Set by the Table (propagate): the row starts with the expand cell, and a body row has its expanded area.
        expandable: { source: 'literal', type: 'boolean', default: false },
        // The expanded area shows (the canvas) and is open when Play starts; the expand cell opens and closes it in Play.
        // A body row that expands: its expand cell holds the chevron.
        expandsBody: { source: 'literal', type: 'boolean', default: false, derived: { when: { all: [{ prop: 'expandable', is: true }, { prop: 'header', is: false }] } } },
        expanded: { source: 'literal', type: 'boolean', default: false, visibleIf: { all: [{ prop: 'expandable', is: true }, { prop: 'header', is: false }] }, node: { key: 'expandedBox', field: 'visible', values: { true: true, false: false } } },
    },
    slots: [
        // The expand cell, first: one Table Cell in its expander form (the chevron, none on the header row), present while Expandable is on. It takes the row's fills like the cells do.
        {
            id: 'expander', name: 'Expand', description: 'The cell with the expand chevron', holds: 'instance', accepts: ['antd-table-cell'], onlyAccepts: true, min: 0, max: 1, showEmpty: true, layout: 'vertical', fillCounter: true, fillCross: true, parent: 'expandBox',
            // No label: the header row's expand cell is empty, a body row's holds the chevron. The cell fills the column, which has the width of its Size.
            fill: true, seed: [{ template: 'antd-table-cell', props: { label: '' }, follow: { size: 'size' } }],
            // Expander is the cell's own form, set by the row once the cell exists (as the selection cell's); a header row's cell never takes it.
            propagate: { header: 'header', selected: 'selected', striped: 'striped', highlighted: 'highlighted', plainHeader: 'plainHeader', expandsBody: 'expander' },
        },
        // The selection cell, before the cells: one Table Cell in its selection form, present while Selectable is on. It takes the row's Header and Selected like the cells do.
        {
            id: 'select', name: 'Selection', description: 'The cell with the checkbox', holds: 'instance', accepts: ['antd-table-cell'], onlyAccepts: true, min: 0, max: 1, showEmpty: true, layout: 'horizontal', fillCross: true, parent: 'selectBox',
            seed: [{ template: 'antd-table-cell', props: {}, follow: { size: 'size' } }],
            // Selection is the cell's own form: it is set by the row after the cell exists (a cell made already in that form would have no Checkbox seeded by the sync).
            propagate: { header: 'header', selected: 'selected', striped: 'striped', highlighted: 'highlighted', plainHeader: 'plainHeader', selectDisabled: 'selectionDisabled', selectable: 'selection' },
        },
        // The number cell, after the selection cell: one Table Cell with the row's number as its label.
        {
            id: 'num', name: 'Number', description: 'The cell with the row number', holds: 'instance', accepts: ['antd-table-cell'], onlyAccepts: true, min: 0, max: 1, showEmpty: true, layout: 'horizontal', fillCross: true, parent: 'numberBox',
            seed: [{ template: 'antd-table-cell', props: {}, follow: { size: 'size' } }],
            propagate: { header: 'header', selected: 'selected', striped: 'striped', highlighted: 'highlighted', plainHeader: 'plainHeader', numberLabel: 'label' },
        },
        // The cells: only Table Cells, at least one, three to start. Each cell fills the row, so the cells share it equally.
        {
            id: 'cells', name: 'Cell', description: 'The Table Cell cells of the row', holds: 'instance', accepts: ['antd-table-cell'], onlyAccepts: true, min: 1, start: 3, showEmpty: true,
            layout: 'horizontal', box: 'cellsBox', fill: true, fillCross: true, lastBy: { prop: 'lastCell' }, seed: [{ template: 'antd-table-cell', props: { label: 'Cell' }, follow: { size: 'size' } }],
            // The header prop is the row's own: a change here is copied to every cell in the row (and to a new one).
            propagate: { header: 'header', sortable: 'sortable', cellValues: 'hasContent', selected: 'selected', striped: 'striped', highlighted: 'highlighted', plainHeader: 'plainHeader', filterable: 'filterable' },
        },
        // What the expanded area holds: anything (antd's expandedRowRender).
        { id: 'expandedContent', name: 'Expanded', description: 'What the row shows under its line while expanded: anything', holds: 'content', min: 0, showEmpty: true, fill: true, layout: 'vertical', box: 'expandedBox' },
    ],
    // The expanded area is antd's expanded row: the subtle fill (rowExpandedBg), the cell padding of the Size and the row's split line under it.
    tokens: { fromSize: ['expandColumnWidth', 'expandedBg', 'expandedPaddingX', 'expandedPaddingY', 'borderRow', 'borderWidthRow'] },
    tokenKinds: { expandColumnWidth: 'length', expandedBg: 'color', expandedPaddingX: 'length', expandedPaddingY: 'length', borderRow: 'color', borderWidthRow: 'length' },
    tokenRoles: {
        // antd's expand column: as wide as its chevron and the cell padding on both sides (the header's empty cell takes the same).
        expandColumnWidth: spaceLadder([32, 32, 40, 48, 48]),
        expandedBg: 'bg-subtle',
        expandedPaddingX: spaceLadder([8, 8, 8, 16, 16]),
        expandedPaddingY: spaceLadder([8, 8, 12, 16, 16]),
        borderRow: 'border-secondary',
        borderWidthRow: 'border-width',
    },
    // Selected and Header only say an attribute on the row: its cells draw the selected fill and the header look themselves (the cell's own selection pseudo reads this root).
    persistentStates: {
        header: { prop: 'header', tokens: {}, marker: true },
        selected: { prop: 'selected', tokens: {}, marker: true },
        striped: { prop: 'striped', tokens: {}, marker: true },
        highlighted: { prop: 'highlighted', tokens: {}, marker: true },
        pinFirst: { prop: 'pinFirst', tokens: {}, marker: true },
        pinLast: { prop: 'pinLast', tokens: {}, marker: true },
        fixedLayout: { prop: 'fixedLayout', tokens: {}, marker: true },
    },
    previewStates: {},
    statePseudo: { header: '[data-header]', selected: '[data-selected]', striped: '[data-striped]', highlighted: '[data-highlighted]', pinFirst: '[data-pin-first]', pinLast: '[data-pin-last]', fixedLayout: '[data-fixed-layout]' },
    fixedColumns: { box: 'cellsBox', when: 'fixedLayout' },
    pin: { box: 'cellsBox', edges: [{ when: 'pinFirst', child: 'first', edge: 'left' }, { when: 'pinLast', child: 'last', edge: 'right' }] },
    // A click on a body row selects it or clears it in Play (the header row stands down); the canvas keeps the prop.
    toggle: { prop: 'selected', unless: 'header', aria: 'selected' },
    // The Checkbox of the selection cell follows the row's Selected, and the header row's Checkbox selects every row (prototype/link.js).
    link: { prop: 'selected', within: 'selection' },
    // A click on the expand column opens the expanded area or closes it (Play and the export); Expanded opens it at the start. The expand cell's chevron turns while it is open.
    press: [{ slot: 'expandBox', toggleState: 'open', initial: 'expanded' }],
    popups: [{ slot: 'expandedContent', state: 'open', flow: true, turn: [{ template: 'antd-table-cell', slot: 'expandIcon' }] }],
    parts: [],
    playOnly: [{ id: 'pin', reason: 'scrolling: the canvas draws every column in place' }, { id: 'fixedLayout', reason: 'equal columns are drawn by Play and the export; the canvas keeps the content share' }],
    display: {
        expandBox: { width: 'expandColumnWidth' },
        expandedBox: { fill: 'expandedBg', paddingX: 'expandedPaddingX', paddingY: 'expandedPaddingY', strokeBottom: 'borderRow', bottomBorder: 'borderWidthRow' },
    },
    events: [],
};
