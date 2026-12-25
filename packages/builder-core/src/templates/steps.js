import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Steps (antd Steps): a row of Steps, three to start; the Plus row adds one. Current is the index of the current step: the ones before it finish, the current one takes
// Status (antd's: process unless wait, finish or error), the ones after wait; a step set to error keeps it. Initial is the number of the first step, the steps numbered
// by place. Direction runs them across or down (the steps follow it); Progress dot draws each step as a dot. The last step draws no tail. Size sets the gap; a new
// step takes the Size. Label placement vertical puts the labels under the icons, the icons on one line through the row (antd's labelPlacement); Type is antd's default,
// navigation (an arrow between the steps, the current one underlined) or inline (small dots on a line, the titles under them); Percent draws the process step's progress
// ring (antd's percent). Clickable is antd's onChange: a click on a step makes it the current one (Play), and the export calls `onChange` with its place.

/** @type {TemplateSchema} */
export const STEPS = {
    id: 'antd-steps',
    name: 'Steps',
    element: { tag: 'ol', attrs: {}, blockClickProps: [] },
    anatomy: [
        { id: 'itemsBox', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'start', fill: true },
    ],
    icons: [],
    rootLayout: 'horizontal',
    rootAlign: 'start',
    rootPrimaryAlign: 'start',
    rootWidth: 600,
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        direction: { source: 'literal', type: 'enum', options: ['horizontal', 'vertical'], labels: { horizontal: 'Horizontal', vertical: 'Vertical' }, default: 'horizontal', control: 'segmented', node: { key: 'itemsBox', field: 'layout' } },
        current: { source: 'literal', type: 'number', default: 0 },
        status: { source: 'literal', type: 'enum', options: ['wait', 'process', 'finish', 'error'], labels: { wait: 'Wait', process: 'Process', finish: 'Finish', error: 'Error' }, default: 'process' },
        initial: { source: 'literal', type: 'number', default: 0 },
        progressDot: { source: 'literal', type: 'boolean', default: false },
        labelPlacement: { source: 'literal', type: 'enum', options: ['horizontal', 'vertical'], labels: { horizontal: 'Horizontal', vertical: 'Vertical' }, default: 'horizontal', control: 'segmented', visibleIf: { prop: 'direction', is: 'horizontal' } },
        type: { source: 'literal', type: 'enum', options: ['default', 'navigation', 'inline'], labels: { default: 'Default', navigation: 'Navigation', inline: 'Inline' }, default: 'default' },
        // antd's percent: the process step's progress, 0 to 100 (empty draws no ring).
        percent: { source: 'literal', type: 'number', default: null },
        // antd's onChange: a click on a step makes it the current one.
        clickable: { source: 'literal', type: 'boolean', default: false },
        // The steps touch while the labels sit under the icons, so the lines between them join.
        joined: { source: 'literal', type: 'boolean', default: false, derived: { when: { all: [{ prop: 'direction', is: 'horizontal' }, { any: [{ all: [{ prop: 'labelPlacement', is: 'vertical' }, { prop: 'type', is: 'default' }] }, { prop: 'type', is: 'inline' }] }] } } },
        numbered: { source: 'literal', type: 'boolean', default: true, derived: { when: { prop: 'progressDot', is: false } } },
    },
    slots: [
        {
            id: 'items', name: 'Step', description: 'The steps', holds: 'instance', accepts: ['antd-step'], onlyAccepts: true, min: 1, showEmpty: true,
            layout: 'horizontal', box: 'itemsBox', seed: [{ template: 'antd-step', props: { title: 'Step title' }, follow: { size: 'size' } }], start: 3,
            // The steps run the way the Steps do, draw as dots with it, share the row, and take their status and number from their place.
            propagate: { direction: { prop: 'vertical', is: 'vertical' }, progressDot: 'dot', labelPlacement: { prop: 'labelVertical', is: 'vertical' }, type: { prop: 'inline', is: 'inline' }, navType: { from: 'type', prop: 'nav', is: 'navigation' }, percent: 'percent' },
            fillCounter: true,
            statusBy: { current: 'current', prop: 'status', status: 'status', pick: 'clickable' },
            firstBy: { prop: 'first' },
            numberBy: { prop: 'number', when: 'numbered', start: 'initial' },
            lastBy: { prop: 'last' },
        },
    ],
    tokens: {
        fromSize: ['gap', 'gapNone'],
    },
    tokenKinds: { gap: 'length', gapNone: 'length' },
    tokenRoles: {
        gap: roleLadder(['gap-xs', 'gap-sm', 'gap', 'gap-lg', 'gap-xl']),
        gapNone: 'space-0',
    },
    persistentStates: { joined: { prop: 'joined', tokens: { gap: 'gapNone' }, marker: true } },
    previewStates: {},
    statePseudo: { joined: '[data-joined]' },
    parts: [],
    playOnly: [],
    display: {
        itemsBox: { gap: 'gap' },
    },
    events: [],
};
