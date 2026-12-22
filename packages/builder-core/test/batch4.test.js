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

test('the Progress fill is a share of the whole rail: no thumb room is taken off', () => {
    const model = modelFor(get('antd-progress'));
    const out = generateComponent(get('antd-progress'), model.binding, model.variables, 'Progress', model.frame, id => model.created.filter(n => n.parentId === id));
    assert.deepEqual(out.problems, []);
    assert.match(out.files['Progress.css'], /\.antd-progress-fill \{ width: calc\(\(100% - 0px\) \* var\(--antd-progress-ratio-fill\)\); \}/);
});

test('the Tree starts with four nodes, the first selected; a Tree Node selects exclusively', () => {
    const [items] = get('antd-tree').slots;
    assert.equal(items.start, 4);
    assert.equal(items.selected, 'selected');
    assert.deepEqual(get('antd-tree-node').toggle, { prop: 'selected', once: true, exclusive: true });
});

test('OTP Input and PIN Input: a row of Code Cells that spell the value, the PIN masked, the cells following Size, Appearance and Status', async () => {
    const { TEMPLATES } = await import('../src/behavior-engine/registry.js');
    const { validateTemplateSchema } = await import('../src/behavior-engine/validate-schema.js');
    const { charsByIndex } = await import('../src/behavior-engine/box-status.js');
    assert.deepEqual(charsByIndex('123', false, 6), ['1', '2', '3', '', '', '']);
    assert.deepEqual(charsByIndex('12', true, 3), ['\u2022', '\u2022', '']);
    assert.deepEqual(charsByIndex(undefined, false, 2), ['', '']);
    for (const id of ['antd-code-cell', 'antd-otp-input', 'antd-pin-input']) assert.deepEqual(validateTemplateSchema(TEMPLATES.get(id), { templateIds: new Set(TEMPLATES.keys()) }), [], id);
    const otp = TEMPLATES.get('antd-otp-input'), pin = TEMPLATES.get('antd-pin-input');
    assert.deepEqual([otp.props.length.default, pin.props.length.default], [6, 4]);
    assert.equal(otp.props.masked, undefined);
    assert.equal(pin.props.masked.default, true);
    assert.deepEqual(otp.slots[0].charBy, { prop: 'char', value: 'value' });
    assert.deepEqual(pin.slots[0].charBy, { prop: 'char', value: 'value', mask: 'masked' });
    assert.deepEqual(otp.slots[0].seed[0].follow, { size: 'size', appearance: 'appearance', status: 'status' });
    assert.equal(otp.slots[0].propagate.disabled, 'disabled');
    const cell = TEMPLATES.get('antd-code-cell');
    assert.deepEqual(cell.props.status.modes, ['default', 'error', 'success']);
    assert.deepEqual(cell.props.appearance.modes, ['box', 'underline']);
    assert.equal(cell.props.filled.derived.when.prop, 'char');
});

test('Quantity Selector: a number between a minus and a plus button, Appearance outlined | filled | ghost, the buttons muted at their limit', async () => {
    const { TEMPLATES } = await import('../src/behavior-engine/registry.js');
    const { validateTemplateSchema } = await import('../src/behavior-engine/validate-schema.js');
    const { generateComponent, componentNameOf } = await import('../src/behavior-engine/codegen.js');
    const { modelFor } = await import('./helpers/box-template.js');
    const qs = TEMPLATES.get('antd-quantity-selector');
    assert.deepEqual(validateTemplateSchema(qs, { templateIds: new Set(TEMPLATES.keys()) }), []);
    assert.deepEqual(qs.props.appearance.modes, ['outlined', 'filled', 'ghost']);
    assert.deepEqual(qs.anatomy.map(a => a.id), ['minusBox', 'minus', 'value', 'plusBox', 'plus']);
    assert.deepEqual(qs.press.map(p => [p.slot, p.step, p.blockedBy]), [['minusBox', -1, 'atMin'], ['plusBox', 1, 'atMax']]);
    assert.equal(qs.props.min.default, 0);
    assert.equal(qs.props.max.default, null);
    const model = modelFor(qs);
    const css = generateComponent(qs, model.binding, model.variables, componentNameOf(qs), model.frame, id => model.created.filter(n => n.parentId === id)).files[`${componentNameOf(qs)}.css`];
    assert.match(css, /\[data-at-min\]/);
    assert.match(css, /\[data-at-max\]/);
});

test('Stat Card: the change is green when it is good and red when it is bad, Inverse flips the direction, Bordered draws the border, the trend and the footer are slots', async () => {
    const { TEMPLATES } = await import('../src/behavior-engine/registry.js');
    const { validateTemplateSchema } = await import('../src/behavior-engine/validate-schema.js');
    const card = TEMPLATES.get('antd-stat-card');
    assert.deepEqual(validateTemplateSchema(card, { templateIds: new Set(TEMPLATES.keys()) }), []);
    assert.deepEqual(card.props.tone.modes, ['neutral', 'primary', 'success', 'warning', 'danger', 'info']);
    assert.deepEqual(card.props.deltaDirection.options, ['up', 'down', 'neutral']);
    assert.deepEqual(Object.keys(card.persistentStates), ['deltaUp', 'deltaDown', 'deltaGood', 'deltaBad', 'bordered']);
    assert.equal(card.persistentStates.deltaGood.tokens['delta-fg'], 'delta-fg-good');
    assert.equal(card.persistentStates.deltaBad.tokens['delta-fg'], 'delta-fg-bad');
    assert.equal(card.persistentStates.bordered.tokens.borderWidth, 'borderWidthOn');
    assert.deepEqual(card.slots.map(s => [s.id, s.parent, s.holds]), [['trend', 'trendBox', 'content'], ['footer', 'footerBox', 'content']]);
    assert.equal(card.props.bordered.default, false);
    assert.equal(card.props.withTrend.default, false);
    assert.equal(card.props.withFooter.default, false);
});

test('Activity Feed: a column of Activity Items that follow its flags and avatar shape; an item shows the block of its Type', async () => {
    const { TEMPLATES } = await import('../src/behavior-engine/registry.js');
    const { validateTemplateSchema } = await import('../src/behavior-engine/validate-schema.js');
    const feed = TEMPLATES.get('antd-activity-feed'), item = TEMPLATES.get('antd-activity-item');
    for (const t of [feed, item]) assert.deepEqual(validateTemplateSchema(t, { templateIds: new Set(TEMPLATES.keys()) }), []);
    const items = feed.slots[0];
    assert.deepEqual([items.accepts, items.start, items.propagate], [['antd-activity-item'], 3, { showConnector: 'showConnector', showDot: 'showDot', showAction: 'showAction' }]);
    assert.deepEqual(items.seed[0].follow, { size: 'size', avatarShape: 'avatarShape' });
    assert.deepEqual(item.props.type.options, ['default', 'text', 'file', 'labels', 'chat']);
    assert.deepEqual(item.slots.map(s => [s.id, s.accepts[0]]), [['avatar', 'antd-avatar'], ['onlineDot', 'antd-badge'], ['action', 'icon-button'], ['file', 'antd-file-card'], ['labels', 'antd-tag']]);
    assert.deepEqual(item.slots.find(s => s.id === 'file').shownWhen, { prop: 'isFile', is: true });
    assert.deepEqual(item.slots.find(s => s.id === 'labels').shownWhen, { prop: 'isLabels', is: true });
    assert.deepEqual(item.slots.find(s => s.id === 'onlineDot').shownWhen, { prop: 'dotShown', is: true });
    assert.deepEqual(item.anatomy.find(a => a.id === 'quote').shownWhen.all[0], { prop: 'isText', is: true });
    assert.deepEqual(item.anatomy.find(a => a.id === 'bubble').shownWhen, { prop: 'isChat', is: true });
});

test('Mini Table: a header row over plain text rows in Table Rows, the compact Size by default and none of the Table switches', async () => {
    const { TEMPLATES } = await import('../src/behavior-engine/registry.js');
    const { validateTemplateSchema } = await import('../src/behavior-engine/validate-schema.js');
    const mini = TEMPLATES.get('antd-mini-table');
    assert.deepEqual(validateTemplateSchema(mini, { templateIds: new Set(TEMPLATES.keys()) }), []);
    assert.deepEqual(Object.keys(mini.props), ['size']);
    assert.equal(mini.props.size.defaultMode, 'sm');
    assert.deepEqual(mini.slots.map(s => [s.id, s.accepts, s.start, s.columns]), [['head', ['antd-table-row'], 1, 'cells'], ['rows', ['antd-table-row'], 2, 'cells']]);
    assert.deepEqual(mini.slots[0].seed[0].props, { header: true, cellValues: false });
    assert.deepEqual(mini.slots[1].seed[0].props, { cellValues: false });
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
    assert.deepEqual(items.propagate, { checkable: 'checkable' });
    const check = get('antd-tree-node').slots.find(sl => sl.id === 'check');
    assert.deepEqual(check.accepts, ['checkbox']);
    assert.deepEqual(check.shownWhen, { prop: 'checkable', is: true });
    assert.deepEqual(check.seed[0].props, { hasLabel: false });
});
