import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CHART_TYPES } from '../src/charts/chart-geometry.js';
import { SAMPLE_DATA, categoriesOf, parseSeries } from '../src/charts/chart-data.js';

test('series over categories: one per line or `|`, numbers split at commas', () => {
    assert.deepEqual(parseSeries('column', 'Orders: 12, 19, 8\nReturns: 4, 6 | Refunds: 1'), [{ name: 'Orders', data: [12, 19, 8] }, { name: 'Returns', data: [4, 6] }, { name: 'Refunds', data: [1] }]);
});

test('slices, funnel steps and waterfall steps are the points of one series; a waterfall total is `sum`', () => {
    assert.deepEqual(parseSeries('pie', 'Active: 52 | Closed: 20')[0].data, [{ name: 'Active', y: 52 }, { name: 'Closed', y: 20 }]);
    assert.deepEqual(parseSeries('funnel', 'Visits: 1200')[0].data, [{ name: 'Visits', y: 1200 }]);
    assert.deepEqual(parseSeries('waterfall', 'Start: 100 | Costs: -40 | End: sum')[0].data, [{ name: 'Start', y: 100 }, { name: 'Costs', y: -40 }, { name: 'End', isSum: true }]);
});

test('scatter and bubble points are split at semicolons, a gauge is one value', () => {
    assert.deepEqual(parseSeries('scatter', 'Leads: 1,4; 2,7'), [{ name: 'Leads', data: [[1, 4], [2, 7]] }]);
    assert.deepEqual(parseSeries('bubble', 'A: 1,4,10; 2,7,30')[0].data, [[1, 4, 10], [2, 7, 30]]);
    assert.deepEqual(parseSeries('gauge', 'Uptime: 72'), [{ name: 'Uptime', data: [72] }]);
});

test('an empty text reads the sample of its type, and every type has one that parses to at least one series with data', () => {
    for (const type of CHART_TYPES) {
        assert.ok(SAMPLE_DATA[type], type);
        const series = parseSeries(type, '');
        assert.ok(series.length > 0 && series.every(s => s.data.length > 0), type);
    }
});

test('the categories are the typed ones, else the months, else the radar axes', () => {
    assert.deepEqual(categoriesOf('column', 'Q1, Q2'), ['Q1', 'Q2']);
    assert.deepEqual(categoriesOf('column', ''), ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun']);
    assert.deepEqual(categoriesOf('radar', ''), ['Speed', 'Quality', 'Cost', 'Support', 'Scale']);
});
