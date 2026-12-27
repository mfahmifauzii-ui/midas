import { DEFAULT_SIZE_MODE, SIZE_MODES } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Calendar Row (antd v6 picker table row): one row of a Calendar's grid, `columns` Day Cells in a line (7 in the day view, 3 in the month and year views), each taking an equal
// share of the row as antd's fixed table does. The Calendar sets the columns and whether its cells are wide (a month or a year); the cells' labels are the Calendar's too.
// A count box: no Plus. Size follows the Calendar's through the cells.

/** @type {TemplateSchema} */
export const CALENDAR_ROW = {
    id: 'antd-calendar-row',
    name: 'Calendar Row',
    element: { tag: 'div', attrs: { role: 'row', 'data-cal-row': '' }, blockClickProps: [] },
    anatomy: [
        { id: 'cellsBox', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center', fill: true },
    ],
    icons: [],
    rootLayout: 'horizontal',
    rootAlign: 'center',
    rootPrimaryAlign: 'start',
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        columns: { source: 'literal', type: 'number', default: 7 },
        // The month and year views: the cells are wide (set by the Calendar).
        wide: { source: 'literal', type: 'boolean', default: false },
        // A fullscreen Calendar: the cells are antd's date blocks (set by the Calendar).
        full: { source: 'literal', type: 'boolean', default: false },
    },
    slots: [
        { id: 'cells', name: 'Cell', description: 'The cells of the row', holds: 'instance', accepts: ['antd-day-cell'], onlyAccepts: true, min: 1, showEmpty: true, layout: 'horizontal', box: 'cellsBox', seed: [{ template: 'antd-day-cell', fill: true, follow: { size: 'size' } }], count: 'columns', propagate: { wide: 'wide', full: 'full' } },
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
