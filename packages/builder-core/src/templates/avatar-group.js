import { DEFAULT_SIZE_MODE, SIZE_MODES } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Avatar Group (antd Avatar.Group): a row of Avatars that overlap (antd's -8 margin, the gap here) and each wear the group's border colour. Size and Shape reach every
// Avatar (a seed follow). Max count (antd's max.count, 0 for none) shows that many Avatars and a "+N" avatar for the rest (the slot's `maxBy`: the studio hides the
// Avatars past it and writes the count; the export slices its children). Not built: the hidden Avatars in a popover (max.popover), max.style.

/** @type {TemplateSchema} */
export const AVATAR_GROUP = {
    id: 'antd-avatar-group',
    name: 'Avatar Group',
    primarySlot: 'moreText',
    element: { tag: 'div', attrs: {}, blockClickProps: [] },
    anatomy: [
        { id: 'itemsBox', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center' },
        // The "+N" avatar after the shown ones: made while a Max count is set; the studio shows it only while Avatars are hidden.
        { id: 'moreBox', kind: 'frame', layout: 'horizontal', primaryAlign: 'center', counterAlign: 'center', managed: true, shownWhen: { prop: 'hasMax', is: true } },
        { id: 'moreText', kind: 'text', parent: 'moreBox', optional: true, managed: true, typography: 'more', shownWhen: { prop: 'hasMax', is: true } },
    ],
    icons: [],
    rootLayout: 'horizontal',
    rootAlign: 'center',
    rootPrimaryAlign: 'start',
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        shape: { source: 'variable', collection: 'Shape', modes: ['circle', 'square'], defaultMode: 'circle' },
        maxCount: { source: 'literal', type: 'number', default: 0 },
        hasMax: { source: 'literal', type: 'boolean', default: false, derived: { value: 'maxCount', limit: 1, cmp: 'gte' } },
    },
    slots: [
        {
            id: 'items', name: 'Avatars', description: 'The Avatars of the group', holds: 'instance', accepts: ['antd-avatar'], onlyAccepts: true, min: 1, start: 4, showEmpty: true,
            layout: 'horizontal', box: 'itemsBox', seed: [{ template: 'antd-avatar', props: { grouped: true }, follow: { size: 'size', shape: 'shape' } }],
            maxBy: { prop: 'maxCount', box: 'moreBox', text: 'moreText' },
        },
    ],
    tokens: {
        fromShape: ['shapeRadius'],
        fromSize: ['overlap', 'avatarSize', 'radius', 'moreTypography', 'more-bg', 'more-fg', 'more-border', 'borderWidth'],
    },
    tokenKinds: { shapeRadius: 'length', overlap: 'length', avatarSize: 'length', radius: 'length', moreTypography: 'typography', 'more-bg': 'color', 'more-fg': 'color', 'more-border': 'color', borderWidth: 'length' },
    tokenRoles: {
        shapeRadius: { circle: 'radius-full', square: './radius', default: './radius' },
        overlap: 'gap-overlap-avatar',
        avatarSize: { xs: 'avatar-size-xs', sm: 'avatar-size-sm', md: 'avatar-size', lg: 'avatar-size-lg', xl: 'avatar-size-xl', default: 'avatar-size' },
        radius: { xs: 'radius-xs', sm: 'radius-sm', md: 'radius', lg: 'radius-lg', xl: 'radius-xl', default: 'radius' },
        moreTypography: 'text-sm',
        // antd's default avatar: the placeholder colour with white text; the group's border colour round it.
        'more-bg': 'placeholder', 'more-fg': 'solid-text', 'more-border': 'bg', borderWidth: 'border-width',
    },
    persistentStates: {},
    previewStates: {},
    statePseudo: {},
    parts: [],
    playOnly: [],
    display: {
        root: { gap: 'overlap' },
        itemsBox: { gap: 'overlap' },
        moreBox: { fill: 'more-bg', radius: 'shapeRadius', size: 'avatarSize', stroke: 'more-border', strokeWidth: 'borderWidth' },
        moreText: { fill: 'more-fg', typography: 'moreTypography' },
    },
    events: [],
};
