import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder, spaceLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Menu Item (antd Menu item): one row of a Menu, a Dropdown Menu or a Profile menu: an optional leading icon, the label and an optional extra text at the end (antd's
// `extra`, a shortcut or a count). Theme is antd's light | dark (the Menu's, which its items follow): light is quiet text with a subtle brand fill when selected, dark is the
// brand panel's white text with a brand fill on hover and when selected. Selected is exclusive in its box (a click in Play, or the Behavior tab's Selected, turns the
// others off). Danger recolours the text red (antd's danger item); disabled is declared last, so it wins. Size sets the padding, the gap, the icon, the radius and the text.

/** @type {TemplateSchema} */
export const MENU_ITEM = {
    id: 'antd-menu-item',
    name: 'Menu Item',
    primarySlot: 'label',
    sampleProps: { label: 'Menu item' },
    element: { tag: 'div', attrs: { role: 'menuitem' }, disabledState: 'disabled', blockClickProps: [] },
    anatomy: [
        { id: 'leading', kind: 'icon', optional: true, managed: true },
        { id: 'label', kind: 'text', fill: true, typography: 'label', hideWhen: 'collapsed' },
        { id: 'extraText', name: 'Extra', kind: 'text', optional: true, managed: true, typography: 'label', shownWhen: { all: [{ prop: 'extra', empty: false }, { prop: 'collapsed', is: false }] } },
        // antd's collapsed item: the label shows in a tooltip to the right while the item is hovered (a hover popup; hidden on the canvas, made only while collapsed).
        { id: 'tipBox', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center', managed: true, startHidden: true, shownWhen: { prop: 'collapsed', is: true } },
        { id: 'tip', name: 'Tooltip', kind: 'text', parent: 'tipBox', optional: true, managed: true, typography: 'tip', shownWhen: { all: [{ prop: 'collapsed', is: true }, { prop: 'label', empty: false }] } },
    ],
    icons: [
        { show: 'hasIcon', slot: 'leading', component: 'icon', label: 'Icon', tokens: { colour: 'fg', disabledColour: 'fg-disabled', size: 'iconSize' } },
    ],
    rootLayout: 'horizontal',
    rootAlign: 'center',
    rootPrimaryAlign: 'start',
    // The underline of a horizontal item: the root draws its bottom side alone (its width is 0 off the horizontal mode).
    rootStrokeSides: 'bottom',
    props: {
        // antd's `theme`: named apart from the export's own `theme` (the Light or Dark mode, written as data-theme).
        menuTheme: { source: 'variable', collection: 'Theme', modes: ['light', 'dark'], defaultMode: 'light' },
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        label: { source: 'literal', type: 'string', default: 'Menu item', node: { key: 'label', field: 'text' }, nodes: [{ key: 'tip', field: 'text' }] },
        hasIcon: { source: 'literal', type: 'boolean', default: false },
        icon: { source: 'literal', type: 'iconComponent', default: null, visibleIf: { prop: 'hasIcon', is: true }, remembered: true },
        extra: { source: 'literal', type: 'string', default: '', node: { key: 'extraText', field: 'text' } },
        // antd's inline indent: a level 2 or 3 item sits in a sub menu (its SubMenu sets it), indented one step further each (24 at the middle Size).
        level: { source: 'literal', type: 'enum', options: ['1', '2', '3'], default: '1' },
        // The Menu's mode (written by what holds it): only an inline item indents; in a horizontal row an item is underlined, not filled, while selected.
        mode: { source: 'literal', type: 'enum', options: ['inline', 'vertical', 'horizontal'], default: 'inline'  },
        isHorizontal: { source: 'literal', type: 'boolean', default: false, derived: { when: { prop: 'mode', is: 'horizontal' } } },
        isLevel2: { source: 'literal', type: 'boolean', default: false, derived: { when: { all: [{ prop: 'level', is: '2' }, { prop: 'mode', is: 'inline' }] } } },
        isLevel3: { source: 'literal', type: 'boolean', default: false, derived: { when: { all: [{ prop: 'level', is: '3' }, { prop: 'mode', is: 'inline' }] } } },
        // antd's inlineCollapsed, written by what holds it: the label goes, the icon stands centred, a sub menu floats beside.
        collapsed: { source: 'literal', type: 'boolean', default: false },
        // Where the collapsed item's tooltip opens (antd: to the right of the menu).
        tooltipPlacement: { source: 'literal', type: 'enum', options: ['right', 'left', 'auto'], default: 'right', visibleIf: { prop: 'collapsed', is: true } },
        // antd's selectable (the Menu's, true; a Dropdown's menu, false): a picked item stays selected only while it holds.
        selectable: { source: 'literal', type: 'boolean', default: true },
        unselectable: { source: 'literal', type: 'boolean', default: false, derived: { when: { prop: 'selectable', is: false } } },
        selected: { source: 'literal', type: 'boolean', default: false },
        danger: { source: 'literal', type: 'boolean', default: false },
        // Written by a Dropdown (antd Dropdown's items are not its Menu's: a smaller corner and a lighter hover).
        inDropdown: { source: 'literal', type: 'boolean', default: false },
        disabled: { source: 'literal', type: 'boolean', default: false },
    },
    tokens: {
        fromSize: ['paddingX', 'indent', 'indent2', 'indent3', 'paddingY', 'gap', 'iconSize', 'radius', 'radiusDropdown', 'radiusNone', 'labelTypography', 'underlineWidth', 'underlineWidthOn', 'collapsedPadding', 'tipPaddingX', 'tipPaddingY', 'tipRadius', 'tipTypography', 'tip-shadow', 'tip-bg', 'tip-fg'],
        fromMenuTheme: ['underline', 'underline-selected', 'bg', 'bg-hover', 'bg-hover-dropdown', 'bg-selected', 'fg', 'fg-extra', 'fg-selected', 'fg-danger', 'bg-danger-selected', 'fg-disabled'],
    },
    tokenKinds: {
        radiusNone: 'length', collapsedPadding: 'length', tipPaddingX: 'length', tipPaddingY: 'length', tipRadius: 'length', tipTypography: 'typography', 'tip-bg': 'color', 'tip-shadow': 'dropShadow', 'tip-fg': 'color', underlineWidth: 'length', underlineWidthOn: 'length', underline: 'color', 'underline-selected': 'color',
        paddingX: 'length', indent: 'length', indent2: 'length', indent3: 'length', paddingY: 'length', gap: 'length', iconSize: 'length', radius: 'length', radiusDropdown: 'length', labelTypography: 'typography',
        bg: 'color', 'bg-hover': 'color', 'bg-hover-dropdown': 'color', 'bg-selected': 'color', fg: 'color', 'fg-extra': 'color', 'fg-selected': 'color', 'fg-danger': 'color', 'bg-danger-selected': 'color', 'fg-disabled': 'color',
    },
    tokenRoles: {
        paddingX: spaceLadder([8, 12, 16, 16, 24]),
        // The start padding: the end padding at level 1, then one indent further per level.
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
        bg: 'transparent',
        'bg-hover': { light: 'fill-secondary', dark: 'brand', default: 'fill-secondary' },
        'bg-selected': { light: 'brand-bg', dark: 'brand', default: 'brand-bg' },
        fg: { light: 'fg', dark: 'solid-text', default: 'fg' },
        'fg-extra': { light: 'fg-tertiary', dark: 'solid-text', default: 'fg-tertiary' },
        'fg-selected': { light: 'brand', dark: 'solid-text', default: 'brand' },
        'fg-danger': { light: 'preset-danger-text', dark: 'preset-danger-solid', default: 'preset-danger-text' },
        'bg-danger-selected': { light: 'preset-danger-subtle', dark: 'preset-danger-solid', default: 'preset-danger-subtle' },
        'fg-disabled': 'fg-disabled',
        radiusNone: 'radius-none',
        // antd's horizontal item: a 2 px line along its bottom, the brand colour while selected.
        // antd's collapsed item: the icon centred in an 80 wide menu (at the middle Size).
        collapsedPadding: spaceLadder([12, 16, 24, 24, 28]),
        // The Tooltip's bubble: the same roles.
        tipPaddingX: spaceLadder([4, 6, 8, 10, 12]),
        tipPaddingY: spaceLadder([2, 4, 6, 8, 10]),
        tipRadius: roleLadder(['radius-xs', 'radius-sm', 'radius', 'radius-lg', 'radius-xl']),
        tipTypography: roleLadder(['text-xs', 'text-sm', 'text-base', 'text-base', 'text-lg']),
        'tip-bg': 'bg-spotlight', 'tip-shadow': 'shadow-popover',
        'tip-fg': 'solid-text',
        underlineWidth: 'border-width-none',
        underlineWidthOn: 'tab-indicator-height',
        underline: 'transparent',
        'underline-selected': { light: 'preset-primary-solid', dark: 'solid-text', default: 'preset-primary-solid' },
    },
    // Selected takes the brand text and fill; danger turns the text red (and a selected danger item its fill); disabled is declared last, so it wins.
    persistentStates: {
        level2: { prop: 'isLevel2', tokens: { indent: 'indent2' }, marker: true },
        level3: { prop: 'isLevel3', tokens: { indent: 'indent3' }, marker: true },
        // The attribute a click reads to stand down (`toggle.unless`): no tokens.
        unselectable: { prop: 'unselectable', tokens: {}, marker: true },
        collapsed: { prop: 'collapsed', tokens: { paddingX: 'collapsedPadding', indent: 'collapsedPadding' }, marker: true },
        selected: { prop: 'selected', tokens: { bg: 'bg-selected', fg: 'fg-selected', underline: 'underline-selected' } },
        dropdown: { prop: 'inDropdown', tokens: { radius: 'radiusDropdown', 'bg-hover': 'bg-hover-dropdown' }, marker: true },
        // After Selected: a horizontal item is underlined, never filled, selected or not (antd).
        horizontal: { prop: 'isHorizontal', tokens: { bg: 'bg', 'bg-hover': 'bg', radius: 'radiusNone', underlineWidth: 'underlineWidthOn' } },
        danger: { prop: 'danger', tokens: { fg: 'fg-danger', 'bg-selected': 'bg-danger-selected', 'fg-selected': 'fg-danger' }, marker: true },
        disabled: { prop: 'disabled', tokens: { fg: 'fg-disabled', 'fg-extra': 'fg-disabled' } },
    },
    previewStates: { hover: { bg: 'bg-hover' } },
    statePseudo: { dropdown: '[data-in-dropdown]', unselectable: '[data-unselectable]', collapsed: '[data-collapsed]', horizontal: '[data-is-horizontal]', level2: '[data-is-level2]', level3: '[data-is-level3]', selected: '[data-selected]', danger: '[data-danger]', disabled: ':disabled', hover: ':hover' },
    // One item is selected in the whole Menu (antd), sub menus included: the rivals are the items of the same main component inside the Menu.
    toggle: { prop: 'selected', once: true, exclusive: true, within: ['antd-menu', 'antd-dropdown-menu'], unless: 'unselectable', aria: 'selected' },
    cursor: [{ value: 'pointer' }],
    motion: { transitions: [{ key: 'root', props: ['background-color'], duration: 'var(--motion-duration-base)', timing: 'var(--motion-easing-out)' }] },
    parts: [],
    playOnly: [
        { id: 'hover', reason: 'pointer state; the canvas shows the rest state and the Preview panel shows hover' },
    ],
    display: {
        root: { fill: 'bg', stroke: 'underline', strokeWidth: 'underlineWidth', paddingX: 'paddingX', paddingStart: 'indent', paddingY: 'paddingY', gap: 'gap', radius: 'radius' },
        label: { fill: 'fg', typography: 'labelTypography' },
        extraText: { fill: 'fg-extra', typography: 'labelTypography' },
        tipBox: { fill: 'tip-bg', dropShadow: 'tip-shadow', radius: 'tipRadius', paddingX: 'tipPaddingX', paddingY: 'tipPaddingY' },
        tip: { fill: 'tip-fg', typography: 'tipTypography' },
        leading: { size: 'iconSize' },
    },
    slots: [{ id: 'tipContent', name: 'Tooltip', description: 'The label shown while a collapsed item is hovered', holds: 'content', min: 0, layout: 'horizontal', box: 'tipBox' }],
    popups: [{ slot: 'tipContent', state: 'tipOpen', openOn: 'hover', placement: 'tooltipPlacement', layer: 'tooltip' }],
    events: [],
};
