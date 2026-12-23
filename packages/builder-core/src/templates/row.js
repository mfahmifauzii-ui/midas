import { BREAKPOINTS, ROW_ALIGN, ROW_OPTIONS } from '../geometry/grid.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Row (antd Row): a wrapping row of Cols on a 24 column grid. The gutter is the space between columns (canvas, Play and export lay it out as
// antd's padding gutters do, see geometry/grid.js). Justify, Align and Wrap write the columns frame. It has no Size.

const GUTTERS = ROW_OPTIONS.gutter;
/** antd's responsive props: each takes over from its breakpoint's width up. */
const atBreakpoints = () => Object.fromEntries(BREAKPOINTS.flatMap(([name, min]) => {
    const group = min ? `${name.toLowerCase()} · ≥ ${min}px` : name.toLowerCase();
    const at = (prop, label, options, labels) => [prop + name, { source: 'literal', type: 'enum', options: ['inherit', ...options], labels: { inherit: 'Inherit', ...labels }, default: 'inherit', group, label, node: { key: 'cols', field: `at${prop[0].toUpperCase()}${prop.slice(1)}${name}` } }];
    return [
        at('gutter', 'Gutter', GUTTERS, GUTTER_LABELS),
        at('rowGutter', 'Row gutter', GUTTERS, GUTTER_LABELS),
        at('justify', 'Justify', Object.keys(JUSTIFY_LABELS), JUSTIFY_LABELS),
        at('align', 'Align', Object.keys(ALIGN_LABELS), ALIGN_LABELS),
    ];
}));
const GUTTER_LABELS = { none: 'None', small: 'Small', medium: 'Medium', large: 'Large', xlarge: 'Extra large' };
const JUSTIFY_LABELS = { start: 'Start', center: 'Center', end: 'End', 'space-between': 'Space between', 'space-around': 'Space around', 'space-evenly': 'Space evenly' };
const ALIGN_LABELS = { stretch: 'Stretch', top: 'Top', middle: 'Middle', bottom: 'Bottom' };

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
    // A block, as antd's: the export fills its parent, and the width above is the canvas's own.
    rootBlock: true,
    props: {
        gutter: { source: 'variable', collection: 'Row Gutter', modes: GUTTERS, defaultMode: 'none' },
        rowGutter: { source: 'variable', collection: 'Row Gutter Y', modes: GUTTERS, defaultMode: 'none' },
        justify: { source: 'literal', type: 'enum', options: Object.keys(JUSTIFY_LABELS), labels: JUSTIFY_LABELS, default: 'start', node: { key: 'cols', field: 'justify' } },
        align: { source: 'literal', type: 'enum', options: Object.keys(ALIGN_LABELS), labels: ALIGN_LABELS, default: 'stretch', node: { key: 'cols', field: 'counterAlign', values: ROW_ALIGN } },
        wrap: { source: 'literal', type: 'boolean', default: true, node: { key: 'cols', field: 'layoutWrap' } },
        ...atBreakpoints(),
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
