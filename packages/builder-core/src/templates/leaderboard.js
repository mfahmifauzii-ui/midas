import { DEFAULT_SIZE_MODE, SIZE_MODES } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Leaderboard (Modula WDS Leaderboard): a ranking, a column of Leaderboard Entry instances, five to start; the Plus row adds one. The places are numbered from 1 by place (Show rank) and the
// top places take the highlight (Highlight top: how many, none at 0). A new entry takes the leaderboard's Size (creation only). Ant Design structure only.

/** @type {TemplateSchema} */
export const LEADERBOARD = {
    id: 'antd-leaderboard',
    name: 'Leaderboard',
    element: { tag: 'ol', attrs: {}, blockClickProps: [] },
    anatomy: [{ id: 'itemsBox', kind: 'frame', layout: 'vertical', primaryAlign: 'start', counterAlign: 'start' }],
    icons: [],
    rootLayout: 'vertical',
    rootAlign: 'start',
    rootPrimaryAlign: 'start',
    rootWidth: 360,
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        showRank: { source: 'literal', type: 'boolean', default: true },
        highlightTop: { source: 'literal', type: 'number', default: 3 },
    },
    slots: [
        {
            id: 'items', name: 'Entry', description: 'The places of the ranking', holds: 'instance', accepts: ['antd-leaderboard-entry'], onlyAccepts: true, min: 1, start: 5, showEmpty: true, fill: true,
            layout: 'vertical', box: 'itemsBox', seed: [{ template: 'antd-leaderboard-entry', follow: { size: 'size' } }],
            propagate: { showRank: 'showRank' },
            highlightBy: { prop: 'highlighted', count: 'highlightTop' },
            numberBy: { prop: 'rank', when: 'showRank' },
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
