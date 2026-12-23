/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Row (antd Row): a wrapping row of Cols on a 24 column grid. The gutter is the space between columns (canvas, Play and export lay it out as
// antd's padding gutters do, see geometry/grid.js). Justify, Align and Wrap write the columns frame. It has no Size.

const GUTTERS = ['none', 'small', 'medium', 'large', 'xlarge'];
// antd's usual gutters: 0, 8, 16, 24 and 32.
const GUTTER_ROLES = { ...Object.fromEntries(['space-0', 'space-8', 'space-16', 'space-24', 'space-32'].map((role, i) => [GUTTERS[i], role])), default: 'space-0' };

/** @type {TemplateSchema} */
export const ROW = {
    id: 'antd-row',
    name: 'Row',
    element: { tag: 'div', attrs: {}, blockClickProps: [] },
    anatomy: [
        { id: 'cols', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'stretch', fill: true, columnRow: true },
    ],
    icons: [],
    rootLayout: 'vertical',
    rootAlign: 'start',
    rootPrimaryAlign: 'start',
    rootWidth: 960,
    props: {
        gutter: { source: 'variable', collection: 'Row Gutter', modes: GUTTERS, defaultMode: 'none' },
        rowGutter: { source: 'variable', collection: 'Row Gutter Y', modes: GUTTERS, defaultMode: 'none' },
        justify: { source: 'literal', type: 'enum', options: ['start', 'center', 'end', 'space-between', 'space-around', 'space-evenly'], labels: { start: 'Start', center: 'Center', end: 'End', 'space-between': 'Space between', 'space-around': 'Space around', 'space-evenly': 'Space evenly' }, default: 'start', node: { key: 'cols', field: 'justify' } },
        align: { source: 'literal', type: 'enum', options: ['stretch', 'top', 'middle', 'bottom'], labels: { stretch: 'Stretch', top: 'Top', middle: 'Middle', bottom: 'Bottom' }, default: 'stretch', node: { key: 'cols', field: 'counterAlign', values: { stretch: 'stretch', top: 'start', middle: 'center', bottom: 'end' } } },
        wrap: { source: 'literal', type: 'boolean', default: true, node: { key: 'cols', field: 'layoutWrap' } },
    },
    slots: [
        {
            id: 'items', name: 'Col', description: 'The columns of the row', holds: 'instance', accepts: ['antd-col'], onlyAccepts: true, min: 0, start: 2, showEmpty: true,
            layout: 'horizontal', box: 'cols', seed: [{ template: 'antd-col', props: { span: 12 } }],
        },
    ],
    tokens: { fromGutter: ['gutter'], fromRowGutter: ['rowGutter'] },
    tokenKinds: { gutter: 'length', rowGutter: 'length' },
    tokenRoles: { gutter: GUTTER_ROLES, rowGutter: GUTTER_ROLES },
    persistentStates: {},
    previewStates: {},
    statePseudo: {},
    parts: [],
    playOnly: [],
    display: {
        cols: { gap: 'gutter', gapCross: 'rowGutter' },
    },
    events: [],
};
