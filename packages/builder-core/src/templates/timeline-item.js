import { presetRole } from './color-presets.js';
import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder, spaceLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Timeline Item (one item of antd's Timeline): the rail (antd's hollow ring dot in the item's Color, or a dot of your own: anything, an Avatar to start, as an activity
// feed has; a turning arc while it is pending) over the tail that runs down to the next item, then the content (a title, a description and a slot for anything). A label
// sits on the other side of the rail (antd's label). Mode is the Timeline's (left | right | alternate): right, or every second item of an alternate Timeline, puts the
// content before the rail; with a label or in alternate the rail is centred. The last item of its Timeline draws no tail. Size sets the dot, the gaps and the text.

/** antd's dot colours: blue (the default), green, red and gray. */
const COLORS = { blue: 'primary', green: 'success', red: 'danger', gray: 'neutral' };

/** @type {TemplateSchema} */
export const TIMELINE_ITEM = {
    id: 'antd-timeline-item',
    name: 'Timeline Item',
    primarySlot: 'title',
    sampleProps: { title: 'Event title' },
    element: { tag: 'li', attrs: {}, blockClickProps: [] },
    anatomy: [
        // The label on the far side of the rail; with no label in an alternate Timeline it is an empty half, so the rail stays in the middle.
        { id: 'labelBox', kind: 'frame', layout: 'vertical', primaryAlign: 'start', counterAlign: 'end', fill: true, managed: true, shownWhen: { prop: 'centred', is: true } },
        { id: 'label', name: 'Label', kind: 'text', parent: 'labelBox', optional: true, managed: true, fill: true, typography: 'label', shownWhen: { prop: 'label', empty: false } },
        { id: 'rail', kind: 'frame', layout: 'vertical', primaryAlign: 'start', counterAlign: 'center', fillV: true },
        { id: 'dotBox', kind: 'frame', parent: 'rail', layout: 'horizontal', primaryAlign: 'center', counterAlign: 'center' },
        // antd's dot: a ring of the Color's solid over the container fill.
        { id: 'dot', kind: 'frame', parent: 'dotBox', layout: 'none', managed: true, shownWhen: { prop: 'ringDot', is: true } },
        { id: 'pendingDot', kind: 'glyph', glyph: 'feedbackValidating', parent: 'dotBox', optional: true, managed: true, spin: { seconds: 1 }, shownWhen: { prop: 'pending', is: true } },
        { id: 'tail', kind: 'frame', parent: 'rail', layout: 'none', fillV: true, managed: true, shownWhen: { prop: 'last', is: false } },
        { id: 'contentBox', kind: 'frame', layout: 'vertical', primaryAlign: 'start', counterAlign: 'start', fill: true },
        { id: 'title', name: 'Title', kind: 'text', parent: 'contentBox', optional: true, managed: true, fill: true, typography: 'title', shownWhen: { prop: 'title', empty: false } },
        { id: 'description', name: 'Description', kind: 'text', parent: 'contentBox', optional: true, managed: true, fill: true, typography: 'description', shownWhen: { prop: 'description', empty: false } },
    ],
    icons: [],
    rootLayout: 'horizontal',
    rootAlign: 'start',
    rootPrimaryAlign: 'start',
    rootWidth: 343,
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        color: { source: 'variable', collection: 'Color', modes: Object.keys(COLORS), defaultMode: 'blue' },
        title: { source: 'literal', type: 'string', default: 'Event title', node: { key: 'title', field: 'text' } },
        description: { source: 'literal', type: 'string', default: '', node: { key: 'description', field: 'text' } },
        label: { source: 'literal', type: 'string', default: '', node: { key: 'label', field: 'text' } },
        // A dot of your own in place of the ring (antd's dot): anything; an Avatar to start.
        customDot: { source: 'literal', type: 'boolean', default: false },
        // Content of your own under the description (antd's children): anything.
        hasContent: { source: 'literal', type: 'boolean', default: false },
        // The pending item (antd's pending): a turning arc for a dot. The Timeline makes it.
        pending: { source: 'literal', type: 'boolean', default: false },
        // Set by the Timeline (propagate): its mode.
        mode: { source: 'literal', type: 'enum', options: ['left', 'right', 'alternate'], labels: { left: 'Left', right: 'Right', alternate: 'Alternate' }, default: 'left', control: 'segmented' },
        // Set by the Timeline by place (in the export, by the host): every second item of an alternate Timeline (stripeBy), and the last item (lastBy).
        alternated: { source: 'literal', type: 'boolean', default: false },
        last: { source: 'literal', type: 'boolean', default: false },
        ringDot: { source: 'literal', type: 'boolean', default: false, derived: { when: { all: [{ prop: 'customDot', is: false }, { prop: 'pending', is: false }] } } },
        centred: { source: 'literal', type: 'boolean', default: false, derived: { when: { any: [{ prop: 'mode', is: 'alternate' }, { prop: 'label', empty: false }] } } },
        reversed: { source: 'literal', type: 'boolean', default: false, derived: { when: { any: [{ prop: 'mode', is: 'right' }, { all: [{ prop: 'mode', is: 'alternate' }, { prop: 'alternated', is: true }] }] } }, node: { key: 'root', field: 'layoutReverse' },
            // A turned item keeps its text against the rail: the content at the end of its half, the label at the start of its own.
            nodes: [{ key: 'contentBox', field: 'counterAlign', values: { true: 'end', false: 'start' } },
                ...['title', 'description'].map(key => ({ key, field: 'textAlign', values: { true: 'right', false: 'left' } }))] },
        // The label half's side: the same condition, its own attribute (one prop says one alignment).
        labelAtStart: { source: 'literal', type: 'boolean', default: false, derived: { when: { any: [{ prop: 'mode', is: 'right' }, { all: [{ prop: 'mode', is: 'alternate' }, { prop: 'alternated', is: true }] }] } }, node: { key: 'labelBox', field: 'counterAlign', values: { true: 'start', false: 'end' } },
            nodes: [{ key: 'label', field: 'textAlign', values: { true: 'left', false: 'right' } }] },
    },
    slots: [
        { id: 'dotContent', name: 'Dot', description: 'A dot of your own: anything', holds: 'content', min: 0, max: 1, showEmpty: true, layout: 'horizontal', parent: 'dotBox', shownWhen: { prop: 'customDot', is: true }, seed: [{ template: 'antd-avatar', follow: { size: 'size' } }] },
        { id: 'content', name: 'Content', description: 'Content of the item: anything', holds: 'content', min: 0, showEmpty: true, layout: 'vertical', fill: true, parent: 'contentBox', shownWhen: { prop: 'hasContent', is: true } },
    ],
    tokens: {
        fromSize: ['dotSize', 'dotInset', 'noInset', 'dotBorder', 'gap', 'textGap', 'contentPad', 'tailThickness', 'labelTypography', 'titleTypography', 'descriptionTypography', 'bg', 'tail-bg', 'fgTitle', 'fgText', 'pendingSize'],
        fromColor: ['dot-ring'],
    },
    tokenKinds: {
        dotSize: 'length', dotInset: 'length', noInset: 'length', dotBorder: 'length', gap: 'length', textGap: 'length', contentPad: 'length', tailThickness: 'length', pendingSize: 'length',
        labelTypography: 'typography', titleTypography: 'typography', descriptionTypography: 'typography',
        bg: 'color', 'dot-ring': 'color', 'tail-bg': 'color', fgTitle: 'color', fgText: 'color',
    },
    tokenRoles: {
        // antd: a 10 px dot with a 2 px ring at the default size, the tail 2 px of the split colour, 20 under each item's content.
        dotSize: spaceLadder([6, 8, 10, 12, 14]),
        dotBorder: 'space-2',
        // The dot sits in the middle of the title's line, as antd's: half the line height (16, 20, 20, 24, 24) less the dot.
        dotInset: spaceLadder([5, 6, 5, 6, 5]),
        noInset: 'space-0',
        pendingSize: roleLadder(['icon-xs', 'icon-xs', 'icon-sm', 'icon-sm', 'icon-md']),
        gap: roleLadder(['gap-sm', 'gap', 'gap-lg', 'gap-xl', 'gap-xl']),
        textGap: spaceLadder([2, 2, 2, 4, 4]),
        contentPad: spaceLadder([12, 16, 20, 24, 28]),
        tailThickness: 'tab-indicator-height',
        labelTypography: roleLadder(['text-sm', 'text-base', 'text-base', 'text-lg', 'text-lg']),
        titleTypography: roleLadder(['text-sm', 'text-base', 'text-base', 'text-lg', 'text-lg']),
        descriptionTypography: roleLadder(['text-sm', 'text-base', 'text-base', 'text-lg', 'text-lg']),
        bg: 'bg',
        'dot-ring': Object.fromEntries(Object.entries(COLORS).map(([mode, preset]) => [mode, presetRole(preset, 'solid')])),
        'tail-bg': 'split',
        fgTitle: 'fg',
        fgText: 'fg',
    },
    // Only say an attribute on the root: the boxes and the glyph are drawn while they hold.
    persistentStates: {
        ringDot: { prop: 'ringDot', tokens: {}, marker: true },
        pending: { prop: 'pending', tokens: {}, marker: true },
        last: { prop: 'last', tokens: {}, marker: true },
        // A dot of your own (an Avatar) starts at the top, as antd's custom dot fills the line.
        customDot: { prop: 'customDot', tokens: { dotInset: 'noInset' }, marker: true },
    },
    previewStates: {},
    statePseudo: { ringDot: '[data-ring-dot]', pending: '[data-pending]', last: '[data-last]', customDot: '[data-custom-dot]' },
    parts: [],
    playOnly: [],
    display: {
        root: { gap: 'gap' },
        dotBox: { paddingTop: 'dotInset' },
        labelBox: { paddingBottom: 'contentPad' },
        label: { fill: 'fgText', typography: 'labelTypography' },
        dot: { fill: 'bg', stroke: 'dot-ring', strokeWidth: 'dotBorder', radius: 'dotSize', size: 'dotSize' },
        pendingDot: { fill: 'dot-ring', size: 'pendingSize' },
        tail: { fill: 'tail-bg', width: 'tailThickness' },
        contentBox: { gap: 'textGap', paddingBottom: 'contentPad' },
        title: { fill: 'fgTitle', typography: 'titleTypography' },
        description: { fill: 'fgText', typography: 'descriptionTypography' },
    },
    events: [],
};
