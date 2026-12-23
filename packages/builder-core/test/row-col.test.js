// Grid (antd Row and Col): a Row is a wrapping flex row of Cols with the gutter as its gap; a Col is span/24 of the row plus the gutter, less
// the gutter, which is antd's padding gutter with its negative margin.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { validateTemplateSchema } from '../src/behavior-engine/validate-schema.js';
import { generateComponent, componentNameOf } from '../src/behavior-engine/codegen.js';
import { instancePanel } from '../src/behavior-engine/panel.js';
import { fieldStyleOf } from '../src/behavior-engine/display.js';
import { flowSizing } from '../src/behavior-engine/layout.js';
import { colWidth, colLead, colShift, orderedCols, colAt, colWidths, parseColFlex, colFlexCss, rowAt, rowPatch } from '../src/geometry/grid.js';
import { modelFor, instanceFor } from './helpers/box-template.js';

const row = TEMPLATES.get('antd-row'), col = TEMPLATES.get('antd-col');
const rowModel = modelFor(row), colModel = modelFor(col);
const cols = props => instanceFor(rowModel, props).find(n => n.name === 'cols');
const colRoot = props => instanceFor(colModel, props)[0];
const files = (t, m) => generateComponent(t, m.binding, m.variables, componentNameOf(t), m.frame, () => []).files;

test('Row and Col are registered and valid, with the antd props and no Size', () => {
    for (const t of [row, col]) assert.deepEqual(validateTemplateSchema(t, { templateIds: new Set(TEMPLATES.keys()) }), []);
    assert.deepEqual(Object.keys(row.props).sort(), ['align', 'gutter', 'justify', 'rowGutter', 'wrap', ...['Xs', 'Sm', 'Md', 'Lg', 'Xl', 'Xxl', 'Xxxl'].flatMap(n => ['align', 'gutter', 'justify', 'rowGutter'].map(p => p + n))].sort());
    assert.deepEqual(Object.keys(col.props).sort(), ['flex', 'flexLg', 'flexMd', 'flexSm', 'flexXl', 'flexXs', 'flexXxl', 'flexXxxl', 'offset', 'offsetLg', 'offsetMd', 'offsetSm', 'offsetXl', 'offsetXs', 'offsetXxl', 'offsetXxxl', 'order', 'orderLg', 'orderMd', 'orderSm', 'orderXl', 'orderXs', 'orderXxl', 'orderXxxl', 'pull', 'pullLg', 'pullMd', 'pullSm', 'pullXl', 'pullXs', 'pullXxl', 'pullXxxl', 'push', 'pushLg', 'pushMd', 'pushSm', 'pushXl', 'pushXs', 'pushXxl', 'pushXxxl', 'span', 'spanLg', 'spanMd', 'spanSm', 'spanXl', 'spanXs', 'spanXxl', 'spanXxxl']);
    assert.deepEqual(row.slots[0].accepts, ['antd-col']);
});

test('a column is its share of the row and the gutter, less the gutter', () => {
    assert.equal(colWidth(12, 400, 16), 192);
    assert.equal(colWidth(24, 400, 16), 400);
    assert.equal(colWidth(6, 400, 0), 100);
    assert.equal(colLead({ colOffset: 6 }, 400, 16), 104);
    assert.equal(colShift({ colPush: 6, colPull: 2 }, 400, 16), (416 * 4) / 24);
    assert.deepEqual(orderedCols([{ id: 'a', colOrder: 2 }, { id: 'b' }, { id: 'c', colOrder: 1 }, { id: 'd' }]).map(c => c.id), ['b', 'd', 'c', 'a']);
});

test('the Row props write the columns frame', () => {
    const n = cols({});
    assert.deepEqual([n.columnRow, n.layoutWrap, n.counterAlign], [true, true, 'stretch']);
    assert.equal(cols({ align: 'middle' }).counterAlign, 'center');
    assert.equal(cols({ wrap: false }).layoutWrap, false);
});

test('the Col props write its own root', () => {
    const n = colRoot({ span: 8, offset: 4, order: 2, push: 3, pull: 1 });
    assert.deepEqual([n.colSpan, n.colOffset, n.colOrder, n.colPush, n.colPull], [8, 4, 2, 3, 1]);
    const whole = colRoot({});
    assert.deepEqual([whole.colSpan, whole.colOffset], [undefined, undefined]);
});

test('Play sizes a column of a Row from its span', () => {
    const style = flowSizing({ type: 'frame', colSpan: 12, colOffset: 6, colOrder: 1, colPush: 2, w: 0, h: 0, layoutSizingV: 'hug' }, { columnRow: true, layout: 'horizontal', gap: 16 });
    assert.equal(style.flex, '0 0 calc((100% + 16px) * 12 / 24 - 16px)');
    assert.equal(style.maxWidth, 'calc((100% + 16px) * 12 / 24 - 16px)');
    assert.equal(style.marginLeft, 'calc((100% + 16px) * 6 / 24)');
    assert.equal(style.order, '1');
    assert.equal(style.left, 'calc((100% + 16px) * 2 / 24)');
});

test('the export: the Col says its numbers and the Row sizes its children by them', () => {
    assert.equal(fieldStyleOf(col, { span: 8, offset: 0, order: 0, push: 0, pull: 0 }).vars['--col-span'], '8');
    assert.match(files(col, colModel)['Col.tsx'], /'--col-span': span/);
    const css = files(row, rowModel)['Row.css'];
    assert.match(css, /\.antd-row-cols > \* \{[^}]*--col-gutter: var\(--antd-row-gutter\)/);
    assert.match(css, /flex: var\(--col-flex-now, 0 0 calc\(\(100% \+ var\(--col-gutter\)\) \* var\(--col-span-now\) \/ 24 - var\(--col-gutter\)\)/);
});

test('breakpoints take over from their width up, the smaller ones first', () => {
    const col = { colSpan: 24, colSpanSm: 12, colSpanLg: 6, colOffsetMd: 2 };
    assert.deepEqual([400, 576, 800, 1200].map(w => colAt(col, w).colSpan), [24, 12, 12, 6]);
    assert.deepEqual([400, 800].map(w => colAt(col, w).colOffset ?? 0), [0, 2]);
});

test('a Col writes its breakpoints, and the stylesheet applies them by window width', () => {
    const vars = fieldStyleOf(col, { span: 24, offset: 0, order: 0, push: 0, pull: 0, spanMd: 8 }).vars;
    assert.equal(vars['--col-span-md'], '8');
    assert.equal(vars['--col-span-sm'], 'initial');
    const css = files(row, rowModel)['Row.css'];
    assert.match(css, /@media \(min-width: 768px\)[\s\S]*--col-span-now: var\(--col-span-md, var\(--col-span-sm, var\(--col-span-xs, var\(--col-span, 24\)\)\)\)/);
    const flex = flowSizing({ colSpan: 24, colSpanMd: 8, w: 100, h: 20 }, { columnRow: true, layout: 'horizontal', gap: 16 });
    assert.equal(flex.flex, undefined);
});

test('a Col flex is read as antd reads it', () => {
    assert.deepEqual(['', '2', 'auto', 'none', '100px'].map(parseColFlex), [null, { grow: 2, shrink: 2, basis: null, percent: false }, { grow: 1, shrink: 1, basis: null, percent: false }, { grow: 0, shrink: 0, basis: null, percent: false }, { grow: 0, shrink: 0, basis: 100, percent: false }]);
});

test('flex columns share what a line has left over, as CSS does', () => {
    const flex = f => ({ colFlex: f });
    assert.deepEqual(colWidths([{ col: flex('100px'), natural: 20 }, { col: flex('1'), natural: 40 }, { col: flex('3'), natural: 40 }], 500, 0, true), [100, 120, 280]);
    // Too little room on one line: they give up in proportion to their basis.
    assert.deepEqual(colWidths([{ col: flex('auto'), natural: 300 }, { col: flex('auto'), natural: 100 }], 200, 0, false), [150, 50]);
    // With wrap a column that does not fit starts a new line.
    assert.deepEqual(colWidths([{ col: flex('auto'), natural: 300 }, { col: flex('auto'), natural: 100 }], 300, 0, true), [300, 300]);
});

test('Play and the export say the flex of a Col', () => {
    assert.equal(flowSizing({ colFlex: '2', colSpan: 24, w: 100, h: 20 }, { columnRow: true, layout: 'horizontal', gap: 0 }).flex, '2 2 auto');
    const vars = fieldStyleOf(col, { span: 24, flex: '100px' }).vars;
    assert.deepEqual([vars['--col-flex'], vars['--col-max']], ['0 0 calc(100px - var(--col-gutter))', 'none']);
    assert.match(files(row, rowModel)['Row.css'], /flex: var\(--col-flex-now, 0 0 calc/);
});

test('a breakpoint says order, push, pull and flex too, and span 0 hides the column', () => {
    const at = colAt({ colSpan: 0, colSpanMd: 6, colOrderMd: 2, colPushSm: 3, colPullLg: 1, colFlexLg: 'auto' }, 1000);
    assert.deepEqual([at.colSpan, at.colOrder, at.colPush, at.colPull, at.colFlex], [6, 2, 3, 1, 'auto']);
    const { vars, attrs } = fieldStyleOf(col, { span: 24, spanSm: 0, spanLg: 12, orderMd: 1, flexMd: '2' });
    assert.deepEqual([vars['--col-order-md'], vars['--col-flex-md'], vars['--col-max-md'], vars['--col-flex-sm']], ['1', '2 2 auto', 'none', 'initial']);
    assert.deepEqual(Object.keys(attrs).filter(k => k.startsWith('data-hide')), ['data-hide-sm', 'data-hide-md']);
    const css = files(row, rowModel)['Row.css'];
    assert.match(css, /@media \(min-width: 576px\) and \(max-width: 767\.98px\) \{\n\.antd-row-cols > \[data-hide-sm\] \{\n  display: none !important;/);
    assert.match(files(col, colModel)['Col.tsx'], /data-hide-md=\{\(spanMd \?\? spanSm \?\? spanXs \?\? span\) === 0 \? '' : undefined\}/);
});

test('a flex length takes its gutter out, as antd\'s padded column does', () => {
    assert.equal(colFlexCss('100px', '16px'), '0 0 calc(100px - 16px)');
    assert.equal(colFlexCss('25%', '16px'), '0 0 calc((100% + 16px) * 0.25 - 16px)');
    assert.equal(colFlexCss('1 1 200px', '0px'), '1 1 calc(200px - 0px)');
    assert.equal(colFlexCss('2'), '2 2 auto');
    assert.deepEqual(colWidths([{ col: { colFlex: '25%' }, natural: 0 }, { col: { colFlex: '1 1 100px' }, natural: 0 }], 400, 16, true), [88, 296]);
});

test('the Col groups its breakpoint props, and the panel says which of them are set', () => {
    const rows = instancePanel(colRoot({ spanMd: 8 }), colModel.frame, colModel.variables, {}).rows;
    assert.deepEqual([...new Set(rows.map(r => r.group).filter(Boolean))], ['xs', 'sm · ≥ 576px', 'md · ≥ 768px', 'lg · ≥ 992px', 'xl · ≥ 1200px', 'xxl · ≥ 1600px', 'xxxl · ≥ 1920px']);
    const md = rows.filter(r => r.group === 'md · ≥ 768px');
    assert.deepEqual(md.map(r => r.label), ['Span', 'Flex', 'Offset', 'Order', 'Push', 'Pull']);
    assert.deepEqual(md.filter(r => r.set).map(r => r.prop), ['spanMd']);
    assert.equal(rows.find(r => r.prop === 'span').group, undefined);
});

test('a Row says its gutter, justify and align per breakpoint', () => {
    const at = { atGutterMd: 'large', atJustifyMd: 'center', atGutterLg: 'small' };
    assert.deepEqual([500, 800, 1000].map(w => rowAt(at, w)), [{}, { gutter: 'large', justify: 'center' }, { gutter: 'small', justify: 'center' }]);
    assert.deepEqual(rowPatch({ justify: 'space-between', align: 'middle' }), { primaryAlign: 'start', gapAuto: true, gapKeep: true, gapMode: 'between', counterAlign: 'center', alignBaseline: false });
});

test('the Row panel groups them and the export writes them', () => {
    const rows = instancePanel(instanceFor(rowModel, { justifyMd: 'center' })[0], rowModel.frame, rowModel.variables.collections, {}).rows;
    assert.deepEqual(rows.filter(r => r.group === 'md · ≥ 768px').map(r => r.label), ['Gutter', 'Row gutter', 'Justify', 'Align']);
    assert.deepEqual(fieldStyleOf(row, { gutterMd: 'large', justifyMd: 'inherit' }).attrs['data-gutter-md'], 'large');
    assert.equal(fieldStyleOf(row, { justifyMd: 'inherit' }).attrs['data-justify-md'], undefined);
    const { 'Row.css': css, 'Row.tsx': tsx } = files(row, rowModel);
    assert.match(css, /\.antd-row\[data-gutter\]\[data-rowGutter\]\[data-gutter-md="large"\] \{\n  --antd-row-gutter: [^;]+;/);
    assert.match(css, /\.antd-row\[data-justify-md="space-between"\] > \.antd-row-cols \{\n  justify-content: space-between;/);
    assert.match(css, /\.antd-row\[data-align-md="middle"\] > \.antd-row-cols \{\n  align-items: center;/);
    assert.match(tsx, /data-gutter-md=\{gutterMd === 'inherit' \? undefined : gutterMd\}/);
});
