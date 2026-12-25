// Pagination (antd): the page count is read from total and pageSize; the page numbers are a count-driven box of Pagination Items (one per page, numbered by
// position, the current one is `page`); the total text, the page size changer and the quick jumper are layers only while their switches are on; the arrows are on
// every instance. The box's items are the studio's sync, not the generator.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { validateTemplateSchema } from '../src/behavior-engine/validate-schema.js';
import { generateComponent, componentNameOf } from '../src/behavior-engine/codegen.js';
import { modelFor, instanceFor } from './helpers/box-template.js';
import { literalFields, partWrites, rangeLabel } from '../src/behavior-engine/display.js';
import { resolveProps, pagesOf } from '../src/behavior-engine/instance-props.js';
import { choicesOf } from '../src/behavior-engine/box-status.js';

const pagination = TEMPLATES.get('antd-pagination');
const item = TEMPLATES.get('antd-pagination-item');
const model = modelFor(pagination);
const slotsOf = props => instanceFor(model, props).slice(1).map(n => n.behavior?.slot ?? n.name);

test('Pagination is registered, valid, and takes Size from the variable collection, the rest from literals', () => {
    assert.ok(pagination, 'Pagination is in the registry');
    assert.deepEqual(validateTemplateSchema(pagination, { templateIds: new Set(TEMPLATES.keys()) }), []);
    assert.equal(pagination.props.size.source, 'variable');
    for (const prop of ['total', 'pageSize', 'page']) assert.equal(pagination.props[prop].type, 'number', prop);
    for (const prop of ['showTotal', 'showSizeChanger', 'showQuickJumper', 'simple', 'hideOnSinglePage', 'disabled']) assert.equal(pagination.props[prop].type, 'boolean', prop);
    assert.deepEqual(pagination.props.align.options, ['start', 'center', 'end']);
});

test('the page count is read from total and pageSize, one page at least (antd), and is never stored', () => {
    assert.deepEqual(pagination.props.pageCount.derived, { pages: { total: 'total', size: 'pageSize' } });
    assert.equal(resolveProps(pagination, { total: 85, pageSize: 20 }).pageCount, 5);
    assert.equal(resolveProps(pagination, { total: 100, pageSize: 10 }).pageCount, 10);
    assert.equal(pagesOf(0, 10), 1);
    const last = resolveProps(pagination, { total: 85, pageSize: 20, page: 5 });
    assert.equal(last.atEnd, true);
    assert.equal(last.forwardBlocked, true);
    assert.equal(resolveProps(pagination, { disabled: true }).backBlocked, true, 'disabled blocks every arrow');
});

test('the page numbers are a box of Pagination Items: counted by pageCount, windowed by page, no Plus row', () => {
    const pages = pagination.slots.find(s => s.id === 'pages');
    assert.equal(pages.box, 'pagesBox');
    assert.deepEqual(pages.accepts, ['antd-pagination-item']);
    assert.equal(pages.count, 'pageCount');
    assert.equal(pages.current, 'active');
    assert.deepEqual(pages.window, { page: 'page' });
    assert.equal(pages.seed[0].template, 'antd-pagination-item');
});

test('a Pagination Item is a label (a page number or an ellipsis), active while it is the current page, and disabled as an ellipsis', () => {
    assert.equal(item.props.disabled.type, 'boolean');
    assert.equal(item.props.active.type, 'boolean');
    assert.deepEqual(validateTemplateSchema(item, { templateIds: new Set(TEMPLATES.keys()) }), []);
});

test('the total text, the size changer and the quick jumper are layers only while their switches are on', () => {
    const off = slotsOf({});
    for (const id of ['totalText', 'sizeBox', 'jumperBox']) assert.ok(!off.includes(id), `${id} is not a layer while off`);
    const on = slotsOf({ showTotal: true, showSizeChanger: true, showQuickJumper: true });
    for (const id of ['totalText', 'sizeBox', 'jumperBox']) assert.ok(on.includes(id), `${id} is a layer while on`);
    // antd's order: total, the arrows and the numbers, the size changer, the quick jumper.
    const ids = pagination.anatomy.map(a => a.id);
    assert.ok(ids.indexOf('totalText') < ids.indexOf('navPrev') && ids.indexOf('navNext') < ids.indexOf('sizeBox') && ids.indexOf('sizeBox') < ids.indexOf('jumperBox'));
});

test('the total text says {total}, {start} and {end} of the current page', () => {
    assert.equal(rangeLabel('Total {total} items', 85, 20, 1), 'Total 85 items');
    assert.equal(rangeLabel('{start}-{end} of {total} items', 85, 20, 5), '81-85 of 85 items');
    assert.equal(rangeLabel('{start}-{end}', 85, 20, 9), '81-85', 'a page past the end is the last');
    assert.equal(rangeLabel('{start}-{end}', 0, 10, 1), '0-0');
    assert.equal(partWrites(pagination, resolveProps(pagination, { showTotal: true, totalFormat: '{start}-{end} of {total}', total: 85, pageSize: 20, page: 2 })).find(w => w.key === 'totalText' && w.field === 'text')?.value, '21-40 of 85');
});

test('the size changer is a Select whose options are the page sizes, the one of pageSize chosen', () => {
    const slot = pagination.slots.find(s => s.id === 'sizeChanger');
    assert.deepEqual([slot.accepts, slot.parent, slot.seed[0].template], [['antd-select'], 'sizeBox', 'antd-select']);
    assert.deepEqual(slot.choices, { from: 'pageSizeOptions', format: '{n} / page', selected: 'pageSize', items: 'total' });
    assert.deepEqual(choicesOf(slot.choices, { pageSizeOptions: '10, 20, 50, 100', pageSize: 20 }), { labels: ['10 / page', '20 / page', '50 / page', '100 / page'], chosen: 1 });
    assert.equal(choicesOf(slot.choices, { pageSizeOptions: '10, 20', pageSize: 30 }).chosen, 0, 'a size not in the list chooses the first');
    assert.deepEqual(slot.propagate, { disabled: 'disabled' });
});

test('align places the controls in the bar; Hide on single page hides it in Play and the export while there is one page; disabled mutes every part', () => {
    assert.deepEqual(pagination.props.align.node, { key: 'root', field: 'primaryAlign', values: { start: 'start', center: 'center', end: 'end' } });
    assert.equal(resolveProps(pagination, { hideOnSinglePage: true, total: 8, pageSize: 10 }).singleHidden, true);
    assert.equal(resolveProps(pagination, { hideOnSinglePage: true, total: 18, pageSize: 10 }).singleHidden, false);
    assert.equal(pagination.persistentStates.singleHidden.hide, true);
    const css = generateComponent(pagination, model.binding, model.variables, componentNameOf(pagination), model.frame, () => []).files[`${componentNameOf(pagination)}.css`];
    assert.match(css, /\.antd-pagination\[data-single-hidden\][^{]*\{[^}]*display: none/);
    assert.ok(Object.keys(pagination.persistentStates).at(-1) === 'disabled', 'disabled is declared last, so it wins');
    assert.deepEqual(pagination.slots.find(s => s.id === 'pages').propagate, { disabled: 'muted' });
    assert.equal(item.previewRequires.hover, 'live', 'a muted page number takes no hover');
});

test('the four arrows are on every instance', () => {
    const names = slotsOf({});
    for (const id of ['first', 'prev', 'next', 'last']) assert.ok(names.includes(id), id);
});

test('the export draws the total text from its format and the arrows', () => {
    const files = generateComponent(pagination, model.binding, model.variables, componentNameOf(pagination), model.frame, () => []).files;
    const tsx = Object.entries(files).find(([name]) => /.(tsx|jsx)$/.test(name))[1];
    assert.match(tsx, /<span className="antd-pagination-totalText">\{String\(totalFormat \?\? ""\)\.replaceAll\("\{total\}"/);
    assert.match(tsx, /antd-pagination-first/);
});

test('each arrow takes a hover fill; the page numbers hover themselves (they are Pagination Items)', () => {
    const hovered = pagination.press.map(p => p.slot);
    for (const id of ['btnFirst', 'btnPrev', 'btnNext', 'btnLast']) assert.ok(hovered.includes(id), id);
    assert.equal(pagination.press.every(p => p.hoverFill === 'page-hover'), true);
});

test('the arrows are drawn in their normal colour by default and muted only by the at-start and at-end rules', () => {
    const css = generateComponent(pagination, model.binding, model.variables, componentNameOf(pagination), model.frame, () => []).files[`${componentNameOf(pagination)}.css`];
    const rule = sel => css.split('}').find(block => block.includes(sel) && !block.includes('data-theme'));
    const value = (block, name) => block.match(new RegExp(`--antd-pagination-${name}: ([^;]+);`))?.[1];
    const base = rule('.antd-pagination[data-size="') ;
    const fg = value(base, 'fg');
    assert.equal(value(base, 'nav-start-fg'), fg);
    assert.equal(value(base, 'nav-end-fg'), fg);
    assert.equal(value(rule('[data-at-start]'), 'nav-start-fg'), value(base, 'fg-disabled'));
    assert.equal(value(rule('[data-at-end]'), 'nav-end-fg'), value(base, 'fg-disabled'));
});

test('Simple hides the page numbers, first and last and the rows per page, and shows the page over the page count between the arrows', () => {
    assert.deepEqual(validateTemplateSchema(pagination), []);
    const ids = pagination.anatomy.map(a => a.id);
    assert.ok(ids.indexOf('navPrev') < ids.indexOf('simpleBox') && ids.indexOf('simpleBox') < ids.indexOf('navNext'), 'between previous and next');
    for (const id of ['btnFirst', 'btnLast', 'pagesBox']) assert.equal(pagination.anatomy.find(a => a.id === id).hideWhen, 'simple', id);
    const writes = literalFields(pagination, resolveProps(pagination, { page: 3, total: 500, pageSize: 10, simple: true }));
    assert.equal(writes.find(w => w.key === 'simpleValue').value, '3');
    assert.equal(writes.find(w => w.key === 'simpleTotal').value, '50');
    assert.deepEqual(pagination.anatomy.find(a => a.id === 'sizeBox').shownWhen, { all: [{ prop: 'showSizeChanger', is: true }, { prop: 'simple', is: false }] });
});

test('the quick jumper: Go to, a page field, Page, after the arrows, outside simple', () => {
    const ids = pagination.anatomy.map(a => a.id);
    assert.ok(ids.indexOf('navNext') < ids.indexOf('jumperBox'));
    assert.deepEqual(pagination.anatomy.filter(a => a.parent === 'jumperBox').map(a => a.id), ['jumpLabel', 'jumpField', 'jumpUnit']);
    assert.deepEqual(pagination.pageJump, [{ box: 'jumpField', text: 'jumpLabel', focus: 'border-focus' }, { box: 'simpleField', text: 'simpleValue', mirror: true, focus: 'border-focus' }]);
});

test('a page field is an input in the export: Enter reports the page through onStep, held within the pages', () => {
    const jsx = generateComponent(pagination, model.binding, model.variables, pagination.name, model.frame, id => model.created.filter(n => n.parentId === id)).files[`${pagination.name}.tsx`];
    assert.match(jsx, /<input className="antd-pagination-jumpField antd-pagination-jumpLabel" inputMode="numeric"/);
    assert.match(jsx, /onStep\?\.\(Math\.min\(Math\.round\(n\), Number\(pageCount\)\)\)/);
    assert.match(jsx, /<input className="antd-pagination-simpleField antd-pagination-simpleValue"[^>]*key=\{page\} defaultValue=\{page\}/);
});

test('a page field draws its focus as a brand border, not the browser ring, and a field made only on an instance keeps its border', () => {
    const css = generateComponent(pagination, model.binding, model.variables, pagination.name, model.frame, id => model.created.filter(n => n.parentId === id)).files[`${pagination.name}.css`];
    assert.match(css, /\.antd-pagination-jumpField:focus \{\n  outline: none;\n  box-shadow: inset 0 0 0 var\(--antd-pagination-border-width\) var\(--antd-pagination-border-focus\);/);
    assert.match(css, /\.antd-pagination-simpleField \{\n  box-sizing: border-box;\n  box-shadow: inset 0 0 0 var\(--antd-pagination-border-width\) var\(--antd-pagination-border\);/);
});
