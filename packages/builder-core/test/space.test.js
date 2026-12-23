// Space (antd Space): a row or a column of anything, spaced by Size. Orientation, Align and Wrap write the items frame.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { validateTemplateSchema } from '../src/behavior-engine/validate-schema.js';
import { generateComponent, componentNameOf } from '../src/behavior-engine/codegen.js';
import { fieldStyleOf } from '../src/behavior-engine/display.js';
import { flexOf, flowSizing } from '../src/behavior-engine/layout.js';
import { modelFor, instanceFor } from './helpers/box-template.js';

const space = TEMPLATES.get('antd-space');
const model = modelFor(space);
const items = props => instanceFor(model, props).find(n => n.name === 'items');

test('Space is registered and valid, with the antd props Size, Orientation, Align and Wrap', () => {
    assert.ok(space, 'Space is in the registry');
    assert.deepEqual(validateTemplateSchema(space, { templateIds: new Set(TEMPLATES.keys()) }), []);
    assert.deepEqual(Object.keys(space.props).sort(), ['align', 'orientation', 'rowSize', 'separator', 'size', 'wrap']);
    assert.equal(space.props.size.defaultMode, 'sm', 'antd Space is small by default');
});

test('the items box holds anything and starts with three Buttons', () => {
    const [slot] = space.slots;
    assert.equal(slot.holds, 'content');
    assert.equal(slot.box, 'items');
    assert.equal(slot.accepts, undefined);
    assert.equal(slot.start, 3);
});

test('Orientation, Align and Wrap write the items frame', () => {
    assert.equal(items({ orientation: 'vertical' }).layout, 'vertical');
    assert.equal(items({ align: 'end' }).counterAlign, 'end');
    assert.equal(items({ wrap: true }).layoutWrap, true);
    assert.equal(items({ wrap: false }).layoutWrap, false);
});

test('Play and the export wrap the items only while Wrap is on', () => {
    assert.equal(fieldStyleOf(space, { wrap: true }).attrs['data-wrap'], '');
    assert.equal(fieldStyleOf(space, { wrap: false }).attrs['data-wrap'], undefined);
    const files = generateComponent(space, model.binding, model.variables, componentNameOf(space), model.frame, () => []).files;
    assert.match(files['Space.css'], /\.antd-space\[data-wrap\] \.antd-space-items \{\s*flex-wrap: wrap;/);
    assert.match(files['Space.tsx'], /data-wrap=\{wrap \|\| undefined\}/);
    assert.match(files['Space.css'], /\[data-align-cross="end"\]/);
});

test('Align starts as antd: centred when horizontal, at the start when vertical', () => {
    assert.equal(space.props.align.default, 'auto');
    assert.equal(items({}).counterAlign, 'center');
    assert.equal(items({ orientation: 'vertical' }).counterAlign, 'start');
    assert.equal(fieldStyleOf(space, { align: 'auto', orientation: 'vertical' }).attrs['data-align-cross'], 'start');
    assert.equal(fieldStyleOf(space, { align: 'auto', orientation: 'horizontal' }).attrs['data-align-cross'], 'center');
});

test('Align baseline lines up the text on the canvas, in Play and in the export', () => {
    assert.equal(items({ align: 'baseline' }).alignBaseline, true);
    assert.notEqual(items({ align: 'end' }).alignBaseline, true);
    assert.equal(fieldStyleOf(space, { align: 'baseline', orientation: 'horizontal' }).attrs['data-align-cross'], 'baseline');
    const files = generateComponent(space, model.binding, model.variables, componentNameOf(space), model.frame, () => []).files;
    assert.match(files['Space.css'], /\[data-align-cross="baseline"\] \.antd-space-items \{\s*align-items: baseline;/);
    assert.match(files['Space.tsx'], /orientation/);
});

test('Row size spaces the wrapped rows apart from the items (antd size=[h, v]), and only while Wrap is on', () => {
    assert.deepEqual(space.props.rowSize.modes, ['same', 'xs', 'sm', 'md', 'lg', 'xl']);
    const files = generateComponent(space, model.binding, model.variables, componentNameOf(space), model.frame, () => []).files;
    // The canvas reads gapCross only while wrapped; the stylesheet writes row-gap under the wrap attribute only.
    assert.equal(model.variables.items.find(n => n.id === items({ wrap: true }).vars.gapCross).name, 'rowGap');
    assert.match(files['Space.css'], /\.antd-space\[data-wrap\] \.antd-space-items \{\s*row-gap: var\(--antd-space-row-gap\);/);
    assert.doesNotMatch(files['Space.css'], /^\.antd-space-items \{[^}]*row-gap/m);
});

test('Align stretch makes every item as wide (a column) or as tall (a row) as the box, in Play and in the export', () => {
    assert.equal(items({ align: 'stretch' }).counterAlign, 'stretch');
    const row = { layout: 'horizontal', counterAlign: 'stretch', w: 200, h: 40 };
    assert.equal(flexOf(row, 2).alignItems, 'stretch');
    const child = flowSizing({ type: 'frame', w: 80, h: 32, layoutSizingV: 'fixed' }, row);
    assert.equal(child.alignSelf, 'stretch');
    assert.equal(child.height, 'auto');
    assert.equal(flowSizing({ type: 'text', w: 80, h: 16 }, row).alignSelf, undefined);
    const css = generateComponent(space, model.binding, model.variables, componentNameOf(space), model.frame, () => []).files['Space.css'];
    assert.match(css, /\[data-align-cross="stretch"\] \.antd-space-items \{\s*align-items: stretch;/);
    assert.match(css, /\[data-align-cross="stretch"\]\[data-orientation="vertical"\] \.antd-space-items > \* \{\s*align-self: stretch;\s*width: auto;/);
    assert.match(css, /\[data-align-cross="stretch"\]\[data-orientation="horizontal"\] \.antd-space-items > \* \{\s*align-self: stretch;\s*height: auto;/);
});

test('Separator puts a Divider between the items, turned across the Orientation; the export takes any node, as antd', () => {
    assert.deepEqual(space.slots[0].separator, { template: 'antd-divider', prop: 'separator', follow: { size: 'size' }, orient: 'orientation' });
    const files = generateComponent(space, model.binding, model.variables, componentNameOf(space), model.frame, () => []).files;
    assert.match(files['Space.tsx'], /separator\?: ReactNode;/);
    assert.match(files['Space.tsx'], /separated\(children, separator\)/);
    assert.match(files['Space.tsx'], /import \{ Children, Fragment, forwardRef \} from 'react';/);
});
