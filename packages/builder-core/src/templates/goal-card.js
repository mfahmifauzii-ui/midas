import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder, spaceLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Goal Card (Modula WDS GoalCard, a P3 card): a goal and how far it is. A head row has the title and, while Show status is on, a Tag slot at its end; the figures row is the current value over
// "of target"; a Progress instance shows the share (Auto share, on, writes it from the numbers in the figures); the foot row has the deadline and the share as text. Size is the five
// Midas steps and the Progress follows it. Not built: an achieved state. Ant Design structure only.

/** @type {TemplateSchema} */
export const GOAL_CARD = {
    id: 'antd-goal-card',
    name: 'Goal Card',
    primarySlot: 'title',
    sampleProps: { title: 'Quarterly sales', current: '48', target: 'of 120', deadline: 'Due 31 Dec', percent: '40%' },
    element: { tag: 'div', attrs: {}, blockClickProps: [] },
    anatomy: [
        { id: 'headRow', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center' },
        { id: 'title', name: 'Title', kind: 'text', parent: 'headRow', optional: true, managed: true, typography: 'title', shownWhen: { prop: 'title', empty: false } },
        { id: 'figures', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'end' },
        { id: 'current', name: 'Current', kind: 'text', parent: 'figures', optional: true, managed: true, typography: 'value', shownWhen: { prop: 'current', empty: false } },
        { id: 'target', name: 'Target', kind: 'text', parent: 'figures', optional: true, managed: true, typography: 'note', shownWhen: { prop: 'target', empty: false } },
        { id: 'progressBox', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center' },
        { id: 'footRow', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center' },
        { id: 'deadline', name: 'Deadline', kind: 'text', parent: 'footRow', optional: true, managed: true, typography: 'note', shownWhen: { prop: 'deadline', empty: false } },
        { id: 'percent', name: 'Share', kind: 'text', parent: 'footRow', optional: true, managed: true, typography: 'strong', shownWhen: { prop: 'percent', empty: false } },
    ],
    icons: [],
    rootLayout: 'vertical',
    rootAlign: 'start',
    rootPrimaryAlign: 'start',
    rootWidth: 320,
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        title: { source: 'literal', type: 'string', default: 'Quarterly sales', node: { key: 'title', field: 'text' } },
        // Auto share (on) writes the share from the numbers in Current and Target, as the percent text and the Progress's percent.
        autoShare: { source: 'literal', type: 'boolean', default: true },
        current: { source: 'literal', type: 'string', default: '48', node: { key: 'current', field: 'text' } },
        target: { source: 'literal', type: 'string', default: 'of 120', node: { key: 'target', field: 'text' } },
        deadline: { source: 'literal', type: 'string', default: 'Due 31 Dec', node: { key: 'deadline', field: 'text' } },
        percent: { source: 'literal', type: 'string', default: '40%', node: { key: 'percent', field: 'text' } },
        withStatus: { source: 'literal', type: 'boolean', default: false },
    },
    share: { from: 'current', of: 'target', text: 'percent', slot: 'progress', prop: 'percent', when: 'autoShare' },
    slots: [
        { id: 'status', name: 'Status', description: 'A Tag at the end of the head', holds: 'instance', accepts: ['antd-tag'], onlyAccepts: true, min: 0, max: 1, showEmpty: true, layout: 'horizontal', parent: 'headRow', shownWhen: { prop: 'withStatus', is: true }, seed: [{ template: 'antd-tag', props: { label: 'On track' }, follow: { size: 'size' } }] },
        { id: 'progress', name: 'Progress', description: 'The share of the goal', holds: 'instance', accepts: ['antd-progress'], onlyAccepts: true, min: 0, max: 1, showEmpty: true, layout: 'horizontal', fill: true, parent: 'progressBox', seedOnCreate: true, seed: [{ template: 'antd-progress', props: { percent: 40, showInfo: false }, follow: { size: 'size' } }] },
    ],
    tokens: {
        fromSize: ['padding', 'gap', 'radius', 'borderWidth', 'titleTypography', 'valueTypography', 'noteTypography', 'strongTypography', 'bg', 'border', 'fg', 'fg-secondary'],
    },
    tokenKinds: {
        padding: 'length', gap: 'length', radius: 'length', borderWidth: 'length',
        titleTypography: 'typography', valueTypography: 'typography', noteTypography: 'typography', strongTypography: 'typography',
        bg: 'color', border: 'color', fg: 'color', 'fg-secondary': 'color',
    },
    tokenRoles: {
        padding: spaceLadder([12, 16, 20, 24, 28]),
        gap: roleLadder(['gap-xs', 'gap-sm', 'gap', 'gap-lg', 'gap-xl']),
        radius: 'radius',
        borderWidth: 'border-width',
        titleTypography: roleLadder(['text-xs-strong', 'text-sm-strong', 'text-base-strong', 'text-base-strong', 'text-lg-strong']),
        valueTypography: roleLadder(['heading-5', 'heading-4', 'heading-3', 'heading-2', 'heading-1']),
        noteTypography: roleLadder(['text-xs', 'text-xs', 'text-sm', 'text-base', 'text-base']),
        strongTypography: roleLadder(['text-xs-strong', 'text-sm-strong', 'text-sm-strong', 'text-base-strong', 'text-base-strong']),
        bg: 'bg',
        border: 'border',
        fg: 'fg',
        'fg-secondary': 'fg-secondary',
    },
    persistentStates: {},
    previewStates: {},
    statePseudo: {},
    parts: [],
    playOnly: [],
    display: {
        root: { fill: 'bg', stroke: 'border', strokeWidth: 'borderWidth', radius: 'radius', paddingX: 'padding', paddingY: 'padding', gap: 'gap' },
        headRow: { gap: 'gap' },
        figures: { gap: 'gap' },
        footRow: { gap: 'gap' },
        title: { fill: 'fg', typography: 'titleTypography' },
        current: { fill: 'fg', typography: 'valueTypography' },
        target: { fill: 'fg-secondary', typography: 'noteTypography' },
        deadline: { fill: 'fg-secondary', typography: 'noteTypography' },
        percent: { fill: 'fg', typography: 'strongTypography' },
    },
    events: [],
};
