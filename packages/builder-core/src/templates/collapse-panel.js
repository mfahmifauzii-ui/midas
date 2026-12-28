import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder, spaceLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Collapse Panel (an item of antd's Collapse): a header (the expand arrow, the label, the extra at the end) over the content. The header is a press that flips `open` (with
// Collapsible icon only the arrow is; disabled, nothing is and the panel is muted); the content box is a flow popup: hidden on the canvas until the eye shows it, and in
// Play and the export shown only while the panel is open, in place. The arrow turns while it is open; it sits at the start or the end (Expand icon position) and Show arrow
// hides it. Default open starts it open; Accordion (the Collapse's) closes the other panels when one opens (Play). Bordered and Ghost are the Collapse's: the header sits on
// the Collapse's subtle fill and the content on the container's fill, a line between; borderless drops the content's fill and its line; ghost drops every fill and line. Every panel
// but the last draws its bottom line, a 1 px frame (the Collapse writes Last).

const ARROW_TOKENS = { colour: 'fg', disabledColour: 'fg-disabled', size: 'iconSize' };
const arrowAt = side => ({ all: [{ prop: 'showArrow', is: true }, { prop: 'expandIconPosition', is: side }] });

/** @type {TemplateSchema} */
export const COLLAPSE_PANEL = {
    id: 'antd-collapse-panel',
    name: 'Collapse Panel',
    primarySlot: 'label',
    sampleProps: { label: 'This is panel header', content: 'A dog is a type of domesticated animal.' },
    element: { tag: 'div', attrs: {}, disabledState: 'disabled', blockClickProps: [] },
    anatomy: [
        { id: 'header', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center', fill: true },
        { id: 'arrowStartBox', kind: 'frame', parent: 'header', layout: 'horizontal', primaryAlign: 'center', counterAlign: 'center', managed: true, shownWhen: arrowAt('start') },
        { id: 'arrowStart', kind: 'icon', parent: 'arrowStartBox', optional: true, managed: true },
        { id: 'label', name: 'Label', kind: 'text', parent: 'header', optional: true, fill: true, managed: true, typography: 'label', shownWhen: { prop: 'label', empty: false } },
        { id: 'extra', name: 'Extra', kind: 'text', parent: 'header', optional: true, managed: true, typography: 'body', shownWhen: { prop: 'extra', empty: false } },
        { id: 'arrowEndBox', kind: 'frame', parent: 'header', layout: 'horizontal', primaryAlign: 'center', counterAlign: 'center', managed: true, shownWhen: arrowAt('end') },
        { id: 'arrowEnd', kind: 'icon', parent: 'arrowEndBox', optional: true, managed: true },
        // The content: a box (the slot) holding the text; Play shows it while the panel is open.
        { id: 'contentBox', kind: 'frame', layout: 'vertical', primaryAlign: 'start', counterAlign: 'start', fill: true, startHidden: true },
        { id: 'content', name: 'Content', kind: 'text', parent: 'contentBox', optional: true, fill: true, managed: true, typography: 'body', shownWhen: { prop: 'content', empty: false } },
        // The line under the panel: a 1 px frame (a border would add its width in Play only), none on the last panel or in a ghost Collapse.
        { id: 'divider', kind: 'frame', layout: 'none', fill: true, managed: true, shownWhen: { prop: 'noLine', is: false } },
    ],
    icons: [
        { show: 'showArrow', placement: 'expandIconPosition', slot: 'arrowStart', component: 'arrowIconStart', label: 'Arrow', role: 'chevronRight', tokens: ARROW_TOKENS },
        { show: 'showArrow', placement: 'expandIconPosition', slot: 'arrowEnd', component: 'arrowIconEnd', label: 'Arrow', role: 'chevronRight', tokens: ARROW_TOKENS },
    ],
    rootLayout: 'vertical',
    rootAlign: 'start',
    rootPrimaryAlign: 'start',
    rootWidth: 400,
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        label: { source: 'literal', type: 'string', default: 'This is panel header', node: { key: 'label', field: 'text' } },
        content: { source: 'literal', type: 'string', default: 'A dog is a type of domesticated animal.', node: { key: 'content', field: 'text' } },
        extra: { source: 'literal', type: 'string', default: '', node: { key: 'extra', field: 'text' } },
        showArrow: { source: 'literal', type: 'boolean', default: true },
        // Set by the Collapse (propagate); a panel may change its own.
        expandIconPosition: { source: 'literal', type: 'enum', options: ['start', 'end'], labels: { start: 'Start', end: 'End' }, default: 'start', control: 'segmented', slots: { start: 'arrowStart', end: 'arrowEnd' }, visibleIf: { prop: 'showArrow', is: true } },
        arrowIconStart: { source: 'literal', type: 'iconComponent', default: null, visibleIf: { prop: 'showArrow', is: true }, remembered: true },
        arrowIconEnd: { source: 'literal', type: 'iconComponent', default: null, visibleIf: { prop: 'showArrow', is: true }, remembered: true },
        collapsible: { source: 'literal', type: 'enum', options: ['header', 'icon', 'disabled'], labels: { header: 'Header', icon: 'Icon', disabled: 'Disabled' }, default: 'header' },
        // Open at the start (antd's defaultActiveKey): Play and the export begin with it open (the canvas starts closed).
        defaultOpen: { source: 'literal', type: 'boolean', default: false },
        // Set by the Collapse (propagate).
        accordion: { source: 'literal', type: 'boolean', default: false },
        bordered: { source: 'literal', type: 'boolean', default: true },
        ghost: { source: 'literal', type: 'boolean', default: false },
        // Set by the Collapse by place (in the export, by the host): the last panel draws no bottom line.
        last: { source: 'literal', type: 'boolean', default: false },
        disabled: { source: 'literal', type: 'boolean', default: false, derived: { when: { prop: 'collapsible', is: 'disabled' } } },
        iconOnly: { source: 'literal', type: 'boolean', default: false, derived: { when: { prop: 'collapsible', is: 'icon' } } },
        notIconOnly: { source: 'literal', type: 'boolean', default: true, derived: { when: { any: [{ prop: 'collapsible', is: 'header' }, { prop: 'collapsible', is: 'disabled' }] } } },
        borderless: { source: 'literal', type: 'boolean', default: false, derived: { when: { all: [{ prop: 'bordered', is: false }, { prop: 'ghost', is: false }] } } },
        noLine: { source: 'literal', type: 'boolean', default: false, derived: { when: { any: [{ prop: 'last', is: true }, { prop: 'ghost', is: true }] } } },
    },
    slots: [{ id: 'body', name: 'Content', description: 'The content of the panel: anything', holds: 'content', min: 0, showEmpty: true, fill: true, layout: 'vertical', box: 'contentBox' }],
    tokens: {
        fromSize: ['paddingX', 'paddingY', 'contentPadding', 'gap', 'iconSize', 'labelTypography', 'bodyTypography', 'contentBg', 'transparent', 'border', 'borderWidth', 'borderNone', 'contentBorderWidth', 'fg', 'fgSecondary', 'fg-disabled'],
    },
    tokenKinds: {
        paddingX: 'length', paddingY: 'length', contentPadding: 'length', gap: 'length', iconSize: 'length', labelTypography: 'typography', bodyTypography: 'typography',
        contentBg: 'color', transparent: 'color', border: 'color', borderWidth: 'length', borderNone: 'length', contentBorderWidth: 'length', fg: 'color', fgSecondary: 'color', 'fg-disabled': 'color',
    },
    tokenRoles: {
        // antd: the header 12 x 16 (small 8 x 12, large 16 x 24), the content 16 (small 8, large 24).
        paddingX: spaceLadder([12, 12, 16, 24, 24]),
        paddingY: spaceLadder([8, 8, 12, 16, 16]),
        contentPadding: spaceLadder([8, 8, 16, 24, 24]),
        gap: roleLadder(['gap-sm', 'gap-sm', 'gap-lg', 'gap-lg', 'gap-xl']),
        iconSize: roleLadder(['icon-xs', 'icon-xs', 'icon-sm', 'icon-md', 'icon-md']),
        labelTypography: roleLadder(['text-sm', 'text-base', 'text-base', 'text-lg', 'text-lg']),
        bodyTypography: roleLadder(['text-sm', 'text-base', 'text-base', 'text-lg', 'text-lg']),
        contentBg: 'bg',
        transparent: 'transparent',
        border: 'border',
        borderWidth: 'border-width',
        borderNone: 'border-width-none',
        contentBorderWidth: 'border-width',
        fg: 'fg',
        fgSecondary: 'fg',
        'fg-disabled': 'fg-disabled',
    },
    persistentStates: {
        // Only say an attribute on the root: the presses read them.
        iconOnly: { prop: 'iconOnly', tokens: {}, marker: true },
        notIconOnly: { prop: 'notIconOnly', tokens: {}, marker: true },
        borderless: { prop: 'borderless', tokens: { contentBg: 'transparent', contentBorderWidth: 'borderNone' }, marker: true },
        ghost: { prop: 'ghost', tokens: { contentBg: 'transparent', contentBorderWidth: 'borderNone' }, marker: true },
        disabled: { prop: 'disabled', tokens: { fg: 'fg-disabled', fgSecondary: 'fg-disabled' } },
    },
    previewStates: {},
    statePseudo: { iconOnly: '[data-icon-only]', notIconOnly: '[data-not-icon-only]', borderless: '[data-borderless]', ghost: '[data-ghost]', disabled: ':disabled' },
    parts: [],
    playOnly: [],
    display: {
        divider: { fill: 'border', height: 'borderWidth' },
        header: { paddingX: 'paddingX', paddingY: 'paddingY', gap: 'gap' },
        label: { fill: 'fg', typography: 'labelTypography' },
        extra: { fill: 'fgSecondary', typography: 'bodyTypography' },
        contentBox: { fill: 'contentBg', paddingX: 'contentPadding', paddingY: 'contentPadding', stroke: 'border', strokeWidth: 'contentBorderWidth', strokeLeftWidth: 'borderNone', strokeTopWidth: 'contentBorderWidth', strokeRightWidth: 'borderNone', strokeBottomWidth: 'borderNone' },
        content: { fill: 'fgSecondary', typography: 'bodyTypography' },
        arrowStart: { size: 'iconSize' },
        arrowEnd: { size: 'iconSize' },
    },
    // The header's press flips `open` (not while only the arrow opens it); the arrow's does while it does. The content box is the flow popup it shows.
    press: [
        { slot: 'header', toggleState: 'open', initial: 'defaultOpen', exclusive: 'accordion', disabledBy: 'iconOnly' },
        { slot: 'arrowStartBox', toggleState: 'open', disabledBy: 'notIconOnly' },
        { slot: 'arrowEndBox', toggleState: 'open', disabledBy: 'notIconOnly' },
    ],
    popups: [{ slot: 'body', state: 'open', flow: true, controlled: true, turn: ['arrowStart', 'arrowEnd'], turnDegrees: 90 }],
    events: [],
};
