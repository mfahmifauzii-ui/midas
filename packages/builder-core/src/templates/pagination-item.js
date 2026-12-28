import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Pagination Item (one slot of a Pagination's page list): a box of the cell size holding its label. The label is a page number, or an ellipsis (the
// box's sync writes both, from the window of pages; see box-window.js). The current page (active) takes the current fill and text. An ellipsis is
// disabled: it takes no hover and no click. Size is the one variable dimension. Ant Design structure only.

/** @type {TemplateSchema} */
export const PAGINATION_ITEM = {
    id: 'antd-pagination-item',
    name: 'Pagination Item',
    primarySlot: 'label',
    sampleProps: { label: '1' },
    element: { tag: 'button', attrs: {}, disabledState: 'disabled', blockClickProps: [] },
    anatomy: [
        { id: 'label', kind: 'text', optional: true, managed: true, typography: 'page', shownWhen: { prop: 'label', empty: false } },
    ],
    icons: [],
    rootLayout: 'horizontal',
    rootAlign: 'center',
    rootPrimaryAlign: 'center',
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        label: { source: 'literal', type: 'string', default: '1', node: { key: 'label', field: 'text' } },
        active: { source: 'literal', type: 'boolean', default: false },
        disabled: { source: 'literal', type: 'boolean', default: false },
        // Its Pagination is disabled (the Pagination passes it down): muted, no hover; the current page keeps a grey fill (antd).
        muted: { source: 'literal', type: 'boolean', default: false },
        mutedActive: { source: 'literal', type: 'boolean', default: false, derived: { when: { all: [{ prop: 'muted', is: true }, { prop: 'active', is: true }] } } },
        live: { source: 'literal', type: 'boolean', default: true, derived: { when: { prop: 'muted', is: false } } },
    },
    tokens: {
        fromSize: ['cell', 'radius', 'pageTypography', 'bg', 'bg-disabled', 'fg', 'fg-disabled', 'page-current', 'page-current-fg', 'page-hover', 'border', 'border-current', 'borderWidth', 'activeTypography'],
    },
    tokenKinds: { cell: 'length', radius: 'length', pageTypography: 'typography', bg: 'color', 'bg-disabled': 'color', fg: 'color', 'fg-disabled': 'color', 'page-current': 'color', 'page-current-fg': 'color', 'page-hover': 'color', border: 'color', 'border-current': 'color', borderWidth: 'length', activeTypography: 'typography' },
    tokenRoles: {
        cell: roleLadder(['height-xs', 'height-sm', 'height', 'height-lg', 'height-xl']),
        radius: roleLadder(['radius-xs', 'radius-sm', 'radius', 'radius-lg', 'radius-xl']),
        pageTypography: roleLadder(['text-xs', 'text-sm', 'text-base', 'text-base', 'text-lg']),
        activeTypography: roleLadder(['text-xs-strong', 'text-sm-strong', 'text-base-strong', 'text-base-strong', 'text-lg-strong']),
        border: 'transparent',
        'border-current': 'brand',
        borderWidth: 'border-width',
        bg: 'transparent',
        'bg-disabled': 'bg-disabled',
        fg: 'fg',
        'fg-disabled': 'fg-disabled',
        'page-current': 'bg',
        'page-current-fg': 'brand',
        'page-hover': 'fill-secondary',
    },
    // The current page: its own fill and text, the way antd's active page number is drawn.
    persistentStates: {
        active: { prop: 'active', tokens: { bg: 'page-current', fg: 'page-current-fg', border: 'border-current', pageTypography: 'activeTypography' } },
        // An ellipsis: no hover and no click, the text drawn dimmed.
        disabled: { prop: 'disabled', tokens: { fg: 'fg-disabled' } },
        // Declared after Active, so a muted current page is grey.
        muted: { prop: 'muted', tokens: { fg: 'fg-disabled' }, marker: true },
        // Not a marker: it carries the same guard as Active, so being declared later is what makes it win.
        mutedActive: { prop: 'mutedActive', tokens: { bg: 'bg-disabled', fg: 'fg-disabled', border: 'border' } },
        live: { prop: 'live', tokens: {}, marker: true },
    },
    // A muted page number takes no hover.
    previewRequires: { hover: 'live' },
    previewStates: {
        hover: { bg: 'page-hover' },
    },
    statePseudo: { active: '[data-active]', disabled: ':disabled', hover: ':hover', muted: '[data-muted]', mutedActive: '[data-muted-active]', live: '[data-live]' },
    parts: [],
    playOnly: [
        { id: 'hover', reason: 'pointer state; the canvas shows the rest state and the Preview panel shows hover' },
    ],
    display: {
        root: { size: 'cell', radius: 'radius', fill: 'bg', stroke: 'border', strokeWidth: 'borderWidth' },
        label: { fill: 'fg', typography: 'pageTypography' },
    },
    events: [],
};
