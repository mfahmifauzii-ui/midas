import { test } from 'node:test';
import assert from 'node:assert/strict';
import { planChart } from '../src/charts/chart-plan.js';

const CHART = { type: 'type', data: 'data', categories: 'categories', stacking: 'stacking', inverted: 'inverted', markers: 'markers', dataLabels: 'dataLabels', colorByPoint: 'colorByPoint', gaugeMax: 'gaugeMax' };
const LENGTHS = { stroke: 2, dot: 3, bubble: 12, ringWidth: 24, funnelGap: 2, barGap: 12, labelWidth: 40, labelHeight: 16 };
const PLOT = { w: 400, h: 200 };
const base = { type: 'column', data: '', categories: '', stacking: 'none', inverted: false, markers: false, dataLabels: false, colorByPoint: false, gaugeMax: 100 };

test('the sample of a type draws without data typed, and the legend names its series', () => {
    const plan = planChart({ chart: CHART, values: base, plot: PLOT, lengths: LENGTHS });
    assert.equal(plan.nodes.filter(n => n.type === 'frame').length, 6);
    assert.deepEqual(plan.legend, [{ name: 'Orders', token: 'series-1' }]);
});

test('typed series and categories replace the sample; a pie legend names its slices, painted by point', () => {
    const column = planChart({ chart: CHART, values: { ...base, data: 'A: 1, 2 | B: 3, 4', categories: 'Q1, Q2' }, plot: PLOT, lengths: LENGTHS });
    assert.deepEqual(column.legend.map(l => [l.name, l.token]), [['A', 'series-1'], ['B', 'series-2']]);
    assert.equal(column.nodes.filter(n => n.type === 'frame').length, 4);
    const pie = planChart({ chart: CHART, values: { ...base, type: 'pie', data: 'Open: 3 | Done: 1' }, plot: PLOT, lengths: LENGTHS });
    assert.deepEqual(pie.legend.map(l => [l.name, l.token]), [['Open', 'series-1'], ['Done', 'series-2']]);
});

test('the bar gap leaves room between the groups of columns, and the ring width sets the donut hole', () => {
    const wide = planChart({ chart: CHART, values: base, plot: PLOT, lengths: { ...LENGTHS, barGap: 4 } }).nodes.filter(n => n.type === 'frame');
    const narrow = planChart({ chart: CHART, values: base, plot: PLOT, lengths: { ...LENGTHS, barGap: 30 } }).nodes.filter(n => n.type === 'frame');
    assert.ok(wide[0].w > narrow[0].w);
    const ring = planChart({ chart: CHART, values: { ...base, type: 'donut' }, plot: { w: 200, h: 200 }, lengths: { ...LENGTHS, ringWidth: 25 } }).nodes.find(n => n.type === 'ellipse');
    assert.equal(ring.w, 200);
    assert.equal(ring.arcRatio, 75);
});

test('stacking, inverted, markers and labels reach the marks; the waterfall legend is its three roles; an unknown stacking is none', () => {
    const marks = (extra) => planChart({ chart: CHART, values: { ...base, type: 'line', ...extra }, plot: PLOT, lengths: LENGTHS }).nodes;
    assert.equal(marks({ markers: true }).filter(n => n.type === 'ellipse').length, 6);
    assert.equal(marks({ dataLabels: true }).filter(n => n.type === 'text' && n.textAlign === 'center' && /^\d+$/.test(n.text)).length, 6);
    const stacked = planChart({ chart: CHART, values: { ...base, data: 'A: 1, 2 | B: 1, 2', stacking: 'normal' }, plot: PLOT, lengths: LENGTHS }).nodes.filter(n => n.type === 'frame');
    assert.equal(new Set(stacked.map(f => f.x)).size, 2);
    const flat = planChart({ chart: CHART, values: { ...base, data: 'A: 1, 2 | B: 1, 2', stacking: 'whatever' }, plot: PLOT, lengths: LENGTHS }).nodes.filter(n => n.type === 'frame');
    assert.equal(new Set(flat.map(f => f.x)).size, 4);
    assert.deepEqual(planChart({ chart: CHART, values: { ...base, type: 'waterfall' }, plot: PLOT, lengths: LENGTHS }).legend.map(l => l.token), ['series-up', 'series-down', 'series-sum']);
});

test('a token of the chart resolves to its variable in the collection of its dimension; an unbound dimension or a missing variable is null', async () => {
    const { TEMPLATES } = await import('../src/behavior-engine/registry.js');
    const { tokenItemOf } = await import('../src/charts/chart-bind.js');
    const chart = TEMPLATES.get('antd-chart');
    const items = [{ id: 'v1', collectionId: 'c-size', name: 'series-1' }, { id: 'v2', collectionId: 'c-other', name: 'series-2' }];
    assert.equal(tokenItemOf(chart, { variables: { size: 'c-size' } }, items, 'series-1')?.id, 'v1');
    assert.equal(tokenItemOf(chart, { variables: { size: 'c-size' } }, items, 'series-2'), null);
    assert.equal(tokenItemOf(chart, { variables: { size: null } }, items, 'series-1'), null);
    assert.ok(chart.chart.lengths.plotW && chart.chart.lengths.plotH);
});
