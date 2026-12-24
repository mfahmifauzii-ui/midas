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
        { id: 'label', kind: 'text', fill: true, typography: 'label' },
        { id: 'extraText', name: 'Extra', kind: 'text', optional: true, managed: true, typography: 'label', shownWhen: { prop: 'extra', empty: false } },
    ],
    icons: [
        { show: 'hasIcon', slot: 'leading', component: 'icon', label: 'Icon', tokens: { colour: 'fg', disabledColour: 'fg-disabled', size: 'iconSize' } },
    ],
    rootLayout: 'horizontal',
    rootAlign: 'center',
    rootPrimaryAlign: 'start',
    props: {
        // antd's `theme`: named apart from the export's own `theme` (the Light or Dark mode, written as data-theme).
        menuTheme: { source: 'variable', collection: 'Theme', modes: ['light', 'dark'], defaultMode: 'light' },
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        label: { source: 'literal', type: 'string', default: 'Menu item', node: { key: 'label', field: 'text' } },
        hasIcon: { source: 'literal', type: 'boolean', default: false },
        icon: { source: 'literal', type: 'iconComponent', default: null, visibleIf: { prop: 'hasIcon', is: true }, remembered: true },
        extra: { source: 'literal', type: 'string', default: '', node: { key: 'extraText', field: 'text' } },
        selected: { source: 'literal', type: 'boolean', default: false },
        danger: { source: 'literal', type: 'boolean', default: false },
        disabled: { source: 'literal', type: 'boolean', default: false },
    },
    tokens: {
        fromSize: ['paddingX', 'paddingY', 'gap', 'iconSize', 'radius', 'labelTypography'],
        fromMenuTheme: ['bg', 'bg-hover', 'bg-selected', 'fg', 'fg-extra', 'fg-selected', 'fg-danger', 'bg-danger-selected', 'fg-disabled'],
    },
    tokenKinds: {
        paddingX: 'length', paddingY: 'length', gap: 'length', iconSize: 'length', radius: 'length', labelTypography: 'typography',
        bg: 'color', 'bg-hover': 'color', 'bg-selected': 'color', fg: 'color', 'fg-extra': 'color', 'fg-selected': 'color', 'fg-danger': 'color', 'bg-danger-selected': 'color', 'fg-disabled': 'color',
    },
    tokenRoles: {
        paddingX: spaceLadder([8, 12, 16, 16, 24]),
        paddingY: spaceLadder([4, 8, 8, 12, 12]),
        gap: roleLadder(['gap-xs', 'gap-sm', 'gap', 'gap-lg', 'gap-xl']),
        iconSize: roleLadder(['icon-xs', 'icon-sm', 'icon-md', 'icon-lg', 'icon-xl']),
        radius: roleLadder(['radius-xs', 'radius-sm', 'radius', 'radius-lg', 'radius-xl']),
        labelTypography: roleLadder(['text-xs', 'text-sm', 'text-base', 'text-base', 'text-lg']),
        bg: 'transparent',
        'bg-hover': { light: 'bg-subtle', dark: 'brand', default: 'bg-subtle' },
        'bg-selected': { light: 'preset-primary-subtle', dark: 'brand', default: 'preset-primary-subtle' },
        fg: { light: 'fg', dark: 'solid-text', default: 'fg' },
        'fg-extra': { light: 'fg-secondary', dark: 'solid-text', default: 'fg-secondary' },
        'fg-selected': { light: 'preset-primary-text', dark: 'solid-text', default: 'preset-primary-text' },
        'fg-danger': { light: 'preset-danger-text', dark: 'preset-danger-solid', default: 'preset-danger-text' },
        'bg-danger-selected': { light: 'preset-danger-subtle', dark: 'preset-danger-solid', default: 'preset-danger-subtle' },
        'fg-disabled': 'fg-disabled',
    },
    // Selected takes the brand text and fill; danger turns the text red (and a selected danger item its fill); disabled is declared last, so it wins.
    persistentStates: {
        selected: { prop: 'selected', tokens: { bg: 'bg-selected', fg: 'fg-selected' } },
        danger: { prop: 'danger', tokens: { fg: 'fg-danger', 'bg-selected': 'bg-danger-selected', 'fg-selected': 'fg-danger' }, marker: true },
        disabled: { prop: 'disabled', tokens: { fg: 'fg-disabled', 'fg-extra': 'fg-disabled' } },
    },
    previewStates: { hover: { bg: 'bg-hover' } },
    statePseudo: { selected: '[data-selected]', danger: '[data-danger]', disabled: ':disabled', hover: ':hover' },
    toggle: { prop: 'selected', once: true, exclusive: true, aria: 'selected' },
    cursor: [{ value: 'pointer' }],
    motion: { transitions: [{ key: 'root', props: ['background-color'], duration: 'var(--motion-duration-base)', timing: 'var(--motion-easing-out)' }] },
    parts: [],
    playOnly: [
        { id: 'hover', reason: 'pointer state; the canvas shows the rest state and the Preview panel shows hover' },
    ],
    display: {
        root: { fill: 'bg', paddingX: 'paddingX', paddingY: 'paddingY', gap: 'gap', radius: 'radius' },
        label: { fill: 'fg', typography: 'labelTypography' },
        extraText: { fill: 'fg-extra', typography: 'labelTypography' },
        leading: { size: 'iconSize' },
    },
    events: [],
};
