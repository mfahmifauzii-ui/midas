import { chartGeometryRuntime } from './chart-geometry.js';
import { chartNodesRuntime } from './chart-nodes.js';
import { chartDataRuntime } from './chart-data.js';

// The plan of a chart (pure): the layers its plot frame holds and the entries of its legend, from the chart's props and the sizes of its tokens. The studio's sync removes what the plot frame
// held and adds this; nothing is drawn from a number it does not name. `chart` is the template's field that says which prop is which (see templates/chart.js).

// Everything sits inside one function: the React export embeds its source (codegen.js), which must hold after the studio build minified it.
export function chartPlanRuntime({ categoriesOf, parseSeries }, { chartMarks }, { chartNodes, seriesToken }) {
    const POLAR = new Set(['pie', 'donut', 'funnel', 'gauge']);

    /**
     * @param {{ chart: Record<string, string>, values: Record<string, any>, plot: { w: number, h: number }, lengths: Record<string, number> }} input
     *   `plot` is the size of the plot frame; `lengths` are the sizes of the chart's length tokens by their role (stroke, dot, bubble, ringWidth, funnelGap, barGap, labelWidth, labelHeight)
     * @returns {{ nodes: any[], legend: { name: string, token: string }[] }}
     */
    function planChart({ chart, values, plot, lengths }) {
        const type = values[chart.type];
        const series = parseSeries(type, values[chart.data]), categories = categoriesOf(type, values[chart.categories]);
        const filled = POLAR.has(type);
        // Room for the axis texts round the data; a pie, a funnel and a gauge use the whole box.
        const pad = filled ? { left: 0, right: 0, top: 0, bottom: 0 } : { left: lengths.labelWidth, right: lengths.labelWidth / 2, top: lengths.labelHeight / 2, bottom: lengths.labelHeight * 1.5 };
        const rLimit = type === 'gauge' ? Math.min(plot.w / 2, plot.h) : Math.min(plot.w, plot.h) / 2;
        const band = (type === 'bar' || values[chart.inverted] ? plot.h - pad.top - pad.bottom : plot.w - pad.left - pad.right) / Math.max(1, ...series.map(s => s.data.length));
        const stacking = values[chart.stacking] === 'normal' || values[chart.stacking] === 'percent' ? values[chart.stacking] : null;
        const result = chartMarks({
            type, series, categories, width: plot.w, height: plot.h, pad, stacking, inverted: values[chart.inverted] === true, markers: values[chart.markers] === true, dataLabels: values[chart.dataLabels] === true,
            colorByPoint: values[chart.colorByPoint] === true, dotRadius: lengths.dot, bubbleRadius: lengths.bubble, groupShare: Math.max(0.1, 1 - lengths.barGap / Math.max(1, band)),
            ringRatio: Math.max(0, 1 - lengths.ringWidth / Math.max(1, rLimit)), gaugeMax: Number(values[chart.gaugeMax]) > 0 ? Number(values[chart.gaugeMax]) : 100, funnelGap: lengths.funnelGap,
        });
        const nodes = chartNodes(result, { type, colorByPoint: values[chart.colorByPoint] === true, strokeWidth: lengths.stroke, textBox: { width: lengths.labelWidth, height: lengths.labelHeight } });
        const byPoint = type === 'pie' || type === 'donut' || type === 'funnel' || values[chart.colorByPoint] === true;
        const legend = type === 'waterfall' ? [{ name: 'Increase', token: 'series-up' }, { name: 'Decrease', token: 'series-down' }, { name: 'Total', token: 'series-sum' }]
            : result.legend.map(l => ({ name: l.name, token: seriesToken(byPoint && l.point !== undefined ? l.point : l.series) }));
        return { nodes, legend };
    }

    return { planChart };
}

export const { planChart } = chartPlanRuntime(chartDataRuntime(), chartGeometryRuntime(), chartNodesRuntime());
