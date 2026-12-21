import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// CellValue (WDS CellValue, structure from Modula): the content of a table or detail cell, in one of three forms chosen by Kind: plain text, one or more Tags (Modula's
// badges, each with its own Color), or a Rating. Size sets the text style and the gap between the tags. Only the look is here: Modula's formats (date, currency, percent, yes
// or no) are a formatter of the data, so such a value is typed as the text. Each form exists on the canvas only while its Kind is chosen.

/** @type {TemplateSchema} */
export const CELL_VALUE = {
    id: 'antd-cell-value',
    name: 'CellValue',
    primarySlot: 'value',
    sampleProps: { value: 'Value' },
    element: { tag: 'div', attrs: {}, blockClickProps: [] },
    anatomy: [
        { id: 'value', name: 'Value', kind: 'text', optional: true, managed: true, typography: 'value', shownWhen: { prop: 'kind', is: 'text' } },
        { id: 'badgesBox', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center', managed: true, shownWhen: { prop: 'kind', is: 'badge' } },
        { id: 'ratingBox', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center', managed: true, shownWhen: { prop: 'kind', is: 'rating' } },
    ],
    icons: [],
    rootLayout: 'horizontal',
    rootAlign: 'center',
    rootPrimaryAlign: 'start',
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        kind: { source: 'literal', type: 'enum', options: ['text', 'badge', 'rating'], default: 'text', control: 'segmented' },
        value: { source: 'literal', type: 'string', default: 'Value', node: { key: 'value', field: 'text' }, visibleIf: { prop: 'kind', is: 'text' }, remembered: true },
    },
    slots: [
        {
            id: 'badges', name: 'Badge', description: 'The tags of the cell', holds: 'instance', accepts: ['antd-tag'], onlyAccepts: true, min: 0, showEmpty: false, layout: 'horizontal', box: 'badgesBox',
            seed: [{ template: 'antd-tag', props: { label: 'Status' }, follow: { size: 'size' } }], start: 1,
        },
        {
            id: 'rating', name: 'Rating', description: 'The stars of the cell', holds: 'instance', accepts: ['antd-rating'], onlyAccepts: true, min: 0, max: 1, showEmpty: false, layout: 'horizontal', parent: 'ratingBox',
            seed: [{ template: 'antd-rating', follow: { size: 'size' } }],
        },
    ],
    tokens: { fromSize: ['fg', 'gap', 'valueTypography'] },
    tokenKinds: { fg: 'color', gap: 'length', valueTypography: 'typography' },
    tokenRoles: {
        fg: 'fg',
        gap: roleLadder(['gap-xs', 'gap-xs', 'gap-xs', 'gap-sm', 'gap-sm']),
        valueTypography: roleLadder(['text-xs', 'text-sm', 'text-base', 'text-base', 'text-lg']),
    },
    persistentStates: {},
    previewStates: {},
    statePseudo: {},
    parts: [],
    playOnly: [],
    display: {
        value: { fill: 'fg', typography: 'valueTypography' },
        badgesBox: { gap: 'gap' },
    },
    events: [],
};
