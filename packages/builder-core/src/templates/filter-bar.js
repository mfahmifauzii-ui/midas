import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Filter Bar (Modula WDS FilterBar, a P2 bar of the charts group): the bar over a chart or a dashboard. On the start side a title over a description; on the end side the controls, in a row:
// the presets (a Segmented of the ranges, 7 days, 30 days...), a Date Picker while With date range is on, a Checkbox "Compare" while With compare is on, a refresh button with the time of the last
// update while With refresh is on, and the actions (Buttons). Size is the five Midas steps. Align is between (the title takes the free room, so the controls sit at the end) or start (the
// controls follow the title). Not built: the values of the presets and the range, and what Refresh does (they are the host's data); the refresh button starts with the default icon. Ant Design structure only.

/** @type {TemplateSchema} */
export const FILTER_BAR = {
    id: 'antd-filter-bar',
    name: 'Filter Bar',
    primarySlot: 'title',
    sampleProps: { title: 'Overview', description: '' },
    element: { tag: 'div', attrs: { role: 'toolbar' }, blockClickProps: [] },
    anatomy: [
        { id: 'titleBox', kind: 'frame', layout: 'vertical', primaryAlign: 'start', counterAlign: 'start', fill: true },
        { id: 'title', name: 'Title', kind: 'text', parent: 'titleBox', optional: true, managed: true, typography: 'title', shownWhen: { prop: 'title', empty: false } },
        { id: 'description', name: 'Description', kind: 'text', parent: 'titleBox', optional: true, managed: true, typography: 'note', shownWhen: { prop: 'description', empty: false } },
        { id: 'controlsBox', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center' },
        { id: 'lastUpdated', name: 'Last updated', kind: 'text', parent: 'controlsBox', optional: true, managed: true, typography: 'note', shownWhen: { all: [{ prop: 'withRefresh', is: true }, { prop: 'lastUpdated', empty: false }] } },
    ],
    icons: [],
    rootLayout: 'horizontal',
    rootAlign: 'center',
    rootPrimaryAlign: 'start',
    rootWidth: 720,
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: 'sm', standard: true },
        title: { source: 'literal', type: 'string', default: 'Overview', node: { key: 'title', field: 'text' } },
        description: { source: 'literal', type: 'string', default: '', node: { key: 'description', field: 'text' } },
        withDateRange: { source: 'literal', type: 'boolean', default: false },
        withCompare: { source: 'literal', type: 'boolean', default: false },
        withRefresh: { source: 'literal', type: 'boolean', default: false },
        lastUpdated: { source: 'literal', type: 'string', default: '2 min ago', node: { key: 'lastUpdated', field: 'text' }, visibleIf: { prop: 'withRefresh', is: true } },
        // Align start: the controls follow the title; off, the title takes the free room and they sit at the end.
        alignStart: { source: 'literal', type: 'boolean', default: false, node: { key: 'titleBox', field: 'widthSizing', values: { true: 'hug', false: 'fill' } } },
    },
    slots: [
        { id: 'presets', name: 'Presets', description: 'The ranges to pick from', holds: 'instance', accepts: ['antd-segmented'], onlyAccepts: true, min: 0, max: 1, showEmpty: true, layout: 'horizontal', parent: 'controlsBox', seedOnCreate: true, seed: [{ template: 'antd-segmented', follow: { size: 'size' } }] },
        { id: 'dateRange', name: 'Date range', description: 'A Date Picker', holds: 'instance', accepts: ['antd-date-picker'], onlyAccepts: true, min: 0, max: 1, showEmpty: true, layout: 'horizontal', parent: 'controlsBox', shownWhen: { prop: 'withDateRange', is: true }, seed: [{ template: 'antd-date-picker', follow: { size: 'size' } }] },
        { id: 'compare', name: 'Compare', description: 'A Checkbox that compares with the last period', holds: 'instance', accepts: ['checkbox'], onlyAccepts: true, min: 0, max: 1, showEmpty: true, layout: 'horizontal', parent: 'controlsBox', shownWhen: { prop: 'withCompare', is: true }, seed: [{ template: 'checkbox', props: { label: 'Compare' }, follow: { size: 'size' } }] },
        { id: 'refresh', name: 'Refresh', description: 'The refresh button', holds: 'instance', accepts: ['icon-button', 'button'], onlyAccepts: true, min: 0, max: 1, showEmpty: true, layout: 'horizontal', parent: 'controlsBox', shownWhen: { prop: 'withRefresh', is: true }, seed: [{ template: 'icon-button', modes: { variant: 'text' }, follow: { size: 'size' } }] },
        { id: 'actions', name: 'Actions', description: 'Buttons at the end of the controls', holds: 'instance', accepts: ['button', 'icon-button'], onlyAccepts: true, min: 0, showEmpty: true, layout: 'horizontal', parent: 'controlsBox' },
    ],
    tokens: {
        fromSize: ['gap', 'titleTypography', 'noteTypography', 'fg', 'fg-secondary'],
    },
    tokenKinds: { gap: 'length', titleTypography: 'typography', noteTypography: 'typography', fg: 'color', 'fg-secondary': 'color' },
    tokenRoles: {
        gap: roleLadder(['gap-xs', 'gap-sm', 'gap', 'gap-lg', 'gap-xl']),
        titleTypography: roleLadder(['text-sm-strong', 'text-base-strong', 'text-lg-strong', 'text-xl-strong', 'text-xl-strong']),
        noteTypography: roleLadder(['text-xs', 'text-xs', 'text-sm', 'text-base', 'text-base']),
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
        titleBox: {},
        controlsBox: { gap: 'gap' },
        title: { fill: 'fg', typography: 'titleTypography' },
        description: { fill: 'fg-secondary', typography: 'noteTypography' },
        lastUpdated: { fill: 'fg-secondary', typography: 'noteTypography' },
    },
    events: [],
};
