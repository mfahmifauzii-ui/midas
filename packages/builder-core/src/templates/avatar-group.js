import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder, spaceLadder } from './size-modes.js';
import { COLOR_PRESETS, presetRoleMap } from './color-presets.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Avatar Group (antd Avatar.Group): a row of Avatars that overlap (antd's -8 margin, the gap here) and each wear the group's border colour. Size and Shape reach every
// Avatar (a seed follow). Max count (antd's max.count, 0 for none) shows that many Avatars and a "+N" avatar for the rest (the slot's `maxBy`: the studio hides the
// Avatars past it and writes the count; the export slices its children). Max popover (antd's max.popover, on) shows the hidden ones in a panel while the "+N" is hovered
// (Play and the export). Max color (antd's max.style) picks the "+N" colours from the presets. Not built: the popover's trigger and placement.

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
        // antd's max.style as a colour of the presets: default is antd's grey "+N"; a preset is its subtle fill with its text colour.
        maxColor: { source: 'variable', collection: 'Max Color', modes: ['default', ...COLOR_PRESETS], defaultMode: 'default' },
        hasMax: { source: 'literal', type: 'boolean', default: false, derived: { value: 'maxCount', limit: 1, cmp: 'gte' } },
        // antd's max.popover: the hidden Avatars in a panel while the "+N" is hovered (on by default, as antd).
        maxPopover: { source: 'literal', type: 'boolean', default: true, visibleIf: { prop: 'hasMax', is: true } },
    },
    slots: [
        {
            id: 'items', name: 'Avatars', description: 'The Avatars of the group', holds: 'instance', accepts: ['antd-avatar'], onlyAccepts: true, min: 1, start: 4, showEmpty: true,
            layout: 'horizontal', box: 'itemsBox', seed: [{ template: 'antd-avatar', props: { grouped: true }, follow: { size: 'size', shape: 'shape' } }],
            maxBy: { prop: 'maxCount', box: 'moreBox', text: 'moreText', popover: { when: 'maxPopover', panel: 'morePanel', bg: 'panel-bg', shadow: 'panelShadow', padding: 'panelPadding', radius: 'panelRadius', gap: 'panelGap' } },
        },
    ],
    tokens: {
        fromShape: ['shapeRadius'],
        fromMaxColor: ['more-bg', 'more-fg'],
        fromSize: ['overlap', 'avatarSize', 'radius', 'moreTypography', 'more-border', 'borderWidth', 'panel-bg', 'panelShadow', 'panelPadding', 'panelRadius', 'panelGap'],
    },
    tokenKinds: { shapeRadius: 'length', overlap: 'length', avatarSize: 'length', radius: 'length', moreTypography: 'typography', 'more-bg': 'color', 'more-fg': 'color', 'more-border': 'color', borderWidth: 'length', 'panel-bg': 'color', panelShadow: 'effect', panelPadding: 'length', panelRadius: 'length', panelGap: 'length' },
    tokenRoles: {
        shapeRadius: { circle: 'radius-full', square: './radius', default: './radius' },
        overlap: 'gap-overlap-avatar',
        avatarSize: { xs: 'avatar-size-xs', sm: 'avatar-size-sm', md: 'avatar-size', lg: 'avatar-size-lg', xl: 'avatar-size-xl', default: 'avatar-size' },
        radius: { xs: 'radius-xs', sm: 'radius-sm', md: 'radius', lg: 'radius-lg', xl: 'radius-xl', default: 'radius' },
        moreTypography: 'text-sm',
        // antd's default avatar: the placeholder colour with white text; the group's border colour round it.
        'more-bg': { default: 'placeholder', ...presetRoleMap('subtle') }, 'more-fg': { default: 'solid-text', ...presetRoleMap('text') }, 'more-border': 'bg', borderWidth: 'border-width',
        // The popover of the hidden Avatars: the Popover's panel.
        'panel-bg': 'bg-elevated', panelShadow: 'shadow-float', panelPadding: spaceLadder([8, 8, 12, 12, 16]), panelRadius: roleLadder(['radius-sm', 'radius', 'radius-lg', 'radius-lg', 'radius-xl']), panelGap: roleLadder(['gap-xs', 'gap-xs', 'gap-sm', 'gap-sm', 'gap']),
    },
    persistentStates: {},
    previewStates: {},
    statePseudo: {},
    parts: [],
    playOnly: [{ id: 'maxPopover', reason: 'the hidden Avatars show in a panel while the "+N" is hovered: a pointer state; the canvas shows the rest' }],
    display: {
        root: { gap: 'overlap' },
        itemsBox: { gap: 'overlap' },
        moreBox: { fill: 'more-bg', radius: 'shapeRadius', size: 'avatarSize', stroke: 'more-border', strokeWidth: 'borderWidth' },
        moreText: { fill: 'more-fg', typography: 'moreTypography' },
    },
    events: [],
};
