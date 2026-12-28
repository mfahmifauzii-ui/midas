import { BREAKPOINTS } from '../geometry/grid.js';
import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder, spaceLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Descriptions (antd): a title over rows of Descriptions Items, `column` places to a row. The sync gives each item its share of the row
// (geometry/descriptions.js: span, 'filled', the last item of a row widened) as a Col span, so canvas and Play lay it out as a Row.

/** @type {TemplateSchema} */
export const DESCRIPTIONS = {
    id: 'antd-descriptions',
    name: 'Descriptions',
    primarySlot: 'title',
    sampleProps: { title: 'Title' },
    element: { tag: 'div', attrs: {}, blockClickProps: [] },
    anatomy: [
        // The head: the title fills it, so the extra sits at its end.
        { id: 'headBox', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center', managed: true, fill: true, shownWhen: { any: [{ prop: 'title', empty: false }, { prop: 'hasExtra', is: true }] } },
        { id: 'title', kind: 'text', parent: 'headBox', typography: 'title', optional: true, managed: true, fill: true, shownWhen: { prop: 'title', empty: false } },
        { id: 'itemsBox', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'stretch', fill: true, columnRow: true, clip: true },
    ],
    icons: [],
    rootLayout: 'vertical',
    rootAlign: 'start',
    rootPrimaryAlign: 'start',
    rootWidth: 720,
    rootBlock: true,
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        title: { source: 'literal', type: 'string', default: 'Title', node: { key: 'title', field: 'text' } },
        column: { source: 'literal', type: 'number', default: 3 },
        ...Object.fromEntries(BREAKPOINTS.map(([name, min]) => [`column${name}`, { source: 'literal', type: 'number', default: null, group: 'Column per width', label: `${name.toLowerCase()} · ≥ ${min}px` }])),
        hasExtra: { source: 'literal', type: 'boolean', default: false },
        bordered: { source: 'literal', type: 'boolean', default: false },
        layout: { source: 'literal', type: 'enum', options: ['horizontal', 'vertical'], default: 'horizontal' },
        colon: { source: 'literal', type: 'boolean', default: true },
    },
    slots: [
        { id: 'extra', name: 'Extra', description: 'A Button or Link at the end of the head', holds: 'instance', min: 0, max: 1, accepts: ['button', 'antd-link'], onlyAccepts: true, showEmpty: true, layout: 'horizontal', parent: 'headBox', shownWhen: { prop: 'hasExtra', is: true }, seed: [{ template: 'antd-link', props: { label: 'Edit' }, follow: { size: 'size' } }] },
        {
            id: 'items', name: 'Item', description: 'The items of the list', holds: 'instance', accepts: ['antd-descriptions-item'], onlyAccepts: true, min: 1, start: 3, showEmpty: true,
            layout: 'horizontal', box: 'itemsBox', seed: [{ template: 'antd-descriptions-item', follow: { size: 'size' } }],
            propagate: { layout: 'layout', colon: 'colon', bordered: 'bordered' }, rowSpans: { column: 'column', span: 'span' },
        },
    ],
    tokens: { fromSize: ['gap', 'columnGap', 'rowGap', 'titleTypography', 'fg', 'gridBg', 'gridLine', 'radius', 'columnGapBordered', 'rowGapBordered', 'gridBgBordered', 'gridLineBordered', 'radiusBordered'] },
    tokenKinds: { gap: 'length', columnGap: 'length', rowGap: 'length', titleTypography: 'typography', fg: 'color', gridBg: 'color', gridLine: 'length', radius: 'length', columnGapBordered: 'length', rowGapBordered: 'length', gridBgBordered: 'color', gridLineBordered: 'length', radiusBordered: 'length' },
    tokenRoles: {
        gap: roleLadder(['gap-sm', 'gap-sm', 'gap', 'gap-lg', 'gap-lg']),
        columnGap: spaceLadder([8, 12, 16, 16, 16]),
        rowGap: spaceLadder([4, 8, 12, 16, 16]),
        titleTypography: roleLadder(['text-base-strong', 'text-base-strong', 'text-lg-strong', 'text-lg-strong', 'text-xl-strong']),
        fg: 'fg',
        gridBg: 'transparent', gridLine: 'space-0', radius: 'space-0',
        // Bordered (antd's table): the box's fill shows through the gaps and its padding as the lines between and around the cells.
        columnGapBordered: 'border-width', rowGapBordered: 'border-width', gridBgBordered: 'border-secondary', gridLineBordered: 'border-width',
        radiusBordered: roleLadder(['radius-sm', 'radius-sm', 'radius', 'radius-lg', 'radius-lg']),
    },
    persistentStates: {
        bordered: { prop: 'bordered', tokens: { columnGap: 'columnGapBordered', rowGap: 'rowGapBordered', gridBg: 'gridBgBordered', gridLine: 'gridLineBordered', radius: 'radiusBordered' }, marker: true },
    },
    previewStates: {},
    statePseudo: { bordered: '[data-bordered]' },
    parts: [],
    playOnly: [],
    display: {
        root: { gap: 'gap' },
        title: { fill: 'fg', typography: 'titleTypography' },
        itemsBox: { fill: 'gridBg', stroke: 'gridBg', strokeWidth: 'gridLine', gap: 'columnGap', gapCross: 'rowGap', paddingX: 'gridLine', paddingY: 'gridLine', radius: 'radius' },
    },
    events: [],
};
