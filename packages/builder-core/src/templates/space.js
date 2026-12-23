import { SIZE_MODES, spaceLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Space (antd Space): a row or a column of anything, with the gap of its Size between the items. Orientation, Align and Wrap write the items frame.
// Not built: a custom number size (change the variable), Space.Compact and Space.Addon.

/** @type {TemplateSchema} */
export const SPACE = {
    id: 'antd-space',
    name: 'Space',
    element: { tag: 'div', attrs: {}, blockClickProps: [] },
    anatomy: [
        { id: 'items', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center', fill: true },
    ],
    icons: [],
    rootLayout: 'vertical',
    rootAlign: 'start',
    rootPrimaryAlign: 'start',
    props: {
        // antd's small (8) is the default; md is its middle (16), lg its large (24).
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: 'sm', standard: true },
        orientation: { source: 'literal', type: 'enum', options: ['horizontal', 'vertical'], labels: { horizontal: 'Horizontal', vertical: 'Vertical' }, default: 'horizontal', node: { key: 'items', field: 'layout' } },
        // antd's unset Align centres a row and leaves a column at the start.
        align: { source: 'literal', type: 'enum', options: ['auto', 'start', 'center', 'end', 'baseline', 'stretch'], labels: { auto: 'Auto', start: 'Start', center: 'Center', end: 'End', baseline: 'Baseline', stretch: 'Stretch' }, default: 'auto', node: { key: 'items', field: 'counterAlign', values: { auto: { prop: 'orientation', values: { horizontal: 'center', vertical: 'start' } }, start: 'start', center: 'center', end: 'end', baseline: 'baseline', stretch: 'stretch' } } },
        wrap: { source: 'literal', type: 'boolean', default: false, node: { key: 'items', field: 'layoutWrap' } },
        // antd's separator: canvas and Play put a Divider between the items; the export takes any node.
        separator: { source: 'literal', type: 'boolean', default: false },
        // antd's size=[horizontal, vertical]: the gap between wrapped rows, Same = the Size.
        rowSize: { source: 'variable', collection: 'Row Size', modes: ['same', ...SIZE_MODES], defaultMode: 'same' },
    },
    slots: [
        {
            id: 'content', name: 'Content', description: 'The spaced content: anything', holds: 'content', min: 0, start: 3, showEmpty: true,
            layout: 'horizontal', box: 'items', seed: [{ template: 'button', props: { label: 'Button' } }],
            separator: { template: 'antd-divider', prop: 'separator', follow: { size: 'size' }, orient: 'orientation' },
        },
    ],
    tokens: { fromSize: ['gap'], fromRowSize: ['rowGap'] },
    tokenKinds: { gap: 'length', rowGap: 'length' },
    tokenRoles: {
        gap: { ...spaceLadder([4, 8, 16, 24, 32]), default: 'space-8' },
        rowGap: { same: './gap', ...spaceLadder([4, 8, 16, 24, 32]), default: './gap' },
    },
    persistentStates: {},
    previewStates: {},
    statePseudo: {},
    parts: [],
    playOnly: [],
    display: {
        items: { gap: 'gap', gapCross: 'rowGap' },
    },
    events: [],
};
