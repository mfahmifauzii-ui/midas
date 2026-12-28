import { BREAKPOINTS } from '../geometry/grid.js';
import { typographyBase } from './typography-base.js';
import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder, spaceLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Descriptions Item (antd Descriptions.Item): a label over or beside its content. `span` is the places it takes in a row ('filled' takes the rest of it);
// the Descriptions that holds it lays the rows out. Layout, colon and Size follow the Descriptions.

const DESCRIPTIONS_SPANS_BASE = ['1', '2', '3', '4', 'filled'];
const atBreakpoints = Object.fromEntries(BREAKPOINTS.map(([name, min]) => [`span${name}`, { source: 'literal', type: 'enum', options: ['', ...DESCRIPTIONS_SPANS_BASE], labels: { '': 'inherit' }, default: '', group: `Span · ≥ ${min}px`, label: name.toLowerCase() }]));

const base = typographyBase({ dimension: 'size' });


/** @type {TemplateSchema} */
export const DESCRIPTIONS_ITEM = {
    id: 'antd-descriptions-item',
    name: 'Descriptions Item',
    primarySlot: 'label',
    sampleProps: { label: 'Label', content: 'Content' },
    element: { tag: 'div', attrs: {}, blockClickProps: [] },
    anatomy: [
        // The label cell and the content cell. Bordered fills the label cell and lets the root's fill show between the two as a line.
        { id: 'labelBox', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'start', fillV: true },
        { ...base.anatomy.label, parent: 'labelBox', shownWhen: { prop: 'label', empty: false } },
        { id: 'colon', kind: 'text', parent: 'labelBox', optional: true, managed: true, typography: 'label', defaultText: ':', shownWhen: { all: [{ prop: 'colon', is: true }, { prop: 'bordered', is: false }] } },
        { id: 'contentBox', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'start', fill: true, fillV: true },
        { id: 'content', kind: 'text', parent: 'contentBox', fill: true, typography: 'content', optional: true, managed: true, shownWhen: { prop: 'content', empty: false } },
    ],
    icons: [],
    rootLayout: 'horizontal',
    rootAlign: 'start',
    rootPrimaryAlign: 'start',
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        label: { source: 'literal', type: 'string', default: 'Label', node: { key: 'label', field: 'text' } },
        content: { source: 'literal', type: 'string', default: 'Content', node: { key: 'content', field: 'text' } },
        span: { source: 'literal', type: 'enum', options: DESCRIPTIONS_SPANS_BASE, default: '1' },
        ...atBreakpoints,
        layout: { source: 'literal', type: 'enum', options: ['horizontal', 'vertical'], default: 'horizontal', node: { key: 'root', field: 'layout' }, nodes: [{ key: 'labelBox', field: 'widthSizing', values: { horizontal: 'hug', vertical: 'fill' } }] },
        colon: { source: 'literal', type: 'boolean', default: true },
        bordered: { source: 'literal', type: 'boolean', default: false },
    },
    tokens: { fromSize: ['gap', 'labelTypography', 'contentTypography', 'fg', 'fg-secondary', 'cellBg', 'labelBg', 'contentBg', 'cellPaddingX', 'cellPaddingY', 'labelWidth', 'gapBordered', 'fg-secondaryBordered', 'cellBgBordered', 'labelBgBordered', 'contentBgBordered', 'cellPaddingXBordered', 'cellPaddingYBordered', 'labelWidthBordered'] },
    tokenKinds: {
        gap: 'length', labelTypography: 'typography', contentTypography: 'typography', fg: 'color', 'fg-secondary': 'color',
        cellBg: 'color', labelBg: 'color', contentBg: 'color', cellPaddingX: 'length', cellPaddingY: 'length', labelWidth: 'length',
        gapBordered: 'length', 'fg-secondaryBordered': 'color', cellBgBordered: 'color', labelBgBordered: 'color', contentBgBordered: 'color', cellPaddingXBordered: 'length', cellPaddingYBordered: 'length', labelWidthBordered: 'length',
    },
    tokenRoles: {
        gap: spaceLadder([4, 4, 8, 8, 8]),
        labelTypography: roleLadder(['text-sm', 'text-base', 'text-base', 'text-lg', 'text-lg']),
        contentTypography: roleLadder(['text-sm', 'text-base', 'text-base', 'text-lg', 'text-lg']),
        fg: 'fg',
        'fg-secondary': 'fg-tertiary',
        cellBg: 'transparent', labelBg: 'transparent', contentBg: 'transparent',
        cellPaddingX: 'space-0', cellPaddingY: 'space-0', labelWidth: 'space-0',
        // Bordered (antd's table): the root's fill shows through the gap as the line between the two cells. The label column is at least this wide, so short labels line up.
        gapBordered: 'border-width', 'fg-secondaryBordered': 'fg-secondary', cellBgBordered: 'border-secondary', labelBgBordered: 'bg-subtle', contentBgBordered: 'bg',
        cellPaddingXBordered: spaceLadder([8, 8, 12, 16, 24]),
        cellPaddingYBordered: spaceLadder([4, 4, 8, 12, 16]),
        labelWidthBordered: spaceLadder([96, 120, 160, 160, 160]),
    },
    persistentStates: {
        bordered: { prop: 'bordered', tokens: { 'fg-secondary': 'fg-secondaryBordered', gap: 'gapBordered', cellBg: 'cellBgBordered', labelBg: 'labelBgBordered', contentBg: 'contentBgBordered', cellPaddingX: 'cellPaddingXBordered', cellPaddingY: 'cellPaddingYBordered', labelWidth: 'labelWidthBordered' }, marker: true },
    },
    previewStates: {},
    statePseudo: { bordered: '[data-bordered]' },
    parts: [],
    playOnly: [],
    display: {
        root: { fill: 'cellBg', gap: 'gap' },
        labelBox: { fill: 'labelBg', paddingX: 'cellPaddingX', paddingY: 'cellPaddingY', minWidth: 'labelWidth' },
        contentBox: { fill: 'contentBg', paddingX: 'cellPaddingX', paddingY: 'cellPaddingY' },
        label: { fill: 'fg-secondary', typography: 'labelTypography' },
        colon: { fill: 'fg-secondary', typography: 'labelTypography' },
        content: { fill: 'fg', typography: 'contentTypography' },
    },
    events: [],
};
