import { presetRole } from './color-presets.js';
import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder, spaceLadder } from './size-modes.js';
import { CLOSE_TOKENS } from './alert.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Notification (antd notification): a box that floats in a corner of the screen. The row holds the type icon, the title over the description and the actions (antd's
// `btn`, Buttons at the end), and the close; under the row, while Show progress is on, a bar that shrinks over the duration. Type is antd's (none draws no icon); its colour
// is a marker per type, as Result's. Where the box stands (placement), how long it stays (duration, 0 keeps it) and whether the pointer pauses it are the `notice` of
// the schema: Play shows it from the Show notification action, the export from `useNotification`. Size is the five Midas steps. Replaces Toast (2026-12-24).

/** antd's types; none is `notification.open` with no type. */
export const NOTICE_TYPES = ['none', 'success', 'info', 'warning', 'error'];
/** The preset each type with an icon takes its colour from (antd's error is the danger palette). */
export const TYPE_PRESETS = { success: 'success', info: 'info', warning: 'warning', error: 'danger' };
/** The types whose colour is a marker: info is the base colour (a marker of it would win over the others in the rest preview, see Result). */
export const MARKED_TYPES = ['success', 'warning', 'error'];
const cap = s => s[0].toUpperCase() + s.slice(1);
/** The glyph of each type with an icon. */
export const TYPE_ICON_ROLE = { prop: 'type', map: { success: 'alertSuccess', info: 'alertInfo', warning: 'alertWarning', error: 'alertError' } };
/** The derived booleans, tokens and markers of the type colour, shared with Message. */
export const typeColour = (types = Object.keys(TYPE_PRESETS)) => ({
    props: {
        ...Object.fromEntries(MARKED_TYPES.map(t => [`is${cap(t)}`, { source: 'literal', type: 'boolean', default: false, derived: { when: { prop: 'type', is: t } } }])),
        iconShown: { source: 'literal', type: 'boolean', default: true, derived: { when: { any: types.map(t => ({ prop: 'type', is: t })) } } },
    },
    tokens: ['icon', ...MARKED_TYPES.map(t => `icon-${t}`)],
    kinds: Object.fromEntries(['icon', ...MARKED_TYPES.map(t => `icon-${t}`)].map(t => [t, 'color'])),
    roles: { icon: presetRole('info', 'solid'), ...Object.fromEntries(MARKED_TYPES.map(t => [`icon-${t}`, presetRole(TYPE_PRESETS[t], 'solid')])) },
    states: Object.fromEntries(MARKED_TYPES.map(t => [`is${cap(t)}`, { prop: `is${cap(t)}`, tokens: { icon: `icon-${t}` }, marker: true }])),
    pseudo: Object.fromEntries(MARKED_TYPES.map(t => [`is${cap(t)}`, `[data-is-${t}]`])),
});
const COLOUR = typeColour();

/** @type {TemplateSchema} */
export const NOTIFICATION = {
    id: 'antd-notification',
    name: 'Notification',
    primarySlot: 'label',
    sampleProps: { label: 'Notification Title' },
    // A floating message: a status landmark, no disabled state.
    element: { tag: 'div', attrs: { role: 'status' }, blockClickProps: [] },
    anatomy: [
        // The row: the icon and the close sit on the title's line.
        { id: 'mainBox', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'start', fill: true },
        { id: 'icon', kind: 'icon', parent: 'mainBox', optional: true, managed: true },
        { id: 'content', kind: 'frame', parent: 'mainBox', layout: 'vertical', primaryAlign: 'start', counterAlign: 'start', fill: true },
        { id: 'label', name: 'Title', kind: 'text', parent: 'content', optional: true, managed: true, fill: true, typography: 'label', shownWhen: { prop: 'label', empty: false } },
        { id: 'description', kind: 'text', parent: 'content', optional: true, managed: true, fill: true, typography: 'description', shownWhen: { prop: 'description', empty: false } },
        // antd's btn: the actions at the end of the column, under the description.
        { id: 'actionBox', kind: 'frame', parent: 'content', layout: 'horizontal', primaryAlign: 'end', counterAlign: 'center', managed: true, fill: true, shownWhen: { prop: 'action', is: true } },
        { id: 'closer', kind: 'frame', parent: 'mainBox', layout: 'horizontal', primaryAlign: 'center', counterAlign: 'center', managed: true, shownWhen: { prop: 'closable', is: true } },
        { id: 'close', kind: 'icon', parent: 'closer', optional: true, managed: true },
        // The bar along the bottom edge that shrinks over the duration (Play and the export).
        { id: 'progressBar', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'start', managed: true, fill: true, shownWhen: { prop: 'showProgress', is: true } },
    ],
    icons: [
        { show: 'iconShown', slot: 'icon', component: 'icon', label: 'Icon', role: TYPE_ICON_ROLE, tokens: { colour: 'icon', disabledColour: 'icon', size: 'iconSize' } },
        { show: 'closable', slot: 'close', component: 'closeIcon', role: 'close', tokens: CLOSE_TOKENS },
    ],
    rootLayout: 'vertical',
    rootAlign: 'start',
    rootPrimaryAlign: 'start',
    // antd's width, a raw value the designer sets.
    rootWidth: 384,
    // The corners round the bar too.
    clipsContent: true,
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        type: { source: 'literal', type: 'enum', options: NOTICE_TYPES, default: 'info' },
        ...COLOUR.props,
        icon: { source: 'literal', type: 'iconComponent', default: null, visibleIf: { prop: 'iconShown', is: true }, remembered: true },
        label: { source: 'literal', type: 'string', default: 'Notification Title', node: { key: 'label', field: 'text' } },
        description: { source: 'literal', type: 'string', default: 'This is the content of the notification.', node: { key: 'description', field: 'text' } },
        action: { source: 'literal', type: 'boolean', default: false },
        closable: { source: 'literal', type: 'boolean', default: true },
        closeIcon: { source: 'literal', type: 'iconComponent', default: null, visibleIf: { prop: 'closable', is: true }, remembered: true },
        placement: { source: 'literal', type: 'enum', options: ['topLeft', 'topRight', 'bottomLeft', 'bottomRight', 'top', 'bottom'], default: 'topRight' },
        // Seconds; 0 keeps it until it is closed.
        duration: { source: 'literal', type: 'number', decimal: true, default: 4.5 },
        showProgress: { source: 'literal', type: 'boolean', default: false },
        pauseOnHover: { source: 'literal', type: 'boolean', default: true },
    },
    slots: [{ id: 'actions', name: 'Actions', description: 'The Buttons under the description', holds: 'instance', min: 0, accepts: ['button'], onlyAccepts: true, start: 1, showEmpty: true, layout: 'horizontal', box: 'actionBox', seed: [{ template: 'button', props: { label: 'Confirm' }, modes: { variant: 'solid', color: 'primary' }, follow: { size: 'size' } }] }],
    // antd's stack: past 3 at a placement they pile up, each one behind peeking by `stackPeek`, until the pointer spreads them.
    notice: { layer: 'notification', placement: 'placement', duration: 'duration', pauseOnHover: 'pauseOnHover', gap: 'stackGap', inset: 'stackInset', progress: 'progressBar', stack: { threshold: 3, peek: 'stackPeek' } },
    tokens: {
        fromSize: ['paddingX', 'paddingY', 'gap', 'contentGap', 'actionGap', 'radius', 'shadow', 'iconSize', 'closeSize', 'progressHeight', 'stackGap', 'stackInset', 'stackPeek', 'labelTypography', 'descriptionTypography', 'bg', 'fg', 'fgSecondary', 'closeFg', 'progress', 'progressFrom', ...COLOUR.tokens],
    },
    tokenKinds: {
        paddingX: 'length', paddingY: 'length', gap: 'length', contentGap: 'length', actionGap: 'length', radius: 'length', shadow: 'effect', iconSize: 'length', closeSize: 'length',
        progressHeight: 'length', stackGap: 'length', stackInset: 'length', stackPeek: 'length', labelTypography: 'typography', descriptionTypography: 'typography',
        bg: 'color', fg: 'color', fgSecondary: 'color', closeFg: 'color', progress: 'color', progressFrom: 'color', ...COLOUR.kinds,
    },
    // antd at the middle step: padding 20 / 24, the 24 px icon 12 from the text, the 16 px title 8 over the 14 px description, 16 between two notices and 24 from the edge.
    tokenRoles: {
        paddingY: spaceLadder([12, 16, 20, 24, 28]),
        paddingX: spaceLadder([16, 20, 24, 28, 32]),
        gap: spaceLadder([8, 10, 12, 14, 16]),
        contentGap: spaceLadder([4, 6, 8, 10, 12]),
        actionGap: roleLadder(['gap-xs', 'gap-sm', 'gap', 'gap-lg', 'gap-xl']),
        radius: roleLadder(['radius-sm', 'radius', 'radius-lg', 'radius-lg', 'radius-xl']),
        shadow: 'shadow-float',
        iconSize: spaceLadder([16, 20, 24, 28, 32]),
        closeSize: spaceLadder([12, 12, 16, 20, 24]),
        progressHeight: 'space-2',
        stackGap: spaceLadder([8, 12, 16, 20, 24]),
        stackInset: spaceLadder([12, 16, 24, 28, 32]),
        stackPeek: spaceLadder([4, 6, 8, 10, 12]),
        labelTypography: roleLadder(['text-sm', 'text-base', 'text-lg', 'text-xl', 'text-xl']),
        descriptionTypography: roleLadder(['text-xs', 'text-sm', 'text-base', 'text-lg', 'text-xl']),
        bg: 'bg-elevated',
        fg: 'fg',
        fgSecondary: 'fg',
        closeFg: 'fg-tertiary',
        progress: presetRole('primary', 'solid'),
        // antd's progressBg: a gradient that starts at the primary border hover.
        progressFrom: 'brand-border-hover',
        ...COLOUR.roles,
    },
    persistentStates: COLOUR.states,
    previewStates: {},
    statePseudo: COLOUR.pseudo,
    parts: [],
    playOnly: [],
    press: [{ slot: 'closer', dismiss: true }],
    display: {
        root: { fill: 'bg', radius: 'radius', shadow: 'shadow' },
        mainBox: { paddingX: 'paddingX', paddingY: 'paddingY', gap: 'gap' },
        content: { gap: 'contentGap' },
        actionBox: { gap: 'actionGap' },
        label: { fill: 'fg', typography: 'labelTypography' },
        description: { fill: 'fgSecondary', typography: 'descriptionTypography' },
        icon: { size: 'iconSize' },
        close: { size: 'closeSize' },
        progressBar: { gradientFrom: 'progressFrom', gradientTo: 'progress', height: 'progressHeight' },
    },
    events: [],
};
