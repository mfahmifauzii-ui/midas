import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder, spaceLadder } from './size-modes.js';
import { TYPE_ICON_ROLE, typeColour } from './notification.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Message (antd message): a small pill at the top of the screen, the type icon (a turning arc while loading) beside one line of text. It stands at the top centre and
// leaves after its duration (`notice`: Play shows it from the Show notification action, the export from `useMessage`). Type colours the icon as Notification's does.

const COLOUR = typeColour();

/** @type {TemplateSchema} */
export const MESSAGE = {
    id: 'antd-message',
    name: 'Message',
    primarySlot: 'label',
    sampleProps: { label: 'This is a normal message' },
    element: { tag: 'div', attrs: { role: 'status' }, blockClickProps: [] },
    anatomy: [
        { id: 'icon', kind: 'icon', optional: true, managed: true },
        // antd's loading icon: the arc turns.
        { id: 'spinner', kind: 'glyph', glyph: 'feedbackValidating', spin: { seconds: 1 }, optional: true, managed: true, shownWhen: { prop: 'type', is: 'loading' } },
        { id: 'label', name: 'Content', kind: 'text', optional: true, managed: true, typography: 'label', shownWhen: { prop: 'label', empty: false } },
    ],
    icons: [{ show: 'iconShown', slot: 'icon', component: 'icon', label: 'Icon', role: TYPE_ICON_ROLE, tokens: { colour: 'icon', disabledColour: 'icon', size: 'iconSize' } }],
    rootLayout: 'horizontal',
    rootAlign: 'center',
    rootPrimaryAlign: 'start',
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        type: { source: 'literal', type: 'enum', options: ['success', 'info', 'warning', 'error', 'loading'], default: 'info', dataAttr: true },
        ...COLOUR.props,
        icon: { source: 'literal', type: 'iconComponent', default: null, visibleIf: { prop: 'iconShown', is: true }, remembered: true },
        label: { source: 'literal', type: 'string', default: 'This is a normal message', node: { key: 'label', field: 'text' } },
        duration: { source: 'literal', type: 'number', decimal: true, default: 3 },
        pauseOnHover: { source: 'literal', type: 'boolean', default: true },
    },
    notice: { layer: 'message', placement: 'top', content: 'label', duration: 'duration', pauseOnHover: 'pauseOnHover', gap: 'stackGap', inset: 'stackInset' },
    tokens: { fromSize: ['paddingX', 'paddingY', 'gap', 'radius', 'shadow', 'iconSize', 'stackGap', 'stackInset', 'labelTypography', 'bg', 'fg', ...COLOUR.tokens] },
    tokenKinds: { paddingX: 'length', paddingY: 'length', gap: 'length', radius: 'length', shadow: 'effect', iconSize: 'length', stackGap: 'length', stackInset: 'length', labelTypography: 'typography', bg: 'color', fg: 'color', ...COLOUR.kinds },
    // antd at the middle step: padding 9 / 12, the 16 px icon 8 from the 14 px text, 8 between two messages, 8 from the top.
    tokenRoles: {
        paddingY: spaceLadder([4, 6, 9, 10, 12]),
        paddingX: spaceLadder([8, 10, 12, 16, 20]),
        gap: roleLadder(['gap-xs', 'gap-sm', 'gap', 'gap-lg', 'gap-xl']),
        radius: roleLadder(['radius-sm', 'radius', 'radius-lg', 'radius-lg', 'radius-xl']),
        shadow: 'shadow-float',
        iconSize: roleLadder(['icon-sm', 'icon-md', 'icon-lg', 'icon-xl', 'icon-xl']),
        stackGap: spaceLadder([4, 6, 8, 10, 12]),
        stackInset: spaceLadder([4, 6, 8, 10, 12]),
        labelTypography: roleLadder(['text-xs', 'text-sm', 'text-base', 'text-lg', 'text-xl']),
        bg: 'bg-elevated',
        fg: 'fg',
        ...COLOUR.roles,
    },
    persistentStates: COLOUR.states,
    previewStates: {},
    statePseudo: COLOUR.pseudo,
    parts: [],
    playOnly: [],
    display: {
        root: { fill: 'bg', radius: 'radius', shadow: 'shadow', paddingX: 'paddingX', paddingY: 'paddingY', gap: 'gap' },
        icon: { size: 'iconSize' },
        spinner: { fill: 'icon', size: 'iconSize' },
        label: { fill: 'fg', typography: 'labelTypography' },
    },
    events: [],
};
