import { typographyBase } from './typography-base.js';
import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder, spaceLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Descriptions Item (antd Descriptions.Item): a label over or beside its content. `span` is the places it takes in a row ('filled' takes the rest of it);
// the Descriptions that holds it lays the rows out. Layout, colon and Size follow the Descriptions.

const base = typographyBase({ dimension: 'size' });

export const DESCRIPTIONS_SPANS = ['1', '2', '3', '4', 'filled'];

/** @type {TemplateSchema} */
export const DESCRIPTIONS_ITEM = {
    id: 'antd-descriptions-item',
    name: 'Descriptions Item',
    primarySlot: 'label',
    sampleProps: { label: 'Label', content: 'Content' },
    element: { tag: 'div', attrs: {}, blockClickProps: [] },
    anatomy: [
        { id: 'labelBox', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'start' },
        { ...base.anatomy.label, parent: 'labelBox', shownWhen: { prop: 'label', empty: false } },
        { id: 'colon', kind: 'text', parent: 'labelBox', optional: true, managed: true, typography: 'label', defaultText: ':', shownWhen: { prop: 'colon', is: true } },
        { id: 'content', kind: 'text', typography: 'content', optional: true, managed: true, shownWhen: { prop: 'content', empty: false } },
    ],
    icons: [],
    rootLayout: 'horizontal',
    rootAlign: 'start',
    rootPrimaryAlign: 'start',
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        label: { source: 'literal', type: 'string', default: 'Label', node: { key: 'label', field: 'text' } },
        content: { source: 'literal', type: 'string', default: 'Content', node: { key: 'content', field: 'text' } },
        span: { source: 'literal', type: 'enum', options: DESCRIPTIONS_SPANS, default: '1' },
        layout: { source: 'literal', type: 'enum', options: ['horizontal', 'vertical'], default: 'horizontal', node: { key: 'root', field: 'layout' } },
        colon: { source: 'literal', type: 'boolean', default: true },
    },
    tokens: { fromSize: ['gap', 'labelTypography', 'contentTypography', 'fg', 'fg-secondary'] },
    tokenKinds: { gap: 'length', labelTypography: 'typography', contentTypography: 'typography', fg: 'color', 'fg-secondary': 'color' },
    tokenRoles: {
        gap: spaceLadder([4, 4, 8, 8, 8]),
        labelTypography: roleLadder(['text-xs', 'text-xs', 'text-sm', 'text-base', 'text-base']),
        contentTypography: roleLadder(['text-xs', 'text-xs', 'text-sm', 'text-base', 'text-base']),
        fg: 'fg',
        'fg-secondary': 'fg-secondary',
    },
    persistentStates: {},
    previewStates: {},
    statePseudo: {},
    parts: [],
    playOnly: [],
    display: {
        root: { gap: 'gap' },
        label: { fill: 'fg-secondary', typography: 'labelTypography' },
        colon: { fill: 'fg-secondary', typography: 'labelTypography' },
        content: { fill: 'fg', typography: 'contentTypography' },
    },
    events: [],
};
