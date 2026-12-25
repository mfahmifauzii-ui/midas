// Pagination: the page numbers are a count-driven box of Pagination Items (one per page, numbered by position, the current one is `page`); the
// Selection item is a layer only while Show rows per page is on; the arrows are on every instance. The box's items are the studio's sync, not the generator.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { validateTemplateSchema } from '../src/behavior-engine/validate-schema.js';
import { generateComponent, componentNameOf } from '../src/behavior-engine/codegen.js';
import { modelFor, instanceFor } from './helpers/box-template.js';
import { literalFields } from '../src/behavior-engine/display.js';

const pagination = TEMPLATES.get('antd-pagination');
const item = TEMPLATES.get('antd-pagination-item');
const model = modelFor(pagination);
const slotsOf = props => instanceFor(model, props).slice(1).map(n => n.behavior?.slot ?? n.name);

test('Pagination is registered, valid, and takes Size from the variable collection, the rest from literals', () => {
    assert.ok(pagination, 'Pagination is in the registry');
    assert.deepEqual(validateTemplateSchema(pagination, { templateIds: new Set(TEMPLATES.keys()) }), []);
    assert.equal(pagination.props.size.source, 'variable');
    assert.equal(pagination.props.pageCount.type, 'number');
    assert.equal(pagination.props.page.type, 'number');
    assert.equal(pagination.props.showRowsPerPage.type, 'boolean');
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

test('Show rows per page is a layer switch: the Selection item is in the instance while on, and not at all while off', () => {
    const on = slotsOf({ showRowsPerPage: true });
    assert.ok(on.includes('selection') && on.includes('selectValue') && on.includes('rowsText') && on.includes('selectIcon'));
    const off = slotsOf({ showRowsPerPage: false });
    for (const id of ['selection', 'select', 'selectValue', 'selectIcon', 'rowsText']) assert.ok(!off.includes(id), `${id} is not a layer while off`);
});

test('the four arrows are on every instance', () => {
    const names = slotsOf({});
    for (const id of ['first', 'prev', 'next', 'last']) assert.ok(names.includes(id), id);
});

test('the export draws the rows text and the arrows', () => {
    const files = generateComponent(pagination, model.binding, model.variables, componentNameOf(pagination), model.frame, () => []).files;
    const tsx = Object.entries(files).find(([name]) => /.(tsx|jsx)$/.test(name))[1];
    assert.match(tsx, /antd-pagination-rowsText/);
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
    const writes = literalFields(pagination, { ...Object.fromEntries(Object.entries(pagination.props).map(([k, d]) => [k, d.default])), page: 3, pageCount: 50, simple: true });
    assert.equal(writes.find(w => w.key === 'simpleValue').value, '3');
    assert.equal(writes.find(w => w.key === 'simpleTotal').value, '50');
    assert.deepEqual(pagination.anatomy.find(a => a.id === 'selection').shownWhen, { all: [{ prop: 'showRowsPerPage', is: true }, { prop: 'simple', is: false }] });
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
