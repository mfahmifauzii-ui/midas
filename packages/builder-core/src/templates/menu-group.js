import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder, spaceLadder } from './size-modes.js';
import { MENU_PARTS, menuPropagate } from './submenu.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Menu Group (antd Menu `type: 'group'`): a quiet title over a box of items (Menu Items, SubMenus, Dividers). The items keep the group's level (a group does not indent).
// Theme and Size are the Menu's.

/** @type {TemplateSchema} */
export const MENU_GROUP = {
    id: 'antd-menu-group',
    name: 'Menu Group',
    primarySlot: 'title',
    sampleProps: { title: 'Group' },
    element: { tag: 'div', attrs: { role: 'group' }, blockClickProps: [] },
    anatomy: [
        { id: 'titleBox', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center', fill: true },
        { id: 'title', name: 'Title', kind: 'text', parent: 'titleBox', optional: true, managed: true, fill: true, typography: 'title', shownWhen: { all: [{ prop: 'title', empty: false }, { prop: 'collapsed', is: false }] } },
        { id: 'groupBox', kind: 'frame', layout: 'vertical', primaryAlign: 'start', counterAlign: 'start', fill: true },
    ],
    icons: [],
    rootLayout: 'vertical',
    rootAlign: 'start',
    rootPrimaryAlign: 'start',
    props: {
        menuTheme: { source: 'variable', collection: 'Theme', modes: ['light', 'dark'], defaultMode: 'light' },
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        title: { source: 'literal', type: 'string', default: 'Group', node: { key: 'title', field: 'text' } },
        level: { source: 'literal', type: 'enum', options: ['1', '2', '3'], default: '1' },
        // antd's inlineCollapsed, written by what holds it: its title goes, and its items take it.
        collapsed: { source: 'literal', type: 'boolean', default: false },
        mode: { source: 'literal', type: 'enum', options: ['inline', 'vertical', 'horizontal'], default: 'inline'  },
        // antd's triggerSubMenuAction: a floating sub menu opens on hover (default) or on a click; an inline one always on a click.
        triggerSubMenuAction: { source: 'literal', type: 'enum', options: ['hover', 'click'], default: 'hover' },
        // antd's selectable (the Menu's, true; a Dropdown's menu, false): a picked item stays selected only while it holds.
        selectable: { source: 'literal', type: 'boolean', default: true },
        // Written by a Dropdown (antd Dropdown's items are not its Menu's: a smaller corner and a lighter hover).
        inDropdown: { source: 'literal', type: 'boolean', default: false },

    },
    slots: [{
        id: 'items', name: 'Item', description: 'The items of the group', holds: 'instance', accepts: MENU_PARTS, onlyAccepts: true, min: 0, start: 2, showEmpty: true, layout: 'vertical', fillCounter: true, box: 'groupBox',
        seed: [{ template: 'antd-menu-item', props: { label: 'Menu item' }, follow: { size: 'size', menuTheme: 'menuTheme' } }],
        // The group's items stand at the group's level.
        propagate: { ...menuPropagate({ 1: '1', 2: '2', 3: '3' }, { inline: 'right-top', vertical: 'right-top', horizontal: 'right-top' }, undefined, 'mode', 'collapsed'), inDropdown: { prop: 'inDropdown', map: { true: true, false: false } } },
    }],
    tokens: { fromSize: ['paddingX', 'paddingY', 'titleTypography'], fromMenuTheme: ['fg'] },
    tokenKinds: { paddingX: 'length', paddingY: 'length', titleTypography: 'typography', fg: 'color' },
    // antd's group title: the secondary text, a step smaller than the items, with the item's start padding.
    tokenRoles: {
        paddingX: spaceLadder([8, 12, 16, 16, 24]),
        paddingY: spaceLadder([4, 6, 8, 10, 12]),
        titleTypography: roleLadder(['text-xs', 'text-sm', 'text-base', 'text-base', 'text-lg']),
        fg: { light: 'fg-tertiary', dark: 'solid-text', default: 'fg-tertiary' },
    },
    persistentStates: {},
    previewStates: {},
    statePseudo: {},
    parts: [],
    playOnly: [],
    display: {
        titleBox: { paddingX: 'paddingX', paddingY: 'paddingY' },
        title: { fill: 'fg', typography: 'titleTypography' },
    },
    events: [],
};
