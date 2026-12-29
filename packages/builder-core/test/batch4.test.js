// Progress, Timeline and Tree (Modula batch 4, P2): the schemas, their item dependencies, and the ratio fill of a rail with no thumb.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { generateComponent } from '../src/behavior-engine/codegen.js';
import { validateTemplateSchema } from '../src/behavior-engine/validate-schema.js';
import { templateDependencies } from '../src/behavior-engine/design-system.js';
import { modelFor } from './helpers/box-template.js';

const get = id => TEMPLATES.get(id);

test('every schema is valid and each container depends on its item', () => {
    const all = [...TEMPLATES.values()];
    for (const id of ['antd-progress', 'antd-timeline-item', 'antd-timeline', 'antd-tree-node', 'antd-tree']) assert.deepEqual(validateTemplateSchema(get(id)), [], id);
    assert.deepEqual(templateDependencies(get('antd-timeline'), all), ['antd-timeline-item']);
    assert.deepEqual(templateDependencies(get('antd-tree'), all), ['antd-tree-node']);
});

test('the Progress fill is a share of the whole rail: the rail is railBox, beside the info, and the scale is 0 to 100', () => {
    const model = modelFor(get('antd-progress'));
    const out = generateComponent(get('antd-progress'), model.binding, model.variables, 'Progress', model.frame, id => model.created.filter(n => n.parentId === id));
    assert.deepEqual(out.problems, []);
    assert.match(out.files['Progress.css'], /\.antd-progress-fill \{ width: calc\(\(100% - 0px\) \* var\(--antd-progress-ratio-fill\)\); \}/);
    assert.match(out.files['Progress.tsx'], /'--antd-progress-ratio-fill': String\(ratioShare\(hasSuccess \? Number\(successPercent \?\? 0\) : 0, percent, 0, 100\)\)/);
    assert.match(out.files['Progress.tsx'], /'--antd-progress-ratio-successFill': String\(ratioShare\(0, Number\(successPercent \?\? 0\), 0, 100\)\)/);
    assert.deepEqual([get('antd-progress').ratio.min, get('antd-progress').ratio.max, get('antd-progress').ratio.rail], [0, 100, 'railBox']);
});

test('Progress follows antd: type line | circle, percent, showInfo, format and status normal | success | exception', async () => {
    const { partWrites, percentLabel } = await import('../src/behavior-engine/display.js');
    const { resolveProps } = await import('../src/behavior-engine/instance-props.js');
    const p = get('antd-progress');
    assert.deepEqual([p.props.type.options, p.props.status.options, p.props.percent.default, p.props.showInfo.default, p.props.format.default], [['line', 'circle', 'dashboard'], ['normal', 'success', 'exception', 'active'], 40, true, '{percent}%']);
    assert.equal(p.props.min, undefined);
    assert.equal(p.props.value, undefined);
    // antd's validProgress: held between 0 and 100.
    assert.deepEqual([percentLabel('{percent}%', 40), percentLabel('{percent}%', 140), percentLabel('{percent}%', -3), percentLabel('{percent} Days', 'x'), percentLabel('Done', 70)], ['40%', '100%', '0%', '0 Days', 'Done']);
    const writes = props => partWrites(p, resolveProps(p, props));
    const text = props => writes(props).filter(w => w.field === 'text').map(w => [w.key, w.value]);
    assert.deepEqual(text({ percent: 30 }), [['lineText', '30%'], ['circleText', '30%']]);
    const visible = props => writes(props).filter(w => w.field === 'visible' && w.value).map(w => w.key);
    assert.deepEqual(visible({}), ['railBox', 'lineText']);
    assert.deepEqual(visible({ type: 'circle' }), ['trackRing', 'fillRing', 'circleBox', 'circleCell', 'circleText']);
    assert.deepEqual(visible({ status: 'success' }), ['railBox', 'lineSuccess']);
    assert.deepEqual(visible({ status: 'exception', type: 'circle' }).filter(k => /Success|Exception|Text/.test(k)), ['circleException']);
    assert.deepEqual(visible({ showInfo: false }), ['railBox']);
    // The ring sweeps to the percent; the track is whole.
    assert.deepEqual(writes({ type: 'circle', percent: 75 }).filter(w => w.field === 'arcSweep' && w.key === 'fillRing'), [{ key: 'fillRing', field: 'arcSweep', value: 75 }]);
    // A dashboard is open 75 degrees at the bottom: its ring runs 285 degrees from its left end, and the percent is a share of that.
    const dashAt = writes({ type: 'dashboard', percent: 50 }).filter(w => w.key === 'trackDash' && w.field !== 'visible').map(w => [w.field, w.value]);
    assert.deepEqual(dashAt, [['arcStart', 127.5], ['arcSweep', 79.17], ['arcCap', 'round']]);
    // gapDegree and gapPosition move the opening (antd): a 90 degree gap on the left starts at 225 and spans 75 percent of the circle.
    assert.deepEqual(writes({ type: 'dashboard', gapDegree: 90, gapPosition: 'left' }).filter(w => w.key === 'trackDash' && !['arcCap', 'visible'].includes(w.field)).map(w => w.value), [225, 75]);
    assert.deepEqual(writes({ type: 'dashboard', percent: 100 }).filter(w => w.field === 'arcSweep' && w.key === 'fillDash'), [{ key: 'fillDash', field: 'arcSweep', value: 79.17 }]);
    assert.ok(['circleBox', 'trackDash', 'fillDash', 'circleText'].every(k => visible({ type: 'dashboard' }).includes(k)));
    // success.percent: the first part in the success colour, on the line and round the rings.
    assert.ok(visible({ successPercent: 20 }).includes('successFill'));
    assert.ok(!visible({}).includes('successFill'));
    assert.ok(visible({ type: 'circle', successPercent: 20 }).includes('successRing'));
    // A circle hugs its ring; a line keeps its width.
    assert.deepEqual(p.props.type.nodes, [{ key: 'root', field: 'widthSizing', values: { line: 'fixed', circle: 'hug', dashboard: 'hug' } }]);
});

test('the Progress export draws the info from format and the ring from percent; status colours the fill', () => {
    const model = modelFor(get('antd-progress'));
    const out = generateComponent(get('antd-progress'), model.binding, model.variables, 'Progress', model.frame, id => model.created.filter(n => n.parentId === id));
    const tsx = out.files['Progress.tsx'], css = out.files['Progress.css'];
    assert.match(tsx, /<span className="antd-progress-lineText">\{percentLabel\(format, percent\)\}<\/span>/);
    assert.match(tsx, /function percentLabel\(format: unknown, percent: unknown\)/);
    assert.match(tsx, /\{type === "circle" && \(<svg className="antd-progress-fillRing"[^\n]*ringSectorPath\(120, -90, strokeWidth \? 100 - 2 \* strokeWidth : 88, percent, 100, strokeLinecap\)/);
    assert.match(tsx, /ringSectorPath\(120, gapArc\(gapDegree, gapPosition\)\.start, strokeWidth \? 100 - 2 \* strokeWidth : 88, percent, gapArc\(gapDegree, gapPosition\)\.span, strokeLinecap\)/);
    // Status active: a light grows along the bar and fades (antd's progress-active), while the bar is drawn.
    assert.match(tsx, /\(\(type === "line"\) && \(status === "active"\)\) && <div className="antd-progress-shine" style=/);
    assert.match(css, /\.antd-progress-shine \{\n  animation: midas-loop-antd-progress-shine 2\.4s cubic-bezier\(0\.23, 1, 0\.32, 1\) 0ms infinite;\n\}/);
    // strokeLinecap butt or square: the bar's ends are straight.
    assert.match(css, /\[data-square-ends\] \{\n  --antd-progress-bar-radius: 0px;\n\}/);
    assert.match(css, /\[data-is-success\] \{\n  --antd-progress-fill: #/);
    assert.match(css, /\.antd-progress:not\(\[data-success-shown\]\) \.antd-progress-lineSuccess/);
    assert.match(css, /\.antd-progress\[data-type="circle"\] \{\n  flex: none;/);
});

test('the Tree starts with four nodes, the first selected; a Tree Node selects exclusively', () => {
    const [items] = get('antd-tree').slots;
    assert.equal(items.start, 4);
    assert.equal(items.selected, 'selected');
    assert.deepEqual(get('antd-tree-node').toggle, { prop: 'selected', once: true, exclusive: true });
});

test('Input OTP: a row of Code Cells that spell the value, masked on demand, the cells following Size, Variant and Status', async () => {
    const { TEMPLATES } = await import('../src/behavior-engine/registry.js');
    const { validateTemplateSchema } = await import('../src/behavior-engine/validate-schema.js');
    const { charsByIndex } = await import('../src/behavior-engine/box-status.js');
    assert.deepEqual(charsByIndex('123', false, 6), ['1', '2', '3', '', '', '']);
    assert.deepEqual(charsByIndex('12', true, 3), ['\u2022', '\u2022', '']);
    assert.deepEqual(charsByIndex(undefined, false, 2), ['', '']);
    for (const id of ['antd-code-cell', 'antd-input-otp']) assert.deepEqual(validateTemplateSchema(TEMPLATES.get(id), { templateIds: new Set(TEMPLATES.keys()) }), [], id);
    assert.equal(TEMPLATES.get('antd-otp-input'), undefined);
    assert.equal(TEMPLATES.get('antd-pin-input'), undefined);
    const otp = TEMPLATES.get('antd-input-otp');
    assert.deepEqual([otp.props.length.default, otp.props.mask.default, otp.props.separator.default], [6, false, '']);
    assert.deepEqual(otp.slots[0].charBy, { prop: 'char', value: 'value', mask: 'mask' });
    assert.deepEqual(otp.slots[0].seed[0].follow, { size: 'size', variant: 'variant', status: 'status' });
    assert.equal(otp.slots[0].propagate.disabled, 'disabled');
    const cell = TEMPLATES.get('antd-code-cell');
    assert.deepEqual(cell.props.status.modes, ['default', 'error', 'warning']);
    assert.deepEqual(cell.props.variant.modes, ['outlined', 'filled', 'borderless', 'underlined']);
    assert.equal(cell.props.filled.derived.when.prop, 'char');
});
test('a stat card is a Card whose body holds a Statistic: the body takes any content', async () => {
    const { TEMPLATES } = await import('../src/behavior-engine/registry.js');
    const card = TEMPLATES.get('antd-card');
    const body = card.slots.find(s => s.id === 'body');
    assert.deepEqual([body.holds, body.accepts], ['content', undefined]);
    assert.ok(TEMPLATES.get('antd-statistic'));
    assert.equal(TEMPLATES.get('antd-stat-card'), undefined);
});

test('Timeline: Mode passes to its items, every second item of an alternate Timeline turns, the last draws no tail, Pending adds a turning item', async () => {
    const { TEMPLATES } = await import('../src/behavior-engine/registry.js');
    const { validateTemplateSchema } = await import('../src/behavior-engine/validate-schema.js');
    const { lastByIndex, stripedByIndex } = await import('../src/behavior-engine/box-status.js');
    const { resolveProps } = await import('../src/behavior-engine/instance-props.js');
    const timeline = TEMPLATES.get('antd-timeline'), item = TEMPLATES.get('antd-timeline-item');
    for (const t of [timeline, item]) assert.deepEqual(validateTemplateSchema(t, { templateIds: new Set(TEMPLATES.keys()) }), []);
    const items = timeline.slots[0];
    assert.deepEqual([items.accepts, items.start, items.propagate, items.stripeBy, items.lastBy], [['antd-timeline-item'], 3, { mode: 'mode' }, { prop: 'alternated', when: 'alternates' }, { prop: 'last', unless: 'pending' }]);
    assert.deepEqual([lastByIndex(3), lastByIndex(3, true), stripedByIndex(true, 3)], [[false, false, true], [false, false, false], [false, true, false]]);
    assert.deepEqual(timeline.slots[1].seed[0].props, { pending: true, last: true });
    const at = props => resolveProps(item, props);
    assert.deepEqual([at({}).reversed, at({ mode: 'right' }).reversed, at({ mode: 'alternate', alternated: true }).reversed, at({ mode: 'alternate' }).reversed], [false, true, true, false]);
    assert.deepEqual([at({}).centred, at({ label: '2015-09-01' }).centred, at({ mode: 'alternate' }).centred], [false, true, true]);
    assert.deepEqual([at({}).ringDot, at({ customDot: true }).ringDot, at({ pending: true }).ringDot], [true, false, false]);
    assert.deepEqual(item.props.color.modes, ['blue', 'green', 'red', 'gray']);
});

test('Filter Bar: a title over a description, then the controls row of presets, an optional date range, compare, refresh and the actions', async () => {
    const { TEMPLATES } = await import('../src/behavior-engine/registry.js');
    const { validateTemplateSchema } = await import('../src/behavior-engine/validate-schema.js');
    const bar = TEMPLATES.get('antd-filter-bar');
    assert.deepEqual(validateTemplateSchema(bar, { templateIds: new Set(TEMPLATES.keys()) }), []);
    assert.equal(bar.props.size.defaultMode, 'sm');
    assert.deepEqual(bar.slots.map(s => [s.id, s.accepts[0], s.shownWhen?.prop]), [['presets', 'antd-segmented', undefined], ['dateRange', 'antd-date-picker', 'withDateRange'], ['compare', 'checkbox', 'withCompare'], ['refresh', 'icon-button', 'withRefresh'], ['actions', 'button', undefined]]);
    for (const flag of ['withDateRange', 'withCompare', 'withRefresh', 'alignStart']) assert.equal(bar.props[flag].default, false, flag);
    assert.deepEqual(bar.props.alignStart.node, { key: 'titleBox', field: 'widthSizing', values: { true: 'hug', false: 'fill' } });
    assert.equal(bar.slots.find(s => s.id === 'compare').seed[0].props.label, 'Compare');
});

test('Leaderboard: a column of entries numbered by place, the top places highlighted; an entry carries the highlighted marker', async () => {
    const { TEMPLATES } = await import('../src/behavior-engine/registry.js');
    const { validateTemplateSchema } = await import('../src/behavior-engine/validate-schema.js');
    const board = TEMPLATES.get('antd-leaderboard'), entry = TEMPLATES.get('antd-leaderboard-entry');
    for (const t of [board, entry]) assert.deepEqual(validateTemplateSchema(t, { templateIds: new Set(TEMPLATES.keys()) }), []);
    const items = board.slots[0];
    assert.deepEqual([items.accepts, items.start, items.propagate, items.highlightBy, items.numberBy], [['antd-leaderboard-entry'], 5, { showRank: 'showRank' }, { prop: 'highlighted', count: 'highlightTop' }, { prop: 'rank', when: 'showRank' }]);
    assert.equal(board.props.highlightTop.default, 3);
    assert.deepEqual(entry.slots.map(s => [s.id, s.accepts[0]]), [['avatar', 'antd-avatar']]);
    assert.deepEqual(entry.persistentStates.highlighted.tokens, { bg: 'bg-highlight' });
    assert.deepEqual(entry.anatomy.find(a => a.id === 'rank').shownWhen, { prop: 'showRank', is: true });
});

test('Goal Card: a head with an optional status Tag, the figures, a seeded Progress and a foot; the Progress and the Tag follow its Size', async () => {
    const { TEMPLATES } = await import('../src/behavior-engine/registry.js');
    const { validateTemplateSchema } = await import('../src/behavior-engine/validate-schema.js');
    const card = TEMPLATES.get('antd-goal-card');
    assert.deepEqual(validateTemplateSchema(card, { templateIds: new Set(TEMPLATES.keys()) }), []);
    assert.deepEqual(card.slots.map(s => [s.id, s.accepts[0], s.seed[0].follow]), [['status', 'antd-tag', { size: 'size' }], ['progress', 'antd-progress', { size: 'size' }]]);
    assert.deepEqual(card.slots[0].shownWhen, { prop: 'withStatus', is: true });
    assert.equal(card.props.withStatus.default, false);
});

test('Tree Checkable: the Tree propagates it to its nodes, which hold a label-less Checkbox slot while it holds', () => {
    const [items] = get('antd-tree').slots;
    assert.deepEqual(items.propagate, { blockNode: 'blockNode', directory: 'directory', checkable: 'checkable', showLine: 'showLine', showIcon: 'showIcon' });
    const check = get('antd-tree-node').slots.find(sl => sl.id === 'check');
    assert.deepEqual(check.accepts, ['checkbox']);
    // It sits in its own box before the label (antd's order), which holds while Checkable does.
    assert.equal(check.parent, 'checkBox');
    assert.deepEqual(get('antd-tree-node').anatomy.find(a => a.id === 'checkBox').shownWhen, { prop: 'checkable', is: true });
    assert.deepEqual(get('antd-tree-node').anatomy.map(a => a.id), ['guide', 'rail1', 'rail2', 'rail3', 'chevron', 'checkBox', 'titleBox', 'nodeIcon', 'dirIcon', 'label']);
    assert.deepEqual(check.seed[0].props, { hasLabel: false });
});

test('Progress steps: a line of blocks, the percent\'s share of them filled', async () => {
    const { segmentsOn } = await import('../src/behavior-engine/segments.js');
    assert.deepEqual([segmentsOn(5, 50), segmentsOn(5, 60), segmentsOn(10, 100), segmentsOn(3, -5), segmentsOn(null, 50)], [3, 3, 10, 0, 0]);
    const p = get('antd-progress');
    assert.deepEqual(p.segments, { count: 'steps', value: 'percent', box: 'stepsBox', on: 'fill', off: 'track', width: 'stepWidth', height: 'trackHeight' });
    const model = modelFor(p);
    const out = generateComponent(p, model.binding, model.variables, 'Progress', model.frame, id => model.created.filter(n => n.parentId === id));
    assert.match(out.files['Progress.tsx'], /data-on=\{i < segmentsOn\(steps, percent\) \|\| undefined\}/);
    assert.match(out.files['Progress.css'], /\.antd-progress-segment\[data-on\] \{\n  background-color: var\(--antd-progress-fill\);\n\}/);
});

test('a normal Progress at 100 is a success (antd): the success colour and its icon in place of the text', async () => {
    const { partWrites } = await import('../src/behavior-engine/display.js');
    const { resolveProps } = await import('../src/behavior-engine/instance-props.js');
    const p = get('antd-progress');
    const at = props => resolveProps(p, props);
    assert.deepEqual([at({ percent: 100 }).isSuccess, at({ percent: 99 }).isSuccess, at({ percent: 100, status: 'exception' }).isSuccess], [true, false, false]);
    const visible = props => partWrites(p, at(props)).filter(w => w.field === 'visible' && w.value).map(w => w.key);
    assert.deepEqual(visible({ percent: 100 }), ['railBox', 'lineSuccess']);
});

test("antd Tree's showLine and checkStrictly: a guide line before each nested node, and checkboxes that follow each other unless strict", () => {
    const tree = get('antd-tree'), node = get('antd-tree-node');
    const guide = node.anatomy.find(a => a.id === 'guide');
    assert.deepEqual([guide.shownWhen, guide.fillV], [{ prop: 'showLine', is: true }, true]);
    assert.equal(node.tokenRoles.guideWidth.l1, 'space-0');
    assert.equal(node.tokenRoles.guideWidth.l3, 'space-32');
    assert.deepEqual(node.persistentStates.showLine.tokens, { paddingY: 'paddingYLine', rowMin: 'rowHeight', indent: 'indentLine' });
    assert.deepEqual(tree.slots[0].conduct, { unless: 'checkStrictly' });
});
