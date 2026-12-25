// Table expandable rows (antd's expandable): the Table's switch gives every row the expand column, a body row an expanded area under its line,
// which Expanded shows on the canvas and the expand cell opens and closes in Play and the export.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { generateComponent } from '../src/behavior-engine/codegen.js';
import { validateTemplateSchema } from '../src/behavior-engine/validate-schema.js';
import { literalFields } from '../src/behavior-engine/display.js';
import { resolveProps } from '../src/behavior-engine/instance-props.js';
import { modelFor, instanceFor } from './helpers/box-template.js';

const [table, row, cell] = ['antd-table', 'antd-table-row', 'antd-table-cell'].map(id => TEMPLATES.get(id));
const ids = new Set(TEMPLATES.keys());
const layers = (template, props) => instanceFor(modelFor(template), props).slice(1).map(n => n.behavior?.slot ?? n.behavior?.group ?? n.propBind?.slot ?? n.name);
const files = (template, name) => {
    const model = modelFor(template);
    const out = generateComponent(template, model.binding, model.variables, name, model.frame, id => model.created.filter(n => n.parentId === id));
    assert.deepEqual(out.problems, []);
    return out.files;
};

test('the schemas stay valid', () => {
    for (const t of [table, row, cell]) assert.deepEqual(validateTemplateSchema(t, { templateIds: ids }), [], t.id);
});

test('a row is its line of columns over the expanded area; the expand column comes first', () => {
    assert.equal(row.rootLayout, 'vertical');
    assert.deepEqual(row.anatomy.filter(a => a.parent === 'lineBox').map(a => a.id), ['expandBox', 'selectBox', 'numberBox', 'cellsBox']);
    assert.deepEqual(row.anatomy.filter(a => a.parent === undefined).map(a => a.id), ['lineBox', 'expandedBox']);
});

test('Expandable makes the expand column and, on a body row only, the expanded area', () => {
    assert.ok(!layers(row, {}).includes('expandBox'));
    const body = layers(row, { expandable: true });
    assert.ok(body.includes('expandBox') && body.includes('expandedBox'));
    const head = layers(row, { expandable: true, header: true });
    assert.ok(head.includes('expandBox') && !head.includes('expandedBox'));
});

test('Expanded shows the expanded area on the canvas', () => {
    const visible = props => literalFields(row, resolveProps(row, props)).find(w => w.key === 'expandedBox' && w.field === 'visible')?.value;
    assert.equal(visible({ expandable: true, expanded: true }), true);
    assert.equal(visible({ expandable: true, expanded: false }), false);
});

test('the expand cell holds the chevron on a body row and nothing on the header row', () => {
    assert.ok(layers(cell, { expander: true }).includes('expandIcon'));
    assert.ok(!layers(cell, { expander: true }).includes('label'));
    assert.deepEqual(row.slots.find(s => s.id === 'expander').seed[0].props, { label: '' });
    assert.ok(!layers(cell, {}).includes('expandIcon'));
    assert.deepEqual(row.slots.find(s => s.id === 'expander').propagate.expandsBody, 'expander');
});

test('the Table passes Expandable to its header row and its body rows', () => {
    for (const id of ['head', 'rows']) assert.equal(table.slots.find(s => s.id === id).propagate.expandable, 'expandable', id);
});

test('the expand column opens the area in place and the chevron turns while it is open', () => {
    const { 'TableRow.css': css, 'TableRow.tsx': tsx } = files(row, 'TableRow');
    assert.match(css, /\.antd-table-row:not\(\[data-open\]\) \.antd-table-row-expandedBox \{ display: none;/);
    assert.match(css, /\.antd-table-row\[data-open\] \.antd-table-cell-expandIcon \{ transform: rotate\(180deg\); \}/);
    assert.match(css, /\.antd-table-row:not\(\[data-open\]\) \.antd-table-cell-expandIcon \{ transform: none; \}/);
    assert.match(tsx, /useState\(expanded\)/);
});

test('a turned icon of a nested template must name a registered template', () => {
    const bad = { ...row, popups: [{ ...row.popups[0], turn: [{ template: 'nope', slot: 'x' }] }] };
    assert.ok(validateTemplateSchema(bad, { templateIds: ids }).some(p => /turn must list/.test(p)));
});
