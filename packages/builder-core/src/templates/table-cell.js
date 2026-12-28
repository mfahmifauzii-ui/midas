import { typographyBase } from './typography-base.js';
import { roleLadder, spaceLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Table Cell (antd Table, one cell of a row): a run of text in a cell. Size sets its text style and its padding (antd's small, middle and default cell padding:
// xs and sm take small, md middle, lg and xl default). Header swaps the fill to the table's header fill and the text to its strong style (the header row's
// cells). Sortable (set by the Table, through its header row) adds the sort indicator after the label: two stacked triangles, the one of the sort direction
// lit in Play (press.js applySort). Type and the text styles are Typography's (typography-base.js). The label is a managed text layer, made while its text
// is not empty. Not an antd component on its own: a Table Row holds its cells.

const base = typographyBase({ dimension: 'size' });

// Each caret is a 12 x 6 triangle in the text colour (antd's sorter: a small caret, the two stacked close together). Its width and height are tokens of its own.
const CARET_TOKENS = { colour: 'fg', disabledColour: 'fg', size: 'caretWidth', height: 'caretHeight' };
// The funnel of a filterable column: the secondary text colour, the brand colour while the column is filtered (Play), at the small icon size.
const FILTER_TOKENS = { colour: 'filterIconColour', disabledColour: 'filterIconColour', size: 'filterIconSize' };
// The expand chevron of a row (antd's expand icon): the text colour at the icon size of the Size.
const EXPAND_TOKENS = { colour: 'fg', disabledColour: 'fg', size: 'expandIconSize' };

/** @type {TemplateSchema} */
export const TABLE_CELL = {
    id: 'antd-table-cell',
    name: 'Table Cell',
    primarySlot: 'label',
    sampleProps: { label: 'Cell' },
    element: { tag: 'div', attrs: { role: 'cell' }, blockClickProps: [] },
    anatomy: [
        // The label fills the cell, so the sort carets sit at its right edge, as antd's sorter does (the title takes the free width).
        { ...base.anatomy.label, fill: true, shownWhen: { all: [{ prop: 'label', empty: false }, { prop: 'hasContent', is: false }, { prop: 'selection', is: false }, { prop: 'expander', is: false }] } },
        // The filter of a filterable header cell (antd's column filter): the funnel in a box of its own (the press that opens the panel), and the panel under the cell, which
        // starts hidden on the canvas (the eye shows it): the filters (a Checkbox Group), then Reset and OK. OK keeps the body rows whose text in this column is checked (Play only).
        { id: 'filterBox', kind: 'frame', layout: 'horizontal', primaryAlign: 'center', counterAlign: 'center', managed: true, shownWhen: { prop: 'filterable', is: true } },
        { id: 'filterIcon', kind: 'icon', parent: 'filterBox', optional: true, managed: true },
        { id: 'filterPanelBox', kind: 'frame', layout: 'vertical', primaryAlign: 'start', counterAlign: 'start', managed: true, startHidden: true, shownWhen: { prop: 'filterable', is: true } },
        { id: 'filterOptionsBox', kind: 'frame', parent: 'filterPanelBox', layout: 'vertical', primaryAlign: 'start', counterAlign: 'start', fill: true, managed: true, shownWhen: { prop: 'filterable', is: true } },
        { id: 'filterActions', kind: 'frame', parent: 'filterPanelBox', layout: 'horizontal', primaryAlign: 'end', counterAlign: 'center', fill: true, managed: true, shownWhen: { prop: 'filterable', is: true } },
        // The expand chevron of the expand column: a body row's expander cell holds it (the row turns it while open).
        { id: 'expandIcon', kind: 'icon', optional: true, managed: true },
        // antd's split between header cells: a 1px line at the cell's end, shorter than the cell and centred; the last cell has none.
        { id: 'splitBox', kind: 'frame', layout: 'vertical', managed: true, edge: 'right', centred: true, shownWhen: { all: [{ prop: 'header', is: true }, { prop: 'lastCell', is: false }] } },
        // The indicator is a box of its own (the press target: a click on it sorts the column) holding the two triangles. Present while Sortable is on.
        { id: 'sortBox', kind: 'frame', layout: 'vertical', primaryAlign: 'center', counterAlign: 'center', managed: true, shownWhen: { prop: 'sortable', is: true } },
        { id: 'sortUp', kind: 'icon', parent: 'sortBox', optional: true, managed: true },
        { id: 'sortDown', kind: 'icon', parent: 'sortBox', optional: true, managed: true },
    ],
    icons: [
        { show: 'sortable', slot: 'sortUp', component: 'sortUpIcon', role: 'sortUp', tokens: CARET_TOKENS },
        { show: 'sortable', slot: 'sortDown', component: 'sortDownIcon', role: 'sortDown', tokens: CARET_TOKENS },
        { show: 'filterable', slot: 'filterIcon', component: 'filterIconComponent', role: 'filter', tokens: FILTER_TOKENS },
        { show: 'expander', slot: 'expandIcon', component: 'expandIconComponent', role: 'chevronDown', tokens: EXPAND_TOKENS },
    ],
    slots: [
        // A CellValue in place of the label while Has content is on (the body rows of a Table: its Row turns it on). The sync makes the layer from its condition and seeds it
        // with a CellValue in the cell's Size; the label's text stays in its prop, and the label is not drawn while the content is.
        { id: 'content', name: 'Content', description: 'A CellValue in place of the label', holds: 'instance', accepts: ['antd-cell-value'], onlyAccepts: true, min: 0, max: 1, showEmpty: true, layout: 'horizontal', fill: true, shownWhen: { prop: 'hasContent', is: true }, seed: [{ template: 'antd-cell-value', follow: { size: 'size' } }] },
        // The filter panel (the popup) and what it holds: the filters, and the Reset and OK Buttons (antd's small link and primary buttons).
        { id: 'filterPanel', name: 'Filter panel', description: 'The panel the filter opens', holds: 'content', min: 0, showEmpty: true, layout: 'vertical', box: 'filterPanelBox' },
        { id: 'filters', name: 'Filters', description: 'The values to filter the column by', holds: 'instance', accepts: ['antd-checkbox-group'], onlyAccepts: true, min: 0, max: 1, showEmpty: true, layout: 'vertical', parent: 'filterOptionsBox', seed: [{ template: 'antd-checkbox-group', props: { direction: 'vertical' }, follow: { size: 'size' } }] },
        { id: 'filterReset', name: 'Reset', description: 'Clears the filter', holds: 'instance', accepts: ['button'], onlyAccepts: true, min: 0, max: 1, showEmpty: true, layout: 'horizontal', parent: 'filterActions', seed: [{ template: 'button', props: { label: 'Reset' }, modes: { variant: 'link', color: 'primary' }, follow: { size: 'size' } }] },
        { id: 'filterOk', name: 'OK', description: 'Filters the column', holds: 'instance', accepts: ['button'], onlyAccepts: true, min: 0, max: 1, showEmpty: true, layout: 'horizontal', parent: 'filterActions', seed: [{ template: 'button', props: { label: 'OK' }, modes: { variant: 'solid', color: 'primary' }, follow: { size: 'size' } }] },
        // The selection cell (the Table's checkbox column): a Checkbox with no label, put in by the sync while Selection is on. Play ties its checked state to the row's selection (prototype/link.js).
        { id: 'check', name: 'Checkbox', description: 'The checkbox of the selection column', holds: 'instance', accepts: ['checkbox'], onlyAccepts: true, min: 0, max: 1, showEmpty: true, layout: 'horizontal', shownWhen: { prop: 'selection', is: true }, seed: [{ template: 'checkbox', props: { hasLabel: false }, follow: { size: 'size' } }], propagate: { selectionDisabled: 'disabled' } },
    ],
    rootLayout: 'horizontal',
    // The label and the sort carets sit on the row's centre line, as antd's sorter does.
    rootAlign: 'center',
    rootPrimaryAlign: 'start',
    props: {
        ...base.props,
        ...base.literal,
        header: { source: 'literal', type: 'boolean', default: false },
        // Written by the Table Row: the last cell of the row.
        lastCell: { source: 'literal', type: 'boolean', default: false },
        // Set by the Table Row (propagate): the cell holds a CellValue instead of its label.
        hasContent: { source: 'literal', type: 'boolean', default: false },
        // Set by the Table Row (propagate): the cell of a selected row takes the selected fill.
        selected: { source: 'literal', type: 'boolean', default: false },
        // Set by the Table Row (propagate) on the header row: the header cell takes the plain fill.
        plainHeader: { source: 'literal', type: 'boolean', default: false },
        // Set by the Table Row (propagate): the cell of a highlighted row takes the highlighted fill.
        highlighted: { source: 'literal', type: 'boolean', default: false },
        // Set by the Table Row (propagate): the selection cell's Checkbox is disabled.
        selectionDisabled: { source: 'literal', type: 'boolean', default: false },
        // Set by the Table Row (propagate): the cell of a striped row takes the striped fill.
        striped: { source: 'literal', type: 'boolean', default: false },
        // The cell of the Table's selection column: it holds a Checkbox, not a label. The root says so (`data-selection`), so Play finds the checkbox that follows the row.
        selection: { source: 'literal', type: 'boolean', default: false },
        // Set by the Table's header row (propagate): the header cell has the column filter.
        filterable: { source: 'literal', type: 'boolean', default: false },
        filterIconComponent: { source: 'literal', type: 'iconComponent', default: null, visibleIf: { prop: 'filterable', is: true }, remembered: true },
        // The cell of a body row's expand column (set by the Table Row): it holds the expand chevron, not a label. The header row's expand cell is an empty cell.
        expander: { source: 'literal', type: 'boolean', default: false },
        expandIconComponent: { source: 'literal', type: 'iconComponent', default: null, visibleIf: { prop: 'expander', is: true }, remembered: true },
        // Set by the Table's header row (propagate); a cell in a body row is never sortable.
        sortable: { source: 'literal', type: 'boolean', default: false },
        sortUpIcon: { source: 'literal', type: 'iconComponent', default: null, visibleIf: { prop: 'sortable', is: true }, remembered: true },
        sortDownIcon: { source: 'literal', type: 'iconComponent', default: null, visibleIf: { prop: 'sortable', is: true }, remembered: true },
    },
    tokens: {
        ...base.tokens,
        fromType: [...base.tokens.fromType, 'bg-header', 'bg-hover', 'bg-selected', 'bg-striped', 'bg-highlight', 'borderRow', 'borderWidthRow'],
        fromSize: [...base.tokens.fromSize, 'caretWidth', 'caretHeight', 'caretGap', 'cellPaddingX', 'cellPaddingY', 'cellGap', 'expandIconSize', 'filterIconColour', 'filterActive', 'filterIconSize', 'filterBg', 'filterShadow', 'filterRadius', 'filterPadding', 'filterGap', 'splitHeight'],
    },
    tokenKinds: { ...base.tokenKinds, 'bg-header': 'color', 'bg-hover': 'color', 'bg-selected': 'color', 'bg-striped': 'color', 'bg-highlight': 'color', borderRow: 'color', borderWidthRow: 'length', caretWidth: 'length', caretHeight: 'length', caretGap: 'length', cellPaddingX: 'length', cellPaddingY: 'length', cellGap: 'length', expandIconSize: 'length', filterIconColour: 'color', filterActive: 'color', filterIconSize: 'length', filterBg: 'color', filterShadow: 'effect', filterRadius: 'length', filterPadding: 'length', filterGap: 'length', splitHeight: 'length' },
    tokenRoles: {
        ...base.tokenRoles,
        'bg-header': 'bg-subtle',
        // antd's row hover: every cell of the hovered row takes it (the header's cells keep their own fill).
        'bg-hover': 'bg-subtle',
        // antd's selected row: the subtle brand fill on every cell of the row.
        'bg-selected': 'preset-primary-subtle',
        // antd's striped row: the subtle fill on every second row.
        'bg-striped': 'bg-subtle',
        // A highlighted row: the subtle brand fill, like a selected one (its own token, so the two can differ).
        'bg-highlight': 'preset-primary-subtle',
        // A body cell is a white container (antd's table body), so it reads on any page; the header takes the subtle fill above.
        bg: 'bg',
        // antd's row split: a 1px secondary border under every cell (the header's too).
        borderRow: 'border-secondary',
        borderWidthRow: 'border-width',
        // antd's 1.6em.
        splitHeight: spaceLadder([20, 20, 20, 24, 24]),
        caretWidth: spaceLadder([12, 12, 12, 12, 12]),
        caretHeight: spaceLadder([6, 6, 6, 6, 6]),
        // The space between the two carets (antd's caret overlap, close to none).
        caretGap: spaceLadder([2, 2, 2, 2, 2]),
        // antd's cell padding: small 8 / 8 (xs, sm), middle 12 / 8 (md), default 16 / 16 (lg, xl). Block is the vertical, inline the horizontal.
        cellPaddingX: spaceLadder([8, 8, 8, 16, 16]),
        cellPaddingY: spaceLadder([8, 8, 12, 16, 16]),
        // antd's marginXXS (4) between the label and the carets, at every size.
        cellGap: spaceLadder([4, 4, 4, 4, 4]),
        expandIconSize: roleLadder(['icon-xs', 'icon-sm', 'icon-sm', 'icon-md', 'icon-md']),
        // antd's filter icon: the secondary text colour, the primary colour while filtered; the panel is a dropdown (the container fill, its float shadow and radius).
        filterIconColour: 'fg-secondary',
        filterActive: 'preset-primary-solid',
        filterIconSize: roleLadder(['icon-xs', 'icon-xs', 'icon-xs', 'icon-sm', 'icon-sm']),
        // antd's filter dropdown: the elevated panel, no border.
        filterBg: 'bg-elevated',
        filterShadow: 'shadow-float',
        // antd v6's filter dropdown: borderRadius, not LG.
        filterRadius: roleLadder(['radius-xs', 'radius-sm', 'radius', 'radius-lg', 'radius-xl']),
        filterPadding: spaceLadder([8, 8, 8, 12, 12]),
        filterGap: spaceLadder([8, 8, 8, 12, 12]),
    },
    persistentStates: {
        ...base.persistentStates,
        // The header row's cells: a fill of their own, and the strong text style.
        header: { prop: 'header', tokens: { bg: 'bg-header', labelTypography: 'strongTypography' }, marker: true },
        // Declared after Header, so a plain header wins its fill.
        plainHeader: { prop: 'plainHeader', tokens: { bg: 'bg' }, marker: true },
        // Declared before Selected: a selected row keeps the selected fill.
        striped: { prop: 'striped', tokens: { bg: 'bg-striped' }, marker: true },
        highlighted: { prop: 'highlighted', tokens: { bg: 'bg-highlight' }, marker: true },
        selected: { prop: 'selected', tokens: { bg: 'bg-selected' }, marker: true },
        // Only says an attribute on the root (data-selection): Play finds the checkbox that follows the row by it.
        selection: { prop: 'selection', tokens: {}, marker: true },
    },
    previewStates: { hover: { bg: 'bg-hover' } },
    // Hover is the ROW's: a cell is hovered while the row it sits in is (the stylesheet's :is() reads the row's class).
    statePseudo: { ...base.statePseudo, header: '[data-header]', plainHeader: '[data-plain-header]', // The cell's own attribute (a Selected row of the canvas passes it) or the row's (a click in Play flips the row's), never on a header cell.
    selection: '[data-selection]',
    striped: ':is([data-striped], .antd-table-row[data-striped] *):not([data-header])',
    highlighted: ':is([data-highlighted], .antd-table-row[data-highlighted] *):not([data-header])',
    selected: ':is([data-selected], .antd-table-row[data-selected] *):not([data-header])', hover: ':is(.antd-table-row:hover *)' },
    motion: { transitions: [{ key: 'root', props: ['background-color'], duration: 'var(--motion-duration-base)', timing: 'var(--motion-easing-out)' }] },
    // A click on the indicator sorts the column (Play only: the canvas keeps its row order). The glyphs say which one a direction lights.
    press: [{ slot: 'sortBox', sort: { asc: 'sortUp', desc: 'sortDown' } }, { slot: 'filterBox', toggleState: 'filterOpen' }],
    popups: [{ slot: 'filterPanel', state: 'filterOpen' }],
    // The column filter (Play only, as the sort): OK keeps the body rows whose text in this column one of the checked filters says, Reset clears them; both close the panel.
    filter: { when: 'filterable', panel: 'filterPanel', icon: 'filterIcon', options: 'filters', apply: 'filterOk', reset: 'filterReset', active: 'filterActive' },
    parts: [],
    playOnly: [{ id: 'hover', reason: 'pointer state of the row; the canvas shows the rest state and the Preview panel shows hover' }],
    display: {
        ...base.display,
        root: { ...base.display.root, paddingX: 'cellPaddingX', paddingY: 'cellPaddingY', gap: 'cellGap', strokeBottom: 'borderRow', bottomBorder: 'borderWidthRow' },
        splitBox: { fill: 'borderRow', width: 'borderWidthRow', height: 'splitHeight' },
        sortBox: { gap: 'caretGap' },
        sortUp: { width: 'caretWidth', height: 'caretHeight' },
        sortDown: { width: 'caretWidth', height: 'caretHeight' },
        expandIcon: { size: 'expandIconSize' },
        filterBox: { gap: 'cellGap' },
        filterIcon: { size: 'filterIconSize' },
        filterPanelBox: { fill: 'filterBg', shadow: 'filterShadow', radius: 'filterRadius', paddingX: 'filterPadding', paddingY: 'filterPadding', gap: 'filterGap' },
        filterActions: { gap: 'filterGap' },
    },
    events: [],
};
