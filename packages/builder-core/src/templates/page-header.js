import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder, spaceLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// PageHeader (WDS PageHeader, structure from Modula): the bar across the top of a page. A row with the title above its breadcrumb on the left and the actions
// (buttons) at the right end, a fill and a bottom border. Size is the five Midas steps (padding, gap, title style). It goes into the Layout's
// header slot. Not built: the mobile menu button (it needs a viewport rule), the title truncating when space runs out.

/** @type {TemplateSchema} */
export const PAGE_HEADER = {
    id: 'antd-page-header',
    name: 'PageHeader',
    primarySlot: 'title',
    sampleProps: { title: 'Page name' },
    element: { tag: 'header', attrs: {}, blockClickProps: [] },
    anatomy: [
        { id: 'headBox', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center', strokeSides: 'bottom', fill: true },
        // The title above the breadcrumb: one column that fills the row, so the actions sit at its end.
        { id: 'titleBox', kind: 'frame', parent: 'headBox', layout: 'vertical', primaryAlign: 'start', counterAlign: 'start', fill: true },
        { id: 'title', name: 'Title', kind: 'text', parent: 'titleBox', typography: 'title', defaultText: 'Page name' },
    ],
    icons: [],
    rootLayout: 'horizontal',
    rootAlign: 'center',
    rootPrimaryAlign: 'start',
    rootWidth: 1200,
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        title: { source: 'literal', type: 'string', default: 'Page name', node: { key: 'title', field: 'text' } },
    },
    slots: [
        { id: 'breadcrumb', name: 'Breadcrumb', description: 'The breadcrumb under the title', holds: 'instance', accepts: ['antd-breadcrumb'], onlyAccepts: true, min: 0, max: 1, showEmpty: true, layout: 'horizontal', parent: 'titleBox', seed: [{ template: 'antd-breadcrumb' }], seedOnCreate: true },
        { id: 'actions', name: 'Actions', description: 'The Profile (or buttons) at the right end', holds: 'instance', accepts: ['button', 'icon-button', 'antd-profile'], onlyAccepts: true, min: 0, showEmpty: true, layout: 'horizontal', parent: 'headBox', seed: [{ template: 'antd-profile', follow: { size: 'size' } }], seedOnCreate: true },
    ],
    tokens: {
        fromSize: ['fg', 'titleTypography', 'bg', 'border', 'lineWidth', 'paddingX', 'paddingY', 'gap', 'titleGap'],
    },
    tokenKinds: { fg: 'color', titleTypography: 'typography', bg: 'color', border: 'color', lineWidth: 'length', paddingX: 'length', paddingY: 'length', gap: 'length', titleGap: 'length' },
    tokenRoles: {
        fg: 'fg',
        titleTypography: roleLadder(['text-base-strong', 'text-lg-strong', 'text-xl-strong', 'text-xl-strong', 'text-xl-strong']),
        bg: 'bg',
        border: 'border-secondary',
        lineWidth: 'border-width',
        paddingX: spaceLadder([8, 12, 24, 28, 32]),
        paddingY: spaceLadder([4, 8, 12, 16, 16]),
        gap: roleLadder(['gap-xs', 'gap-sm', 'gap', 'gap-lg', 'gap-xl']),
        titleGap: spaceLadder([2, 2, 2, 2, 2]),
    },
    persistentStates: {},
    previewStates: {},
    statePseudo: {},
    parts: [],
    playOnly: [],
    display: {
        title: { fill: 'fg', typography: 'titleTypography' },
        root: { fill: 'bg' },
        headBox: { stroke: 'border', strokeWidth: 'lineWidth', paddingX: 'paddingX', paddingY: 'paddingY', gap: 'gap' },
        titleBox: { gap: 'titleGap' },
    },
    events: [],
};
