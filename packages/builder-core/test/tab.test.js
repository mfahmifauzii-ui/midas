// A Tab (antd-tab) is a selectable item of a Tabs box: its toggle is exclusive and its aria attribute is aria-selected, in Play and in the export.
// The Tabs container selects one of its tabs (the `selected` slot), and the first when none is.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { validateTemplateSchema } from '../src/behavior-engine/validate-schema.js';
import { generateComponent } from '../src/behavior-engine/codegen.js';
import { toDomTree } from '../src/prototype/dom-tree.js';
import { modelFor, instanceFor } from './helpers/box-template.js';

const tab = TEMPLATES.get('antd-tab'), tabs = TEMPLATES.get('antd-tabs');

test('a Tab is a selectable item: an exclusive once toggle on its active prop, aria-selected, and role tab', () => {
    assert.deepEqual(tab.toggle, { prop: 'active', once: true, exclusive: true, aria: 'selected', slide: 'indicator' });
    assert.equal(tab.element.attrs.role, 'tab');
    assert.deepEqual(validateTemplateSchema(tab), []);
});

test('the Tabs bar selects one of its tabs, the first when none is, and holds only Tabs', () => {
    const slot = tabs.slots.find(s => s.id === 'items');
    assert.equal(slot.selected, 'active');
    assert.deepEqual(slot.accepts, ['antd-tab']);
    assert.equal(slot.current, undefined, 'the Breadcrumb rule (last item) is not used');
    assert.deepEqual(validateTemplateSchema(tabs), []);
});

test('Play: a selected tab says aria-selected true; a loose tab is not exclusive', () => {
    const model = modelFor(tab);
    const nodes = instanceFor(model, { active: true });
    const { root } = toDomTree({ pages: [{ id: 'p', name: 'S', nodes: [model.frame, ...model.created, ...nodes] }], variables: model.variables }, nodes[0].id);
    assert.equal(root.attrs['role'], 'tab');
    assert.equal(root.attrs['data-toggle'], 'data-active');
    assert.equal(root.attrs['data-toggle-exclusive'], undefined, 'a loose tab is not in a box');
    assert.equal(root.attrs['aria-selected'], 'true');
    assert.equal(root.attrs['aria-checked'], undefined);
});

test('Play: a card tab lists its card-active rule, so a click keeps it in step', () => {
    const model = modelFor(tab);
    const nodes = instanceFor(model, { active: true, card: true });
    const { root } = toDomTree({ pages: [{ id: 'p', name: 'S', nodes: [model.frame, ...model.created, ...nodes] }], variables: model.variables }, nodes[0].id);
    assert.equal(root.attrs['data-derived'], 'data-card-active:data-card,data-active');
});

test('the row draws its four sides from their width tokens, and an active card opens the side that meets the panes', () => {
    const model = modelFor(tab);
    const css = generateComponent(tab, model.binding, model.variables, tab.name, model.frame, id => model.created.filter(n => n.parentId === id)).files[`${tab.name}.css`];
    // The bottom band reads its width token, so a state that swaps the token (a card tab's active edge) moves the band.
    assert.ok(css.includes('inset 0 calc(-1 * var(--antd-tab-border-bottom-width)) 0 0 var(--antd-tab-border)'), 'the bottom band reads its token');
    const blocks = css.split('}');
    for (const [attr, side] of [['join-bottom', 'bottom'], ['join-top', 'top'], ['join-right', 'right'], ['join-left', 'left']]) {
        assert.ok(blocks.some(block => block.includes(`[data-${attr}]`) && block.includes(`--antd-tab-border-${side}-width: 0px;`)), `an active card opens its ${side} side`);
    }
    // A card on the bottom or a side rounds the two corners away from the panes.
    assert.ok(blocks.some(block => block.includes('[data-card-bottom]') && block.includes('--antd-tab-radius-top-left: 0px;') && /--antd-tab-radius-bottom-left: [1-9]/.test(block)), 'bottom rounds the bottom corners');
    assert.ok(blocks.some(block => block.includes('[data-card-left]') && block.includes('--antd-tab-radius-top-right: 0px;') && /--antd-tab-radius-bottom-left: [1-9]/.test(block)), 'left rounds the left corners');
    assert.ok(blocks.some(block => block.includes('[data-card-right]') && block.includes('--antd-tab-radius-top-left: 0px;') && /--antd-tab-radius-bottom-right: [1-9]/.test(block)), 'right rounds the right corners');
    assert.ok(!blocks.some(block => block.includes('[data-active]') && block.includes('border-bottom-width')), 'Active alone leaves the edges alone');
});

test('the export gives a tab aria-selected, from its active prop', () => {
    const model = modelFor(tab);
    const jsx = generateComponent(tab, model.binding, model.variables, tab.name, model.frame, id => model.created.filter(n => n.parentId === id)).files[`${tab.name}.tsx`];
    assert.match(jsx, /aria-selected=\{active \? "true" : "false"\}/);
    assert.doesNotMatch(jsx, /aria-checked/);
});

test('a Tab can show a Badge after the label: a conditional slot in its own box, a count Badge in the tab Size', () => {
    assert.deepEqual(validateTemplateSchema(tab), []);
    const slot = tab.slots.find(s => s.id === 'badge');
    assert.deepEqual([slot.accepts, slot.onlyAccepts, slot.parent, slot.seed[0].template, slot.seed[0].props, slot.seed[0].follow], [['antd-badge'], true, 'badgeBox', 'antd-badge', { type: 'count', count: 3 }, { size: 'size' }]);
    assert.equal(tab.props.hasBadge.default, false);
    const ids = tab.anatomy.map(a => a.id);
    assert.ok(ids.indexOf('label') < ids.indexOf('badgeBox') && ids.indexOf('badgeBox') < ids.indexOf('closer'), 'icon, label, badge, close');
    assert.deepEqual(tab.anatomy.find(a => a.id === 'badgeBox').shownWhen, { prop: 'hasBadge', is: true });
});
