import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder, spaceLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// SectionHeader (WDS SectionHeader, structure from Modula): the head of a section or a card. A row with a column on the left (the title with an accessory beside it,
// a Badge, and the supporting text under it) and the actions at the right end, over a bottom border (the root's own stroke on one side). Size is the five Midas steps (padding, gaps, text styles).
// Not built: the title as an h2 (the title is a text layer, which has one element for every template).

/** @type {TemplateSchema} */
export const SECTION_HEADER = {
    id: 'antd-section-header',
    name: 'SectionHeader',
    primarySlot: 'title',
    sampleProps: { title: 'Section title', description: 'Supporting text' },
    element: { tag: 'div', attrs: {}, blockClickProps: [] },
    anatomy: [
        // The left column: the title row over the supporting text; it fills the row, so the actions sit at its end.
        { id: 'textBox', kind: 'frame', layout: 'vertical', primaryAlign: 'start', counterAlign: 'start', fill: true },
        { id: 'titleRow', kind: 'frame', parent: 'textBox', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center' },
        { id: 'title', name: 'Title', kind: 'text', parent: 'titleRow', typography: 'title', defaultText: 'Section title' },
        { id: 'description', name: 'Description', kind: 'text', parent: 'textBox', optional: true, managed: true, fill: true, typography: 'description', shownWhen: { prop: 'description', empty: false } },
    ],
    icons: [],
    rootLayout: 'horizontal',
    rootAlign: 'center',
    rootPrimaryAlign: 'start',
    rootWidth: 800,
    rootStrokeSides: 'bottom',
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        title: { source: 'literal', type: 'string', default: 'Section title', node: { key: 'title', field: 'text' } },
        description: { source: 'literal', type: 'string', default: 'Supporting text', node: { key: 'description', field: 'text' } },
    },
    slots: [
        { id: 'accessory', name: 'Accessory', description: 'A Badge beside the title', holds: 'instance', accepts: ['antd-badge'], onlyAccepts: true, min: 0, max: 1, showEmpty: true, layout: 'horizontal', parent: 'titleRow', seed: [{ template: 'antd-badge', follow: { size: 'size' } }], seedOnCreate: true },
        { id: 'actions', name: 'Actions', description: 'The buttons at the right end', holds: 'instance', accepts: ['button', 'icon-button'], onlyAccepts: true, min: 0, showEmpty: true, layout: 'horizontal', seed: [{ template: 'button', follow: { size: 'size' } }], seedOnCreate: true },
    ],
    tokens: {
        fromSize: ['fg', 'fgSecondary', 'titleTypography', 'descriptionTypography', 'bg', 'border', 'lineWidth', 'paddingX', 'paddingY', 'gap', 'titleGap', 'textGap'],
    },
    tokenKinds: { fg: 'color', fgSecondary: 'color', titleTypography: 'typography', descriptionTypography: 'typography', bg: 'color', border: 'color', lineWidth: 'length', paddingX: 'length', paddingY: 'length', gap: 'length', titleGap: 'length', textGap: 'length' },
    tokenRoles: {
        fg: 'fg',
        fgSecondary: 'fg-secondary',
        titleTypography: roleLadder(['text-sm-strong', 'text-base-strong', 'text-lg-strong', 'text-xl-strong', 'text-xl-strong']),
        descriptionTypography: roleLadder(['text-xs', 'text-sm', 'text-base', 'text-base', 'text-lg']),
        bg: 'bg',
        border: 'border-secondary',
        lineWidth: 'border-width',
        paddingX: spaceLadder([8, 12, 16, 20, 24]),
        paddingY: spaceLadder([8, 12, 16, 20, 24]),
        gap: roleLadder(['gap-xs', 'gap-sm', 'gap', 'gap-lg', 'gap-xl']),
        titleGap: roleLadder(['gap-xs', 'gap-sm', 'gap', 'gap-lg', 'gap-xl']),
        textGap: spaceLadder([2, 2, 2, 4, 4]),
    },
    persistentStates: {},
    previewStates: {},
    statePseudo: {},
    parts: [],
    playOnly: [],
    display: {
        title: { fill: 'fg', typography: 'titleTypography' },
        description: { fill: 'fgSecondary', typography: 'descriptionTypography' },
        root: { fill: 'bg', stroke: 'border', strokeWidth: 'lineWidth', paddingX: 'paddingX', paddingY: 'paddingY', gap: 'gap' },
        textBox: { gap: 'textGap' },
        titleRow: { gap: 'titleGap' },
    },
    events: [],
};
