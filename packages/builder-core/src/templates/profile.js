import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder, spaceLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Profile (WDS Profile, structure from Modula): the user menu of a page header. A trigger row (an optional Avatar, the greeting over the role, a chevron) that opens a
// menu of Menu Item instances (language, settings, logout), the Dropdown Menu's generic popup: the trigger press flips `open`, the menu sits under the trigger, and closes on an
// outside click, Escape or a pick; the chevron turns while it is open. As Modula says, hover and open keep a plain background (the cursor only). The list starts hidden on the
// canvas. Size is the five Midas steps. The greeting and the role are text props (Modula builds "Hi, <first name>" from the user): not built.

/** @type {TemplateSchema} */
export const PROFILE = {
    id: 'antd-profile',
    name: 'Profile',
    primarySlot: 'greeting',
    sampleProps: { greeting: 'Hi, Ayu', role: 'Admin' },
    element: { tag: 'div', attrs: {}, blockClickProps: [] },
    anatomy: [
        { id: 'trigger', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center' },
        // The avatar's own box, before the name: it exists while Show avatar is on (a slot layer would come after the text).
        { id: 'avatarBox', kind: 'frame', parent: 'trigger', layout: 'horizontal', primaryAlign: 'center', counterAlign: 'center', managed: true, shownWhen: { prop: 'showAvatar', is: true } },
        // The greeting over the role.
        { id: 'textBox', kind: 'frame', parent: 'trigger', layout: 'vertical', primaryAlign: 'start', counterAlign: 'start' },
        { id: 'greeting', name: 'Greeting', kind: 'text', parent: 'textBox', typography: 'greeting', defaultText: 'Hi, Ayu' },
        { id: 'role', name: 'Role', kind: 'text', parent: 'textBox', typography: 'role', defaultText: 'Admin' },
        { id: 'chevron', kind: 'icon', parent: 'trigger', managed: true, alwaysVisible: true },
        // The menu starts hidden on the canvas (the eye shows it); Play and the export draw it as the trigger's popup.
        { id: 'menuBox', kind: 'frame', layout: 'vertical', primaryAlign: 'start', counterAlign: 'start', fill: true, startHidden: true },
    ],
    icons: [
        { slot: 'chevron', component: 'chevronIcon', label: 'Chevron icon', role: 'chevronDown', tokens: { colour: 'fgSecondary', disabledColour: 'fgSecondary', size: 'iconSize' } },
    ],
    rootLayout: 'vertical',
    rootAlign: 'start',
    rootPrimaryAlign: 'start',
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        greeting: { source: 'literal', type: 'string', default: 'Hi, Ayu', node: { key: 'greeting', field: 'text' } },
        role: { source: 'literal', type: 'string', default: 'Admin', node: { key: 'role', field: 'text' } },
        showAvatar: { source: 'literal', type: 'boolean', default: false },
        chevronIcon: { source: 'literal', type: 'iconComponent', default: null },
    },
    slots: [
        // The avatar before the name: an Avatar instance while Show avatar is on.
        { id: 'avatar', name: 'Avatar', description: 'The avatar before the name', holds: 'instance', accepts: ['antd-avatar'], onlyAccepts: true, min: 0, max: 1, showEmpty: true, layout: 'horizontal', parent: 'avatarBox', seed: [{ template: 'antd-avatar', follow: { size: 'size' } }] },
        // The items: Menu Item instances only. A new menu starts with three; the Plus row adds one.
        { id: 'items', name: 'Item', description: 'The items of the menu', holds: 'instance', accepts: ['antd-menu-item'], onlyAccepts: true, min: 1, start: 3, showEmpty: true, layout: 'vertical', box: 'menuBox', seed: [{ template: 'antd-menu-item', props: { label: 'Menu item' }, follow: { size: 'size' } }] },
    ],
    tokens: {
        fromSize: ['popupGap', 'fg', 'fgSecondary', 'greetingTypography', 'roleTypography', 'iconSize', 'paddingX', 'paddingY', 'gap', 'menuPadding', 'radius', 'borderWidth', 'bg', 'border', 'shadow'],
    },
    tokenKinds: {
        popupGap: 'length', fg: 'color', fgSecondary: 'color', greetingTypography: 'typography', roleTypography: 'typography', iconSize: 'length', paddingX: 'length', paddingY: 'length', gap: 'length',
        menuPadding: 'length', radius: 'length', borderWidth: 'length', bg: 'color', border: 'color', shadow: 'effect',
    },
    tokenRoles: {
        fg: 'fg',
        fgSecondary: 'fg-secondary',
        greetingTypography: roleLadder(['text-xs-strong', 'text-sm-strong', 'text-base-strong', 'text-lg-strong', 'text-xl-strong']),
        roleTypography: roleLadder(['text-xs', 'text-xs', 'text-sm', 'text-base', 'text-base']),
        iconSize: roleLadder(['icon-xs', 'icon-sm', 'icon-md', 'icon-lg', 'icon-xl']),
        paddingX: spaceLadder([4, 8, 12, 16, 20]),
        paddingY: spaceLadder([2, 4, 4, 8, 8]),
        popupGap: 'gap-xs',
        gap: roleLadder(['gap-xs', 'gap-sm', 'gap', 'gap-lg', 'gap-xl']),
        menuPadding: spaceLadder([2, 4, 4, 4, 6]),
        radius: roleLadder(['radius-xs', 'radius-sm', 'radius', 'radius-lg', 'radius-xl']),
        borderWidth: 'border-width',
        bg: 'bg',
        border: 'border-secondary',
        shadow: 'shadow-float',
    },
    persistentStates: {},
    previewStates: {},
    statePseudo: { open: '[data-open]' },
    parts: [],
    playOnly: [],
    display: {
        root: { gap: 'popupGap' },
        trigger: { paddingX: 'paddingX', paddingY: 'paddingY', gap: 'gap' },
        greeting: { fill: 'fg', typography: 'greetingTypography' },
        role: { fill: 'fgSecondary', typography: 'roleTypography' },
        chevron: { size: 'iconSize' },
        menuBox: { fill: 'bg', stroke: 'border', strokeWidth: 'borderWidth', radius: 'radius', shadow: 'shadow', paddingX: 'menuPadding', paddingY: 'menuPadding' },
    },
    // The trigger's press flips the local `open` state; the menu box is the popup it shows, and the chevron turns while it is open.
    press: [{ slot: 'trigger', toggleState: 'open' }],
    popups: [{ slot: 'items', state: 'open', closeOnPick: true, turn: ['chevron'], gap: 'popupGap' }],
    events: [],
};
