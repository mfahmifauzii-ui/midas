import { DEFAULT_SIZE_MODE, SIZE_MODES } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Mini Table (Modula WDS MiniTable, a P2 data component): the Table reused and simplified for reading: a header row over body rows of plain text, in the Table's own Table Row and Table Cell
// instances. It has no toolbar, sorting, selection, pagination, views or pinned columns: only Size (the compact step by default) and the rows. Col adds a column to every row and Plus a
// row. A cell with nothing to say takes the text the designer types (Modula's emptyText "-"). The rows follow the Size they were made in (creation only). Ant Design structure only.

/** @type {TemplateSchema} */
export const MINI_TABLE = {
    id: 'antd-mini-table',
    name: 'Mini Table',
    element: { tag: 'div', attrs: { role: 'table' }, blockClickProps: [] },
    anatomy: [
        { id: 'headBox', kind: 'frame', layout: 'vertical', primaryAlign: 'start', counterAlign: 'start', fill: true },
        { id: 'rowsBox', kind: 'frame', layout: 'vertical', primaryAlign: 'start', counterAlign: 'start', fill: true },
    ],
    icons: [],
    rootLayout: 'vertical',
    rootAlign: 'start',
    rootPrimaryAlign: 'start',
    rootWidth: 512,
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: 'sm', standard: true },
    },
    slots: [
        {
            id: 'head', name: 'Header', description: 'The header row', holds: 'instance', accepts: ['antd-table-row'], onlyAccepts: true, min: 1, max: 1, start: 1, showEmpty: true,
            layout: 'vertical', box: 'headBox', fill: true, columns: 'cells', seed: [{ template: 'antd-table-row', props: { header: true, cellValues: false }, follow: { size: 'size' } }],
        },
        {
            id: 'rows', name: 'Row', description: 'The rows of the table', holds: 'instance', accepts: ['antd-table-row'], onlyAccepts: true, min: 0, start: 2, showEmpty: true,
            layout: 'vertical', box: 'rowsBox', fill: true, columns: 'cells', seed: [{ template: 'antd-table-row', props: { cellValues: false }, follow: { size: 'size' } }],
        },
    ],
    tokens: {},
    tokenKinds: {},
    tokenRoles: {},
    persistentStates: {},
    previewStates: {},
    statePseudo: {},
    parts: [],
    playOnly: [],
    display: {},
    events: [],
};
