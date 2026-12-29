import { DROPDOWN_PLACEMENTS } from './dropdown-menu.js';
import { PANEL_KINDS, PANEL_ROLES, PANEL_TOKENS, panelDisplay } from './popup-panel.js';
import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder, spaceLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Breadcrumb Item (antd Breadcrumb item): one text in a Breadcrumb's row. Its colour is per item: Default (secondary text), Hover (the text colour, a preview
// state), Active (the current item, the text colour) and Disabled (the disabled text). Plain text, not a link: the item's label is the text the Breadcrumb's
// Slots row edits. Size is the one variable dimension: it sets the text style, as the Breadcrumb's row does. Ant Design structure only.

/** @type {TemplateSchema} */
export const BREADCRUMB_ITEM = {
    id: 'antd-breadcrumb-item',
    name: 'Breadcrumb Item',
    primarySlot: 'label',
    sampleProps: { label: 'Item' },
    // An item is an anchor to its href, and the current one (active) has none, as antd's last item is a plain span.
    element: { tag: 'a', attrs: {}, hrefProp: 'href', hrefUnless: 'active', disabledState: 'disabled', blockClickProps: [] },
    anatomy: [
        { id: 'label', kind: 'text', optional: true, managed: true, typography: 'text', shownWhen: { prop: 'label', empty: false } },
        // antd's per item `menu`: a chevron after the label and a menu shown on hover.
        { id: 'chevron', kind: 'glyph', glyph: 'chevronDown', optional: true, managed: true, shownWhen: { prop: 'hasMenu', is: true } },
        { id: 'menuBox', kind: 'frame', layout: 'vertical', primaryAlign: 'start', counterAlign: 'start', managed: true, startHidden: true, shownWhen: { prop: 'hasMenu', is: true } },
    ],
    icons: [],
    rootLayout: 'horizontal',
    rootAlign: 'center',
    rootPrimaryAlign: 'start',
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        label: { source: 'literal', type: 'string', default: 'Item', node: { key: 'label', field: 'text' } },
        href: { source: 'literal', type: 'string', default: '' },
        active: { source: 'literal', type: 'boolean', default: false },
        disabled: { source: 'literal', type: 'boolean', default: false },
        hasMenu: { source: 'literal', type: 'boolean', default: false },
        menuPlacement: { source: 'literal', type: 'enum', options: DROPDOWN_PLACEMENTS, default: 'bottom-left', visibleIf: { prop: 'hasMenu', is: true } },
    },
    slots: [
        {
            id: 'menu', name: 'Menu item', description: 'The items of the menu shown over this crumb', holds: 'instance', accepts: ['antd-menu-item'], onlyAccepts: true, min: 0, start: 2, showEmpty: true,
            layout: 'vertical', fillCounter: true, box: 'menuBox', shownWhen: { prop: 'hasMenu', is: true }, seed: [{ template: 'antd-menu-item', props: { label: 'Menu item', mode: 'vertical' }, follow: { size: 'size' } }],
        },
    ],
    tokens: {
        fromSize: ['textTypography', 'fg', 'fg-hover', 'fg-active', 'fg-disabled', 'bg', 'bg-hover', 'paddingX', 'radius', 'chevronSize', 'menuGap', 'menuPadding', ...PANEL_TOKENS],
    },
    tokenKinds: { textTypography: 'typography', fg: 'color', 'fg-hover': 'color', 'fg-active': 'color', 'fg-disabled': 'color', bg: 'color', 'bg-hover': 'color', paddingX: 'length', radius: 'length', chevronSize: 'length', menuGap: 'length', menuPadding: 'length', ...PANEL_KINDS },
    tokenRoles: {
        textTypography: roleLadder(['text-xs', 'text-sm', 'text-base', 'text-base', 'text-lg']),
        fg: 'fg-tertiary',
        'fg-hover': 'fg',
        'fg-active': 'fg',
        'fg-disabled': 'fg-disabled',
        // antd's item hover is a background behind the text, with 4px at each side and a small radius; at rest the item has none.
        bg: 'transparent',
        'bg-hover': 'fill-secondary',
        paddingX: spaceLadder([4, 4, 4, 4, 4]),
        radius: 'radius-sm',
        chevronSize: roleLadder(['icon-xs', 'icon-xs', 'icon-sm', 'icon-md', 'icon-lg']),
        menuGap: 'gap-xs',
        menuPadding: spaceLadder([4, 4, 4, 4, 6]),
        ...PANEL_ROLES,
    },
    // The current item (active) and a disabled one take the text colour of their state; disabled is declared last, so it wins over active.
    persistentStates: {
        hasMenu: { prop: 'hasMenu', tokens: {}, marker: true },
        active: { prop: 'active', tokens: { fg: 'fg-active' } },
        disabled: { prop: 'disabled', tokens: { fg: 'fg-disabled' } },
    },
    previewStates: {
        hover: { fg: 'fg-hover', bg: 'bg-hover' },
    },
    statePseudo: { hasMenu: '[data-has-menu]', active: '[data-active]', disabled: ':disabled', hover: ':hover' },
    // An inactive item is a link to its place, so it takes the pointer on hover; the active one is the current place and keeps the arrow.
    cursor: [{ unless: 'active', value: 'pointer' }],
    parts: [],
    playOnly: [
        { id: 'hover', reason: 'pointer state; the canvas shows the rest state and the Preview panel shows hover' },
    ],
    display: {
        root: { fill: 'bg', paddingX: 'paddingX', radius: 'radius', gap: 'menuGap' },
        menuBox: panelDisplay('menuPadding'),
        chevron: { fill: 'fg', size: 'chevronSize' },
        label: { fill: 'fg', typography: 'textTypography' },
    },
    popups: [{ slot: 'menu', state: 'menuOpen', openOn: 'hover', closeOnPick: true, placement: 'menuPlacement', layer: 'dropdown' }],
    events: [],
};
