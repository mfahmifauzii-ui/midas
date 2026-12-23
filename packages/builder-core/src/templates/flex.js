/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Flex (antd Flex): a flex box of anything. Vertical (orientation), Wrap, Justify, Align and the preset Gap write the items frame. It has no Size.
// `component` and `flex` are the export's code props (the canvas sizes the layer by Hug, Fill and Fixed); a custom gap is a change of the variable.

/** @type {TemplateSchema} */
export const FLEX = {
    id: 'antd-flex',
    name: 'Flex',
    element: { tag: 'div', attrs: {}, blockClickProps: [], codeProps: true },
    anatomy: [
        { id: 'items', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'stretch', fill: true, fillV: true },
    ],
    icons: [],
    rootLayout: 'vertical',
    rootAlign: 'start',
    rootPrimaryAlign: 'start',
    // antd's Flex is a block: it has a width of its own for Justify to share out.
    rootWidth: 400,
    // A block, as antd's: the export fills its parent, and the width above is the canvas's own.
    rootBlock: true,
    props: {
        orientation: { source: 'literal', type: 'enum', options: ['horizontal', 'vertical'], labels: { horizontal: 'Horizontal', vertical: 'Vertical' }, default: 'horizontal', node: { key: 'items', field: 'layout' } },
        wrap: { source: 'literal', type: 'boolean', default: false, node: { key: 'items', field: 'layoutWrap' } },
        // antd's wrap='wrap-reverse': the lines stack from the far side.
        wrapReverse: { source: 'literal', type: 'boolean', default: false, visibleIf: { prop: 'wrap', is: true }, node: { key: 'items', field: 'wrapReverse' } },
        justify: { source: 'literal', type: 'enum', options: ['start', 'center', 'end', 'space-between', 'space-around', 'space-evenly'], labels: { start: 'Start', center: 'Center', end: 'End', 'space-between': 'Space between', 'space-around': 'Space around', 'space-evenly': 'Space evenly' }, default: 'start', node: { key: 'items', field: 'justify' } },
        // antd leaves align unset, which CSS stretches.
        align: { source: 'literal', type: 'enum', options: ['stretch', 'start', 'center', 'end', 'baseline'], labels: { stretch: 'Stretch', start: 'Start', center: 'Center', end: 'End', baseline: 'Baseline' }, default: 'stretch', node: { key: 'items', field: 'counterAlign', values: { stretch: 'stretch', start: 'start', center: 'center', end: 'end', baseline: 'baseline' } } },
        gap: { source: 'variable', collection: 'Flex Gap', modes: ['none', 'small', 'medium', 'large'], defaultMode: 'none' },
    },
    slots: [
        {
            id: 'content', name: 'Content', description: 'The laid out content: anything', holds: 'content', min: 0, start: 3, showEmpty: true,
            layout: 'horizontal', box: 'items', seed: [{ template: 'button', props: { label: 'Button' } }],
        },
    ],
    tokens: { fromGap: ['gap'] },
    tokenKinds: { gap: 'length' },
    // antd's small (8), middle (16) and large (24).
    tokenRoles: { gap: { none: 'space-0', small: 'space-8', medium: 'space-16', large: 'space-24', default: 'space-0' } },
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
