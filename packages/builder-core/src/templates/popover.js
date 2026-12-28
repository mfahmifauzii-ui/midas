import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder, spaceLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Popover (Modula WDS popover; antd Popover structure): a trigger (a Button) and a floating panel with a title, a description, a content slot and an actions row.
// The panel is the Dropdown Menu's generic popup: a press on the trigger flips `open`, the panel sits under the trigger (above it when there is no room), and an outside
// click or Escape closes it. The canvas draws the panel always. Size sets the panel's padding, gap, radius and typography. Placement is a prop: a side, a corner (the
// panel's edge lines up with the trigger's) or `auto` (below, above when there is no room): the stylesheet places it, popup.js measures `auto`.

/** @type {TemplateSchema} */
export const POPOVER = {
    id: 'antd-popover',
    name: 'Popover',
    element: { tag: 'div', attrs: {}, blockClickProps: [] },
    anatomy: [
        { id: 'trigger', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center' },
        { id: 'panelBox', kind: 'frame', layout: 'vertical', primaryAlign: 'start', counterAlign: 'start', fill: true, startHidden: true },
        { id: 'title', name: 'Title', kind: 'text', parent: 'panelBox', optional: true, managed: true, typography: 'title', shownWhen: { prop: 'title', empty: false } },
        { id: 'description', name: 'Description', kind: 'text', parent: 'panelBox', optional: true, managed: true, typography: 'body', shownWhen: { prop: 'description', empty: false } },
        { id: 'actions', kind: 'frame', parent: 'panelBox', layout: 'horizontal', primaryAlign: 'end', counterAlign: 'center', fill: true },
    ],
    icons: [],
    rootLayout: 'vertical',
    rootAlign: 'start',
    rootPrimaryAlign: 'start',
    sampleProps: { title: 'Popover title', description: 'Supporting text for this popover.' },
    primarySlot: 'title',
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        placement: { source: 'literal', type: 'enum', options: ['top', 'top-left', 'top-right', 'bottom', 'bottom-left', 'bottom-right', 'left', 'right', 'auto'], default: 'bottom' },
        // antd's arrow (on by default) and pointAtCenter, and its trigger (hover by default, as antd's).
        arrow: { source: 'literal', type: 'boolean', default: true },
        pointAtCenter: { source: 'literal', type: 'boolean', default: false, visibleIf: { prop: 'arrow', is: true }, remembered: true },
        trigger: { source: 'literal', type: 'enum', options: ['hover', 'focus', 'click', 'contextMenu'], default: 'hover' },
        // antd's mouseEnterDelay and mouseLeaveDelay, in seconds (Play and the export, while the pointer is what opens it).
        mouseEnterDelay: { source: 'literal', type: 'number', decimal: true, default: 0.1 },
        mouseLeaveDelay: { source: 'literal', type: 'number', decimal: true, default: 0.1 },
        title: { source: 'literal', type: 'string', default: 'Popover title', node: { key: 'title', field: 'text' } },
        description: { source: 'literal', type: 'string', default: 'Supporting text for this popover.', node: { key: 'description', field: 'text' } },
    },
    slots: [
        // The trigger: one Button, there from the start.
        { id: 'triggerContent', name: 'Trigger', description: 'The Button that opens the popover', holds: 'instance', accepts: ['button', 'icon-button'], onlyAccepts: true, min: 1, max: 1, showEmpty: true, layout: 'horizontal', parent: 'trigger', seed: [{ template: 'button', props: { label: 'Open popover' }, follow: { size: 'size' } }], seedOnCreate: true },
        // The panel itself: its title and description are layers of it, and anything else is placed from the Design tab.
        { id: 'body', name: 'Content', description: 'Extra content of the panel: anything', holds: 'content', min: 0, showEmpty: true, fill: true, layout: 'vertical', box: 'panelBox' },
        // The actions: Buttons that share the row, starting with one.
        { id: 'actionButtons', name: 'Actions', description: 'Buttons at the end of the panel', holds: 'instance', min: 0, max: 3, accepts: ['button'], onlyAccepts: true, showEmpty: true, layout: 'horizontal', box: 'actions', seed: [{ template: 'button', props: { label: 'OK' }, follow: { size: 'size' } }] },
    ],
    tokens: {
        fromSize: ['bg', 'fg', 'fgSecondary', 'shadow', 'padding', 'gap', 'gapTrigger', 'radius', 'arrowSize', 'titleTypography', 'bodyTypography'],
    },
    tokenKinds: {
        bg: 'color', fg: 'color', fgSecondary: 'color', shadow: 'dropShadow',
        padding: 'length', gap: 'length', gapTrigger: 'length', radius: 'length', arrowSize: 'length',
        titleTypography: 'typography', bodyTypography: 'typography',
    },
    // antd v6's popover at md: padding 12, 8 under the title, borderRadiusLG on colorBgElevated, no border, and dropShadowPopover (a filter: the arrow is shaded too).
    tokenRoles: {
        bg: 'bg-elevated',
        fg: 'fg',
        fgSecondary: 'fg-secondary',
        shadow: 'shadow-popover',
        padding: spaceLadder([8, 10, 12, 14, 16]),
        gap: spaceLadder([4, 6, 8, 10, 12]),
        gapTrigger: roleLadder(['gap-xs', 'gap-xs', 'gap-xs', 'gap-sm', 'gap-sm']),
        radius: roleLadder(['radius-sm', 'radius', 'radius-lg', 'radius-lg', 'radius-xl']),
        // The arrow: Popconfirm's.
        arrowSize: spaceLadder([8, 8, 8, 12, 12]),
        titleTypography: roleLadder(['text-sm-strong', 'text-base-strong', 'text-base-strong', 'text-lg-strong', 'text-xl-strong']),
        bodyTypography: roleLadder(['text-xs', 'text-sm', 'text-sm', 'text-base', 'text-lg']),
    },
    persistentStates: {},
    previewStates: {},
    statePseudo: { open: '[data-open]' },
    parts: [],
    playOnly: [],
    display: {
        root: { gap: 'gapTrigger' },
        panelBox: { fill: 'bg', radius: 'radius', dropShadow: 'shadow', paddingX: 'padding', paddingY: 'padding', gap: 'gap' },
        actions: { gap: 'gap' },
        title: { fill: 'fg', typography: 'titleTypography' },
        description: { fill: 'fgSecondary', typography: 'bodyTypography' },
    },
    // The trigger's press flips the local `open` state; the panel box is the popup it shows. Its layer is `z-popover`.
    press: [{ slot: 'trigger', toggleState: 'open' }],
    popups: [{ slot: 'body', state: 'open', placement: 'placement', layer: 'popover', arrow: 'arrowSize', arrowIf: 'arrow', centerIf: 'pointAtCenter', controlled: true, triggerBy: 'trigger', delays: { enter: 'mouseEnterDelay', leave: 'mouseLeaveDelay' } }],
    events: [],
};
