import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Steps (antd Steps): a row of Steps, three to start; the Plus row adds one. Current is the index of the current step: the ones before it finish, the current one takes
// Status (antd's: process unless wait, finish or error), the ones after wait; a step set to error keeps it. Initial is the number of the first step, the steps numbered
// by place. Direction runs them across or down (the steps follow it); Progress dot draws each step as a dot. The last step draws no tail. Size sets the gap; a new
// step takes the Size. Not built: labelPlacement vertical, type navigation and inline, percent, and a step a click selects (onChange).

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
        numbered: { source: 'literal', type: 'boolean', default: true, derived: { when: { prop: 'progressDot', is: false } } },
    },
    slots: [
        {
            id: 'items', name: 'Step', description: 'The steps', holds: 'instance', accepts: ['antd-step'], onlyAccepts: true, min: 1, showEmpty: true,
            layout: 'horizontal', box: 'itemsBox', seed: [{ template: 'antd-step', props: { title: 'Step title' }, follow: { size: 'size' } }], start: 3,
            // The steps run the way the Steps do, draw as dots with it, share the row, and take their status and number from their place.
            propagate: { direction: { prop: 'vertical', is: 'vertical' }, progressDot: 'dot' },
            fillCounter: true,
            statusBy: { current: 'current', prop: 'status', status: 'status' },
            numberBy: { prop: 'number', when: 'numbered', start: 'initial' },
            lastBy: { prop: 'last' },
        },
    ],
    tokens: {
        fromSize: ['gap'],
    },
    tokenKinds: { gap: 'length' },
    tokenRoles: {
        gap: roleLadder(['gap-xs', 'gap-sm', 'gap', 'gap-lg', 'gap-xl']),
    },
    persistentStates: {},
    previewStates: {},
    statePseudo: {},
    parts: [],
    playOnly: [],
    display: {
        itemsBox: { gap: 'gap' },
    },
    events: [],
};
