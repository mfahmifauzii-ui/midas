import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder, spaceLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Card.Meta (antd): what a card's body says about one thing: an Avatar (while hasAvatar), and beside it the title over the description. It goes into a Card's
// body like any content. Size is the five Midas steps (the gap, the text styles; the Avatar follows it).

/** @type {TemplateSchema} */
export const CARD_META = {
    id: 'antd-card-meta',
    name: 'Card Meta',
    primarySlot: 'title',
    sampleProps: { title: 'Card title', description: 'This is the description' },
    element: { tag: 'div', attrs: {}, blockClickProps: [] },
    anatomy: [
        { id: 'avatarBox', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'start', managed: true, shownWhen: { prop: 'hasAvatar', is: true } },
        // The text column fills what the avatar leaves.
        { id: 'metaText', kind: 'frame', layout: 'vertical', primaryAlign: 'start', counterAlign: 'start', fill: true },
        { id: 'title', name: 'Title', kind: 'text', parent: 'metaText', optional: true, managed: true, fill: true, typography: 'title', shownWhen: { prop: 'title', empty: false } },
        { id: 'description', name: 'Description', kind: 'text', parent: 'metaText', optional: true, managed: true, fill: true, typography: 'description', shownWhen: { prop: 'description', empty: false } },
    ],
    icons: [],
    rootLayout: 'horizontal',
    rootAlign: 'start',
    rootPrimaryAlign: 'start',
    rootWidth: 300,
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        hasAvatar: { source: 'literal', type: 'boolean', default: true },
        title: { source: 'literal', type: 'string', default: 'Card title', node: { key: 'title', field: 'text' } },
        description: { source: 'literal', type: 'string', default: 'This is the description', node: { key: 'description', field: 'text' } },
    },
    slots: [
        { id: 'avatar', name: 'Avatar', description: 'The Avatar at the start', holds: 'instance', accepts: ['antd-avatar'], onlyAccepts: true, min: 0, max: 1, showEmpty: true, layout: 'horizontal', parent: 'avatarBox', seed: [{ template: 'antd-avatar', follow: { size: 'size' } }] },
    ],
    tokens: { fromSize: ['fg', 'fgSecondary', 'titleTypography', 'descriptionTypography', 'gap', 'textGap'] },
    tokenKinds: { fg: 'color', fgSecondary: 'color', titleTypography: 'typography', descriptionTypography: 'typography', gap: 'length', textGap: 'length' },
    tokenRoles: {
        fg: 'fg',
        fgSecondary: 'fg-secondary',
        titleTypography: roleLadder(['text-sm-strong', 'text-base-strong', 'text-lg-strong', 'text-xl-strong', 'text-xl-strong']),
        descriptionTypography: roleLadder(['text-xs', 'text-sm', 'text-base', 'text-base', 'text-lg']),
        // antd: the avatar 16 from the text, the title 8 over the description.
        gap: spaceLadder([8, 12, 16, 16, 20]),
        textGap: roleLadder(['gap-xs', 'gap-sm', 'gap', 'gap-lg', 'gap-xl']),
    },
    persistentStates: {},
    previewStates: {},
    statePseudo: {},
    parts: [],
    playOnly: [],
    display: {
        root: { gap: 'gap' },
        metaText: { gap: 'textGap' },
        title: { fill: 'fg', typography: 'titleTypography' },
        description: { fill: 'fgSecondary', typography: 'descriptionTypography' },
    },
    events: [],
};
