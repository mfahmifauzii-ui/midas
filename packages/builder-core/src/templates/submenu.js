import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder, spaceLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// SubMenu (antd Menu `children`): a title row (an optional icon, the label and a chevron) over a box of items. In the inline mode the box folds in place: the title's press
// opens and closes it (a flow popup, the chevron turns), Default open starts it open, and its items stand one level deeper (antd's inline indent). In the vertical and
// horizontal modes the box floats (a placed popup, beside or under the title, a raised panel) and nothing indents. Theme, Size and mode come from the Menu.

/** What a Menu, a SubMenu or a Menu Group holds: items, sub menus, groups and dividers (antd's `items`). */
export const MENU_PARTS = ['antd-menu-item', 'antd-submenu', 'antd-menu-group', 'antd-divider'];
/** The menu modes (antd's `mode`): inline folds sub menus in place, vertical floats them beside, horizontal lays the items in a row and floats sub menus below. */
export const MENU_MODES = ['inline', 'vertical', 'horizontal'];
/** Where a floating sub menu opens: beside its title, or under it in a horizontal row (antd's popup placements). */
export const SUBMENU_PLACEMENTS = ['right-top', 'bottom-left', 'auto'];
/**
 * Every part of a menu takes its Theme, Size and mode from what holds it; a SubMenu's items stand a level deeper; a sub menu's popup opens where its holder's mode puts it.
 * @param {Record<string, string>} levels the items' level by the holder's
 * @param {Record<string, string>} placements a sub menu's placement by the holder's mode
 */
export const menuPropagate = (levels, placements, modes = Object.fromEntries(MENU_MODES.map(m => [m, m])), modeFrom = 'mode', collapses = false) => ({
    menuTheme: { prop: 'menuTheme', map: { light: 'light', dark: 'dark' } },
    size: { prop: 'size', map: Object.fromEntries(SIZE_MODES.map(m => [m, m])) },
    ...(levels ? { level: { prop: 'level', map: levels } } : {}),
    mode: { from: modeFrom, prop: 'mode', map: modes },
    // antd's inlineCollapsed reaches the menu's own items and groups, never a floating panel's.
    ...(collapses ? { collapsed: { from: collapses, prop: 'collapsed', map: { true: true, false: false } } } : {}),
    popupPlacement: { from: 'mode', prop: 'popupPlacement', map: placements },
    triggerSubMenuAction: { prop: 'triggerSubMenuAction', map: { hover: 'hover', click: 'click' } },
    selectable: { prop: 'selectable', map: { true: true, false: false } },
});
/** A sub menu inside a sub menu floats beside it, in every mode. */
const NESTED = { inline: 'right-top', vertical: 'right-top', horizontal: 'right-top' };

const ICON = { colour: 'fg', disabledColour: 'fg-disabled', size: 'iconSize' };

/** @type {TemplateSchema} */
export const SUBMENU = {
    id: 'antd-submenu',
    name: 'SubMenu',
    primarySlot: 'label',
    sampleProps: { label: 'Sub menu' },
    element: { controlledOpen: true, tag: 'div', attrs: { role: 'none' }, disabledState: 'disabled', blockClickProps: [] },
    anatomy: [
        // Its bottom side is the underline of a horizontal menu's sub menu (0 wide off that mode).
        { id: 'titleBox', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center', fill: true, strokeSides: 'bottom' },
        { id: 'leading', kind: 'icon', parent: 'titleBox', optional: true, managed: true },
        { id: 'label', kind: 'text', parent: 'titleBox', fill: true, typography: 'label', hideWhen: 'collapsed' },
        { id: 'chevron', kind: 'icon', parent: 'titleBox', optional: true, managed: true },
        // The items: shown in place while the sub menu is open (Play and the export); the canvas starts it closed, the eye shows it.
        { id: 'itemsBox', kind: 'frame', layout: 'vertical', primaryAlign: 'start', counterAlign: 'start', fill: true, startHidden: true },
    ],
    icons: [
        { show: 'hasIcon', slot: 'leading', component: 'icon', label: 'Icon', tokens: ICON },
        // antd: down while it folds in place, right while it floats beside, none in a horizontal row.
        { show: 'chevronShown', slot: 'chevron', component: 'chevronIcon', label: 'Chevron', role: { prop: 'mode', map: { inline: 'chevronDown', vertical: 'chevronRight' } }, tokens: ICON },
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
        // The Menu's mode and where the popup opens: written by what holds it (propagate).
        mode: { source: 'literal', type: 'enum', options: MENU_MODES, default: 'inline'  },
        popupPlacement: { source: 'literal', type: 'enum', options: SUBMENU_PLACEMENTS, default: 'right-top' },
        // antd's triggerSubMenuAction: a floating sub menu opens on hover (default) or on a click; an inline one always on a click.
        triggerSubMenuAction: { source: 'literal', type: 'enum', options: ['hover', 'click'], default: 'hover' },
        // antd's selectable (the Menu's, true; a Dropdown's menu, false): a picked item stays selected only while it holds.
        selectable: { source: 'literal', type: 'boolean', default: true },
        // antd's inlineCollapsed, written by what holds it: the label goes, the icon stands centred, a sub menu floats beside.
        collapsed: { source: 'literal', type: 'boolean', default: false },
        // A collapsed inline sub menu floats as a vertical one does.
        inline: { source: 'literal', type: 'boolean', default: true, derived: { when: { all: [{ prop: 'mode', is: 'inline' }, { prop: 'collapsed', is: false }] } } },
        floating: { source: 'literal', type: 'boolean', default: false, derived: { when: { any: [{ prop: 'mode', is: 'vertical' }, { prop: 'mode', is: 'horizontal' }, { prop: 'collapsed', is: true }] } } },
        isHorizontal: { source: 'literal', type: 'boolean', default: false, derived: { when: { prop: 'mode', is: 'horizontal' } } },
        chevronShown: { source: 'literal', type: 'boolean', default: true, derived: { when: { all: [{ any: [{ prop: 'mode', is: 'inline' }, { prop: 'mode', is: 'vertical' }] }, { prop: 'collapsed', is: false }] } } },
        // Only an inline sub menu indents.
        isLevel2: { source: 'literal', type: 'boolean', default: false, derived: { when: { all: [{ prop: 'level', is: '2' }, { prop: 'mode', is: 'inline' }] } } },
        isLevel3: { source: 'literal', type: 'boolean', default: false, derived: { when: { all: [{ prop: 'level', is: '3' }, { prop: 'mode', is: 'inline' }] } } },
        // antd's defaultOpenKeys: Play and the export start it open (the canvas starts closed).
        defaultOpen: { source: 'literal', type: 'boolean', default: false },
        // antd's selected sub menu: one of its items (at any depth) is selected; the sync writes it, and Play follows the click by `:has()`.
        childSelected: { source: 'literal', type: 'boolean', default: false, internal: true },
        // Written by a Dropdown (antd Dropdown's items are not its Menu's: a smaller corner and a lighter hover).
        inDropdown: { source: 'literal', type: 'boolean', default: false },
        disabled: { source: 'literal', type: 'boolean', default: false },
    },
    slots: [{
        id: 'items', name: 'Item', description: 'The items of the sub menu', holds: 'instance', accepts: MENU_PARTS, onlyAccepts: true, min: 0, start: 2, showEmpty: true, layout: 'vertical', fillCounter: true, box: 'itemsBox',
        seed: [{ template: 'antd-menu-item', props: { label: 'Menu item', level: '2' }, follow: { size: 'size', menuTheme: 'menuTheme' } }],
        // A floating panel is a column (antd): the items of a horizontal menu's sub menu are vertical ones.
        // A floating panel is a column: its items are vertical ones whatever the menu (inline only while this one folds in place).
        propagate: { ...menuPropagate({ 1: '2', 2: '3', 3: '3' }, NESTED, { true: 'inline', false: 'vertical' }, 'inline'), inDropdown: { prop: 'inDropdown', map: { true: true, false: false } } },
        selectedWithin: { prop: 'childSelected', item: 'selected' },
    }],
    tokens: {
        fromSize: ['paddingX', 'indent', 'indent2', 'indent3', 'paddingY', 'gap', 'iconSize', 'radius', 'radiusDropdown', 'labelTypography', 'itemsGap', 'popupPadding', 'popupPaddingFloat', 'popupRadius', 'popupRadiusFloat', 'radiusNone', 'underlineWidth', 'underlineWidthOn', 'collapsedPadding'],
        fromMenuTheme: ['bg', 'bg-hover', 'bg-hover-dropdown', 'fg', 'fg-selected', 'fg-disabled', 'popupBg', 'popupBgFloat', 'popupShadow', 'popupShadowFloat', 'underline', 'underline-selected'],
    },
    tokenKinds: {
        paddingX: 'length', indent: 'length', indent2: 'length', indent3: 'length', paddingY: 'length', gap: 'length', iconSize: 'length', radius: 'length', radiusDropdown: 'length', labelTypography: 'typography', itemsGap: 'length',
        bg: 'color', 'bg-hover': 'color', 'bg-hover-dropdown': 'color', fg: 'color', 'fg-selected': 'color', 'fg-disabled': 'color',
        popupPadding: 'length', popupPaddingFloat: 'length', popupRadius: 'length', popupRadiusFloat: 'length', popupBg: 'color', popupBgFloat: 'color', popupShadow: 'effect', popupShadowFloat: 'effect',
        collapsedPadding: 'length', radiusNone: 'length', underlineWidth: 'length', underlineWidthOn: 'length', underline: 'color', 'underline-selected': 'color',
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
        radius: roleLadder(['radius-sm', 'radius', 'radius-lg', 'radius-lg', 'radius-xl']),
        radiusDropdown: roleLadder(['radius-xs', 'radius-sm', 'radius-sm', 'radius', 'radius']),
        'bg-hover-dropdown': { light: 'fill-tertiary', dark: 'brand', default: 'fill-tertiary' },
        labelTypography: roleLadder(['text-xs', 'text-sm', 'text-base', 'text-base', 'text-lg']),
        itemsGap: roleLadder(['gap-xs', 'gap-xs', 'gap-xs', 'gap-sm', 'gap-sm']),
        bg: 'transparent',
        'bg-hover': { light: 'fill-secondary', dark: 'brand', default: 'fill-secondary' },
        fg: { light: 'fg', dark: 'solid-text', default: 'fg' },
        // antd colours the title of the sub menu that holds the selected item (no fill: the item has it).
        'fg-selected': { light: 'brand', dark: 'solid-text', default: 'brand' },
        'fg-disabled': 'fg-disabled',
        // The floating panel (antd's sub menu popup): the menu's fill, raised; in place it has no panel of its own.
        popupPadding: 'space-0',
        popupPaddingFloat: spaceLadder([2, 4, 4, 4, 6]),
        popupRadius: 'radius-none',
        popupRadiusFloat: roleLadder(['radius-sm', 'radius', 'radius-lg', 'radius-lg', 'radius-xl']),
        popupBg: 'transparent',
        popupBgFloat: { light: 'bg-elevated', dark: 'brand-active', default: 'bg-elevated' },
        popupShadow: 'shadow-none',
        popupShadowFloat: 'shadow-float',
        // A Menu Item's underline: the title of a horizontal sub menu that holds the selected item is underlined as the item would be.
        radiusNone: 'radius-none',
        collapsedPadding: spaceLadder([12, 16, 24, 24, 28]),
        underlineWidth: 'border-width-none',
        underlineWidthOn: 'tab-indicator-height',
        underline: 'transparent',
        'underline-selected': { light: 'preset-primary-solid', dark: 'solid-text', default: 'preset-primary-solid' },
    },
    persistentStates: {
        // The attribute the in-place rules read (no tokens); a floating one is a raised panel.
        inline: { prop: 'inline', tokens: {}, marker: true },
        floating: { prop: 'floating', tokens: { popupBg: 'popupBgFloat', popupShadow: 'popupShadowFloat', popupPadding: 'popupPaddingFloat', popupRadius: 'popupRadiusFloat' }, marker: true },
        collapsed: { prop: 'collapsed', tokens: { paddingX: 'collapsedPadding', indent: 'collapsedPadding' }, marker: true },
        level2: { prop: 'isLevel2', tokens: { indent: 'indent2' }, marker: true },
        level3: { prop: 'isLevel3', tokens: { indent: 'indent3' }, marker: true },
        childSelected: { prop: 'childSelected', tokens: { fg: 'fg-selected', underline: 'underline-selected' } },
        dropdown: { prop: 'inDropdown', tokens: { radius: 'radiusDropdown', 'bg-hover': 'bg-hover-dropdown' }, marker: true },
        // After the selection: in a row the title is underlined, never filled.
        horizontal: { prop: 'isHorizontal', tokens: { 'bg-hover': 'bg', radius: 'radiusNone', underlineWidth: 'underlineWidthOn' }, marker: true },
        disabled: { prop: 'disabled', tokens: { fg: 'fg-disabled' } },
    },
    // The title row lights up under the pointer, not the whole sub menu.
    previewStates: { hover: { bg: 'bg-hover' } },
    // In Play the click moves the selection without a sync: the title follows the item it holds, whatever the stored prop says.
    statePseudo: { dropdown: '[data-in-dropdown]', collapsed: '[data-collapsed]', horizontal: '[data-is-horizontal]', inline: '[data-inline]', floating: '[data-floating]', childSelected: ':has(.antd-menu-item[data-selected])', level2: '[data-is-level2]', level3: '[data-is-level3]', disabled: ':disabled', hover: ':has(> .antd-submenu-titleBox:hover)' },
    cursor: [{ value: 'pointer' }],
    parts: [],
    playOnly: [{ id: 'hover', reason: 'pointer state; the canvas shows the rest state and the Preview panel shows hover' }],
    display: {
        root: { gap: 'itemsGap' },
        titleBox: { fill: 'bg', stroke: 'underline', strokeWidth: 'underlineWidth', paddingX: 'paddingX', paddingStart: 'indent', paddingY: 'paddingY', gap: 'gap', radius: 'radius' },
        label: { fill: 'fg', typography: 'labelTypography' },
        leading: { size: 'iconSize' },
        chevron: { size: 'iconSize' },
        itemsBox: { gap: 'itemsGap', fill: 'popupBg', shadow: 'popupShadow', paddingX: 'popupPadding', paddingY: 'popupPadding', radius: 'popupRadius' },
    },
    press: [{ slot: 'titleBox', toggleState: 'open', initial: 'defaultOpen' }],
    popups: [{ slot: 'items', state: 'open', placement: 'popupPlacement', flowWhen: 'inline', triggerBy: 'triggerSubMenuAction', turn: ['chevron'] }],
    events: [],
};
