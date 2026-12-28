import { DEFAULT_SIZE_MODE, SIZE_MODES } from './size-modes.js';
import { COLOR_PRESETS, presetRoleMap } from './color-presets.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Badge (antd Badge: a count, a dot, a status). The root holds one of three forms, chosen by `type`: a count pill (a managed frame with the count text, which
// reads `<overflowCount>+` above the limit), a dot (a managed circle), or a status row (a status dot and an optional label). The root is a plain wrapper that
// hugs its form. It hides in Play and the export while a count of zero is not shown (showZero off): a hiding state, so the canvas keeps the node.
// Colours are the Color presets (the count and the dot), the Status modes (the status dot); every size is a token. Ant Design structure only.
// A count or a dot may wrap another element (antd's Badge with children: Children on): the element sits in `childBox` (a content slot, an Avatar to start) and the pill
// or the dot (a status: its dot alone) is out of the flow, centred on the root's top-right corner (`onCorner`), as antd's translate(50%, -50%), moved by Offset X and Y.

/** The status modes, each reading a preset's solid colour (antd: success, processing, default, error, warning). */
const STATUS_MODES = ['success', 'processing', 'default', 'error', 'warning'];

/** @type {TemplateSchema} */
export const BADGE = {
    id: 'antd-badge',
    name: 'Badge',
    primarySlot: 'countText',
    sampleProps: { count: 5 },
    // A non-interactive element: no disabled state, so no disabled attribute, rule or guard.
    element: { tag: 'span', attrs: {}, blockClickProps: [] },
    anatomy: [
        { id: 'childBox', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'start', managed: true, shownWhen: { prop: 'hasChildren', is: true } },
        { id: 'pill', kind: 'frame', layout: 'horizontal', primaryAlign: 'center', counterAlign: 'center', managed: true, shownWhen: { prop: 'type', is: 'count' }, onCorner: 'hasChildren' },
        { id: 'countText', kind: 'text', parent: 'pill', optional: true, managed: true, typography: 'count', shownWhen: { prop: 'type', is: 'count' }, text: { overflow: { value: 'count', limit: 'overflowCount' } } },
        { id: 'dot', kind: 'frame', layout: 'horizontal', managed: true, shownWhen: { prop: 'type', is: 'dot' }, onCorner: 'hasChildren' },
        { id: 'statusDot', kind: 'frame', layout: 'horizontal', managed: true, shownWhen: { prop: 'type', is: 'status' }, onCorner: 'hasChildren' },
        // Over children a status is its dot alone (antd draws no text there).
        { id: 'label', kind: 'text', optional: true, managed: true, typography: 'label', shownWhen: { all: [{ prop: 'type', is: 'status' }, { prop: 'hasText', is: true }, { prop: 'label', empty: false }, { prop: 'hasChildren', is: false }] } },
    ],
    icons: [],
    rootLayout: 'horizontal',
    rootAlign: 'center',
    rootPrimaryAlign: 'start',
    props: {
        color: { source: 'variable', collection: 'Color', modes: COLOR_PRESETS, defaultMode: 'danger' },
        status: { source: 'variable', collection: 'Status', modes: STATUS_MODES, defaultMode: 'default' },
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        type: { source: 'literal', type: 'enum', options: ['count', 'dot', 'status'], default: 'count' },
        count: { source: 'literal', type: 'number', default: 0, visibleIf: { prop: 'type', is: 'count' } },
        overflowCount: { source: 'literal', type: 'number', default: 99, visibleIf: { prop: 'type', is: 'count' } },
        showZero: { source: 'literal', type: 'boolean', default: false, visibleIf: { prop: 'type', is: 'count' } },
        // antd's children: the Badge wraps an element; the count, the dot or the status dot sits on its top-right corner.
        hasChildren: { source: 'literal', type: 'boolean', default: false },
        // antd's offset [x, y]: the corner mark moves x across and y down from the corner.
        offsetX: { source: 'literal', type: 'number', default: 0, visibleIf: { prop: 'hasChildren', is: true } },
        offsetY: { source: 'literal', type: 'number', default: 0, visibleIf: { prop: 'hasChildren', is: true } },
        hasText: { source: 'literal', type: 'boolean', default: true, visibleIf: { all: [{ prop: 'type', is: 'status' }, { prop: 'hasChildren', is: false }] } },
        label: { source: 'literal', type: 'string', default: 'Status', node: { key: 'label', field: 'text' }, visibleIf: { all: [{ prop: 'type', is: 'status' }, { prop: 'hasText', is: true }] }, remembered: true },
        // A count of zero (a derived boolean, never stored): it holds at zero and below.
        isZero: { source: 'literal', type: 'boolean', default: false, derived: { value: 'count', limit: 0, cmp: 'lte' } },
        // The root hides while the count is zero, the type is a count and showZero is off.
        zeroHidden: { source: 'literal', type: 'boolean', default: false, derived: { when: { all: [{ prop: 'isZero', is: true }, { prop: 'showZero', is: false }, { prop: 'type', is: 'count' }] } } },
    },
    tokens: {
        fromColor: ['badge-bg', 'badge-fg', 'fg'],
        fromStatus: ['status-dot'],
        fromSize: ['badge-height', 'badge-dot', 'badge-padding-x', 'radius-full', 'ring', 'gap', 'countTypography', 'labelTypography'],
    },
    tokenKinds: {
        'badge-bg': 'color', 'badge-fg': 'color', fg: 'color', 'status-dot': 'color',
        'badge-height': 'length', 'badge-dot': 'length', 'badge-padding-x': 'length', 'radius-full': 'length', gap: 'length', ring: 'effect',
        countTypography: 'typography', labelTypography: 'typography',
    },
    tokenRoles: {
        'badge-bg': presetRoleMap('solid'), 'badge-fg': 'solid-text', fg: 'fg',
        'status-dot': { success: 'badge-status-success', processing: 'badge-status-processing', default: 'badge-status-default', error: 'badge-status-error', warning: 'badge-status-warning' },
        'badge-height': 'badge-height', 'badge-dot': 'badge-dot', 'badge-padding-x': 'badge-padding-x', 'radius-full': 'radius-full', gap: 'gap-xs',
        // antd's badgeShadow: a 1px ring that parts the mark from what is under it.
        ring: 'shadow-badge-ring',
        countTypography: 'text-sm', labelTypography: 'text-base',
    },
    // The hiding state: an attribute the stylesheet hides the root by. It replaces no token.
    cornerOffset: { x: 'offsetX', y: 'offsetY' },
    persistentStates: { zeroHidden: { prop: 'zeroHidden', tokens: {}, hide: true }, hasChildren: { prop: 'hasChildren', tokens: {}, marker: true } },
    previewStates: {},
    statePseudo: { zeroHidden: '[data-zero-hidden]', hasChildren: '[data-has-children]' },
    slots: [
        { id: 'element', name: 'Children', description: 'The element the count or the dot sits on', holds: 'content', min: 0, max: 1, showEmpty: true, layout: 'horizontal', parent: 'childBox', seed: [{ template: 'antd-avatar', modes: { shape: 'square' } }] },
    ],
    parts: [],
    playOnly: [],
    display: {
        root: { gap: 'gap' },
        pill: { fill: 'badge-bg', shadow: 'ring', radius: 'radius-full', height: 'badge-height', paddingX: 'badge-padding-x' },
        countText: { fill: 'badge-fg', typography: 'countTypography' },
        dot: { fill: 'badge-bg', shadow: 'ring', radius: 'radius-full', size: 'badge-dot' },
        statusDot: { fill: 'status-dot', radius: 'radius-full', size: 'badge-dot' },
        label: { fill: 'fg', typography: 'labelTypography' },
    },
    events: [],
};
