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
    assert.deepEqual(TABS.anatomy.filter(a => a.parent === 'navBox').map(a => a.id), ['itemsBox', 'baseline']);
});

test('the export stacks the nav\'s children by place: the items box above the baseline', async () => {
    const { generateComponent } = await import('../src/behavior-engine/codegen.js');
    const { modelFor } = await import('./helpers/box-template.js');
    const model = modelFor(TABS);
    const css = master => generateComponent(TABS, model.binding, model.variables, TABS.name, master, id => model.created.filter(n => n.parentId === id)).files[`${TABS.name}.css`];
    const first = css(model.frame);
    assert.match(first, /\.antd-tabs-itemsBox \{[^}]*z-index: 2;/, 'the items box is above the baseline');
    assert.match(first, /\.antd-tabs-baseline \{[^}]*z-index: 1;/, 'the baseline is below it');
    assert.doesNotMatch(first, /\.antd-tabs-panesBox \{[^}]*z-index/, 'the panes are not stacked');
});
