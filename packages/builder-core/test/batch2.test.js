// Segmented, Collapse and Steps (antd): each pair of container and item, the exclusive selection, the flow popup of a collapse panel, and a step's status.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { generateComponent } from '../src/behavior-engine/codegen.js';
import { validateTemplateSchema } from '../src/behavior-engine/validate-schema.js';
import { templateDependencies } from '../src/behavior-engine/design-system.js';
import { popupAttrsOf } from '../src/behavior-engine/display.js';
import { openPopups, closeOutsidePopups } from '../src/prototype/popup.js';
import { modelFor, instanceFor } from './helpers/box-template.js';

const get = id => TEMPLATES.get(id);
const layers = (template, props) => instanceFor(modelFor(template), props).slice(1).map(n => n.behavior?.slot ?? n.behavior?.group ?? n.propBind?.slot ?? n.name);
const exportOf = (template, name) => {
    const model = modelFor(template);
    const out = generateComponent(template, model.binding, model.variables, name, model.frame, id => model.created.filter(n => n.parentId === id));
    assert.deepEqual(out.problems, []);
    return { jsx: out.files[`${name}.tsx`] , css: out.files[`${name}.css`] };
};

test('every schema is valid and each container depends on its item', () => {
    const all = [...TEMPLATES.values()];
    for (const id of ['antd-segment', 'antd-segmented', 'antd-collapse-panel', 'antd-collapse', 'antd-step', 'antd-steps']) assert.deepEqual(validateTemplateSchema(get(id)), [], id);
    assert.deepEqual(templateDependencies(get('antd-segmented'), all), ['antd-segment']);
    assert.deepEqual(templateDependencies(get('antd-collapse'), all), ['antd-collapse-panel']);
    assert.deepEqual(templateDependencies(get('antd-steps'), all), ['antd-step']);
});

test('the Segmented starts with three Segments, keeps one selected, and a Segment selects exclusively in its box', () => {
    const [items] = get('antd-segmented').slots;
    assert.equal(items.start, 3);
    assert.equal(items.selected, 'selected');
    assert.deepEqual(items.accepts, ['antd-segment']);
    assert.deepEqual(get('antd-segment').toggle, { prop: 'selected', once: true, exclusive: true, glideFill: true });
});

test('the Collapse Panel opens its content in place: a header press (the arrow alone with Collapsible icon), a flow popup, no ref, no key listener, and the content hidden unless open', () => {
    const item = get('antd-collapse-panel');
    assert.deepEqual(item.press.map(p => [p.slot, p.toggleState, p.disabledBy]), [['header', 'open', 'iconOnly'], ['arrowStartBox', 'open', 'notIconOnly'], ['arrowEndBox', 'open', 'notIconOnly']]);
    assert.deepEqual(popupAttrsOf(item, 'contentBox'), { 'data-popup': 'data-open', 'data-popup-flow': '' });
    const { jsx, css } = exportOf(item, 'CollapsePanel');
    assert.match(jsx, /const \[open, setOpen\] = useState\(defaultOpen\);/);
    assert.doesNotMatch(jsx, /rootRef|nextOption|addEventListener/);
    assert.match(css, /\.antd-collapse-panel:not\(\[data-open\]\) \.antd-collapse-panel-contentBox \{ display: none; opacity: 0;/);
    assert.doesNotMatch(css, /contentBox \{ position: absolute/);
});

test('a flow popup is not a popup in Play: an outside click and the keys leave it alone', () => {
    const attrs = { 'data-press-root': '', 'data-open': '' };
    const node = (a, parent) => {
        const n = { a: { ...a }, parent, kids: [], hasAttribute: k => k in n.a, getAttribute: k => n.a[k] ?? null, removeAttribute: k => { delete n.a[k]; }, closest: sel => { for (let c = n; c; c = c.parent) if (sel.slice(1, -1) in c.a) return c; return null; }, contains: t => { for (let c = t; c; c = c.parent) if (c === n) return true; return false; }, querySelectorAll: sel => { const out = []; const walk = x => x.kids.forEach(k => { if (sel.slice(1, -1) in k.a) out.push(k); walk(k); }); walk(n); return out; } };
        parent?.kids.push(n);
        return n;
    };
    const root = node(attrs, null);
    const box = node({ 'data-popup': 'data-open', 'data-popup-flow': '' }, root);
    assert.deepEqual(openPopups(root), []);
    closeOutsidePopups(root, node({}, null));
    assert.ok(root.hasAttribute('data-open'), 'the item stays open');
    assert.ok(box);
});

test('the Collapse Panel draws its arrow at the start or the end, or none, and an extra at the end; Bordered and Ghost are the Collapse\'s', () => {
    const item = get('antd-collapse-panel');
    const start = layers(item, { showArrow: true, expandIconPosition: 'start' });
    assert.ok(start.includes('arrowStart') && !start.includes('arrowEnd'));
    const end = layers(item, { showArrow: true, expandIconPosition: 'end', extra: 'More' });
    assert.ok(end.includes('arrowEnd') && !end.includes('arrowStart') && end.includes('extra'));
    assert.ok(!layers(item, { showArrow: false }).some(l => l.startsWith('arrow')));
    assert.deepEqual(get('antd-collapse').slots[0].propagate, { accordion: 'accordion', expandIconPosition: 'expandIconPosition', collapsible: 'collapsible', bordered: 'bordered', ghost: 'ghost' });
    assert.deepEqual(get('antd-collapse').slots[0].lastBy, { prop: 'last' });
    assert.deepEqual(item.persistentStates.ghost.tokens, { contentBg: 'transparent', contentBorderWidth: 'borderNone' });
});

test('a Step shows its number while it waits or is in process, a check once it finishes, a cross on an error; the status picks the colours and the tail', () => {
    const step = get('antd-step');
    for (const [status, mark] of [['wait', 'number'], ['process', 'number'], ['finish', 'check'], ['error', 'cross']]) {
        const shown = layers(step, { status });
        assert.ok(['number', 'check', 'cross'].every(m => shown.includes(m) === (m === mark)), status);
    }
    assert.ok(!layers(step, { dot: true, status: 'finish' }).some(l => ['number', 'check', 'cross'].includes(l)), 'a dot has no mark');
    assert.equal(step.persistentStates.isFinish.tokens['tail-bg'], 'tail-bg-finish');
    assert.equal(step.props.status.default, 'wait');
    assert.ok(!layers(step, { last: true }).includes('tail'));
});

// ---- the parts that were open after batches 1 and 2 ----

import { statusesByIndex, rowNumbersByIndex } from '../src/behavior-engine/box-status.js';
import { applyPress } from '../src/prototype/press.js';
import { playRootOf } from './helpers/play-root.js';

/** A minimal element for press.js: attributes, a parent and its children. */
function pel(attrs = {}, parent = null) {
    const node = {
        a: { ...attrs }, parentElement: parent, children: [],
        hasAttribute: n => n in node.a, getAttribute: n => (n in node.a ? node.a[n] : null),
        setAttribute: (n, v) => { node.a[n] = v; }, removeAttribute: n => { delete node.a[n]; },
        closest(sel) { for (let c = node; c; c = c.parentElement) if (sel.slice(1, -1) in c.a) return c; return null; },
        querySelectorAll: () => [], querySelector: () => null,
    };
    parent?.children.push(node);
    return node;
}

test('the Drawer width is a prop of 320, 400 or 480 that writes the root width of a side panel', () => {
    const drawer = get('antd-drawer');
    assert.deepEqual(drawer.props.width.options, ['sm', 'md', 'lg']);
    assert.deepEqual(drawer.props.width.node.values.md, { prop: 'placement', values: { left: 400, right: 400 } });
    assert.equal(drawer.props.width.default, 'md');
});

test('the Segmented block fills its parent and each Segment fills its share; vertical stacks them; shape and disabled pass down', () => {
    const seg = get('antd-segmented'), item = get('antd-segment');
    assert.deepEqual(seg.props.block.node, { key: 'root', field: 'widthSizing', values: { true: 'fill', false: 'hug' } });
    assert.deepEqual(seg.props.vertical.node, { key: 'itemsBox', field: 'layout', values: { true: 'vertical', false: 'horizontal' } });
    assert.deepEqual(seg.slots[0].propagate, { block: 'fill', vertical: 'stacked', shape: 'shape', disabled: 'disabled' });
    assert.deepEqual(item.props.fills.node, { key: 'root', field: 'widthSizing', values: { true: 'fill', false: 'hug' } });
    assert.equal(seg.anatomy.find(s => s.id === 'itemsBox').fill, true);
    assert.equal(item.persistentStates.round.tokens.radius, 'radiusRound');
});

test('the Collapse arrow turns a quarter while the panel is open, over the Motion tokens, and keeps its turn under reduced motion', () => {
    const { css } = exportOf(get('antd-collapse-panel'), 'CollapsePanel');
    assert.match(css, /\.antd-collapse-panel\[data-open\] \.antd-collapse-panel-arrowStart, \.antd-collapse-panel\[data-open\] \.antd-collapse-panel-arrowEnd \{ transform: rotate\(90deg\); \}/);
    assert.match(css, /transition: transform var\(--motion-duration-slow\) var\(--motion-easing-in-out\)/);
    assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{[^}]*transition: none;/);
});

test('a Collapse Panel starts open when Default open is on, and says it is exclusive in an accordion Collapse', () => {
    const item = get('antd-collapse-panel');
    const open = playRootOf(item, { defaultOpen: true, accordion: true }).root.attrs;
    assert.equal(open['data-open'], true);
    assert.equal(open['data-press-exclusive'], 'data-open');
    const closed = playRootOf(item, {}).root.attrs;
    assert.ok(!('data-open' in closed) && !('data-press-exclusive' in closed));
});

test('opening an exclusive item closes its exclusive siblings in Play; a plain sibling is left alone', () => {
    const list = pel();
    const make = (extra = {}) => { const root = pel({ 'data-press-root': '', 'data-open': '', ...extra }, list); return { root, header: pel({ 'data-press': 'toggle', 'data-press-attr': 'data-open' }, root) }; };
    const a = make({ 'data-press-exclusive': 'data-open' }), b = make({ 'data-press-exclusive': 'data-open' }), c = make();
    a.root.removeAttribute('data-open');
    assert.equal(applyPress(a.header), true);
    assert.ok(a.root.hasAttribute('data-open'), 'the clicked item opens');
    assert.ok(!b.root.hasAttribute('data-open'), 'the exclusive sibling closes');
    assert.ok(c.root.hasAttribute('data-open'), 'a sibling that is not exclusive stays');
});

test('statuses follow the current index by place as antd names them, the current one takes the Steps\' status, an error step keeps it, and a negative index leaves the steps alone', () => {
    assert.deepEqual(statusesByIndex(1, ['wait', 'wait', 'wait']), ['finish', 'process', 'wait']);
    assert.deepEqual(statusesByIndex(1, ['wait', 'wait', 'wait'], 'error'), ['finish', 'error', 'wait']);
    assert.deepEqual(statusesByIndex(2, ['finish', 'error', 'wait']), ['finish', 'error', 'process']);
    assert.deepEqual(statusesByIndex(-1, ['error', 'process']), ['error', 'process']);
    assert.deepEqual(statusesByIndex(NaN, ['process']), ['process']);
    assert.deepEqual(rowNumbersByIndex(true, ['', '', ''], 3), ['3', '4', '5']);
});

test('the Steps have a direction that lays out their box and passes vertical to the steps, a current index and a status that set their status, numbers from Initial and the last step marked', () => {
    const steps = get('antd-steps');
    assert.deepEqual(steps.props.direction.node, { key: 'itemsBox', field: 'layout' });
    assert.deepEqual(steps.slots[0].propagate, { direction: { prop: 'vertical', is: 'vertical' }, progressDot: 'dot' });
    assert.deepEqual(steps.slots[0].statusBy, { current: 'current', prop: 'status', status: 'status' });
    assert.deepEqual(steps.slots[0].numberBy, { prop: 'number', when: 'numbered', start: 'initial' });
    assert.deepEqual(steps.slots[0].lastBy, { prop: 'last' });
    assert.equal(steps.props.current.default, 0);
});

test('a Step puts its tail after the title, or under the icon while vertical, none on the last step; the last step hugs, the others share the row', () => {
    const step = get('antd-step');
    const flat = layers(step, { vertical: false });
    assert.ok(flat.includes('tail') && !flat.includes('tailV'));
    const tall = layers(step, { vertical: true });
    assert.ok(tall.includes('tailV') && !tall.includes('tail'));
    assert.ok(!layers(step, { last: true, vertical: true }).includes('tailV'));
    assert.equal(step.anatomy.find(s => s.id === 'tailV').parent, 'rail');
    assert.deepEqual(step.props.hugs.node, { key: 'root', field: 'widthSizing', values: { true: 'hug', false: 'fill' } });
    assert.ok(layers(step, { subTitle: 'Left 00:00:08' }).includes('subTitle'));
});
