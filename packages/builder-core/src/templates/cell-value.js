import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// CellValue (WDS CellValue, structure from Modula): the content of a table or detail cell, in one of three forms chosen by Kind: plain text, one or more Tags (Modula's
// badges, each with its own Color; the slot starts with one and more are put in from the Design tab), a Rating, or actions (the Table's action column: an Icon Button,
// a Button or a Dropdown Menu; it starts with a text Icon Button). Size sets the text style. Only the look is here: Modula's formats (date, currency, percent, yes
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
        { id: 'actionsBox', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center', managed: true, shownWhen: { prop: 'kind', is: 'action' } },
    ],
    icons: [],
    rootLayout: 'horizontal',
    rootAlign: 'center',
    rootPrimaryAlign: 'start',
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        kind: { source: 'literal', type: 'enum', options: ['text', 'badge', 'rating', 'action'], default: 'text' },
        value: { source: 'literal', type: 'string', default: 'Value', node: { key: 'value', field: 'text' }, visibleIf: { prop: 'kind', is: 'text' }, remembered: true },
    },
    slots: [
        {
            id: 'badges', name: 'Badge', description: 'The tags of the cell', holds: 'instance', accepts: ['antd-tag'], onlyAccepts: true, min: 0, showEmpty: true, layout: 'horizontal', parent: 'badgesBox',
            seed: [{ template: 'antd-tag', props: { label: 'Status' }, follow: { size: 'size' } }],
        },
        {
            id: 'rating', name: 'Rating', description: 'The stars of the cell', holds: 'instance', accepts: ['antd-rating'], onlyAccepts: true, min: 0, max: 1, showEmpty: false, layout: 'horizontal', parent: 'ratingBox',
            seed: [{ template: 'antd-rating', follow: { size: 'size' } }],
        },
        {
            id: 'actions', name: 'Action', description: 'The buttons of the cell', holds: 'instance', accepts: ['icon-button', 'button', 'antd-dropdown-menu'], onlyAccepts: true, min: 0, showEmpty: true, layout: 'horizontal', parent: 'actionsBox',
            seed: [{ template: 'icon-button', icon: 'ellipsis', modes: { variant: 'text' }, follow: { size: 'size' } }],
        },
    ],
    tokens: { fromSize: ['fg', 'valueTypography'] },
    tokenKinds: { fg: 'color', valueTypography: 'typography' },
    tokenRoles: {
        fg: 'fg',
        valueTypography: roleLadder(['text-xs', 'text-sm', 'text-base', 'text-base', 'text-lg']),
    },
    persistentStates: {},
    previewStates: {},
    statePseudo: {},
    parts: [],
    playOnly: [],
    display: {
        value: { fill: 'fg', typography: 'valueTypography' },
    },
    events: [],
};
