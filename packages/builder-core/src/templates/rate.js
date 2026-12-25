import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Rate (antd Rate): a row of Rate Stars, Count of them (a count box: no Plus), the first Value filled. Size sets the stars' size and the gap between them; the stars take
// their Size from the Rate's. Play draws the value, a pointer over a star previews it, and a click on a star sets it (with Allow clear, a click on the last filled star
// clears it) unless Disabled is on (fill-play.js); the export draws the value. Not built: allowHalf, character, tooltips, keyboard.

/** @type {TemplateSchema} */
export const RATE = {
    id: 'antd-rate',
    name: 'Rate',
    reportsValue: true,
    element: { tag: 'div', attrs: { role: 'img' }, blockClickProps: [] },
    anatomy: [
        { id: 'starsBox', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center' },
    ],
    icons: [],
    rootLayout: 'horizontal',
    rootAlign: 'center',
    rootPrimaryAlign: 'start',
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        value: { source: 'literal', type: 'number', default: 3 },
        count: { source: 'literal', type: 'number', default: 5 },
        // Allow clear (antd, on by default): a click on the last filled star clears the value.
        allowClear: { source: 'literal', type: 'boolean', default: true },
        // Disabled (antd): the stars show the value and take no click (a read-only rate).
        disabled: { source: 'literal', type: 'boolean', default: false },
    },
    slots: [
        {
            id: 'stars', name: 'Star', description: 'The stars of the row', holds: 'instance', accepts: ['antd-rate-star'], onlyAccepts: true, min: 1, showEmpty: true,
            layout: 'horizontal', box: 'starsBox', seed: [{ template: 'antd-rate-star', follow: { size: 'size' } }], count: 'count',
            // The first `value` stars are filled.
            fillBy: { value: 'value', prop: 'filled', readOnly: 'disabled', clear: 'allowClear' },
        },
    ],
    tokens: { fromSize: ['gap'] },
    tokenKinds: { gap: 'length' },
    tokenRoles: { gap: roleLadder(['gap-xs', 'gap-xs', 'gap-xs', 'gap-sm', 'gap-sm']) },
    persistentStates: {},
    previewStates: {},
    statePseudo: {},
    parts: [],
    playOnly: [],
    display: { starsBox: { gap: 'gap' } },
    events: [],
};
