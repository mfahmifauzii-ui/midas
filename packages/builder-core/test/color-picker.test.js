// ColorPicker: the value writes the colour block's fill and the text beside it, on the canvas, in Play and in the export.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { validateTemplateSchema } from '../src/behavior-engine/validate-schema.js';
import { generateComponent } from '../src/behavior-engine/codegen.js';
import { fieldStyleOf, nodeFieldPatch } from '../src/behavior-engine/display.js';
import { modelFor, instanceFor } from './helpers/box-template.js';

const template = TEMPLATES.get('antd-color-picker');
const layerOf = (nodes, key) => nodes.find(n => n.behavior?.group === key || n.behavior?.slot === key || n.propBind?.slot === key);

test('the schema is valid', () => assert.deepEqual(validateTemplateSchema(template), []));

test('the value writes a solid fill, and no fill while cleared', () => {
    assert.deepEqual(nodeFieldPatch('fillColor', '#1677ff80', 'frame'), { fills: [{ type: 'solid', color: '#1677ff', opacity: 0.5, visible: true }] });
    assert.deepEqual(nodeFieldPatch('fillColor', null, 'frame'), { fills: [] });
});

test('an instance holds the text only while Show text is on, written in the format', () => {
    const model = modelFor(template);
    assert.equal(layerOf(instanceFor(model, {}), 'triggerText'), undefined);
    const nodes = instanceFor(model, { showText: true, format: 'rgb', value: '#ff0000' });
    assert.equal(layerOf(nodes, 'triggerText').text, 'rgb(255,0,0)');
    assert.equal(layerOf(nodes, 'swatch').fills[0].color, '#ff0000');
});

test('Play says the colour on the root', () => {
    const { attrs, vars } = fieldStyleOf(template, { value: '#ff0000' });
    assert.deepEqual([attrs['data-value'], vars['--antd-color-picker-value']], ['', '#ff0000']);
});

test('the export draws the block from the value and embeds the colour text', () => {
    const model = modelFor(template);
    const out = generateComponent(template, model.binding, model.variables, 'ColorPicker', model.frame, id => model.created.filter(n => n.parentId === id));
    assert.deepEqual(out.problems, []);
    const jsx = out.files['ColorPicker.tsx'], css = out.files['ColorPicker.css'];
    assert.match(jsx, /'--antd-color-picker-value': value \|\| undefined/);
    assert.match(jsx, /data-value=/);
    assert.match(out.files['colorRuntime.ts'], /export function colorRuntime/);
    assert.match(jsx, /import \{ colorRuntime \} from '\.\/colorRuntime';/);
    assert.match(css, /\.antd-color-picker\[data-value\] \.antd-color-picker-swatch \{\n {2}background-color: var\(--antd-color-picker-value\);/);
});
