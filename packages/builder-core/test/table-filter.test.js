// Table column filter (antd's column filter, Play only as the sort): the Table's switch gives each header cell a funnel and a panel of filters with Reset and OK;
// OK keeps the body rows whose text in the column is checked, the filters of several columns hold together, and Reset shows every row again.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { generateComponent } from '../src/behavior-engine/codegen.js';
import { validateTemplateSchema } from '../src/behavior-engine/validate-schema.js';
import { applyFilter } from '../src/prototype/filter.js';
import { ICON_SET } from '../src/behavior-engine/icon-set.js';
import { modelFor, instanceFor } from './helpers/box-template.js';

const [table, row, cell] = ['antd-table', 'antd-table-row', 'antd-table-cell'].map(id => TEMPLATES.get(id));
const layers = (template, props) => instanceFor(modelFor(template), props).slice(1).map(n => n.behavior?.slot ?? n.behavior?.group ?? n.propBind?.slot ?? n.name);

test('the switch reaches the header cells, which hold the funnel and the panel of filters, Reset and OK', () => {
    for (const t of [table, row, cell]) assert.deepEqual(validateTemplateSchema(t, { templateIds: new Set(TEMPLATES.keys()) }), [], t.id);
    assert.equal(table.slots.find(s => s.id === 'head').propagate.filterable, 'filterable');
    assert.equal(table.slots.find(s => s.id === 'rows').propagate.filterable, undefined, 'a body row has no filter');
    assert.equal(row.slots.find(s => s.id === 'cells').propagate.filterable, 'filterable');
    const on = layers(cell, { filterable: true, header: true });
    for (const key of ['filterBox', 'filterIcon', 'filterPanelBox']) assert.ok(on.includes(key), key);
    assert.ok(!layers(cell, {}).includes('filterBox'));
    assert.deepEqual(cell.slots.find(s => s.id === 'filters').accepts, ['antd-checkbox-group']);
    assert.deepEqual(['filterReset', 'filterOk'].map(id => cell.slots.find(s => s.id === id).seed[0].modes), [{ variant: 'link', color: 'primary' }, { variant: 'solid', color: 'primary' }]);
    assert.ok(ICON_SET.some(i => i.role === 'filter'));
});

test('the funnel opens the panel under the cell and takes the active colour while the column is filtered', () => {
    const model = modelFor(cell);
    const css = generateComponent(cell, model.binding, model.variables, 'TableCell', model.frame, id => model.created.filter(n => n.parentId === id)).files['TableCell.css'];
    assert.match(css, /\.antd-table-cell:not\(\[data-filter-open\]\) \.antd-table-cell-filterPanelBox \{ display: none;/);
    assert.match(css, /\.antd-table-cell\[data-filtered\] \.antd-table-cell-filterIcon \{\n  color: var\(--antd-table-cell-filter-active\);/);
});

test('a filter needs its prop, icon, slots and a colour', () => {
    assert.ok(validateTemplateSchema({ ...cell, filter: { ...cell.filter, apply: 'nope' } }).some(p => /filter apply/.test(p)));
});

function el(role, attrs = {}, children = [], text = '') {
    const node = { attrs: { ...(role ? { role } : {}), ...attrs }, children: [], parentElement: null, style: {}, ownText: text };
    Object.defineProperty(node, 'textContent', { get: () => node.ownText + node.children.map(c => c.textContent).join('') });
    node.getAttribute = n => (n in node.attrs ? node.attrs[n] : null);
    node.setAttribute = (n, v) => { node.attrs[n] = v; };
    node.removeAttribute = n => { delete node.attrs[n]; };
    node.hasAttribute = n => n in node.attrs;
    for (const c of children) { c.parentElement = node; node.children.push(c); }
    node.descendants = () => node.children.flatMap(c => [c, ...c.descendants()]);
    const parts = sel => [...sel.matchAll(/\[([\w-]+)(?:="([^"]*)")?\]/g)];
    const matches = (n, sel) => parts(sel).every(([, a, v]) => n.hasAttribute(a) && (v === undefined || n.getAttribute(a) === v));
    node.querySelectorAll = sel => node.descendants().filter(n => matches(n, sel));
    node.querySelector = sel => node.querySelectorAll(sel)[0] ?? null;
    node.closest = sel => { for (let n = node; n; n = n.parentElement) if (matches(n, sel)) return n; return null; };
    return node;
}
const checkbox = (label, on) => el('checkbox', { 'data-toggle': 'data-checked', 'data-toggle-aria': 'checked', 'aria-checked': String(on), ...(on ? { 'data-checked': '' } : {}) }, [], label);
/** A header cell with a filter panel of checkboxes, and its OK and Reset. */
function filterCell(title, values) {
    const ok = el(null, { 'data-filter': 'apply' }), reset = el(null, { 'data-filter': 'reset' });
    const options = el(null, { 'data-filter': 'options' }, values.map(([v, on]) => checkbox(v, on)));
    return { cell: el('cell', { 'data-header': '', 'data-filter-root': '' }, [options, ok, reset], title), ok, reset, options };
}
function tableOf(heads, body) {
    const headRow = el('row', {}, heads);
    const rows = body.map(cells => el('row', {}, cells.map(t => el('cell', {}, [], t))));
    return { table: el('table', {}, [headRow, ...rows]), rows };
}
const shown = rows => rows.map(r => r.style.display !== 'none');

test('OK keeps the rows of the checked values, two columns filter together, Reset shows every row again', () => {
    const name = filterCell('Name', [['pear', true], ['apple', false], ['mango', true]]);
    const qty = filterCell('Qty', [['3', false], ['9', false]]);
    const { rows } = tableOf([name.cell, qty.cell], [['pear', '3'], ['apple', '10'], ['mango', '9']]);
    assert.equal(applyFilter(name.ok), true);
    assert.deepEqual(shown(rows), [true, false, true]);
    assert.ok(name.cell.hasAttribute('data-filtered'));
    // A second column narrows the rows the first one keeps.
    qty.options.children[1].setAttribute('aria-checked', 'true');
    applyFilter(qty.ok);
    assert.deepEqual(shown(rows), [false, false, true]);
    applyFilter(name.reset);
    assert.equal(name.cell.hasAttribute('data-filtered'), false);
    assert.deepEqual(name.options.children.map(c => c.getAttribute('aria-checked')), ['false', 'false', 'false'], 'Reset unchecks the filters');
    assert.deepEqual(shown(rows), [false, false, true], 'the other column still filters');
    applyFilter(qty.reset);
    assert.deepEqual(shown(rows), [true, true, true]);
});

test('OK with nothing checked filters nothing, and a click elsewhere is not a filter', () => {
    const name = filterCell('Name', [['pear', false]]);
    const { rows } = tableOf([name.cell], [['pear'], ['apple']]);
    applyFilter(name.ok);
    assert.deepEqual(shown(rows), [true, true]);
    assert.equal(name.cell.hasAttribute('data-filtered'), false);
    assert.equal(applyFilter(name.options), false);
});

test('the export says a filtered column, and OK and Reset tell the host and close the panel', () => {
    const model = modelFor(cell);
    const tsx = generateComponent(cell, model.binding, model.variables, 'TableCell', model.frame, id => model.created.filter(n => n.parentId === id)).files['TableCell.tsx'];
    assert.match(tsx, /filtered\?: boolean;\n  onFilterConfirm\?: \(\) => void;\n  onFilterReset\?: \(\) => void;/);
    assert.match(tsx, /data-filtered=\{filtered \|\| undefined\}/);
    assert.match(tsx, /className="antd-table-cell-filterOk" onClick=\{\(\) => \{ onFilterConfirm\?\.\(\); setFilterOpen\(false\); \}\}/);
    assert.match(tsx, /className="antd-table-cell-filterReset" onClick=\{\(\) => \{ onFilterReset\?\.\(\); setFilterOpen\(false\); \}\}/);
});
