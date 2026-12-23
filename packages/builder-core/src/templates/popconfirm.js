import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder, spaceLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Popconfirm (antd Popconfirm): a trigger (a Button) and a small floating panel that asks before an action: a warning icon, a title, a description and a Cancel and OK
// Button. The panel is the Popover's popup. Cancel and OK are real Button instances: `compose` says which of the Popconfirm's props write their label and Variant/Color,
// on the canvas (the studio's sync) and in the export (which imports the Button component).

/** The OK button per `okType` (antd ButtonType): the Button's Variant and Color modes. */
export const OK_TYPES = {
    primary: { variant: 'solid', color: 'primary' },
    default: { variant: 'outlined', color: 'default' },
    dashed: { variant: 'dashed', color: 'default' },
    link: { variant: 'link', color: 'primary' },
    text: { variant: 'text', color: 'default' },
};

/** antd's twelve placements; `auto` is below, above when there is no room. */
export const POPCONFIRM_PLACEMENTS = ['top', 'top-left', 'top-right', 'bottom', 'bottom-left', 'bottom-right', 'left', 'left-top', 'left-bottom', 'right', 'right-top', 'right-bottom', 'auto'];

const buttonSeed = (label, variant, color) => [{ template: 'button', props: { label }, modes: { variant, color }, follow: { size: 'size' } }];

/** @type {TemplateSchema} */
export const POPCONFIRM = {
    id: 'antd-popconfirm',
    name: 'Popconfirm',
    element: { tag: 'div', attrs: {}, blockClickProps: [] },
    anatomy: [
        { id: 'trigger', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center' },
        { id: 'panelBox', kind: 'frame', layout: 'vertical', primaryAlign: 'start', counterAlign: 'start', startHidden: true },
        { id: 'messageBox', kind: 'frame', parent: 'panelBox', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'start', fill: true },
        { id: 'icon', kind: 'icon', parent: 'messageBox', optional: true, managed: true },
        { id: 'textBox', kind: 'frame', parent: 'messageBox', layout: 'vertical', primaryAlign: 'start', counterAlign: 'start' },
        { id: 'title', name: 'Title', kind: 'text', parent: 'textBox', optional: true, managed: true, typography: 'title', shownWhen: { prop: 'title', empty: false } },
        { id: 'description', name: 'Description', kind: 'text', parent: 'textBox', optional: true, managed: true, typography: 'body', shownWhen: { prop: 'description', empty: false } },
        { id: 'actions', kind: 'frame', parent: 'panelBox', layout: 'horizontal', primaryAlign: 'end', counterAlign: 'center', fill: true },
    ],
    icons: [{ show: 'hasIcon', slot: 'icon', component: 'iconComponent', role: 'alertWarning', tokens: { colour: 'iconColor', disabledColour: 'iconColor', size: 'iconSize' } }],
    rootLayout: 'vertical',
    rootAlign: 'start',
    rootPrimaryAlign: 'start',
    sampleProps: { title: 'Delete this task?', description: 'This cannot be undone.' },
    primarySlot: 'title',
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        placement: { source: 'literal', type: 'enum', options: POPCONFIRM_PLACEMENTS, default: 'top' },
        arrow: { source: 'literal', type: 'boolean', default: true },
        pointAtCenter: { source: 'literal', type: 'boolean', default: false, visibleIf: { prop: 'arrow', is: true }, remembered: true },
        trigger: { source: 'literal', type: 'enum', options: ['click', 'hover', 'focus', 'contextMenu'], default: 'click' },
        title: { source: 'literal', type: 'string', default: 'Delete this task?', node: { key: 'title', field: 'text' } },
        description: { source: 'literal', type: 'string', default: 'This cannot be undone.', node: { key: 'description', field: 'text' } },
        hasIcon: { source: 'literal', type: 'boolean', default: true },
        iconComponent: { source: 'literal', type: 'iconComponent', default: null, visibleIf: { prop: 'hasIcon', is: true }, remembered: true },
        okText: { source: 'literal', type: 'string', default: 'OK' },
        cancelText: { source: 'literal', type: 'string', default: 'Cancel', visibleIf: { prop: 'showCancel', is: true }, remembered: true },
        okType: { source: 'literal', type: 'enum', options: Object.keys(OK_TYPES), default: 'primary' },
        showCancel: { source: 'literal', type: 'boolean', default: true },
        disabled: { source: 'literal', type: 'boolean', default: false },
    },
    slots: [
        { id: 'triggerContent', name: 'Trigger', description: 'The Button that asks to confirm', holds: 'instance', accepts: ['button', 'icon-button'], onlyAccepts: true, min: 1, max: 1, showEmpty: true, layout: 'horizontal', parent: 'trigger', seed: [{ template: 'button', props: { label: 'Delete' }, follow: { size: 'size' } }], seedOnCreate: true },
        { id: 'panel', name: 'Panel', description: 'The panel that opens', holds: 'content', min: 0, showEmpty: true, layout: 'vertical', box: 'panelBox' },
        { id: 'cancelButton', name: 'Cancel button', holds: 'instance', accepts: ['button'], onlyAccepts: true, min: 1, max: 1, showEmpty: true, layout: 'horizontal', parent: 'actions', shownWhen: { prop: 'showCancel', is: true }, seed: buttonSeed('Cancel', 'outlined', 'default'), seedOnCreate: true, compose: { props: { label: 'cancelText' }, press: 'cancel' } },
        { id: 'okButton', name: 'OK button', holds: 'instance', accepts: ['button'], onlyAccepts: true, min: 1, max: 1, showEmpty: true, layout: 'horizontal', parent: 'actions', seed: buttonSeed('OK', 'solid', 'primary'), seedOnCreate: true, compose: { props: { label: 'okText' }, modes: { prop: 'okType', map: OK_TYPES }, press: 'confirm' } },
    ],
    tokens: {
        fromSize: ['bg', 'fg', 'fgSecondary', 'iconColor', 'border', 'borderWidth', 'shadow', 'padding', 'gap', 'gapTrigger', 'gapText', 'radius', 'iconSize', 'arrowSize', 'titleTypography', 'bodyTypography'],
    },
    tokenKinds: {
        bg: 'color', fg: 'color', fgSecondary: 'color', iconColor: 'color', border: 'color', shadow: 'effect',
        borderWidth: 'length', padding: 'length', gap: 'length', gapTrigger: 'length', gapText: 'length', radius: 'length', iconSize: 'length', arrowSize: 'length',
        titleTypography: 'typography', bodyTypography: 'typography',
    },
    tokenRoles: {
        bg: 'bg',
        fg: 'fg',
        fgSecondary: 'fg-secondary',
        iconColor: 'preset-warning-solid',
        border: 'border-secondary',
        borderWidth: 'border-width',
        shadow: 'shadow-float',
        padding: spaceLadder([8, 10, 12, 16, 20]),
        gap: spaceLadder([4, 8, 8, 12, 12]),
        gapTrigger: roleLadder(['gap-xs', 'gap-xs', 'gap-xs', 'gap-sm', 'gap-sm']),
        gapText: spaceLadder([4, 4, 4, 8, 8]),
        radius: roleLadder(['radius-sm', 'radius', 'radius-lg', 'radius-lg', 'radius-xl']),
        iconSize: roleLadder(['icon-xs', 'icon-sm', 'icon-sm', 'icon-md', 'icon-lg']),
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
        panelBox: { fill: 'bg', stroke: 'border', strokeWidth: 'borderWidth', radius: 'radius', shadow: 'shadow', paddingX: 'padding', paddingY: 'padding', gap: 'gap' },
        messageBox: { gap: 'gap' },
        textBox: { gap: 'gapText' },
        actions: { gap: 'gap' },
        icon: { size: 'iconSize' },
        title: { fill: 'fg', typography: 'titleTypography' },
        description: { fill: 'fgSecondary', typography: 'bodyTypography' },
    },
    press: [{ slot: 'trigger', toggleState: 'open', disabledBy: 'disabled' }],
    popups: [{ slot: 'panel', state: 'open', placement: 'placement', layer: 'popover', arrow: 'arrowSize', arrowIf: 'arrow', centerIf: 'pointAtCenter', controlled: true, triggerBy: 'trigger' }],
    events: [],
};
