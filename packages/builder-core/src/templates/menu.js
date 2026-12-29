import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder, spaceLadder } from './size-modes.js';
import { MENU_MODES, MENU_PARTS, menuPropagate } from './submenu.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Menu (antd Menu): a column of Menu Items; a new Menu starts with three, the first selected, and the Plus row adds one more. Selecting is exclusive in the box
// (see Menu Item) and the first item stays selected when none is. Theme is antd's light | dark: the menu's fill, and the look its items follow (a dark Menu in a dark
// Layout Sider is the side navigation). Size sets the padding and the gap of the column; its items follow it. Sub menus, groups, the modes and the collapsed menu are
// docs/superpowers/specs/2026-12-24-menu-design.md slices 2 to 4.

/** @type {TemplateSchema} */
export const MENU = {
    id: 'antd-menu',
    name: 'Menu',
    element: { openKeys: true, tag: 'nav', attrs: { role: 'menu' }, blockClickProps: [] },
    anatomy: [
        { id: 'itemsBox', kind: 'frame', layout: 'vertical', primaryAlign: 'start', counterAlign: 'start', fill: true },
    ],
    icons: [],
    rootLayout: 'vertical',
    rootAlign: 'start',
    rootPrimaryAlign: 'start',
    rootWidth: 240,
    props: {
        // antd's `theme`: named apart from the export's own `theme` (the Light or Dark mode, written as data-theme).
        // antd's mode: inline folds sub menus in place, vertical floats them beside, horizontal lays the items in a row (its sub menus float below).
        // antd's triggerSubMenuAction: a floating sub menu opens on hover (default) or on a click; an inline one always on a click.
        triggerSubMenuAction: { source: 'literal', type: 'enum', options: ['hover', 'click'], default: 'hover' },
        // antd's selectable (the Menu's, true; a Dropdown's menu, false): a picked item stays selected only while it holds.
        selectable: { source: 'literal', type: 'boolean', default: true },
        mode: { source: 'literal', type: 'enum', options: MENU_MODES, default: 'inline', nodes: [{ key: 'itemsBox', field: 'layout', values: { inline: 'vertical', vertical: 'vertical', horizontal: 'horizontal' } }, { key: 'itemsBox', field: 'widthSizing', values: { inline: 'fill', vertical: 'fill', horizontal: 'hug' } }] },
        // antd's inlineCollapsed (inline only): the items show their icons alone and the Menu hugs them (80 wide at the middle Size); sub menus float beside.
        inlineCollapsed: { source: 'literal', type: 'boolean', default: false, visibleIf: { prop: 'mode', is: 'inline' }, nodes: [{ key: 'root', field: 'widthSizing', values: { true: 'hug', false: 'fixed' } }] },
        menuTheme: { source: 'variable', collection: 'Theme', modes: ['light', 'dark'], defaultMode: 'light' },
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
    },
    // The export takes antd's items too ({ key, label, icon, children }): a child list is a SubMenu, and selectedKeys holds the chosen item.
    keyed: { slot: 'items', value: 'selectedKeys', initial: 'defaultSelectedKeys', change: 'onSelect', shape: 'list', events: ['onClick'], info: true, guard: 'selectable', on: 'selected', fields: ['label', 'extra', 'disabled', 'danger'], icon: true, nested: { template: 'antd-submenu', slot: 'items', level: 'level' }, group: { template: 'antd-menu-group', label: 'title' }, divider: 'antd-divider' },
    slots: [
        {
            id: 'items', name: 'Item', description: 'The items of the menu', holds: 'instance', accepts: MENU_PARTS, onlyAccepts: true, min: 0, showEmpty: true,
            layout: 'vertical', fillCounter: true, box: 'itemsBox', seed: [{ template: 'antd-menu-item', props: { label: 'Menu item' }, follow: { size: 'size', menuTheme: 'menuTheme' } }], start: 3,
            // The first item is selected at creation, and stays selected until another is picked: the box keeps one of its items selected.
            selected: 'selected',
            // Every part takes the Menu's Theme and Size; the Menu's own items stand at level 1.
            propagate: menuPropagate(null, { inline: 'right-top', vertical: 'right-top', horizontal: 'bottom-left' }, undefined, 'mode', 'inlineCollapsed'),
        },
    ],
    tokens: {
        fromMenuTheme: ['bg'],
        fromSize: ['paddingX', 'paddingY', 'gap'],
    },
    tokenKinds: { bg: 'color', paddingX: 'length', paddingY: 'length', gap: 'length' },
    tokenRoles: {
        // antd's dark menu is the brand panel: the Button's pressed brand colour.
        bg: { light: 'bg', dark: 'brand-active', default: 'bg' },
        paddingX: spaceLadder([4, 8, 8, 12, 12]),
        paddingY: spaceLadder([4, 8, 8, 12, 12]),
        gap: roleLadder(['gap-xs', 'gap-xs', 'gap-xs', 'gap-sm', 'gap-sm']),
    },
    persistentStates: {},
    previewStates: {},
    statePseudo: {},
    parts: [],
    playOnly: [],
    display: {
        root: { fill: 'bg', paddingX: 'paddingX', paddingY: 'paddingY' },
        itemsBox: { gap: 'gap' },
    },
    events: [],
};
