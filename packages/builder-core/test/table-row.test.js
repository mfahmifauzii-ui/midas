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
    assert.deepEqual(slot.propagate, { header: 'header', sortable: 'sortable', cellValues: 'hasContent', selected: 'selected', striped: 'striped', plainHeader: 'plainHeader' });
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
