import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CHART_TYPES, chartMarks, niceScale, tickText } from '../src/charts/chart-geometry.js';

const BOX = { width: 400, height: 200, pad: { left: 40, right: 10, top: 10, bottom: 30 } };
const MONTHS = ['Jan', 'Feb', 'Mar'];
const orders = { name: 'Orders', data: [10, 20, 30] };
const by = (marks, shape, role) => marks.filter(m => m.shape === shape && (role === undefined || m.role === role));

test('a nice scale steps by 1, 2 or 5 times a power of ten and covers the data', () => {
    assert.deepEqual(niceScale(0, 24, 5), { min: 0, max: 25, step: 5, ticks: [0, 5, 10, 15, 20, 25] });
    assert.deepEqual(niceScale(0, 1, 5).ticks, [0, 0.2, 0.4, 0.6, 0.8, 1]);
    assert.deepEqual(niceScale(-3, 7, 5).ticks, [-4, -2, 0, 2, 4, 6, 8]);
    assert.deepEqual(niceScale(5, 5, 5), { min: 5, max: 6, step: 1, ticks: [5, 6] });
    assert.equal(tickText(0.2, 0.2), '0.2');
    assert.equal(tickText(15, 5), '15');
});

test('every type of the chart gives marks and a legend, and an unknown type throws', () => {
    const base = { ...BOX, categories: MONTHS };
    const data = {
        scatter: [{ name: 'Leads', data: [[1, 4], [2, 7], [3, 5]] }], bubble: [{ name: 'A', data: [[1, 4, 10], [2, 7, 30]] }], waterfall: [{ name: 'Cash', data: [{ name: 'Start', y: 100 }, { name: 'Costs', y: -40 }, { name: 'End', isSum: true }] }],
        pie: [{ name: 'Orders', data: [{ name: 'A', y: 52 }, { name: 'B', y: 28 }] }], donut: [{ name: 'Orders', data: [{ name: 'A', y: 52 }, { name: 'B', y: 28 }] }], funnel: [{ name: 'F', data: [{ name: 'Visits', y: 1200 }, { name: 'Paid', y: 120 }] }],
        gauge: [{ name: 'Uptime', data: [72] }],
    };
    for (const type of CHART_TYPES) {
        const { marks, legend } = chartMarks({ ...base, type, series: data[type] ?? [orders], gaugeMax: 100, ringRatio: 0.6 });
        assert.ok(marks.length > 0 && legend.length > 0, type);
        assert.ok(marks.every(m => Object.values(m).every(v => typeof v !== 'number' || Number.isFinite(v))), `${type}: every number is finite`);
    }
    assert.throws(() => chartMarks({ ...BOX, type: 'cone', series: [orders] }), /Unknown chart type/);
});

test('column bars stand on the baseline, are as tall as their value, and sit side by side per series', () => {
    const { marks } = chartMarks({ ...BOX, type: 'column', categories: MONTHS, series: [orders, { name: 'Returns', data: [5, 10, 15] }] });
    const rects = by(marks, 'rect');
    assert.equal(rects.length, 6);
    const base = BOX.height - BOX.pad.bottom;
    for (const r of rects) assert.ok(Math.abs(r.y + r.h - base) < 1e-9, 'every bar ends on the baseline');
    const [a, b] = [rects.find(r => r.series === 0 && r.point === 2), rects.find(r => r.series === 0 && r.point === 1)];
    assert.ok(Math.abs(a.h / b.h - 1.5) < 1e-9, 'a value of 30 against 20 is 1.5 times taller');
    const s0 = rects.find(r => r.series === 0 && r.point === 0), s1 = rects.find(r => r.series === 1 && r.point === 0);
    assert.ok(s1.x >= s0.x + s0.w - 1e-9 && s0.w === s1.w, 'the second series sits beside the first');
});

test('stacked columns pile on one another, and percent stacking fills the scale', () => {
    const two = [orders, { name: 'Returns', data: [10, 10, 10] }];
    const stacked = by(chartMarks({ ...BOX, type: 'column', categories: MONTHS, series: two, stacking: 'normal' }).marks, 'rect');
    const first = stacked.filter(r => r.point === 0);
    assert.equal(first.length, 2);
    assert.ok(Math.abs(first[0].y - (first[1].y + first[1].h)) < 1e-9, 'the second bar sits on the first');
    assert.equal(first[0].x, first[1].x);
    const percent = by(chartMarks({ ...BOX, type: 'column', categories: MONTHS, series: two, stacking: 'percent' }).marks, 'rect').filter(r => r.point === 1);
    assert.ok(Math.abs(percent[0].h + percent[1].h - (BOX.height - BOX.pad.top - BOX.pad.bottom)) < 1e-9, 'a full stack reaches the top');
});

test('a bar chart (and an inverted column) lays the bars across, from the left', () => {
    for (const spec of [{ type: 'bar' }, { type: 'column', inverted: true }]) {
        const rects = by(chartMarks({ ...BOX, ...spec, categories: MONTHS, series: [orders] }).marks, 'rect');
        assert.ok(rects.every(r => r.x === BOX.pad.left), JSON.stringify(spec));
        assert.ok(rects[2].w > rects[0].w && Math.abs(rects[2].h - rects[0].h) < 1e-9);
    }
});

test('a line is one open path through the categories; an area closes down to the baseline; a spline carries handles; markers and labels are optional', () => {
    const line = chartMarks({ ...BOX, type: 'line', categories: MONTHS, series: [orders] }).marks;
    const path = by(line, 'path')[0];
    assert.deepEqual([path.closed, path.filled, path.stroked, path.points.length], [false, false, true, 3]);
    assert.equal(by(line, 'dot').length, 0);
    const area = by(chartMarks({ ...BOX, type: 'area', categories: MONTHS, series: [orders], markers: true, dotRadius: 3, dataLabels: true }).marks, 'path', 'area')[0];
    assert.deepEqual([area.closed, area.filled, area.points.length], [true, true, 6]);
    const spline = by(chartMarks({ ...BOX, type: 'spline', categories: MONTHS, series: [orders] }).marks, 'path')[0];
    assert.ok(spline.points.every(p => 'outX' in p));
    const full = chartMarks({ ...BOX, type: 'line', categories: MONTHS, series: [orders], markers: true, dotRadius: 3, dataLabels: true }).marks;
    assert.equal(by(full, 'dot').length, 3);
    assert.deepEqual(by(full, 'text', 'label').map(t => t.text), ['10', '20', '30']);
});

test('pie slices are shares of 360 from the top; a donut carries the ring ratio; the legend names the points', () => {
    const series = [{ name: 'Orders', data: [{ name: 'Active', y: 50 }, { name: 'Pending', y: 25 }, { name: 'Closed', y: 25 }] }];
    const pie = chartMarks({ ...BOX, type: 'pie', series });
    const arcs = by(pie.marks, 'arc');
    assert.deepEqual(arcs.map(a => [a.start, a.sweep, a.inner]), [[-90, 180, 0], [90, 90, 0], [180, 90, 0]]);
    assert.deepEqual(pie.legend.map(l => l.name), ['Active', 'Pending', 'Closed']);
    assert.ok(by(chartMarks({ ...BOX, type: 'donut', series, ringRatio: 0.6 }).marks, 'arc').every(a => a.inner === 0.6));
});

test('a funnel narrows step by step, a gauge fills its share of the half ring, a waterfall floats on the running total', () => {
    const funnel = by(chartMarks({ ...BOX, type: 'funnel', series: [{ name: 'F', data: [{ name: 'a', y: 100 }, { name: 'b', y: 50 }, { name: 'c', y: 25 }] }] }).marks, 'path');
    const widths = funnel.map(p => p.points[1].x - p.points[0].x);
    assert.ok(widths[0] > widths[1] && widths[1] > widths[2]);
    const gauge = by(chartMarks({ ...BOX, type: 'gauge', series: [{ name: 'U', data: [72] }], gaugeMax: 100, ringRatio: 0.7 }).marks, 'arc');
    assert.deepEqual(gauge.map(a => [a.role, a.start, a.sweep]), [['track', 180, 180], ['value', 180, 129.6]]);
    assert.throws(() => chartMarks({ ...BOX, type: 'gauge', series: [{ name: 'U', data: [72] }] }), /gaugeMax/);
    const bars = by(chartMarks({ ...BOX, type: 'waterfall', series: [{ name: 'Cash', data: [{ name: 'Start', y: 100 }, { name: 'Sales', y: 60 }, { name: 'Refunds', y: -25 }, { name: 'End', isSum: true }] }] }).marks, 'rect');
    assert.deepEqual(bars.map(r => r.role), ['up', 'up', 'down', 'sum']);
    assert.ok(Math.abs(bars[1].y + bars[1].h - bars[0].y) < 1e-9, 'the second bar starts where the first ends');
    assert.ok(Math.abs(bars[3].h - (bars[0].h + bars[1].h - bars[2].h)) < 1e-9, 'the sum bar is the total from zero');
});

test('a radar gives a ring a tick, a spoke a category and a polygon a series; scatter and bubble place dots on two value axes, bubbles by size', () => {
    const radar = chartMarks({ ...BOX, type: 'radar', categories: ['A', 'B', 'C', 'D', 'E'], series: [{ name: 'T', data: [8, 6, 7, 9, 5] }] }).marks;
    assert.equal(by(radar, 'line', 'spoke').length, 5);
    assert.equal(by(radar, 'path', 'area').length, 1);
    assert.ok(by(radar, 'path', 'grid').length >= 2);
    const bubbles = by(chartMarks({ ...BOX, type: 'bubble', series: [{ name: 'A', data: [[1, 4, 10], [2, 7, 40]] }], bubbleRadius: 20 }).marks, 'dot');
    assert.deepEqual(bubbles.map(d => d.r), [10, 20]);
    assert.equal(by(chartMarks({ ...BOX, type: 'scatter', series: [{ name: 'L', data: [[1, 4], [2, 7]] }], dotRadius: 3 }).marks, 'dot').length, 2);
});

test('a column chart coloured by point has a legend of its categories', () => {
    const { legend } = chartMarks({ ...BOX, type: 'column', categories: MONTHS, series: [orders], colorByPoint: true });
    assert.deepEqual(legend.map(l => [l.name, l.point]), [['Jan', 0], ['Feb', 1], ['Mar', 2]]);
});
