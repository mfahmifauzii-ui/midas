// A Table Row holds Table Cells only, starts with three, fills its row, and copies its Header prop to every cell.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { validateTemplateSchema } from '../src/behavior-engine/validate-schema.js';

const row = TEMPLATES.get('antd-table-row');

test('a Table Row is a valid template: a cells box of Table Cells, at least one and three to start, filling the row', () => {
    assert.deepEqual(validateTemplateSchema(row), []);
    const slot = row.slots.find(s => s.id === 'cells');
    assert.deepEqual(slot.accepts, ['antd-table-cell']);
    assert.equal(slot.onlyAccepts, true);
    assert.equal(slot.min, 1);
    assert.equal(slot.start, 3);
    assert.equal(slot.box, 'cellsBox');
    assert.equal(slot.fill, true);
});

test('the Header and Sortable props are copied to every cell of the row', () => {
    const slot = row.slots.find(s => s.id === 'cells');
    assert.deepEqual(slot.propagate, { header: 'header', sortable: 'sortable', cellValues: 'hasContent', selected: 'selected', striped: 'striped', highlighted: 'highlighted', plainHeader: 'plainHeader', filterable: 'filterable' });
    assert.equal(row.props.header.type, 'boolean');
});

test('a click selects a body row in Play and the header row stands down', async () => {
    const { applyToggle } = await import('../src/prototype/toggle.js');
    const { toggleOf } = await import('../src/behavior-engine/display.js');
    assert.deepEqual(toggleOf(row), { attr: 'data-selected', clearsAttr: undefined, once: false, exclusive: false, aria: 'selected', unlessAttr: 'data-header' });
    const el = attrs => { const a = new Map(Object.entries(attrs)); return { getAttribute: n => a.get(n) ?? null, hasAttribute: n => a.has(n), setAttribute: (n, v) => a.set(n, v), removeAttribute: n => a.delete(n), style: {}, attrs: a }; };
    const body = el({ 'data-toggle': 'data-selected', 'data-toggle-aria': 'selected', 'data-toggle-unless': 'data-header' });
    assert.equal(applyToggle(body), true);
    assert.ok(body.hasAttribute('data-selected') && body.getAttribute('aria-selected') === 'true');
    applyToggle(body);
    assert.ok(!body.hasAttribute('data-selected'), 'a second click clears it');
    const head = el({ 'data-toggle': 'data-selected', 'data-toggle-aria': 'selected', 'data-toggle-unless': 'data-header', 'data-header': '' });
    assert.equal(applyToggle(head), false);
    assert.ok(!head.hasAttribute('data-selected'), 'the header row is never selected');
});

test('a striped Table marks every second body row, by place, and none while it is off', async () => {
    const { stripedByIndex } = await import('../src/behavior-engine/box-status.js');
    assert.deepEqual(stripedByIndex(true, 5), [false, true, false, true, false]);
    assert.deepEqual(stripedByIndex(false, 3), [false, false, false]);
    assert.deepEqual(stripedByIndex(true, 0), []);
    const table = TEMPLATES.get('antd-table');
    assert.deepEqual(table.slots.find(s => s.id === 'rows').stripeBy, { prop: 'striped', when: 'striped' });
    assert.equal(table.slots.find(s => s.id === 'head').stripeBy, undefined, 'the header row is never striped');
});

test('Highlighted rows, row numbers and a disabled row checkbox: the Table counts them by place, the row passes them to its cells', async () => {
    const { highlightedByIndex, rowNumbersByIndex } = await import('../src/behavior-engine/box-status.js');
    assert.deepEqual(highlightedByIndex(2, 4), [true, true, false, false]);
    assert.deepEqual(highlightedByIndex(0, 2), [false, false]);
    assert.deepEqual(rowNumbersByIndex(true, ['a', 'b', 'c']), ['1', '2', '3']);
    assert.deepEqual(rowNumbersByIndex(false, ['x', 'y']), ['x', 'y']);
    const table = TEMPLATES.get('antd-table'), row = TEMPLATES.get('antd-table-row'), cell = TEMPLATES.get('antd-table-cell');
    for (const t of [table, row, cell]) assert.deepEqual(validateTemplateSchema(t), []);
    const rows = table.slots.find(s => s.id === 'rows');
    assert.deepEqual([rows.highlightBy, rows.numberBy], [{ prop: 'highlighted', count: 'highlightRows' }, { prop: 'numberLabel', when: 'rowNumbers' }]);
    assert.equal(table.slots.find(s => s.id === 'head').highlightBy, undefined, 'the header row is never highlighted');
    assert.equal(table.slots.find(s => s.id === 'head').propagate.rowNumbers, 'rowNumbers');
    assert.equal(row.slots.find(s => s.id === 'num').propagate.numberLabel, 'label');
    assert.equal(row.slots.find(s => s.id === 'select').propagate.selectDisabled, 'selectionDisabled');
    assert.equal(row.slots.find(s => s.id === 'select').propagate.plainHeader, 'plainHeader', 'a plain header reaches the selection cell too');
    assert.equal(cell.slots.find(s => s.id === 'check').propagate.selectionDisabled, 'disabled');
    const states = Object.keys(cell.persistentStates);
    assert.ok(states.indexOf('highlighted') > states.indexOf('striped') && states.indexOf('highlighted') < states.indexOf('selected'));
});
