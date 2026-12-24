import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder, spaceLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// SubMenu (antd Menu `children`): a title row (an optional icon, the label and a chevron) over a box of items. In the inline mode the box folds in place: the title's press
// opens and closes it (the Accordion's flow popup, the chevron turns), Default open starts it open. Its items stand one level deeper (antd's inline indent) and take its
// Theme and Size. The title row looks as a Menu Item does at its level.

/** What a Menu, a SubMenu or a Menu Group holds: items, sub menus, groups and dividers (antd's `items`). */
export const MENU_PARTS = ['antd-menu-item', 'antd-submenu', 'antd-menu-group', 'antd-divider'];
/** Every part of a menu takes its Theme and Size from what holds it; a SubMenu's items stand a level deeper. */
export const menuPropagate = levels => ({
    menuTheme: { prop: 'menuTheme', map: { light: 'light', dark: 'dark' } },
    size: { prop: 'size', map: Object.fromEntries(SIZE_MODES.map(m => [m, m])) },
    level: { prop: 'level', map: levels },
});

const ICON = { colour: 'fg', disabledColour: 'fg-disabled', size: 'iconSize' };

/** @type {TemplateSchema} */
export const SUBMENU = {
    id: 'antd-submenu',
    name: 'SubMenu',
    primarySlot: 'label',
    sampleProps: { label: 'Sub menu' },
    element: { tag: 'div', attrs: { role: 'none' }, disabledState: 'disabled', blockClickProps: [] },
    anatomy: [
        { id: 'titleBox', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center', fill: true },
        { id: 'leading', kind: 'icon', parent: 'titleBox', optional: true, managed: true },
        { id: 'label', kind: 'text', parent: 'titleBox', fill: true, typography: 'label' },
        { id: 'chevron', kind: 'icon', parent: 'titleBox', managed: true, alwaysVisible: true },
        // The items: shown in place while the sub menu is open (Play and the export); the canvas starts it closed, the eye shows it.
        { id: 'itemsBox', kind: 'frame', layout: 'vertical', primaryAlign: 'start', counterAlign: 'start', fill: true, startHidden: true },
    ],
    icons: [
        { show: 'hasIcon', slot: 'leading', component: 'icon', label: 'Icon', tokens: ICON },
        { slot: 'chevron', component: 'chevronIcon', label: 'Chevron', role: 'chevronDown', tokens: ICON },
    ],
    rootLayout: 'vertical',
    rootAlign: 'start',
    rootPrimaryAlign: 'start',
    props: {
        menuTheme: { source: 'variable', collection: 'Theme', modes: ['light', 'dark'], defaultMode: 'light' },
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        label: { source: 'literal', type: 'string', default: 'Sub menu', node: { key: 'label', field: 'text' } },
        hasIcon: { source: 'literal', type: 'boolean', default: false },
        icon: { source: 'literal', type: 'iconComponent', default: null, visibleIf: { prop: 'hasIcon', is: true }, remembered: true },
        chevronIcon: { source: 'literal', type: 'iconComponent', default: null },
        level: { source: 'literal', type: 'enum', options: ['1', '2', '3'], default: '1' },
        isLevel2: { source: 'literal', type: 'boolean', default: false, derived: { when: { prop: 'level', is: '2' } } },
        isLevel3: { source: 'literal', type: 'boolean', default: false, derived: { when: { prop: 'level', is: '3' } } },
        // antd's defaultOpenKeys: Play and the export start it open (the canvas starts closed).
        defaultOpen: { source: 'literal', type: 'boolean', default: false },
        // antd's selected sub menu: one of its items (at any depth) is selected; the sync writes it, and Play follows the click by `:has()`.
        childSelected: { source: 'literal', type: 'boolean', default: false, internal: true },
        disabled: { source: 'literal', type: 'boolean', default: false },
    },
    slots: [{
        id: 'items', name: 'Item', description: 'The items of the sub menu', holds: 'instance', accepts: MENU_PARTS, onlyAccepts: true, min: 0, start: 2, showEmpty: true, layout: 'vertical', fillCounter: true, box: 'itemsBox',
        seed: [{ template: 'antd-menu-item', props: { label: 'Menu item', level: '2' }, follow: { size: 'size', menuTheme: 'menuTheme' } }],
        propagate: menuPropagate({ 1: '2', 2: '3', 3: '3' }),
        selectedWithin: { prop: 'childSelected', item: 'selected' },
    }],
    tokens: {
        fromSize: ['paddingX', 'indent', 'indent2', 'indent3', 'paddingY', 'gap', 'iconSize', 'radius', 'labelTypography', 'itemsGap'],
        fromMenuTheme: ['bg', 'bg-hover', 'fg', 'fg-selected', 'fg-disabled'],
    },
    tokenKinds: {
        paddingX: 'length', indent: 'length', indent2: 'length', indent3: 'length', paddingY: 'length', gap: 'length', iconSize: 'length', radius: 'length', labelTypography: 'typography', itemsGap: 'length',
        bg: 'color', 'bg-hover': 'color', fg: 'color', 'fg-selected': 'color', 'fg-disabled': 'color',
    },
    // The title row is a Menu Item's row: the same ladders.
    tokenRoles: {
        paddingX: spaceLadder([8, 12, 16, 16, 24]),
        indent: spaceLadder([8, 12, 16, 16, 24]),
        indent2: spaceLadder([20, 28, 40, 40, 56]),
        indent3: spaceLadder([32, 40, 64, 64, 72]),
        paddingY: spaceLadder([4, 8, 8, 12, 12]),
        gap: roleLadder(['gap-xs', 'gap-sm', 'gap', 'gap-lg', 'gap-xl']),
        iconSize: roleLadder(['icon-xs', 'icon-sm', 'icon-md', 'icon-lg', 'icon-xl']),
        radius: roleLadder(['radius-xs', 'radius-sm', 'radius', 'radius-lg', 'radius-xl']),
        labelTypography: roleLadder(['text-xs', 'text-sm', 'text-base', 'text-base', 'text-lg']),
        itemsGap: roleLadder(['gap-xs', 'gap-xs', 'gap-xs', 'gap-sm', 'gap-sm']),
        bg: 'transparent',
        'bg-hover': { light: 'bg-subtle', dark: 'brand', default: 'bg-subtle' },
        fg: { light: 'fg', dark: 'solid-text', default: 'fg' },
        // antd colours the title of the sub menu that holds the selected item (no fill: the item has it).
        'fg-selected': { light: 'preset-primary-text', dark: 'solid-text', default: 'preset-primary-text' },
        'fg-disabled': 'fg-disabled',
    },
    persistentStates: {
        level2: { prop: 'isLevel2', tokens: { indent: 'indent2' }, marker: true },
        level3: { prop: 'isLevel3', tokens: { indent: 'indent3' }, marker: true },
        childSelected: { prop: 'childSelected', tokens: { fg: 'fg-selected' } },
        disabled: { prop: 'disabled', tokens: { fg: 'fg-disabled' } },
    },
    // The title row lights up under the pointer, not the whole sub menu.
    previewStates: { hover: { bg: 'bg-hover' } },
    // In Play the click moves the selection without a sync: the title follows the item it holds, whatever the stored prop says.
    statePseudo: { childSelected: ':has(.antd-menu-item[data-selected])', level2: '[data-is-level2]', level3: '[data-is-level3]', disabled: ':disabled', hover: ':has(> .antd-submenu-titleBox:hover)' },
    cursor: [{ value: 'pointer' }],
    parts: [],
    playOnly: [{ id: 'hover', reason: 'pointer state; the canvas shows the rest state and the Preview panel shows hover' }],
    display: {
        root: { gap: 'itemsGap' },
        titleBox: { fill: 'bg', paddingX: 'paddingX', paddingStart: 'indent', paddingY: 'paddingY', gap: 'gap', radius: 'radius' },
        label: { fill: 'fg', typography: 'labelTypography' },
        leading: { size: 'iconSize' },
        chevron: { size: 'iconSize' },
        itemsBox: { gap: 'itemsGap' },
    },
    press: [{ slot: 'titleBox', toggleState: 'open', initial: 'defaultOpen' }],
    popups: [{ slot: 'items', state: 'open', flow: true, turn: ['chevron'] }],
    events: [],
};
