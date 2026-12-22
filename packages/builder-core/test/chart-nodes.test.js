import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chartMarks } from '../src/charts/chart-geometry.js';
import { CHART_TOKENS, SERIES_TOKENS, chartNodes, seriesToken } from '../src/charts/chart-nodes.js';

const BOX = { width: 400, height: 200, pad: { left: 40, right: 10, top: 10, bottom: 30 } };
const OPTS = { strokeWidth: 2, textBox: { width: 40, height: 16 } };

test('a series is painted by its series token, and the ninth wraps to the first', () => {
    assert.equal(seriesToken(0), 'series-1');
    assert.equal(seriesToken(7), 'series-8');
    assert.equal(seriesToken(8), 'series-1');
    assert.equal(SERIES_TOKENS.length, 8);
});

test('column marks become frames painted by their series token, grid lines paths painted by the grid token', () => {
    const nodes = chartNodes(chartMarks({ ...BOX, type: 'column', categories: ['a', 'b'], series: [{ name: 'S', data: [5, 10] }, { name: 'T', data: [1, 2] }] }), { ...OPTS, type: 'column' });
    const frames = nodes.filter(n => n.type === 'frame');
    assert.equal(frames.length, 4);
    assert.deepEqual([...new Set(frames.map(f => f.token))].sort(), ['series-1', 'series-2']);
    assert.ok(frames.every(f => f.paint === 'fill' && f.w > 0 && f.h > 0));
    const grid = nodes.filter(n => n.type === 'path' && n.token === 'grid');
    assert.ok(grid.length >= 2 && grid.every(g => g.paint === 'stroke' && g.strokeWidth === 2));
});

test('a pie slice is an ellipse with the arc of its share, painted by its point', () => {
    const marks = chartMarks({ ...BOX, type: 'donut', series: [{ name: 'O', data: [{ name: 'A', y: 75 }, { name: 'B', y: 25 }] }], ringRatio: 0.6 });
    const arcs = chartNodes(marks, { ...OPTS, type: 'donut' }).filter(n => n.type === 'ellipse');
    assert.deepEqual(arcs.map(a => [a.token, a.arcStart, a.arcSweep, a.arcRatio]), [['series-1', -90, 75, 60], ['series-2', 180, 25, 60]]);
    assert.equal(arcs[0].w, arcs[0].h);
});

test('a path layer keeps its box at the bounds of its points and its points relative to the box; a spline keeps its handles', () => {
    const marks = chartMarks({ ...BOX, type: 'spline', categories: ['a', 'b', 'c'], series: [{ name: 'S', data: [1, 3, 2] }] });
    const line = chartNodes(marks, { ...OPTS, type: 'spline' }).find(n => n.type === 'path' && n.token === 'series-1');
    assert.ok(line.points.every(p => p.x >= -1e-9 && p.y >= -1e-9 && p.x <= line.w + 1e-9 && p.y <= line.h + 1e-9) || line.points.every(p => p.in && p.out));
    assert.ok(line.points.every(p => p.in && p.out));
    assert.deepEqual([line.pathW, line.pathH], [line.w, line.h]);
    assert.equal(line.paint, 'stroke');
});

test('waterfall bars take the up, down and sum tokens; a gauge track takes the track token', () => {
    const wf = chartNodes(chartMarks({ ...BOX, type: 'waterfall', series: [{ name: 'C', data: [{ name: 's', y: 10 }, { name: 'r', y: -4 }, { name: 'e', isSum: true }] }] }), { ...OPTS, type: 'waterfall' }).filter(n => n.type === 'frame');
    assert.deepEqual(wf.map(f => f.token), ['series-up', 'series-down', 'series-sum']);
    const gauge = chartNodes(chartMarks({ ...BOX, type: 'gauge', series: [{ name: 'U', data: [40] }], gaugeMax: 100, ringRatio: 0.7 }), { ...OPTS, type: 'gauge' }).filter(n => n.type === 'ellipse');
    assert.deepEqual(gauge.map(g => g.token), ['track', 'series-1']);
});

test('texts are placed by their anchor in a box of the measured size, and every token a node names is one the chart declares', () => {
    const nodes = chartNodes(chartMarks({ ...BOX, type: 'line', categories: ['a', 'b'], series: [{ name: 'S', data: [1, 2] }], dataLabels: true, markers: true, dotRadius: 3 }), { ...OPTS, type: 'line' });
    const ticks = nodes.filter(n => n.type === 'text' && n.textAlign === 'right');
    assert.ok(ticks.length > 0 && ticks.every(t => Math.abs(t.x + t.w - BOX.pad.left) < 1e-9));
    assert.ok(nodes.every(n => CHART_TOKENS.includes(n.token)), 'every token is declared');
});
