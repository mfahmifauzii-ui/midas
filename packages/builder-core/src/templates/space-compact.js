import { DEFAULT_SIZE_MODE, SIZE_MODES } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Space.Compact (antd): form controls joined into one bar. The items overlap by one border width and the corners where two of them meet are
// square (`joint`); Orientation stacks them across or down; Block takes the parent's width. The items follow the Size they are made in.
// A Compact may hold another Compact.

const INNER_BOXES = ['antd-select-trigger', 'antd-date-picker-trigger', 'antd-time-picker-trigger', 'antd-cascader-trigger'];
const ITEMS = ['button', 'icon-button', 'input', 'inputnumber', 'antd-search', 'antd-select', 'antd-cascader', 'antd-autocomplete', 'antd-date-picker', 'antd-time-picker', 'antd-space-addon', 'antd-space-compact'];

/** @type {TemplateSchema} */
export const SPACE_COMPACT = {
    id: 'antd-space-compact',
    name: 'Space Compact',
    element: { tag: 'div', attrs: {}, blockClickProps: [] },
    // `joint` on the box: the canvas squares the meeting corners of its items (the same rule the stylesheet writes from `joint` below).
    anatomy: [
        { id: 'items', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'stretch', joint: true },
    ],
    // The box of an item that is drawn inside it (a Select's trigger); any other item draws its own root.
    joint: { box: 'items', prop: 'orientation', inner: INNER_BOXES },
    icons: [],
    rootLayout: 'vertical',
    rootAlign: 'start',
    rootPrimaryAlign: 'start',
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        orientation: { source: 'literal', type: 'enum', options: ['horizontal', 'vertical'], labels: { horizontal: 'Horizontal', vertical: 'Vertical' }, default: 'horizontal', node: { key: 'items', field: 'layout' } },
        block: { source: 'literal', type: 'boolean', default: false, node: { key: 'root', field: 'widthSizing', values: { true: 'fill', false: 'hug' } } },
    },
    slots: [
        {
            id: 'content', name: 'Content', description: 'The joined controls', holds: 'instance', accepts: ITEMS, onlyAccepts: true, min: 0, showEmpty: true,
            layout: 'horizontal', box: 'items',
            seed: [
                { template: 'antd-space-addon', follow: { size: 'size' } },
                { template: 'input', follow: { size: 'size' } },
                { template: 'button', props: { label: 'Button' }, follow: { size: 'size' } },
            ],
        },
    ],
    tokens: { fromSize: ['gap'] },
    tokenKinds: { gap: 'length' },
    tokenRoles: { gap: 'gap-overlap' },
    persistentStates: {},
    previewStates: {},
    statePseudo: {},
    parts: [],
    playOnly: [],
    display: { items: { gap: 'gap' } },
    events: [],
};
