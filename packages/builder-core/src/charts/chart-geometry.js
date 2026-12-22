// Chart geometry (Modula WDS Chart): the marks of a chart as numbers in the plot box, one pure function for the fourteen types. A mark is a rectangle, an arc (a pie slice, a ring, a gauge), a
// path (a line, an area, a funnel step, a radar polygon), a dot, a grid or axis line, or a text; each names the series it belongs to and, where it is one of many, its point, so the studio can
// colour it from a token. Nothing is drawn here: the studio turns the marks into layers of the chart's plot frame. The plot box is `width` x `height` with `pad` of room around the data for the
// axis labels; every number the caller must choose (padding, the biggest bubble, a gauge's maximum) is an argument, never a literal of this file.

// Everything sits inside one function: the React export embeds its source (codegen.js), which must hold after the studio build minified it.
export function chartGeometryRuntime() {
    /** @typedef {{ name: string, data: any[] }} Series */
    /** @typedef {{ shape: 'rect', x: number, y: number, w: number, h: number, series: number, point?: number, role?: string }
     *  | { shape: 'arc', cx: number, cy: number, r: number, inner: number, start: number, sweep: number, series: number, point?: number, role?: string }
     *  | { shape: 'path', points: { x: number, y: number, inX?: number, inY?: number, outX?: number, outY?: number }[], closed: boolean, filled: boolean, stroked: boolean, series: number, point?: number, role?: string }
     *  | { shape: 'dot', cx: number, cy: number, r: number, series: number, point?: number, role?: string }
     *  | { shape: 'line', x1: number, y1: number, x2: number, y2: number, role: 'grid' | 'axis' | 'spoke' }
     *  | { shape: 'text', x: number, y: number, text: string, anchor: 'start' | 'middle' | 'end', role: 'tick' | 'category' | 'label' | 'center' }} Mark */

    /** The chart types of the WDS Chart. */
    const CHART_TYPES = ['line', 'spline', 'area', 'areaspline', 'column', 'bar', 'scatter', 'bubble', 'waterfall', 'pie', 'donut', 'funnel', 'radar', 'gauge'];

    const CATEGORY_TYPES = new Set(['line', 'spline', 'area', 'areaspline', 'column', 'bar']);
    const AREA_TYPES = new Set(['area', 'areaspline']);

    /**
     * A nice scale over [min, max]: the step is 1, 2 or 5 times a power of ten, the ends are multiples of it, and the ticks run between them.
     * @param {number} min
     * @param {number} max
     * @param {number} count about how many ticks
     */
    function niceScale(min, max, count) {
        const lo = Math.min(min, max), hi = Math.max(min, max);
        if (!(hi > lo)) return { min: lo, max: lo + 1, step: 1, ticks: [lo, lo + 1] };
        const raw = (hi - lo) / Math.max(1, count - 1), power = 10 ** Math.floor(Math.log10(raw)), unit = raw / power;
        const step = (unit < 1.5 ? 1 : unit < 3 ? 2 : unit < 7 ? 5 : 10) * power;
        const start = Math.floor(lo / step) * step, end = Math.ceil(hi / step) * step;
        const ticks = [];
        for (let v = start; v <= end + step / 1e6; v += step) ticks.push(Number(v.toFixed(10)));
        return { min: start, max: end, step, ticks };
    }

    /** A tick as text: whole numbers without decimals, others to at most the decimals the step needs. */
    function tickText(value, step) {
        const places = step >= 1 ? 0 : Math.min(6, Math.ceil(-Math.log10(step)));
        return String(Number(value.toFixed(places)));
    }

    /**
     * The marks of a chart.
     * @param {{ type: string, series: Series[], categories?: string[], width: number, height: number, pad: { left: number, right: number, top: number, bottom: number },
     *   stacking?: 'normal' | 'percent' | null, inverted?: boolean, markers?: boolean, dataLabels?: boolean, colorByPoint?: boolean, tickCount?: number, groupShare?: number,
     *   dotRadius?: number, bubbleRadius?: number, ringRatio?: number, gaugeMax?: number, funnelGap?: number }} spec
     * @returns {{ marks: Mark[], legend: { name: string, series: number, point?: number }[] }}
     */
    function chartMarks(spec) {
        const { type } = spec;
        if (!CHART_TYPES.includes(type)) throw new Error(`Unknown chart type "${type}"`);
        if (type === 'pie' || type === 'donut') return pieMarks(spec, type === 'donut');
        if (type === 'funnel') return funnelMarks(spec);
        if (type === 'gauge') return gaugeMarks(spec);
        if (type === 'radar') return radarMarks(spec);
        if (type === 'scatter' || type === 'bubble') return scatterMarks(spec);
        if (type === 'waterfall') return waterfallMarks(spec);
        return categoryMarks(spec);
    }

    const plotOf = ({ width, height, pad }) => ({ x0: pad.left, y0: pad.top, w: Math.max(0, width - pad.left - pad.right), h: Math.max(0, height - pad.top - pad.bottom) });
    const seriesLegend = series => series.map((s, i) => ({ name: s.name, series: i }));
    const valuesOf = s => s.data.map(v => (typeof v === 'number' ? v : Number(v?.y ?? v)));

    /** The category axis, the value axis and the mapping from (category position, value) to the plane, for the vertical and the inverted (horizontal) form. */
    function axes(spec, plot, lo, hi, nCategories) {
        const horizontal = spec.type === 'bar' || spec.inverted === true;
        const scale = niceScale(lo, hi, spec.tickCount ?? 5);
        const span = scale.max - scale.min || 1;
        const cLength = horizontal ? plot.h : plot.w, vLength = horizontal ? plot.w : plot.h;
        const band = nCategories > 0 ? cLength / nCategories : cLength;
        const vAt = v => ((v - scale.min) / span) * vLength;
        // A point of the plane: c along the category axis (0 at its start), v along the value axis (0 at the baseline of the scale).
        const at = (c, v) => (horizontal ? { x: plot.x0 + v, y: plot.y0 + c } : { x: plot.x0 + c, y: plot.y0 + plot.h - v });
        // A rectangle spanning [c0, c1] across and [v0, v1] along the value axis.
        const rect = (c0, c1, v0, v1) => {
            const a = at(c0, Math.min(v0, v1)), b = at(c1, Math.max(v0, v1));
            return horizontal ? { x: a.x, y: a.y, w: b.x - a.x, h: b.y - a.y } : { x: a.x, y: b.y, w: b.x - a.x, h: a.y - b.y };
        };
        return { horizontal, scale, band, vAt, at, rect };
    }

    /** The grid lines and tick texts of a value axis, and the category texts. */
    function axisMarks(ax, plot, categories) {
        const marks = [];
        for (const v of ax.scale.ticks) {
            const p = ax.vAt(v);
            if (ax.horizontal) {
                marks.push({ shape: 'line', x1: plot.x0 + p, y1: plot.y0, x2: plot.x0 + p, y2: plot.y0 + plot.h, role: 'grid' });
                marks.push({ shape: 'text', x: plot.x0 + p, y: plot.y0 + plot.h, text: tickText(v, ax.scale.step), anchor: 'middle', role: 'tick' });
            } else {
                marks.push({ shape: 'line', x1: plot.x0, y1: plot.y0 + plot.h - p, x2: plot.x0 + plot.w, y2: plot.y0 + plot.h - p, role: 'grid' });
                marks.push({ shape: 'text', x: plot.x0, y: plot.y0 + plot.h - p, text: tickText(v, ax.scale.step), anchor: 'end', role: 'tick' });
            }
        }
        categories.forEach((name, i) => {
            const c = ax.band * (i + .5), p = ax.at(c, 0);
            marks.push(ax.horizontal ? { shape: 'text', x: plot.x0, y: p.y, text: name, anchor: 'end', role: 'category' } : { shape: 'text', x: p.x, y: plot.y0 + plot.h, text: name, anchor: 'middle', role: 'category' });
        });
        return marks;
    }

    /** line, spline, area, areaspline, column and bar: series over categories. */
    function categoryMarks(spec) {
        const { type, series, stacking, markers, dataLabels } = spec;
        const plot = plotOf(spec), n = Math.max(0, ...series.map(s => s.data.length));
        const categories = spec.categories ?? Array.from({ length: n }, (_, i) => String(i + 1));
        const stacked = stacking === 'normal' || stacking === 'percent';
        const bars = type === 'column' || type === 'bar';
        const totals = Array.from({ length: n }, (_, i) => series.reduce((sum, s) => sum + (valuesOf(s)[i] ?? 0), 0));
        // The value of each series at each category as stacked [from, to] spans (percent: shares of the total).
        const spans = series.map(() => []);
        for (let i = 0; i < n; i++) {
            let run = 0;
            series.forEach((s, k) => {
                const raw = valuesOf(s)[i] ?? 0, v = stacking === 'percent' ? (totals[i] ? (raw / totals[i]) * 100 : 0) : raw;
                spans[k][i] = stacked ? [run, run + v] : [0, v];
                if (stacked) run += v;
            });
        }
        const all = spans.flat().flat();
        const lo = bars || AREA_TYPES.has(type) ? Math.min(0, ...all) : Math.min(...all), hi = Math.max(...all, 0);
        const ax = axes(spec, plot, all.length ? lo : 0, all.length ? hi : 1, n);
        const marks = axisMarks(ax, plot, categories);
        const share = spec.groupShare ?? 0.7, m = stacked ? 1 : series.length;
        if (bars) {
            series.forEach((s, k) => {
                for (let i = 0; i < n; i++) {
                    const [from, to] = spans[k][i], group = ax.band * share, c0 = ax.band * i + (ax.band - group) / 2;
                    const w = group / m, c = stacked ? c0 : c0 + w * k;
                    const rect = ax.rect(c, c + w, ax.vAt(from), ax.vAt(to));
                    marks.push({ shape: 'rect', ...rect, series: k, point: i });
                    if (dataLabels) marks.push(labelOf(ax, c + w / 2, ax.vAt(to), String(valuesOf(s)[i] ?? ''), k, i));
                }
            });
            return { marks, legend: legendFor(spec, series, categories, n) };
        }
        series.forEach((s, k) => {
            const smooth = type === 'spline' || type === 'areaspline';
            const top = Array.from({ length: n }, (_, i) => ax.at(ax.band * (i + .5), ax.vAt(spans[k][i][1])));
            const base = Array.from({ length: n }, (_, i) => ax.at(ax.band * (i + .5), ax.vAt(spans[k][i][0])));
            if (AREA_TYPES.has(type)) marks.push({ shape: 'path', points: [...(smooth ? smoothed(top) : top), ...base.slice().reverse()], closed: true, filled: true, stroked: false, series: k, role: 'area' });
            marks.push({ shape: 'path', points: smooth ? smoothed(top) : top, closed: false, filled: false, stroked: true, series: k, role: 'line' });
            top.forEach((p, i) => {
                if (markers) marks.push({ shape: 'dot', cx: p.x, cy: p.y, r: spec.dotRadius ?? 0, series: k, point: i });
                if (dataLabels) marks.push({ shape: 'text', x: p.x, y: p.y, text: String(valuesOf(s)[i] ?? ''), anchor: 'middle', role: 'label' });
            });
        });
        return { marks, legend: legendFor(spec, series, categories, n) };
    }

    /** The legend of a category chart: a series each, or a point each when one series is coloured by point. */
    function legendFor(spec, series, categories, n) {
        if (spec.colorByPoint && series.length === 1) return Array.from({ length: n }, (_, i) => ({ name: categories[i] ?? String(i + 1), series: 0, point: i }));
        return seriesLegend(series);
    }

    /** A data label at the end of a bar. */
    function labelOf(ax, c, v, text, series, point) {
        const p = ax.at(c, v);
        return { shape: 'text', x: p.x, y: p.y, text, anchor: 'middle', role: 'label', series, point };
    }

    /** Bezier handles for a smooth curve through the points (a Catmull-Rom spline as cubic segments). */
    function smoothed(points) {
        return points.map((p, i) => {
            const a = points[i - 1] ?? p, b = points[i + 1] ?? p;
            return { x: p.x, y: p.y, inX: p.x - (b.x - a.x) / 6, inY: p.y - (b.y - a.y) / 6, outX: p.x + (b.x - a.x) / 6, outY: p.y + (b.y - a.y) / 6 };
        });
    }

    /** pie and donut: one series of slices, clockwise from the top. */
    function pieMarks(spec, ring) {
        const plot = plotOf(spec), data = spec.series[0]?.data ?? [], values = data.map(d => Math.max(0, Number(d?.y ?? d)));
        const total = values.reduce((a, b) => a + b, 0) || 1;
        const cx = plot.x0 + plot.w / 2, cy = plot.y0 + plot.h / 2, r = Math.min(plot.w, plot.h) / 2;
        const marks = [];
        let start = -90;
        values.forEach((v, i) => {
            const sweep = (v / total) * 360;
            marks.push({ shape: 'arc', cx, cy, r, inner: ring ? (spec.ringRatio ?? 0) : 0, start, sweep, series: 0, point: i });
            if (spec.dataLabels) {
                const mid = ((start + sweep / 2) * Math.PI) / 180, rr = ring ? r * (1 + (spec.ringRatio ?? 0)) / 2 : r / 2;
                marks.push({ shape: 'text', x: cx + Math.cos(mid) * rr, y: cy + Math.sin(mid) * rr, text: String(data[i]?.y ?? data[i]), anchor: 'middle', role: 'label' });
            }
            start += sweep;
        });
        return { marks, legend: data.map((d, i) => ({ name: String(d?.name ?? i + 1), series: 0, point: i })) };
    }

    /** funnel: steps from the widest at the top, each as wide as its value. */
    function funnelMarks(spec) {
        const plot = plotOf(spec), data = spec.series[0]?.data ?? [], values = data.map(d => Math.max(0, Number(d?.y ?? d)));
        const max = Math.max(...values, 0) || 1, gap = spec.funnelGap ?? 0, n = values.length || 1;
        const step = (plot.h - gap * (n - 1)) / n, mid = plot.x0 + plot.w / 2;
        const marks = [];
        values.forEach((v, i) => {
            const top = (v / max) * plot.w, bottom = ((values[i + 1] ?? v) / max) * plot.w, y = plot.y0 + i * (step + gap);
            marks.push({ shape: 'path', points: [{ x: mid - top / 2, y }, { x: mid + top / 2, y }, { x: mid + bottom / 2, y: y + step }, { x: mid - bottom / 2, y: y + step }], closed: true, filled: true, stroked: false, series: 0, point: i });
            if (spec.dataLabels) marks.push({ shape: 'text', x: mid, y: y + step / 2, text: String(data[i]?.y ?? data[i]), anchor: 'middle', role: 'label' });
        });
        return { marks, legend: data.map((d, i) => ({ name: String(d?.name ?? i + 1), series: 0, point: i })) };
    }

    /** gauge: a half ring, the track and the value from the left. */
    function gaugeMarks(spec) {
        const plot = plotOf(spec), max = spec.gaugeMax, value = Number(spec.series[0]?.data?.[0] ?? 0);
        if (!(max > 0)) throw new Error('A gauge needs a gaugeMax above zero');
        const r = Math.min(plot.w / 2, plot.h), cx = plot.x0 + plot.w / 2, cy = plot.y0 + plot.h;
        const share = Math.max(0, Math.min(1, value / max)), inner = spec.ringRatio ?? 0;
        return {
            marks: [
                { shape: 'arc', cx, cy, r, inner, start: 180, sweep: 180, series: 0, role: 'track' },
                { shape: 'arc', cx, cy, r, inner, start: 180, sweep: 180 * share, series: 0, role: 'value' },
                { shape: 'text', x: cx, y: cy, text: String(value), anchor: 'middle', role: 'center' },
            ],
            legend: seriesLegend(spec.series),
        };
    }

    /** radar: rings, spokes and one polygon a series, the categories round the centre from the top. */
    function radarMarks(spec) {
        const plot = plotOf(spec), n = Math.max(...spec.series.map(s => s.data.length), 0);
        const categories = spec.categories ?? Array.from({ length: n }, (_, i) => String(i + 1));
        const all = spec.series.flatMap(valuesOf), scale = niceScale(0, Math.max(...all, 1), spec.tickCount ?? 5);
        const cx = plot.x0 + plot.w / 2, cy = plot.y0 + plot.h / 2, radius = Math.min(plot.w, plot.h) / 2;
        const angle = i => ((-90 + (360 / n) * i) * Math.PI) / 180, at = (i, v) => ({ x: cx + Math.cos(angle(i)) * (v / scale.max) * radius, y: cy + Math.sin(angle(i)) * (v / scale.max) * radius });
        const marks = [];
        for (const t of scale.ticks.slice(1)) marks.push({ shape: 'path', points: Array.from({ length: n }, (_, i) => at(i, t)), closed: true, filled: false, stroked: true, series: -1, role: 'grid' });
        categories.forEach((name, i) => {
            const edge = at(i, scale.max);
            marks.push({ shape: 'line', x1: cx, y1: cy, x2: edge.x, y2: edge.y, role: 'spoke' });
            marks.push({ shape: 'text', x: edge.x, y: edge.y, text: name, anchor: 'middle', role: 'category' });
        });
        spec.series.forEach((s, k) => {
            const pts = valuesOf(s).map((v, i) => at(i, v));
            marks.push({ shape: 'path', points: pts, closed: true, filled: true, stroked: true, series: k, role: 'area' });
            if (spec.markers) pts.forEach((p, i) => marks.push({ shape: 'dot', cx: p.x, cy: p.y, r: spec.dotRadius ?? 0, series: k, point: i }));
        });
        return { marks, legend: seriesLegend(spec.series) };
    }

    /** scatter and bubble: points [x, y] (and [x, y, size] for a bubble) on two value axes. */
    function scatterMarks(spec) {
        const plot = plotOf(spec), bubble = spec.type === 'bubble';
        const pts = spec.series.flatMap((s, k) => s.data.map((d, i) => ({ x: Number(d[0]), y: Number(d[1]), z: Number(d[2] ?? 0), k, i })));
        const sx = niceScale(Math.min(...pts.map(p => p.x), 0), Math.max(...pts.map(p => p.x), 1), spec.tickCount ?? 5), sy = niceScale(Math.min(...pts.map(p => p.y), 0), Math.max(...pts.map(p => p.y), 1), spec.tickCount ?? 5);
        const px = v => plot.x0 + ((v - sx.min) / (sx.max - sx.min || 1)) * plot.w, py = v => plot.y0 + plot.h - ((v - sy.min) / (sy.max - sy.min || 1)) * plot.h;
        const marks = [];
        for (const v of sy.ticks) { marks.push({ shape: 'line', x1: plot.x0, y1: py(v), x2: plot.x0 + plot.w, y2: py(v), role: 'grid' }); marks.push({ shape: 'text', x: plot.x0, y: py(v), text: tickText(v, sy.step), anchor: 'end', role: 'tick' }); }
        for (const v of sx.ticks) marks.push({ shape: 'text', x: px(v), y: plot.y0 + plot.h, text: tickText(v, sx.step), anchor: 'middle', role: 'category' });
        const zMax = Math.max(...pts.map(p => p.z), 1);
        for (const p of pts) marks.push({ shape: 'dot', cx: px(p.x), cy: py(p.y), r: bubble ? (spec.bubbleRadius ?? 0) * Math.sqrt(p.z / zMax) : (spec.dotRadius ?? 0), series: p.k, point: p.i });
        return { marks, legend: seriesLegend(spec.series) };
    }

    /** waterfall: floating bars from the running total; a point marked as a sum stands from zero to the total. */
    function waterfallMarks(spec) {
        const plot = plotOf(spec), data = spec.series[0]?.data ?? [], n = data.length;
        const categories = data.map((d, i) => String(d?.name ?? i + 1));
        const spans = [];
        let run = 0;
        for (const d of data) {
            if (d?.isSum) spans.push({ from: 0, to: run, role: 'sum' });
            else { const y = Number(d?.y ?? d); spans.push({ from: run, to: run + y, role: y >= 0 ? 'up' : 'down' }); run += y; }
        }
        const all = spans.flatMap(s => [s.from, s.to, 0]);
        const ax = axes(spec, plot, Math.min(...all), Math.max(...all), n);
        const marks = axisMarks(ax, plot, categories), group = ax.band * (spec.groupShare ?? 0.7);
        spans.forEach((s, i) => {
            const c = ax.band * i + (ax.band - group) / 2;
            marks.push({ shape: 'rect', ...ax.rect(c, c + group, ax.vAt(s.from), ax.vAt(s.to)), series: 0, point: i, role: s.role });
            if (spec.dataLabels) marks.push(labelOf(ax, c + group / 2, ax.vAt(Math.max(s.from, s.to)), String(data[i]?.y ?? s.to), 0, i));
        });
        return { marks, legend: [{ name: 'up', series: 0, point: 0 }, { name: 'down', series: 0, point: 1 }] };
    }

    return { CHART_TYPES, niceScale, tickText, chartMarks };
}

export const { CHART_TYPES, niceScale, tickText, chartMarks } = chartGeometryRuntime();
