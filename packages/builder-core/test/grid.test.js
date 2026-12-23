import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GRID_COLUMNS, colSpanOf, colSpanPatch, gridPlacement, gridColumnWidth, gridSpanWidth } from '../src/geometry/grid.js';

test('a grid has 24 columns, as antd', () => {
    assert.equal(GRID_COLUMNS, 24);
});

test('a child with no colSpan takes the whole row, any number is clamped to 1..24', () => {
    assert.equal(colSpanOf({}), 24);
    assert.equal(colSpanOf({ colSpan: 6 }), 6);
    assert.equal(colSpanOf({ colSpan: 30 }), 24);
    assert.equal(colSpanOf({ colSpan: 0 }), 1);
    assert.equal(colSpanOf({ colSpan: 2.6 }), 3);
});

test('a full row is stored as no colSpan, never as the column count', () => {
    assert.equal(colSpanPatch(24), undefined);
    assert.equal(colSpanPatch(30), undefined);
    assert.equal(colSpanPatch(8), 8);
    assert.equal(colSpanPatch(-3), 1);
});

test('children fill a row in order and wrap when the next span does not fit', () => {
    const kids = [{ colSpan: 12 }, { colSpan: 12 }, { colSpan: 16 }, { colSpan: 10 }, {}];
    assert.deepEqual(gridPlacement(kids), [
        { col: 0, row: 0, span: 12 },
        { col: 12, row: 0, span: 12 },
        { col: 0, row: 1, span: 16 },
        { col: 0, row: 2, span: 10 },
        { col: 0, row: 3, span: 24 },
    ]);
    assert.deepEqual(gridPlacement([]), []);
});

test('columns share the inner width less the gutters, a span adds the gutters it covers', () => {
    const colW = gridColumnWidth(1200, 24);
    assert.equal(colW, (1200 - 24 * 23) / 24);
    assert.equal(gridSpanWidth(24, colW, 24), 1200);
    assert.equal(gridSpanWidth(1, colW, 24), colW);
    assert.equal(gridSpanWidth(6, colW, 24), 6 * colW + 5 * 24);
    assert.equal(gridColumnWidth(10, 24), 0);
});
