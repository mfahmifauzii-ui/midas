// A Table holds one header row (Header on) in its head box and the body rows in its rows box; both take Table Rows only, and a new Table starts with
// one header row and two body rows.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { validateTemplateSchema } from '../src/behavior-engine/validate-schema.js';
import { slotListOf } from '../src/behavior-engine/slot-list.js';

const table = TEMPLATES.get('antd-table');

test('a Table is a valid template: a head box with one header row, and a rows box', () => {
    assert.deepEqual(validateTemplateSchema(table), []);
    const head = table.slots.find(s => s.id === 'head');
    assert.deepEqual(head.accepts, ['antd-table-row']);
    assert.equal(head.box, 'headBox');
    assert.equal(head.min, 1);
    assert.equal(head.max, 1);
    assert.equal(head.start, 1);
    assert.deepEqual(head.seed, [{ template: 'antd-table-row', props: { header: true, cellValues: false }, follow: { size: 'size' } }]);
});

test('the body rows take Table Rows, two to start, and the Plus row adds one', () => {
    const rows = table.slots.find(s => s.id === 'rows');
    assert.deepEqual(rows.accepts, ['antd-table-row']);
    assert.equal(rows.box, 'rowsBox');
    assert.equal(rows.start, 2);
    assert.equal(table.rootWidth, 720);
});

test('a Table box of rows offers Add column: the rows name the cells slot they add a cell to', () => {
    const entries = slotListOf(table, {});
    for (const id of ['head', 'rows']) assert.equal(entries.find(e => e.id === id).columns, 'cells');
});

test('a sticky header: the header box sticks while the prop holds, and the root scrolls on its own', async () => {
    const { generateComponent, componentNameOf } = await import('../src/behavior-engine/codegen.js');
    const { modelFor } = await import('./helpers/box-template.js');
    assert.deepEqual(validateTemplateSchema(table), []);
    const model = modelFor(table);
    const css = generateComponent(table, model.binding, model.variables, componentNameOf(table), model.frame, id => model.created.filter(n => n.parentId === id)).files[`${componentNameOf(table)}.css`];
    assert.match(css, /\.antd-table\[data-sticky-header\] \{\n {2}overflow-y: auto;\n {2}isolation: isolate;/);
    assert.match(css, /\.antd-table\[data-sticky-header\] \.antd-table-headBox \{\n {2}position: sticky;\n {2}top: 0;\n {2}z-index: var\(--z-dropdown\);/);
    assert.ok(!/sticky/.test(css.replace(/data-sticky-header|stickyHeader|position: sticky/g, '')), 'no other sticky rule');
});

test('a Table has a loading, an empty and an error view: one conditional slot each, centred, of its own template', () => {
    assert.deepEqual(validateTemplateSchema(table), []);
    assert.deepEqual(table.props.view.options, ['default', 'loading', 'empty', 'error']);
    const views = ['loadingView', 'emptyView', 'errorView'].map(id => table.slots.find(s => s.id === id));
    assert.deepEqual(views.map(s => [s.accepts[0], s.shownWhen.is, s.align, s.fill]), [['antd-spin', 'loading', 'center', true], ['antd-empty', 'empty', 'center', true], ['antd-alert', 'error', 'center', true]]);
    assert.deepEqual(views[2].seed[0].modes, { type: 'error' }, 'the error view starts as an error Alert');
});

test('Table Pagination: a conditional slot under the rows and views, off by default, holding a Pagination in the table Size', async () => {
    const { TEMPLATES } = await import('../src/behavior-engine/registry.js');
    const { validateTemplateSchema } = await import('../src/behavior-engine/validate-schema.js');
    const { templateDependencies } = await import('../src/behavior-engine/design-system.js');
    const table = TEMPLATES.get('antd-table');
    assert.deepEqual(validateTemplateSchema(table), []);
    const slot = table.slots.find(s => s.id === 'pagination');
    assert.deepEqual([slot.accepts, slot.onlyAccepts, slot.shownWhen, slot.seed[0].template, slot.seed[0].follow], [['antd-pagination'], true, { prop: 'hasPagination', is: true }, 'antd-pagination', { size: 'size' }]);
    assert.equal(table.props.hasPagination.default, false);
    assert.equal(table.slots.at(-1).id, 'pagination', 'the page bar is the last layer, under the views');
    assert.ok(templateDependencies(table, [...TEMPLATES.values()]).includes('antd-pagination'));
});

test('pinned columns: the first or last cell of a row sticks to its edge, and the table scrolls sideways while a pin is on', async () => {
    const { generateComponent, componentNameOf } = await import('../src/behavior-engine/codegen.js');
    const { modelFor } = await import('./helpers/box-template.js');
    const cssOf = t => { const model = modelFor(t); return generateComponent(t, model.binding, model.variables, componentNameOf(t), model.frame, id => model.created.filter(n => n.parentId === id)).files[`${componentNameOf(t)}.css`]; };
    const row = TEMPLATES.get('antd-table-row');
    assert.deepEqual(validateTemplateSchema(row), []);
    const rowCss = cssOf(row);
    assert.match(rowCss, /\.antd-table-row\[data-pin-first\] \.antd-table-row-cellsBox > :first-child \{\n {2}position: sticky;\n {2}left: 0;/);
    assert.match(rowCss, /\.antd-table-row\[data-pin-last\] \.antd-table-row-cellsBox > :last-child \{\n {2}position: sticky;\n {2}right: 0;/);
    const css = cssOf(table);
    assert.match(css, /\.antd-table\[data-pin-first\],\n\.antd-table\[data-pin-last\] \{\n {2}overflow-x: auto;/);
    assert.match(css, /\.antd-table\[data-pin-last\] \.antd-table-rowsBox > \* \{|\.antd-table\[data-pin-last\] \.antd-table-rowsBox > \*,?\n?/);
    assert.match(css, /min-width: max-content/);
    assert.deepEqual(table.slots.find(s => s.id === 'rows').propagate.pinLast, 'pinLast');
});

test('Fixed layout gives every cell of a row an equal share, and Always show scrollbar scrolls the table sideways with nothing to scroll', async () => {
    const { generateComponent, componentNameOf } = await import('../src/behavior-engine/codegen.js');
    const { modelFor } = await import('./helpers/box-template.js');
    const cssOf = t => { const model = modelFor(t); return generateComponent(t, model.binding, model.variables, componentNameOf(t), model.frame, id => model.created.filter(n => n.parentId === id)).files[`${componentNameOf(t)}.css`]; };
    const row = TEMPLATES.get('antd-table-row');
    assert.deepEqual(validateTemplateSchema(row), []);
    assert.deepEqual(validateTemplateSchema(table), []);
    assert.match(cssOf(row), /\.antd-table-row\[data-fixed-layout\] \.antd-table-row-cellsBox > \* \{\n {2}flex: 1 1 0;\n {2}min-width: 0;/);
    assert.match(cssOf(table), /\.antd-table\[data-always-show-scrollbar\] \{\n {2}overflow-x: scroll;/);
    assert.equal(table.slots.find(s => s.id === 'rows').propagate.fixedLayout, 'fixedLayout');
});
