// Statistic (antd Statistic): a title over the value, a text or icon prefix and suffix, the value formatted as antd formats a number (precision, group and decimal
// separators), Status colouring the value, Loading in place of the value. The export is compiled and run for its formatting.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { transformSync } from 'esbuild';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { validateTemplateSchema } from '../src/behavior-engine/validate-schema.js';
import { generateComponent, componentNameOf } from '../src/behavior-engine/codegen.js';
import { numberLabel } from '../src/behavior-engine/display.js';
import { modelFor, instanceFor } from './helpers/box-template.js';

const statistic = TEMPLATES.get('antd-statistic');
const model = modelFor(statistic);

/** The layers of an instance under these props, root excluded, by their anatomy id (a slot's behavior key). */
const slotsOf = props => instanceFor(model, props).slice(1).map(n => n.behavior?.slot ?? n.name);

test('Statistic is registered and valid; Size and Status are variables, the rest literals', () => {
    assert.deepEqual(validateTemplateSchema(statistic, { templateIds: new Set(TEMPLATES.keys()) }), []);
    assert.deepEqual(Object.entries(statistic.props).filter(([, d]) => d.source === 'variable').map(([p]) => p), ['size', 'status']);
    assert.deepEqual(statistic.props.status.modes, ['default', 'success', 'error']);
    assert.ok(!statistic.element.disabledState, 'a status-like element has no disabled state');
});

test('a number is grouped by threes and its decimals follow the precision; a value that is not a number is shown as it is', () => {
    assert.equal(numberLabel('112893', null, ',', '.'), '112,893');
    assert.equal(numberLabel('112893.456', 2, ',', '.'), '112,893.46');
    assert.equal(numberLabel('93.1', 3, '.', ','), '93,100');
    assert.equal(numberLabel('-1234567', 0, ' ', '.'), '-1 234 567');
    assert.equal(numberLabel('12.5%', 2, ',', '.'), '12.5%');
});

test('the canvas value is the formatted number', () => {
    const value = instanceFor(model, { value: '1128.9', precision: 2 }).find(n => (n.behavior?.slot ?? n.name) === 'value');
    assert.equal(value.text, '1,128.90');
});

test('the title shows while it is not empty; a prefix or suffix is a text or an icon by its kind; Loading puts a block in place of the value', () => {
    assert.ok(!slotsOf({ title: '' }).includes('title'));
    assert.ok(slotsOf({ hasPrefix: true, prefixText: '$' }).includes('prefixText'));
    const icon = slotsOf({ hasPrefix: true, prefixKind: 'icon', hasSuffix: true, suffixText: '%' });
    assert.ok(icon.includes('prefixIcon') && !icon.includes('prefixText') && icon.includes('suffixText'));
    assert.ok(slotsOf({ loading: true }).includes('loadingBox'));
    assert.ok(!slotsOf({}).includes('loadingBox'));
});

test('the exported value is formatted as on the canvas, and hidden while it loads', () => {
    const files = generateComponent(statistic, model.binding, model.variables, componentNameOf(statistic), model.frame, id => model.created.filter(n => n.parentId === id)).files;
    const code = transformSync(files['Statistic.tsx'], { loader: 'tsx', format: 'cjs', jsx: 'transform' }).code;
    const module = { exports: {} };
    const React = { createElement: (tag, attrs, ...children) => ({ tag, attrs: attrs ?? {}, children: children.flat(Infinity) }), Fragment: 'fragment', forwardRef: f => p => f(p, null), useState: v => [typeof v === 'function' ? v() : v, () => {}], useEffect: () => {} };
    new Function('module', 'exports', 'require', 'React', code)(module, module.exports, id => (id === 'react' ? React : {}), React);
    const find = (el, cls) => (el?.attrs?.className === cls ? el : (el?.children ?? []).map(c => find(c, cls)).find(Boolean));
    const textOf = el => (el && typeof el === 'object' ? el.children.map(textOf).join('') : String(el ?? ''));
    const value = props => textOf(find(module.exports.Statistic(props), 'antd-statistic-value'));
    assert.equal(value({ value: '112893' }), '112,893');
    assert.equal(value({ value: '112893.456', precision: 2, groupSeparator: '.', decimalSeparator: ',' }), '112.893,46');
    assert.match(files['Statistic.css'], /\[data-loading\][^{]*\.antd-statistic-valueBox|antd-statistic-loadingBox/);
    // A timer starts at its value in seconds, in its format; a formatter draws a plain value its own way.
    assert.equal(value({ value: '3723', timer: 'countdown' }), '01:02:03');
    assert.equal(value({ value: '90061', timer: 'countup', format: 'D [days] HH:mm:ss' }), '1 days 01:01:01');
    assert.equal(value({ value: '42', formatter: v => `<${v}>` }), '<42>');
    assert.match(files['Statistic.tsx'], /onFinish\?: \(\) => void;/);
    assert.match(files['Statistic.tsx'], /if \(timer === "countdown" && left === 0\) \{ clearInterval\(id\); onFinish\?\.\(\); \}/);
});

test('a Timer (antd Statistic.Timer, and the Countdown it replaces) writes the value as a duration in its format; Play ticks it down to zero or up', async () => {
    const { durationLabel } = await import('../src/behavior-engine/display.js');
    const { tickTimers } = await import('../src/prototype/timer.js');
    assert.equal(durationLabel(3723000, 'HH:mm:ss'), '01:02:03');
    assert.equal(durationLabel(90061001, 'D [days] H:mm:ss:SSS'), '1 days 1:01:01:001', 'days, milliseconds and kept text');
    assert.equal(durationLabel(-40, 'mm:ss'), '00:00', 'less than nothing is nothing');
    assert.equal(durationLabel(3723000, 'm [min]'), '62 min', 'a unit the format leaves out passes its time to the next');
    assert.deepEqual(statistic.props.timer.options, ['none', 'countdown', 'countup']);
    assert.equal(statistic.props.format.default, 'HH:mm:ss');
    const text = props => instanceFor(model, props).find(n => (n.behavior?.slot ?? n.name) === 'value').text;
    assert.equal(text({ value: '3723', timer: 'countdown' }), '01:02:03', 'the canvas draws the start');
    assert.equal(text({ value: '3723' }), '3,723', 'no timer: the number');
    const el = { a: { 'data-timer': 'countdown', 'data-timer-ms': '2000', 'data-timer-format': 'ss' }, textContent: '',
        hasAttribute: n => n in el.a, getAttribute: n => el.a[n] ?? null, setAttribute: (n, v) => { el.a[n] = v; } };
    const root = { querySelectorAll: () => [el] };
    tickTimers(root, 1000);
    assert.equal(el.textContent, '02');
    tickTimers(root, 2500);
    assert.equal(el.textContent, '00', 'a countdown counts down');
    tickTimers(root, 9000);
    assert.equal(el.textContent, '00', 'and stops at zero');
    el.a = { 'data-timer': 'countup', 'data-timer-ms': '0', 'data-timer-format': 'ss' };
    tickTimers(root, 100); tickTimers(root, 5100);
    assert.equal(el.textContent, '05');
});

test('in Play a timer text says where it starts, its way and its format', async () => {
    const { playRootOf } = await import('./helpers/play-root.js');
    const play = JSON.stringify(playRootOf(statistic, { value: '60', timer: 'countdown', format: 'mm:ss' }).root);
    assert.ok(play.includes('"data-timer":"countdown"') && play.includes('"data-timer-ms":"60000"') && play.includes('"data-timer-format":"mm:ss"'));
    assert.ok(!JSON.stringify(playRootOf(statistic, {}).root).includes('data-timer'));
});
