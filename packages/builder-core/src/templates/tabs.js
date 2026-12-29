import { DEFAULT_SIZE_MODE, SIZE_MODES, spaceLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Tabs (antd Tabs): the tab bar (`navBox`: a row of Tab instances over the baseline) and under it the panes (`panesBox`: one Tab Pane per tab, matched by place). A new
// Tabs starts with two tabs, the first selected, and two panes; the Plus row adds a tab and its pane, the minus takes both. Selecting is exclusive in the box (a click
// in Play, or the Behavior tab's Active on a tab, turns the others off), the first tab stays selected when none is, and only the active tab's pane shows (canvas and
// Play; `showBy`). Type sets the gap between the tabs and the card look. Not built: tab positions (left, right, bottom).

/** @type {TemplateSchema} */
export const TABS = {
    id: 'antd-tabs',
    name: 'Tabs',
    element: { editableCard: true, tag: 'div', attrs: { role: 'tablist' }, blockClickProps: [] },
    anatomy: [
        // antd's nav: the tabs over the baseline, which overlaps their bottom edge (a gap of -1); the tabs paint over it (first on top).
        { id: 'navBox', kind: 'frame', layout: 'vertical', primaryAlign: 'start', counterAlign: 'start', fill: true, reverseZ: true },
        { id: 'itemsBox', kind: 'frame', parent: 'navBox', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'end' },
        // The baseline is a line of its own under the tabs (the second child, so it sits below the items in the vertical flow); a left or right bar's runs down its edge.
        { id: 'baseline', kind: 'frame', parent: 'navBox', layout: 'none', fill: true, managed: true, shownWhen: { any: [{ prop: 'tabPlacement', is: 'top' }, { prop: 'tabPlacement', is: 'bottom' }] } },
        { id: 'sideBaseline', kind: 'frame', parent: 'navBox', layout: 'none', fillV: true, managed: true, shownWhen: { any: [{ prop: 'tabPlacement', is: 'left' }, { prop: 'tabPlacement', is: 'right' }] } },
        // antd's content holder: the panes, of which the active tab's shows.
        { id: 'panesBox', kind: 'frame', layout: 'vertical', primaryAlign: 'start', counterAlign: 'start', fill: true },
    ],
    icons: [],
    rootLayout: 'vertical',
    rootAlign: 'start',
    rootPrimaryAlign: 'start',
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        // The first prop: normal, or card (the gap between the tabs, 32 or 2 = antd's card gutter; card boxes the tabs and sets their card).
        type: { source: 'variable', collection: 'Type', modes: ['normal', 'card'], defaultMode: 'normal', control: 'segmented' },
        // Has Icons: each tab takes its own icon (the tabs take the same prop).
        hasIcon: { source: 'literal', type: 'boolean', default: false },
        // Every tab shows a close icon; a click removes the tab from the bar in Play.
        closable: { source: 'literal', type: 'boolean', default: false },
        // Centred: the bar fills its width and its tabs sit in the middle; off, the bar hugs the tabs at the start.
        centered: { source: 'literal', type: 'boolean', default: false, node: { key: 'navBox', field: 'counterAlign', values: { true: 'center', false: 'start' } } },
        // antd's tabPlacement: the bar above the panes (top), under them (bottom), or beside them (left, right). Its tabs take it.
        tabPlacement: { source: 'literal', type: 'enum', options: ['top', 'bottom', 'left', 'right'], default: 'top', nodes: [
            { key: 'root', field: 'layout', values: { top: 'vertical', bottom: 'vertical', left: 'horizontal', right: 'horizontal' } },
            { key: 'root', field: 'layoutReverse', values: { top: false, bottom: true, left: false, right: true } },
            { key: 'navBox', field: 'layout', values: { top: 'vertical', bottom: 'vertical', left: 'horizontal', right: 'horizontal' } },
            { key: 'navBox', field: 'layoutReverse', values: { top: false, bottom: true, left: false, right: true } },
            { key: 'navBox', field: 'widthSizing', values: { top: 'fill', bottom: 'fill', left: 'hug', right: 'hug' } },
            { key: 'itemsBox', field: 'layout', values: { top: 'horizontal', bottom: 'horizontal', left: 'vertical', right: 'vertical' } },
            // A left or right bar runs the panes' height.
            { key: 'root', field: 'counterAlign', values: { top: 'start', bottom: 'start', left: 'stretch', right: 'stretch' } },
        ] },
        side: { source: 'literal', type: 'boolean', default: false, derived: { when: { any: [{ prop: 'tabPlacement', is: 'left' }, { prop: 'tabPlacement', is: 'right' }] } } },
        // The indicator switch: the Tabs sets it and its tabs follow (see Tab's showIndicator). Its settings show only while it is on.
        showIndicator: { source: 'literal', type: 'boolean', default: true },
        // Indicator size: Fill is the bar across the tab; Custom sets its width and align (the tabs take Custom as their own indicatorFixed).
        indicatorSize: { source: 'literal', type: 'enum', options: ['fill', 'custom'], default: 'fill', control: 'segmented', visibleIf: { prop: 'showIndicator', is: true } },
        indicatorWidth: { source: 'literal', type: 'number', default: 24, visibleIf: { all: [{ prop: 'showIndicator', is: true }, { prop: 'indicatorSize', is: 'custom' }] } },
        indicatorAlign: { source: 'literal', type: 'enum', options: ['start', 'center', 'end'], default: 'center', visibleIf: { all: [{ prop: 'showIndicator', is: true }, { prop: 'indicatorSize', is: 'custom' }] } },
    },
    // The export takes antd's items too ({ key, label, children }): a tab and a pane each, the first active.
    keyed: { slot: 'items', value: 'activeKey', initial: 'defaultActiveKey', change: 'onChange', shape: 'one', first: true, on: 'active', fields: ['label', 'disabled'], icon: true, panes: { slot: 'panes' } },
    slots: [
        {
            id: 'items', name: 'Tab', description: 'The Tab rows of the bar', holds: 'instance', accepts: ['antd-tab'], onlyAccepts: true, min: 0, showEmpty: true,
            layout: 'horizontal', fillCounter: true, box: 'itemsBox', seed: [{ template: 'antd-tab', props: { label: 'Tab' }, follow: { size: 'size', type: 'type' } }], start: 2,
            // The Tabs' indicator props are the tabs' own: a change here is copied to every tab in the box (and to a new one).
            propagate: { tabPlacement: { prop: 'placement', map: { top: 'top', bottom: 'bottom', left: 'left', right: 'right' } }, indicatorWidth: 'indicatorWidth', indicatorSize: { prop: 'indicatorFixed', is: 'custom' }, indicatorAlign: 'indicatorAlign', closable: 'closable', hasIcon: 'hasIcon', type: { prop: 'card', is: 'card' }, showIndicator: 'showIndicator' },
            // The first tab is selected at creation, and stays selected until another is picked: the box keeps one of its tabs selected.
            selected: 'active',
        },
        {
            // One pane per tab, in the same order: the box holds as many as the tabs box (`countBy`), and shows the one whose tab is active (`showBy`).
            id: 'panes', name: 'Pane', description: 'What each tab shows, in the tabs\' order', holds: 'instance', accepts: ['antd-tab-pane'], onlyAccepts: true, min: 0, showEmpty: true,
            layout: 'vertical', fillCounter: true, box: 'panesBox', seed: [{ template: 'antd-tab-pane', follow: { size: 'size' } }],
            countBy: 'items', showBy: { slot: 'items', prop: 'active' },
        },
    ],
    tokens: {
        fromSize: ['gapRoot', 'paneGap', 'baseline', 'baselineWidth'],
        fromType: ['gap', 'gapSide'],
    },
    tokenKinds: { gapSide: 'length', gap: 'length', gapRoot: 'length', paneGap: 'length', baseline: 'color', baselineWidth: 'length' },
    tokenRoles: {
        gap: { normal: 'space-32', card: 'space-2' },
        // antd's verticalItemMargin: 16 between the tabs of a side bar (a card's stay 2 apart).
        gapSide: { normal: 'space-16', card: 'space-2' },
        // The bar's own gap is -1: the baseline overlaps the tabs' borders, as antd's does.
        gapRoot: 'gap-overlap',
        // antd: the nav's bottom margin, 16 at the middle Size.
        paneGap: spaceLadder([8, 12, 16, 16, 24]),
        baseline: 'border-secondary',
        baselineWidth: 'border-width',
    },
    persistentStates: {
        side: { prop: 'side', tokens: { gap: 'gapSide' }, marker: true },
    },
    previewStates: {},
    statePseudo: { side: '[data-side]' },
    parts: [],
    playOnly: [],
    display: {
        root: { gap: 'paneGap' },
        navBox: { gap: 'gapRoot' },
        itemsBox: { gap: 'gap' },
        baseline: { fill: 'baseline', height: 'baselineWidth' },
        sideBaseline: { fill: 'baseline', width: 'baselineWidth' },
    },
    events: [],
};
