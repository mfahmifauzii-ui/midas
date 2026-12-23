import { test } from 'node:test';
import { colShare } from '../src/geometry/grid.js';
import assert from 'node:assert/strict';
import { packRows, descriptionColSpans } from '../src/geometry/descriptions.js';

test('items fill rows by their span, and the last item of a short row takes the rest', () => {
    assert.deepEqual(packRows([1, 1, 1, 1, 1], 3), [{ row: 0, column: 0, span: 1 }, { row: 0, column: 1, span: 1 }, { row: 0, column: 2, span: 1 }, { row: 1, column: 0, span: 1 }, { row: 1, column: 1, span: 2 }]);
});

test('a span past the end of its row is cut to what is left, as antd cuts it', () => {
    assert.deepEqual(packRows([2, 2, 3], 3).map(i => [i.row, i.span]), [[0, 2], [0, 1], [1, 3]]);
});

test('a filled item takes the rest of its row and closes it (the antd block demo)', () => {
    assert.deepEqual(packRows([1, 'filled', 'filled', 1], 3).map(i => [i.row, i.span]), [[0, 1], [0, 2], [1, 3], [2, 3]]);
});

test('each item gets its Col span of 24 from its places and the column count', () => {
    assert.deepEqual(descriptionColSpans(['1', '1', '1', '2'], 3), [8, 8, 8, 24]);
    assert.deepEqual(descriptionColSpans(['1', 'filled'], 4), [6, 18]);
});

test('a column count that does not divide 24 keeps its fraction', () => {
    assert.deepEqual(descriptionColSpans(['1', '1', '1', '1', '1'], 5), [4.8, 4.8, 4.8, 4.8, 4.8]);
    assert.equal(colShare({ colSpan: 4.8 }), 4.8);
});
