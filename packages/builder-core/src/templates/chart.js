import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder, spaceLadder } from './size-modes.js';
import { CHART_TYPES } from '../charts/chart-geometry.js';
import { SERIES_TOKENS } from '../charts/chart-nodes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Chart (Modula WDS Chart, a P3 component of the charts group): a title and a subtitle, a plot and a legend. The plot is drawn from data: the chart's `data` prop is the series as text (see
// charts/chart-data.js) and the studio's chart sync lays out the marks of its type in the plot frame as layers (a rectangle, an arc, a path, a dot, a line, a text), each painted by a token
// of the chart: eight series colours, the waterfall's three, the grid, the axis and label texts, the gauge track. Sizes (the plot, the texts, the dots, the rings) are length tokens of
// the Size. Fourteen types: line, spline, area, areaspline, column, bar, scatter, bubble, waterfall, pie, donut, funnel, radar and gauge. Stacking (normal | percent), Inverted, Markers,
// Data labels and Color by point are the chart's options and the legend sits on top, right, bottom or is off. Not built: hover tooltips, animations and several axes. Ant Design structure only.

/** The legend: a row on top or at the bottom, a column on the right; its entries are made by the chart sync. */
const legendBox = (id, layout, side) => ({ id, kind: 'frame', layout, primaryAlign: 'start', counterAlign: layout === 'vertical' ? 'start' : 'center', managed: true, shownWhen: { prop: 'legend', is: side } });

/** @type {TemplateSchema} */
export const CHART = {
    id: 'antd-chart',
    name: 'Chart',
    primarySlot: 'title',
    sampleProps: { title: 'Orders by month' },
    element: { tag: 'figure', attrs: { role: 'img' }, blockClickProps: [] },
    anatomy: [
        { id: 'titleBox', kind: 'frame', layout: 'vertical', primaryAlign: 'start', counterAlign: 'start' },
        { id: 'title', name: 'Title', kind: 'text', parent: 'titleBox', optional: true, managed: true, typography: 'title', shownWhen: { prop: 'title', empty: false } },
        { id: 'subtitle', name: 'Subtitle', kind: 'text', parent: 'titleBox', optional: true, managed: true, typography: 'label', shownWhen: { prop: 'subtitle', empty: false } },
        legendBox('legendTop', 'horizontal', 'top'),
        { id: 'bodyRow', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'start' },
        { id: 'plotBox', kind: 'frame', parent: 'bodyRow', layout: 'none' },
        { ...legendBox('legendRight', 'vertical', 'right'), parent: 'bodyRow' },
        legendBox('legendBottom', 'horizontal', 'bottom'),
    ],
    icons: [],
    rootLayout: 'vertical',
    rootAlign: 'start',
    rootPrimaryAlign: 'start',
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        type: { source: 'literal', type: 'enum', options: CHART_TYPES, default: 'column' },
        // The series as text (charts/chart-data.js): empty, the chart shows the sample of its type.
        data: { source: 'literal', type: 'string', default: '' },
        categories: { source: 'literal', type: 'string', default: '' },
        title: { source: 'literal', type: 'string', default: 'Orders by month', node: { key: 'title', field: 'text' } },
        subtitle: { source: 'literal', type: 'string', default: '', node: { key: 'subtitle', field: 'text' } },
        legend: { source: 'literal', type: 'enum', options: ['top', 'right', 'bottom', 'none'], default: 'bottom' },
        stacking: { source: 'literal', type: 'enum', options: ['none', 'normal', 'percent'], default: 'none' },
        dataLabels: { source: 'literal', type: 'boolean', default: false },
        markers: { source: 'literal', type: 'boolean', default: false },
        inverted: { source: 'literal', type: 'boolean', default: false },
        colorByPoint: { source: 'literal', type: 'boolean', default: false },
        gaugeMax: { source: 'literal', type: 'number', default: 100 },
    },
    // Which prop is which for the plan (charts/chart-plan.js), where the marks and the legend go, and which length token is which size.
    chart: {
        type: 'type', data: 'data', categories: 'categories', stacking: 'stacking', inverted: 'inverted', markers: 'markers', dataLabels: 'dataLabels', colorByPoint: 'colorByPoint', gaugeMax: 'gaugeMax', legend: 'legend',
        plot: 'plotBox', legends: { top: 'legendTop', right: 'legendRight', bottom: 'legendBottom' }, labelTypography: 'labelTypography',
        lengths: { plotW: 'plotWidth', plotH: 'plotHeight', stroke: 'lineWidth', dot: 'dotRadius', bubble: 'bubbleRadius', ringWidth: 'ringWidth', funnelGap: 'funnelGap', barGap: 'barGap', labelWidth: 'labelWidth', labelHeight: 'labelHeight', legendDot: 'legendDot' },
    },
    tokens: {
        fromSize: ['plotWidth', 'plotHeight', 'labelWidth', 'labelHeight', 'lineWidth', 'dotRadius', 'bubbleRadius', 'ringWidth', 'funnelGap', 'barGap', 'legendDot', 'gap', 'titleTypography', 'labelTypography', 'fg', 'fg-secondary',
            ...SERIES_TOKENS, 'series-up', 'series-down', 'series-sum', 'grid', 'axis-text', 'label-text', 'track'],
    },
    tokenKinds: {
        plotWidth: 'length', plotHeight: 'length', labelWidth: 'length', labelHeight: 'length', lineWidth: 'length', dotRadius: 'length', bubbleRadius: 'length', ringWidth: 'length', funnelGap: 'length', barGap: 'length', legendDot: 'length', gap: 'length',
        titleTypography: 'typography', labelTypography: 'typography', fg: 'color', 'fg-secondary': 'color',
        ...Object.fromEntries([...SERIES_TOKENS, 'series-up', 'series-down', 'series-sum', 'grid', 'axis-text', 'label-text', 'track'].map(t => [t, 'color'])),
    },
    tokenRoles: {
        plotWidth: spaceLadder([260, 320, 400, 480, 560]),
        plotHeight: spaceLadder([96, 120, 160, 200, 260]),
        labelWidth: spaceLadder([28, 32, 40, 40, 56]),
        labelHeight: spaceLadder([12, 14, 16, 16, 20]),
        lineWidth: 'tab-indicator-height',
        dotRadius: spaceLadder([2, 3, 3, 4, 4]),
        bubbleRadius: spaceLadder([10, 12, 16, 20, 24]),
        ringWidth: spaceLadder([8, 10, 12, 16, 20]),
        funnelGap: spaceLadder([2, 2, 2, 3, 4]),
        barGap: spaceLadder([4, 6, 8, 10, 12]),
        legendDot: spaceLadder([6, 8, 8, 10, 10]),
        gap: roleLadder(['gap-xs', 'gap-sm', 'gap', 'gap-lg', 'gap-xl']),
        titleTypography: roleLadder(['text-sm-strong', 'text-base-strong', 'text-lg-strong', 'text-xl-strong', 'text-xl-strong']),
        labelTypography: roleLadder(['text-xs', 'text-xs', 'text-xs', 'text-sm', 'text-sm']),
        fg: 'fg',
        'fg-secondary': 'fg-secondary',
        'series-1': 'preset-primary-solid', 'series-2': 'preset-info-solid', 'series-3': 'preset-success-solid', 'series-4': 'preset-warning-solid',
        'series-5': 'preset-danger-solid', 'series-6': 'preset-tertiary-solid', 'series-7': 'preset-secondary-solid', 'series-8': 'preset-neutral-solid',
        'series-up': 'preset-success-solid', 'series-down': 'preset-danger-solid', 'series-sum': 'preset-primary-solid',
        grid: 'border-secondary', 'axis-text': 'fg-secondary', 'label-text': 'fg', track: 'bg-subtle',
    },
    persistentStates: {},
    previewStates: {},
    statePseudo: {},
    parts: [],
    playOnly: [],
    display: {
        root: { gap: 'gap' },
        titleBox: {},
        legendTop: { gap: 'gap' },
        legendBottom: { gap: 'gap' },
        legendRight: { gap: 'gap' },
        bodyRow: { gap: 'gap' },
        plotBox: { width: 'plotWidth', height: 'plotHeight' },
        title: { fill: 'fg', typography: 'titleTypography' },
        subtitle: { fill: 'fg-secondary', typography: 'labelTypography' },
    },
    events: [],
};
