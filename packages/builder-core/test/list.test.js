// List: a column of List Item instances only. Its Items box holds List Items (one at the start), and Separator puts a Divider between two items.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { validateTemplateSchema } from '../src/behavior-engine/validate-schema.js';
import { LIST } from '../src/templates/list.js';

test('List is valid and registered', () => {
    assert.deepEqual(validateTemplateSchema(LIST, { templateIds: new Set(TEMPLATES.keys()) }), []);
    assert.ok(TEMPLATES.get('list'));
});

test('the Items box holds List Items and the Divider (its preferred separator), and a new List starts with two', () => {
    const items = LIST.slots.find(s => s.id === 'items');
    assert.equal(items.holds, 'instance');
    assert.deepEqual(items.accepts, ['antd-list-item', 'antd-divider']);
    assert.equal(items.start, 2);
    assert.equal(items.min, 2);
    assert.equal(items.onlyAccepts, true);
    assert.equal(items.box, 'listBox');
    assert.equal(items.seed.length, 1);
    assert.equal(items.seed[0].template, 'antd-list-item');
    assert.deepEqual(items.seed[0].follow, { size: 'size' });
});

test('Separator is a boolean prop that puts a Divider between the items', () => {
    assert.deepEqual(LIST.props.separator, { source: 'literal', type: 'boolean', default: true });
    const items = LIST.slots.find(s => s.id === 'items');
    assert.deepEqual(items.separator, { template: 'antd-divider', prop: 'separator', unless: 'gridded', follow: { size: 'size' } }, 'the Dividers follow the List Size');
});

test('the validator refuses a Separator that names no template or no boolean prop', () => {
    const bad = structuredClone(LIST);
    bad.slots[0].separator = { template: 'antd-divider', prop: 'size' };
    assert.ok(validateTemplateSchema(bad, { templateIds: new Set(TEMPLATES.keys()) }).some(p => /separator/.test(p)));
    const unknown = structuredClone(LIST);
    unknown.slots[0].separator = { template: 'nope', prop: 'separator' };
    assert.ok(validateTemplateSchema(unknown, { templateIds: new Set(TEMPLATES.keys()) }).some(p => /separator/.test(p)));
});

test('the validator checks a Separator follow map: each key a variable prop of the Divider, each value of the List, with the same Size modes', () => {
    const ids = new Set(TEMPLATES.keys()), schemas = TEMPLATES;
    const with_follow = follow => {
        const bad = structuredClone(LIST);
        bad.slots[0].separator = { template: 'antd-divider', prop: 'separator', follow };
        return validateTemplateSchema(bad, { templateIds: ids, schemas });
    };
    assert.deepEqual(with_follow({ size: 'size' }), [], 'the real map is valid');
    assert.ok(with_follow({ flollow: 'size' }).some(p => /"flollow"/.test(p)), 'a typo in the Divider prop is reported');
    assert.ok(with_follow({ size: 'nope' }).some(p => /"nope"/.test(p)), 'a List prop that does not exist is reported');
    assert.ok(with_follow({ size: 'separator' }).some(p => /"separator"/.test(p)), 'a List prop that is not a variable is reported');
    assert.ok(with_follow('size').some(p => /follow must be an object/.test(p)));
});

test('a box that holds instances must restrict them (accepts and onlyAccepts)', () => {
    const open = structuredClone(LIST);
    delete open.slots[0].onlyAccepts;
    assert.ok(validateTemplateSchema(open, { templateIds: new Set(TEMPLATES.keys()) }).some(p => /needs accepts and onlyAccepts/.test(p)));
});

test('header, footer and bordered (antd List): texts over and under the items, and the list border, radius and side padding', async () => {
    const { TEMPLATES } = await import('../src/behavior-engine/registry.js');
    const list = TEMPLATES.get('list');
    assert.deepEqual(list.anatomy.map(a => a.id), ['header', 'listBox', 'loadingBox', 'moreBox', 'footer']);
    assert.deepEqual(list.persistentStates.bordered.tokens, { borderWidth: 'borderWidthOn', radius: 'radiusOn', paddingX: 'paddingXOn', paddingY: 'paddingYOn' });
    assert.deepEqual([list.tokenRoles.borderWidth, list.tokenRoles.borderWidthOn], ['border-width-none', 'border-width']);
});

test("antd List's pagination: a Pagination under the items while Has pagination is on, in the List's Size", () => {
    const list = TEMPLATES.get('list');
    const slot = list.slots.find(s => s.id === 'pagination');
    assert.deepEqual([slot.shownWhen, slot.accepts, slot.seed[0].template], [{ prop: 'hasPagination', is: true }, ['antd-pagination'], 'antd-pagination']);
});

test('a frame bound to a template takes its clip with the auto layout: off unless the template clips its content', async () => {
    const { applyTemplateToFrame } = await import('../src/behavior-engine/template-master.js');
    const divider = TEMPLATES.get('antd-divider');
    const frame = { id: 'f', type: 'frame', clip: true, layout: 'none' };
    let k = 0;
    applyTemplateToFrame(divider, { frame, children: [], binding: { variables: {} }, variables: { collections: [], items: [] }, idOf: key => `${key}-${k++}` });
    assert.equal(frame.clip, false);
});

test('the columns props lay the items out as a grid: each item spans its share, per breakpoint too, and the Dividers go', async () => {
    const { columnSpansOf } = await import('../src/geometry/grid.js');
    assert.equal(columnSpansOf({ columns: '2', columnsMd: '4' }, 'columns').colSpan, 12);
    assert.equal(columnSpansOf({ columns: '2', columnsMd: '4' }, 'columns').colSpanMd, 6);
    assert.equal(columnSpansOf({ columns: 'none' }, 'columns').colSpan, undefined);
    assert.equal(LIST.slots.find(s => s.id === 'items').spanBy, 'columns');
    assert.ok(LIST.props.gridded.derived.when.any.some(c => c.prop === 'columnsXxl' && c.is === '3'));
});
