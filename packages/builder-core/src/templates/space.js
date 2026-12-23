import { SIZE_MODES, spaceLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Space (antd Space): a row or a column of anything, with the gap of its Size between the items. Orientation, Align and Wrap write the items frame.
// Not built: separator (a Divider would have to turn with the orientation), baseline align, Space.Compact and Space.Addon.

/** @type {TemplateSchema} */
export const SPACE = {
    id: 'antd-space',
    name: 'Space',
    element: { tag: 'div', attrs: {}, blockClickProps: [] },
    anatomy: [
        { id: 'items', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center' },
    ],
    icons: [],
    rootLayout: 'vertical',
    rootAlign: 'start',
    rootPrimaryAlign: 'start',
    props: {
        // antd's small (8) is the default; md is its middle (16), lg its large (24).
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: 'sm', standard: true },
        orientation: { source: 'literal', type: 'enum', options: ['horizontal', 'vertical'], labels: { horizontal: 'Horizontal', vertical: 'Vertical' }, default: 'horizontal', node: { key: 'items', field: 'layout' } },
        align: { source: 'literal', type: 'enum', options: ['start', 'center', 'end'], labels: { start: 'Start', center: 'Center', end: 'End' }, default: 'center', node: { key: 'items', field: 'counterAlign', values: { start: 'start', center: 'center', end: 'end' } } },
        wrap: { source: 'literal', type: 'boolean', default: false, node: { key: 'items', field: 'layoutWrap' } },
    },
    slots: [
        {
            id: 'content', name: 'Content', description: 'The spaced content: anything', holds: 'content', min: 0, start: 3, showEmpty: true,
            layout: 'horizontal', box: 'items', seed: [{ template: 'button', props: { label: 'Button' } }],
        },
    ],
    tokens: { fromSize: ['gap'] },
    tokenKinds: { gap: 'length' },
    tokenRoles: { gap: { ...spaceLadder([4, 8, 16, 24, 32]), default: 'space-8' } },
    persistentStates: {},
    previewStates: {},
    statePseudo: {},
    parts: [],
    playOnly: [],
    display: {
        items: { gap: 'gap' },
    },
    events: [],
};
