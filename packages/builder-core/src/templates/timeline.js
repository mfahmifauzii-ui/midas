import { DEFAULT_SIZE_MODE, SIZE_MODES } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Timeline (antd Timeline): a column of Timeline Items, three to start; the Plus row adds one. Mode is antd's (left | right | alternate) and passes to the items, which
// put their content after the rail, before it, or by turns. Pending (antd's) adds a last item with a turning arc for a dot, its text the Pending text; Reverse runs the
// items backwards. The last item draws no tail (written by place). The items' tails join them, so the column has no gap of its own. A new item takes the Size.
// An activity feed is a Timeline whose items hold an Avatar for a dot and content of their own.

/** @type {TemplateSchema} */
export const TIMELINE = {
    id: 'antd-timeline',
    name: 'Timeline',
    element: { tag: 'ol', attrs: {}, blockClickProps: [] },
    anatomy: [
        { id: 'itemsBox', kind: 'frame', layout: 'vertical', primaryAlign: 'start', counterAlign: 'start', fill: true },
        { id: 'pendingBox', kind: 'frame', layout: 'vertical', primaryAlign: 'start', counterAlign: 'start', fill: true, managed: true, shownWhen: { prop: 'pending', is: true } },
    ],
    icons: [],
    rootLayout: 'vertical',
    rootAlign: 'start',
    rootPrimaryAlign: 'start',
    rootWidth: 343,
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        mode: { source: 'literal', type: 'enum', options: ['left', 'right', 'alternate'], labels: { left: 'Left', right: 'Right', alternate: 'Alternate' }, default: 'left', control: 'segmented' },
        pending: { source: 'literal', type: 'boolean', default: false },
        pendingText: { source: 'literal', type: 'string', default: 'Recording...', visibleIf: { prop: 'pending', is: true } },
        reverse: { source: 'literal', type: 'boolean', default: false, node: { key: 'itemsBox', field: 'layoutReverse' } },
        alternates: { source: 'literal', type: 'boolean', default: false, derived: { when: { prop: 'mode', is: 'alternate' } } },
    },
    slots: [
        {
            id: 'items', name: 'Event', description: 'The events of the column', holds: 'instance', accepts: ['antd-timeline-item'], onlyAccepts: true, min: 1, showEmpty: true, layout: 'vertical', box: 'itemsBox', fillCounter: true,
            seed: [{ template: 'antd-timeline-item', props: { title: 'Event title' }, follow: { size: 'size' } }], start: 3,
            propagate: { mode: 'mode' },
            // Every second item of an alternate Timeline turns; the last draws no tail (a pending item after it keeps its tail on).
            stripeBy: { prop: 'alternated', when: 'alternates' },
            lastBy: { prop: 'last', unless: 'pending' },
        },
        {
            id: 'pendingItem', name: 'Pending', description: 'The pending item at the end', holds: 'instance', accepts: ['antd-timeline-item'], onlyAccepts: true, min: 0, max: 1, showEmpty: true, layout: 'vertical', fill: true, fillCounter: true, parent: 'pendingBox', shownWhen: { prop: 'pending', is: true },
            seed: [{ template: 'antd-timeline-item', props: { pending: true, last: true }, follow: { size: 'size' } }],
            propagate: { mode: 'mode', pendingText: 'title' },
        },
    ],
    tokens: {},
    tokenKinds: {},
    tokenRoles: {},
    persistentStates: {},
    previewStates: {},
    statePseudo: {},
    parts: [],
    playOnly: [],
    display: {},
    events: [],
};
