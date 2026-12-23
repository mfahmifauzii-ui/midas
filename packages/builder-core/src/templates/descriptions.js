import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder, spaceLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Descriptions (antd): a title over rows of Descriptions Items, `column` places to a row. The sync gives each item its share of the row
// (geometry/descriptions.js: span, 'filled', the last item of a row widened) as a Col span, so canvas and Play lay it out as a Row.

export const DESCRIPTIONS_COLUMNS = ['1', '2', '3', '4', '6'];

/** @type {TemplateSchema} */
export const DESCRIPTIONS = {
    id: 'antd-descriptions',
    name: 'Descriptions',
    primarySlot: 'title',
    sampleProps: { title: 'Title' },
    element: { tag: 'div', attrs: {}, blockClickProps: [] },
    anatomy: [
        { id: 'title', kind: 'text', typography: 'title', optional: true, managed: true, shownWhen: { prop: 'title', empty: false } },
        { id: 'itemsBox', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'start', fill: true, columnRow: true },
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
        column: { source: 'literal', type: 'enum', options: DESCRIPTIONS_COLUMNS, default: '3' },
        layout: { source: 'literal', type: 'enum', options: ['horizontal', 'vertical'], default: 'horizontal' },
        colon: { source: 'literal', type: 'boolean', default: true },
    },
    slots: [
        {
            id: 'items', name: 'Item', description: 'The items of the list', holds: 'instance', accepts: ['antd-descriptions-item'], onlyAccepts: true, min: 1, start: 3, showEmpty: true,
            layout: 'horizontal', box: 'itemsBox', seed: [{ template: 'antd-descriptions-item', follow: { size: 'size' } }],
            propagate: { layout: 'layout', colon: 'colon' }, rowSpans: { column: 'column', span: 'span' },
        },
    ],
    tokens: { fromSize: ['gap', 'columnGap', 'rowGap', 'titleTypography', 'fg'] },
    tokenKinds: { gap: 'length', columnGap: 'length', rowGap: 'length', titleTypography: 'typography', fg: 'color' },
    tokenRoles: {
        gap: roleLadder(['gap-sm', 'gap-sm', 'gap', 'gap-lg', 'gap-lg']),
        columnGap: spaceLadder([8, 12, 16, 16, 16]),
        rowGap: spaceLadder([4, 8, 12, 16, 16]),
        titleTypography: roleLadder(['text-sm-strong', 'text-sm-strong', 'text-base-strong', 'text-lg-strong', 'text-lg-strong']),
        fg: 'fg',
    },
    persistentStates: {},
    previewStates: {},
    statePseudo: {},
    parts: [],
    playOnly: [],
    display: {
        root: { gap: 'gap' },
        title: { fill: 'fg', typography: 'titleTypography' },
        itemsBox: { gap: 'columnGap', gapCross: 'rowGap' },
    },
    events: [],
};
