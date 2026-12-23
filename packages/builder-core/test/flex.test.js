// Flex (antd Flex): a flex box of anything. Vertical, Wrap, Justify, Align and the preset Gap write the items frame.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { validateTemplateSchema } from '../src/behavior-engine/validate-schema.js';
import { generateComponent, componentNameOf } from '../src/behavior-engine/codegen.js';
import { fieldStyleOf } from '../src/behavior-engine/display.js';
import { flexOf } from '../src/behavior-engine/layout.js';
import { modelFor, instanceFor } from './helpers/box-template.js';

const flex = TEMPLATES.get('antd-flex');
const model = modelFor(flex);
const items = props => instanceFor(model, props).find(n => n.name === 'items');
const files = () => generateComponent(flex, model.binding, model.variables, componentNameOf(flex), model.frame, () => []).files;

test('Flex is registered and valid, with the antd props and no Size', () => {
    assert.ok(flex);
    assert.deepEqual(validateTemplateSchema(flex, { templateIds: new Set(TEMPLATES.keys()) }), []);
    assert.deepEqual(Object.keys(flex.props).sort(), ['align', 'gap', 'justify', 'orientation', 'wrap', 'wrapReverse']);
    assert.equal(flex.props.gap.defaultMode, 'none', 'antd Flex has no gap by default');
});

test('Orientation, Align and Wrap write the items frame; Align stretches by default', () => {
    assert.equal(items({}).counterAlign, 'stretch');
    assert.equal(items({ orientation: 'vertical' }).layout, 'vertical');
    assert.equal(items({ align: 'end' }).counterAlign, 'end');
    assert.equal(items({ wrap: true }).layoutWrap, true);
});

test('Justify packs the items or spreads them', () => {
    const pick = n => [n.primaryAlign, !!n.gapAuto, n.gapAuto ? n.gapMode : null];
    assert.deepEqual(pick(items({})), ['start', false, null]);
    assert.deepEqual(pick(items({ justify: 'end' })), ['end', false, null]);
    assert.deepEqual(pick(items({ justify: 'space-between' })), ['start', true, 'between']);
    assert.deepEqual(pick(items({ justify: 'space-around' })), ['start', true, 'around']);
    assert.deepEqual(pick(items({ justify: 'space-evenly' })), ['start', true, 'evenly']);
    assert.equal(flexOf(items({ justify: 'space-evenly' }), 3).justifyContent, 'space-evenly');
    assert.equal(flexOf({ ...items({ justify: 'space-between' }), gap: 8 }, 3).columnGap, '8px', 'as CSS, the gap stays the least space');
});

test('Play and the export say Justify on the root', () => {
    assert.equal(fieldStyleOf(flex, { justify: 'space-around' }).attrs['data-justify'], 'space-around');
    const out = files();
    assert.match(out['Flex.css'], /\.antd-flex\[data-justify="space-between"\] > \.antd-flex-items \{\s*justify-content: space-between;/);
    assert.match(out['Flex.css'], /\.antd-flex\[data-justify="end"\] > \.antd-flex-items \{\s*justify-content: flex-end;/);
    assert.match(out['Flex.tsx'], /data-justify=\{justify\}/);
});

test('Flex wraps in reverse, and its export takes a component and a flex of its own', () => {
    const model = modelFor(flex);
    const { 'Flex.css': css, 'Flex.tsx': tsx } = generateComponent(flex, model.binding, model.variables, componentNameOf(flex), model.frame, () => []).files;
    assert.match(css, /\.antd-flex\[data-wrap-reverse\] > \.antd-flex-items \{\n  flex-wrap: wrap-reverse;/);
    assert.equal(flexOf({ layout: 'horizontal', layoutWrap: true, wrapReverse: true }, 2).flexWrap, 'wrap-reverse');
    assert.match(tsx, /component\?: ElementType;/);
    assert.match(tsx, /flex\?: CSSProperties\['flex'\];/);
    assert.match(tsx, /const Tag = \(component \?\? 'div'\) as 'div';/);
    assert.match(tsx, /flex, \.\.\.style \}/);
});

test('a Flex inside a Flex keeps its own layout: the rules reach the root\'s own box only', () => {
    const { 'Flex.css': css } = files();
    assert.match(css, /\.antd-flex\[data-orientation="vertical"\] > \.antd-flex-items \{/);
    assert.doesNotMatch(css, /\.antd-flex(\[[^\]]+\])+ \.antd-flex-items/);
});
