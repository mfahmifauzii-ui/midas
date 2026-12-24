import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { generateComponent } from '../src/behavior-engine/codegen.js';
import { modelFor } from './helpers/box-template.js';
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

const items = (...spans) => spans.map(span => ({ span }));

test('each item gets its Col span of 24 from its places and the column count', () => {
    assert.deepEqual(descriptionColSpans(items('1', '1', '1', '2'), { column: 3 }).map(i => i.colSpan), [8, 8, 8, 24]);
    assert.deepEqual(descriptionColSpans(items('1', 'filled'), { column: 4 }).map(i => i.colSpan), [6, 18]);
    assert.equal(descriptionColSpans(items('1'), { column: 3 })[0].colSpanMd, undefined);
});

test('a column count that does not divide 24 keeps its fraction', () => {
    assert.deepEqual(descriptionColSpans(items('1', '1', '1', '1', '1'), { column: 5 }).map(i => i.colSpan), [4.8, 4.8, 4.8, 4.8, 4.8]);
    assert.equal(colShare({ colSpan: 4.8 }), 4.8);
});

test('column and span say otherwise from a breakpoint up, until a later one says again', () => {
    const [a, b] = descriptionColSpans([{ span: '1' }, { span: '1', spanLg: '2' }], { column: 3, columnXs: 1, columnMd: 4 });
    assert.deepEqual([a.colSpanXs, a.colSpanSm, a.colSpanMd, a.colSpanLg], [24, 24, 6, 6]);
    assert.deepEqual([b.colSpanXs, b.colSpanMd, b.colSpanLg], [24, 18, 18]);
});

test('the export clips the bordered box to its rounded corners with a real border', () => {
    const m = modelFor(TEMPLATES.get('antd-descriptions'));
    const { files } = generateComponent(m.template, m.binding, m.variables, 'Descriptions', m.frame, id => m.created.filter(n => n.parentId === id), { composed: id => modelFor(TEMPLATES.get(id)).binding });
    const boxes = [...files['Descriptions.css'].matchAll(/\n\.antd-descriptions-itemsBox \{[^}]*\}/g)].map(x => x[0]).join('');
    assert.match(boxes, /overflow: hidden;/);
    assert.match(boxes, /border-width: var\(--antd-descriptions-grid-line\);/);
});
