// Where the Tab's padding and the Tabs' stacking live: the row holds the padding (the card's padding swaps there), the root holds none,
// and the Tabs stack first on top by default.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TAB } from '../src/templates/tab.js';
import { TABS } from '../src/templates/tabs.js';

test('the Tab row holds the horizontal and vertical padding; the root holds no padding', () => {
    assert.equal(TAB.display.row.paddingX, 'paddingX');
    assert.equal(TAB.display.row.paddingY, 'paddingY');
    assert.equal(TAB.display.root.paddingX, undefined);
    assert.equal(TAB.persistentStates.card.tokens.paddingX, 'paddingXCard');
});

test('the Tabs nav stacks first on top: the tabs over the baseline', () => {
    assert.equal(TABS.anatomy.find(a => a.id === 'navBox').reverseZ, true);
    assert.deepEqual(TABS.anatomy.filter(a => a.parent === 'navBox').map(a => a.id), ['itemsBox', 'baseline', 'sideBaseline']);
});

test('the export stacks the nav\'s children by place: the items box above the baseline', async () => {
    const { generateComponent } = await import('../src/behavior-engine/codegen.js');
    const { modelFor } = await import('./helpers/box-template.js');
    const model = modelFor(TABS);
    const css = master => generateComponent(TABS, model.binding, model.variables, TABS.name, master, id => model.created.filter(n => n.parentId === id)).files[`${TABS.name}.css`];
    const first = css(model.frame);
    assert.match(first, /\.antd-tabs-itemsBox \{[^}]*z-index: 3;/, 'the items box is above the baselines');
    assert.match(first, /\.antd-tabs-baseline \{[^}]*z-index: 2;/, 'the baseline is below it');
    assert.doesNotMatch(first, /\.antd-tabs-panesBox \{[^}]*z-index/, 'the panes are not stacked');
});

test('tabPlacement (antd): top and bottom stack the bar over or under the panes, left and right beside them; the bar and its tabs turn with it', async () => {
    const { fieldStyleOf } = await import('../src/behavior-engine/display.js');
    const { generateComponent } = await import('../src/behavior-engine/codegen.js');
    const { modelFor } = await import('./helpers/box-template.js');
    assert.deepEqual(TABS.props.tabPlacement.options, ['top', 'bottom', 'left', 'right']);
    assert.equal(fieldStyleOf(TABS, { tabPlacement: 'left' }).attrs['data-tabPlacement'], 'left');
    const model = modelFor(TABS);
    const css = generateComponent(TABS, model.binding, model.variables, TABS.name, model.frame, id => model.created.filter(n => n.parentId === id)).files[`${TABS.name}.css`];
    assert.match(css, /\.antd-tabs\[data-tabPlacement="bottom"\] \{\n  flex-direction: column-reverse;/, 'bottom: the panes come first');
    assert.match(css, /\.antd-tabs\[data-tabPlacement="right"\] \{\n  flex-direction: row-reverse;/, 'right: the panes come first');
    assert.match(css, /\.antd-tabs\[data-tabPlacement="left"\] \.antd-tabs-navBox \{\n  flex: none;\n  align-self: auto;\n  width: auto;/, 'a side bar hugs its tabs');
    const tabModel = modelFor(TAB);
    const tabCss = generateComponent(TAB, tabModel.binding, tabModel.variables, 'Tab', tabModel.frame, id => tabModel.created.filter(n => n.parentId === id)).files['Tab.css'];
    assert.match(tabCss, /\.antd-tab\[data-placement="left"\] \.antd-tab-row \{\n  flex: 1 1 0%;/, 'a side tab\'s row fills beside its bar');
    assert.match(tabCss, /\.antd-tab\[data-placement="bottom"\] \{\n  flex-direction: column-reverse;/, 'a bottom tab has its bar above the row');
});
