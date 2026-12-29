import { BREAKPOINTS } from '../geometry/grid.js';
import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder } from './size-modes.js';

// antd List `grid`: the items in this many columns, per breakpoint too (the window's width; on the canvas the top-level frame's).
const COLUMN_COUNTS = ['1', '2', '3', '4', '6', '8'];
const columnsProp = (label, group) => ({ source: 'literal', type: 'enum', options: ['none', ...COLUMN_COUNTS], default: 'none', dataAttr: true, ...(group ? { group, label } : {}) });
const GRID_PROPS = {
    columns: columnsProp('Columns'),
    ...Object.fromEntries(BREAKPOINTS.map(([name, min]) => [`columns${name}`, columnsProp('Columns', min ? `${name.toLowerCase()} · ≥ ${min}px` : name.toLowerCase())])),
};

// Any columns prop says a number.
const GRIDDED = { any: Object.keys(GRID_PROPS).flatMap(prop => COLUMN_COUNTS.map(is => ({ prop, is }))) };

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// List (antd List): a column of List Item instances and nothing else. The Items box holds only List Items, and a new List starts with one; the
// Plus row of the Behavior tab adds one more. Separator puts a Divider between the items: one between each pair, none while it is off (the Divider
// follows the items). The items sit with no gap between them: the Divider, when on, is the only space between two items.
// antd's header and footer are texts over and under the items (made while not empty), and bordered draws the list's border, radius and side padding.

/** @type {TemplateSchema} */
export const LIST = {
    id: 'list',
    name: 'List',
    primarySlot: 'header',
    element: { tag: 'div', attrs: {}, disabledState: 'disabled', blockClickProps: [], grid: 'listBox' },
    anatomy: [
        { id: 'header', name: 'Header', kind: 'text', optional: true, managed: true, fill: true, typography: 'text', shownWhen: { prop: 'header', empty: false } },
        // The items frame: the List Item instances sit in it; the Separator's Dividers sit between them.
        { id: 'listBox', kind: 'frame', layout: 'vertical', primaryAlign: 'start', counterAlign: 'start', fill: true, hideWhen: 'loading', columnsBy: 'columns' },
        // antd's loading: a Skeleton in place of the items.
        { id: 'loadingBox', kind: 'frame', layout: 'vertical', primaryAlign: 'start', counterAlign: 'start', fill: true, managed: true, shownWhen: { prop: 'loading', is: true } },
        // antd's loadMore: a box under the items, its Button centred.
        { id: 'moreBox', kind: 'frame', layout: 'horizontal', primaryAlign: 'center', counterAlign: 'center', fill: true, managed: true, shownWhen: { prop: 'hasLoadMore', is: true } },
        { id: 'footer', name: 'Footer', kind: 'text', optional: true, managed: true, fill: true, typography: 'text', shownWhen: { prop: 'footer', empty: false } },
    ],
    icons: [],
    rootLayout: 'vertical',
    rootAlign: 'start',
    rootPrimaryAlign: 'start',
    rootWidth: 343,
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        separator: { source: 'literal', type: 'boolean', default: true },
        // antd's itemLayout: the items take it.
        itemLayout: { source: 'literal', type: 'enum', options: ['horizontal', 'vertical'], default: 'horizontal' },
        header: { source: 'literal', type: 'string', default: '', node: { key: 'header', field: 'text' } },
        footer: { source: 'literal', type: 'string', default: '', node: { key: 'footer', field: 'text' } },
        bordered: { source: 'literal', type: 'boolean', default: false },
        // antd's pagination: a Pagination under the items, at the end as antd puts it (its total and page size are its own props).
        hasPagination: { source: 'literal', type: 'boolean', default: false },
        loading: { source: 'literal', type: 'boolean', default: false },
        hasLoadMore: { source: 'literal', type: 'boolean', default: false },
        disabled: { source: 'literal', type: 'boolean', default: false },
        ...GRID_PROPS,
        // Its own prop: a wrap writer says presence on the root, a layout writer says true or false.
        gridWraps: { source: 'literal', type: 'boolean', default: false, derived: { when: GRIDDED }, nodes: [{ key: 'listBox', field: 'layoutWrap' }] },
        gridded: {
            source: 'literal', type: 'boolean', default: false, derived: { when: GRIDDED },
            nodes: [{ key: 'listBox', field: 'layout', values: { true: 'horizontal', false: 'vertical' } }, { key: 'listBox', field: 'columnRow' }],
        },
    },
    slots: [
        // The List Items. Only List Items and the Divider (a preferred instance: the separator) go in (accepts and onlyAccepts). A new List starts with
        // two List Items, never fewer than two, and the Plus row adds a List Item.
        {
            id: 'items', name: 'List Item', description: 'The List Item rows of the list', holds: 'instance', accepts: ['antd-list-item', 'antd-divider'], onlyAccepts: true, min: 2, start: 2, showEmpty: true,
            layout: 'vertical', box: 'listBox', propagate: { itemLayout: 'itemLayout' }, seed: [{ template: 'antd-list-item', props: { title: 'List item' }, follow: { size: 'size' } }],
            // The Divider the Separator prop puts between two items: one per pair, kept in step with the items.
            separator: { template: 'antd-divider', prop: 'separator', unless: 'gridded', follow: { size: 'size' } },
            spanBy: 'columns',
        },
        { id: 'skeleton', name: 'Skeleton', description: 'The Skeleton shown while loading', holds: 'instance', min: 0, max: 1, accepts: ['antd-skeleton'], onlyAccepts: true, fill: true, layout: 'vertical', parent: 'loadingBox', seed: [{ template: 'antd-skeleton', props: { type: 'paragraph' }, fill: true }] },
        { id: 'loadMore', name: 'Load more', description: 'The load more button under the items', holds: 'instance', min: 0, max: 1, accepts: ['button'], onlyAccepts: true, showEmpty: true, layout: 'horizontal', parent: 'moreBox', shownWhen: { prop: 'hasLoadMore', is: true }, seed: [{ template: 'button', props: { label: 'loading more' }, follow: { size: 'size' } }] },
        { id: 'pagination', name: 'Pagination', description: 'The page bar under the list', holds: 'instance', accepts: ['antd-pagination'], onlyAccepts: true, min: 0, max: 1, showEmpty: true, layout: 'vertical', fill: true, fillCounter: true, shownWhen: { prop: 'hasPagination', is: true }, seed: [{ template: 'antd-pagination', props: { align: 'end' }, follow: { size: 'size' } }] },
    ],
    tokens: { fromSize: ['fg', 'textTypography', 'gap', 'border', 'borderWidth', 'borderWidthOn', 'radius', 'radiusOn', 'paddingX', 'paddingXOn', 'paddingY', 'paddingYOn', 'listGap', 'listGapOn'] },
    tokenKinds: { fg: 'color', border: 'color', textTypography: 'typography', gap: 'length', borderWidth: 'length', borderWidthOn: 'length', radius: 'length', radiusOn: 'length', paddingX: 'length', paddingXOn: 'length', listGap: 'length', listGapOn: 'length', paddingY: 'length', paddingYOn: 'length' },
    tokenRoles: {
        fg: 'fg', border: 'border', textTypography: roleLadder(['text-xs', 'text-sm', 'text-base', 'text-base', 'text-lg']),
        // antd: the header and footer 12 from the items.
        gap: roleLadder(['space-8', 'space-8', 'space-12', 'space-12', 'space-16']),
        borderWidth: 'border-width-none', borderWidthOn: 'border-width', radius: 'radius-none', radiusOn: 'radius-lg',
        // antd's bordered list: 24 at the sides (16 small, 24 large).
        paddingX: 'padding-none', paddingXOn: roleLadder(['space-12', 'space-16', 'space-24', 'space-24', 'space-24']),
        // and the header and footer 12 inside the border.
        paddingY: 'padding-none', paddingYOn: roleLadder(['space-8', 'space-8', 'space-12', 'space-12', 'space-16']),
        listGap: 'padding-none', listGapOn: roleLadder(['space-8', 'space-12', 'space-16', 'space-16', 'space-24']),
    },
    persistentStates: {
        gridded: { prop: 'gridded', marker: true, tokens: { listGap: 'listGapOn' } },
        bordered: { prop: 'bordered', marker: true, tokens: { borderWidth: 'borderWidthOn', radius: 'radiusOn', paddingX: 'paddingXOn', paddingY: 'paddingYOn' } },
        disabled: { prop: 'disabled', tokens: {} },
        loading: { prop: 'loading', tokens: {}, marker: true },
    },
    previewStates: {},
    statePseudo: { gridded: '[data-grid]', bordered: '[data-bordered]', disabled: ':disabled', loading: '[data-loading]' },
    parts: [],
    playOnly: [],
    display: {
        listBox: { gap: 'listGap' },
        root: { stroke: 'border', strokeWidth: 'borderWidth', radius: 'radius', paddingX: 'paddingX', paddingY: 'paddingY', gap: 'gap' },
        header: { fill: 'fg', typography: 'textTypography' },
        footer: { fill: 'fg', typography: 'textTypography' },
    },
    events: [],
};
