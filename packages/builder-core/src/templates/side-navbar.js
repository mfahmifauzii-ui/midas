import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder, spaceLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// SideNavbar (WDS SideNavbar, structure from Modula): the side navigation on the brand panel (the Button's pressed brand colour, white text). The app name sits over a
// column of Nav Item instances in the solid Variant (white text, a brand fill on hover and when active); a new one starts with three, the first active, and the Plus row adds
// one. Size is the five Midas steps (padding, gaps, app name style). Not built: the logo node, expandable groups, the collapsed icon rail with its flyout, the mobile drawer
// and the permissions filter (each needs data or behaviour the template has no model for yet).

/** @type {TemplateSchema} */
export const SIDE_NAVBAR = {
    id: 'antd-side-navbar',
    name: 'SideNavbar',
    primarySlot: 'appName',
    sampleProps: { appName: 'Modula' },
    element: { tag: 'nav', attrs: { role: 'navigation' }, blockClickProps: [] },
    anatomy: [
        { id: 'appName', name: 'App name', kind: 'text', typography: 'appName', defaultText: 'Modula' },
        { id: 'itemsBox', kind: 'frame', layout: 'vertical', primaryAlign: 'start', counterAlign: 'start', fill: true },
    ],
    icons: [],
    rootLayout: 'vertical',
    rootAlign: 'start',
    rootPrimaryAlign: 'start',
    rootWidth: 240,
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        appName: { source: 'literal', type: 'string', default: 'Modula', node: { key: 'appName', field: 'text' } },
    },
    slots: [
        {
            id: 'items', name: 'Nav Item', description: 'The Nav Item rows of the navbar', holds: 'instance', accepts: ['antd-nav-item'], onlyAccepts: true, min: 0, showEmpty: true,
            layout: 'vertical', box: 'itemsBox', seed: [{ template: 'antd-nav-item', props: { label: 'Nav item' }, modes: { variant: 'solid' }, follow: { size: 'size' } }], start: 3,
            // The first item is active at creation, and stays active until another is picked.
            selected: 'active',
        },
    ],
    tokens: {
        fromSize: ['bg', 'fg', 'appNameTypography', 'paddingX', 'paddingY', 'gap', 'navGap'],
    },
    tokenKinds: { bg: 'color', fg: 'color', appNameTypography: 'typography', paddingX: 'length', paddingY: 'length', gap: 'length', navGap: 'length' },
    tokenRoles: {
        bg: 'brand-active',
        fg: 'solid-text',
        appNameTypography: roleLadder(['text-sm-strong', 'text-base-strong', 'text-lg-strong', 'text-xl-strong', 'text-xl-strong']),
        paddingX: spaceLadder([8, 12, 16, 16, 24]),
        paddingY: spaceLadder([8, 12, 16, 24, 32]),
        gap: spaceLadder([8, 12, 16, 24, 32]),
        navGap: roleLadder(['gap-xs', 'gap-xs', 'gap-xs', 'gap-sm', 'gap-sm']),
    },
    persistentStates: {},
    previewStates: {},
    statePseudo: {},
    parts: [],
    playOnly: [],
    display: {
        root: { fill: 'bg', paddingX: 'paddingX', paddingY: 'paddingY', gap: 'gap' },
        appName: { fill: 'fg', typography: 'appNameTypography' },
        itemsBox: { gap: 'navGap' },
    },
    events: [],
};
