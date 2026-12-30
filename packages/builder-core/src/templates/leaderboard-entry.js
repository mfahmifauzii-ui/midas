import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder, spaceLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Leaderboard Entry (Modula WDS Leaderboard): one place of a ranking. A lead holds the rank number and the person's Avatar; the name sits over a detail line and the score is at the end.
// Highlighted (the leaderboard sets it for the top places) gives the row the subtle brand fill. The rank text is written by the leaderboard from the entry's place. Size is the five Midas
// steps and the Avatar follows it. Ant Design structure only.

/** @type {TemplateSchema} */
export const LEADERBOARD_ENTRY = {
    id: 'antd-leaderboard-entry',
    name: 'Leaderboard Entry',
    primarySlot: 'name',
    sampleProps: { name: 'Jane Doe', detail: 'Sales team', value: '1,240' },
    element: { tag: 'li', attrs: {}, blockClickProps: [] },
    anatomy: [
        { id: 'lead', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center' },
        // One width for the place, so the avatars and names line up (a "1" is narrower than a "2").
        { id: 'rankBox', kind: 'frame', parent: 'lead', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center', managed: true, shownWhen: { prop: 'showRank', is: true } },
        { id: 'rank', name: 'Rank', kind: 'text', parent: 'rankBox', optional: true, managed: true, typography: 'rank', shownWhen: { prop: 'showRank', is: true } },
        { id: 'textBox', kind: 'frame', layout: 'vertical', primaryAlign: 'start', counterAlign: 'start', fill: true },
        { id: 'name', name: 'Name', kind: 'text', parent: 'textBox', optional: true, managed: true, typography: 'name', shownWhen: { prop: 'name', empty: false } },
        { id: 'detail', name: 'Detail', kind: 'text', parent: 'textBox', optional: true, managed: true, typography: 'note', shownWhen: { prop: 'detail', empty: false } },
        { id: 'value', name: 'Value', kind: 'text', optional: true, managed: true, typography: 'name', shownWhen: { prop: 'value', empty: false } },
    ],
    icons: [],
    rootLayout: 'horizontal',
    rootAlign: 'center',
    rootPrimaryAlign: 'start',
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        name: { source: 'literal', type: 'string', default: 'Jane Doe', node: { key: 'name', field: 'text' } },
        detail: { source: 'literal', type: 'string', default: 'Sales team', node: { key: 'detail', field: 'text' } },
        value: { source: 'literal', type: 'string', default: '1,240', node: { key: 'value', field: 'text' } },
        // The place, written by the leaderboard (numberBy) from 1 on; shown while the leaderboard shows ranks (propagate).
        rank: { source: 'literal', type: 'string', default: '1', node: { key: 'rank', field: 'text' }, visibleIf: { prop: 'showRank', is: true } },
        showRank: { source: 'literal', type: 'boolean', default: true },
        // Set by the leaderboard by place (highlightBy): a top place.
        highlighted: { source: 'literal', type: 'boolean', default: false },
    },
    slots: [
        { id: 'avatar', name: 'Avatar', description: 'The person', holds: 'instance', accepts: ['antd-avatar'], onlyAccepts: true, min: 0, max: 1, showEmpty: true, layout: 'horizontal', parent: 'lead', seedOnCreate: true, seed: [{ template: 'antd-avatar', follow: { size: 'size' } }] },
    ],
    tokens: {
        fromSize: ['gap', 'paddingX', 'paddingY', 'radius', 'rankTypography', 'rankWidth', 'nameTypography', 'noteTypography', 'fgName', 'fgNote', 'fgRank', 'bg', 'bg-highlight'],
    },
    tokenKinds: {
        rankWidth: 'length', gap: 'length', paddingX: 'length', paddingY: 'length', radius: 'length',
        rankTypography: 'typography', nameTypography: 'typography', noteTypography: 'typography',
        fgName: 'color', fgNote: 'color', fgRank: 'color', bg: 'color', 'bg-highlight': 'color',
    },
    tokenRoles: {
        gap: roleLadder(['gap-xs', 'gap-sm', 'gap', 'gap-lg', 'gap-xl']),
        paddingX: spaceLadder([8, 8, 12, 16, 16]),
        paddingY: spaceLadder([4, 6, 8, 10, 12]),
        radius: 'radius',
        rankTypography: roleLadder(['text-xs-strong', 'text-sm-strong', 'text-sm-strong', 'text-base-strong', 'text-lg-strong']),
        nameTypography: roleLadder(['text-xs-strong', 'text-sm-strong', 'text-sm-strong', 'text-base-strong', 'text-lg-strong']),
        noteTypography: roleLadder(['text-xs', 'text-xs', 'text-xs', 'text-sm', 'text-base']),
        fgName: 'fg',
        fgNote: 'fg-secondary',
        fgRank: 'fg-secondary',
        bg: 'bg',
        rankWidth: spaceLadder([16, 18, 20, 22, 24]),
        'bg-highlight': 'preset-primary-subtle',
    },
    persistentStates: { highlighted: { prop: 'highlighted', tokens: { bg: 'bg-highlight' }, marker: true } },
    previewStates: {},
    statePseudo: { highlighted: '[data-highlighted]' },
    parts: [],
    playOnly: [],
    display: {
        root: { fill: 'bg', radius: 'radius', gap: 'gap', paddingX: 'paddingX', paddingY: 'paddingY' },
        lead: { gap: 'gap' },
        textBox: {},
        rankBox: { minWidth: 'rankWidth' },
        rank: { fill: 'fgRank', typography: 'rankTypography' },
        name: { fill: 'fgName', typography: 'nameTypography' },
        detail: { fill: 'fgNote', typography: 'noteTypography' },
        value: { fill: 'fgName', typography: 'nameTypography' },
    },
    events: [],
};
