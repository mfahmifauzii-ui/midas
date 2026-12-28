import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder, spaceLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Segmented (antd Segmented): a filled track holding Segments, one selected. A new one starts with three, the first selected, and the Plus row adds one. Size sets the
// track's padding and radius; the segments take their Size. Block makes the track fill its parent and the segments share it equally; Vertical stacks them; Shape round
// makes the track and the segments pills; Disabled mutes every segment. Use it to switch a view, Tabs when it controls panels.

/** @type {TemplateSchema} */
export const SEGMENTED = {
    id: 'antd-segmented',
    name: 'Segmented',
    element: { tag: 'div', attrs: { role: 'radiogroup' }, blockClickProps: [] },
    anatomy: [
        { id: 'itemsBox', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center', fill: true },
    ],
    icons: [],
    rootLayout: 'horizontal',
    rootAlign: 'center',
    rootPrimaryAlign: 'start',
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        block: { source: 'literal', type: 'boolean', default: false, node: { key: 'root', field: 'widthSizing', values: { true: 'fill', false: 'hug' } } },
        vertical: { source: 'literal', type: 'boolean', default: false, node: { key: 'itemsBox', field: 'layout', values: { true: 'vertical', false: 'horizontal' } } },
        shape: { source: 'literal', type: 'enum', options: ['default', 'round'], labels: { default: 'Default', round: 'Round' }, default: 'default', control: 'segmented' },
        disabled: { source: 'literal', type: 'boolean', default: false },
        round: { source: 'literal', type: 'boolean', default: false, derived: { when: { prop: 'shape', is: 'round' } } },
    },
    slots: [
        {
            id: 'items', name: 'Segment', description: 'The choices of the track', holds: 'instance', accepts: ['antd-segment'], onlyAccepts: true, min: 1, showEmpty: true,
            layout: 'horizontal', box: 'itemsBox', seed: [{ template: 'antd-segment', props: { label: 'Option' }, follow: { size: 'size' } }], start: 3,
            // The export takes antd's options and value (one segment is selected).
            checks: 'selected', single: true,
            // The first segment is selected at creation, and one stays selected.
            selected: 'selected',
            // Block is the segments' own Fill and Vertical makes each fill the column; Shape and Disabled are copied to every segment (and to a new one).
            propagate: { block: 'fill', vertical: 'stacked', shape: 'shape', disabled: 'disabled' },
        },
    ],
    tokens: {
        fromSize: ['bg', 'padding', 'gap', 'radius', 'radiusRound'],
    },
    tokenKinds: { bg: 'color', padding: 'length', gap: 'length', radius: 'length', radiusRound: 'length' },
    // antd: the track 2 inside (lg 4); here 2 at every Size.
    tokenRoles: {
        bg: 'bg-subtle',
        padding: 'space-2',
        gap: 'space-0',
        radius: roleLadder(['radius-sm', 'radius-sm', 'radius', 'radius-lg', 'radius-lg']),
        radiusRound: 'radius-full',
    },
    persistentStates: { round: { prop: 'round', tokens: { radius: 'radiusRound' }, marker: true } },
    previewStates: {},
    statePseudo: { round: '[data-round]' },
    parts: [],
    playOnly: [],
    display: {
        root: { fill: 'bg', radius: 'radius', paddingX: 'padding', paddingY: 'padding' },
        itemsBox: { gap: 'gap' },
    },
    events: [],
};
