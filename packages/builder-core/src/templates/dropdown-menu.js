import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder, spaceLadder } from './size-modes.js';
import { MENU_PARTS } from './submenu.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Dropdown Menu (antd Dropdown with a menu): a trigger (a Button or an Icon Button) and a menu of Menu Items, SubMenus, Groups and Dividers (a danger item is a Menu
// Item's own `danger`). The menu starts hidden on the canvas (its eye shows it); in Play and the export it opens on hover, a click or a right click (`trigger`, antd's
// hover by default), sits at its `placement` (antd's six, bottom-left by default; `auto` flips above when there is no room), with an `arrow` if asked, and closes on an
// outside click, Escape or a pick. A SubMenu in it floats beside its title. `selectable` is antd's menu.selectable (off: a picked item does not stay selected).
// Size sets the menu's padding, radius and the gap to the trigger; the trigger and the items follow it.

/** antd Dropdown's placements (bottomLeft by default); `auto` is below, above when there is no room. */
export const DROPDOWN_PLACEMENTS = ['bottom-left', 'bottom', 'bottom-right', 'top-left', 'top', 'top-right', 'auto'];

/** @type {TemplateSchema} */
export const DROPDOWN_MENU = {
    id: 'antd-dropdown-menu',
    name: 'Dropdown Menu',
    element: { tag: 'div', attrs: {}, blockClickProps: [] },
    anatomy: [
        { id: 'trigger', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center' },
        { id: 'menuBox', kind: 'frame', layout: 'vertical', primaryAlign: 'start', counterAlign: 'start', fill: true, startHidden: true },
    ],
    icons: [],
    rootLayout: 'vertical',
    rootAlign: 'start',
    rootPrimaryAlign: 'start',
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        trigger: { source: 'literal', type: 'enum', options: ['hover', 'click', 'contextMenu'], default: 'hover' },
        placement: { source: 'literal', type: 'enum', options: DROPDOWN_PLACEMENTS, default: 'bottom-left' },
        arrow: { source: 'literal', type: 'boolean', default: false },
        selectable: { source: 'literal', type: 'boolean', default: false },
        disabled: { source: 'literal', type: 'boolean', default: false },
    },
    slots: [
        // The trigger: one Button or Icon Button, there from the start.
        {
            id: 'triggerContent', name: 'Trigger', description: 'The Button that opens the menu', holds: 'instance', accepts: ['button', 'icon-button'], onlyAccepts: true, min: 1, max: 1, showEmpty: true,
            layout: 'horizontal', parent: 'trigger', seed: [{ template: 'button', follow: { size: 'size' } }], seedOnCreate: true,
            // A disabled dropdown's Button is disabled too.
            propagate: { disabled: 'disabled' },
        },
        // The items: Menu Items, SubMenus, Groups and Dividers. A new menu starts with three items; the Plus row adds one.
        {
            id: 'items', name: 'Item', description: 'The items of the menu', holds: 'instance', accepts: MENU_PARTS, onlyAccepts: true, min: 1, start: 3, showEmpty: true,
            layout: 'vertical', fillCounter: true, box: 'menuBox', seed: [{ template: 'antd-menu-item', props: { label: 'Menu item', mode: 'vertical' }, follow: { size: 'size' } }],
            // Everything in it takes the Size and Selectable; it is a vertical menu whatever opens it, so a SubMenu floats beside its title.
            propagate: {
                size: { prop: 'size', map: Object.fromEntries(SIZE_MODES.map(m => [m, m])) },
                selectable: { prop: 'selectable', map: { true: true, false: false } },
                mode: { from: 'trigger', prop: 'mode', map: { hover: 'vertical', click: 'vertical', contextMenu: 'vertical' } },
            },
        },
    ],
    tokens: {
        fromSize: ['popupGap', 'padding', 'radius', 'borderWidth', 'bg', 'border', 'shadow', 'arrowSize'],
    },
    tokenKinds: { arrowSize: 'length', popupGap: 'length', padding: 'length', radius: 'length', borderWidth: 'length', bg: 'color', border: 'color', shadow: 'effect' },
    tokenRoles: {
        popupGap: 'gap-xs',
        padding: spaceLadder([2, 4, 4, 4, 6]),
        radius: roleLadder(['radius-xs', 'radius-sm', 'radius', 'radius-lg', 'radius-xl']),
        borderWidth: 'border-width',
        bg: 'bg',
        border: 'border-secondary',
        shadow: 'shadow-float',
        // Popconfirm's arrow.
        arrowSize: spaceLadder([8, 8, 8, 12, 12]),
    },
    persistentStates: {},
    previewStates: {},
    statePseudo: { open: '[data-open]' },
    parts: [],
    playOnly: [],
    display: {
        root: { gap: 'popupGap' },
        menuBox: { fill: 'bg', stroke: 'border', strokeWidth: 'borderWidth', radius: 'radius', shadow: 'shadow', paddingX: 'padding', paddingY: 'padding' },
    },
    // The trigger opens the menu as `trigger` says (a click is the press); the menu box is the popup, placed at `placement`.
    press: [{ slot: 'trigger', toggleState: 'open', disabledBy: 'disabled' }],
    popups: [{ slot: 'items', state: 'open', closeOnPick: true, placement: 'placement', layer: 'dropdown', arrow: 'arrowSize', arrowIf: 'arrow', triggerBy: 'trigger' }],
    events: [],
};
