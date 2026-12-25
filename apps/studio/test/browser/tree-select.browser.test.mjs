// TreeSelect in Play: the trigger opens the tree under it, a click on a node writes its label into the trigger and closes the list, and a node's chevron folds
// the nodes under it. Built alone, after the masters it seeds from (Tree Node, Tag).
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { ARTIFACTS, ensureDevServers, openImportedFile, launchBrowser, settle } from './harness.mjs';
import { isolatedStage, setProp, templateAlone } from './parity-helpers.mjs';

test('TreeSelect: open, fold, pick', async t => {
    const stop = await ensureDevServers();
    t.after(stop);
    mkdirSync(ARTIFACTS, { recursive: true });
    const browser = await launchBrowser();
    t.after(() => browser.close());
    const { page, errors } = await openImportedFile(browser, isolatedStage({ name: 'tree-select.midas' }));
    for (const dep of ['checkbox', 'antd-tree-node', 'antd-tag']) await templateAlone(page, dep, { name: dep });
    const id = await templateAlone(page, 'antd-tree-select', { name: 'TreeSelect' });
    await settle(page, 4);

    const nodes = await page.evaluate(id => { const d = window.midas.doc; return d.children(d.descendants(id).find(n => n.propBind?.slot === 'options').id).map(n => n.id); }, id);
    assert.equal(nodes.length, 4, 'four nodes to start');
    // Fruit > Apple, then Car and Bike at the first level.
    const labels = ['Fruit', 'Apple', 'Car', 'Bike'];
    for (const [i, node] of nodes.entries()) {
        await page.evaluate(n => window.midas.select([n]), node);
        await page.locator('#inspector-tab-behavior').click({ force: true });
        await setProp(page, 'label', labels[i]);
        if (i === 0) await setProp(page, 'hasChildren', true);
        await settle(page, 4);
    }
    await page.evaluate(n => window.midas.select([n]), nodes[1]);
    await page.locator('[data-inspector-tab="design"]').click();
    const level = await page.evaluate(n => window.midas.doc.get(window.midas.doc.get(n).sourceId).behavior.variables.level, nodes[1]);
    const l2 = await page.evaluate(c => window.midas.doc.data.variables.collections.find(x => x.id === c).modes.find(m => m.name === 'l2').id, level);
    await page.selectOption(`select[data-var-mode="${level}"]`, l2);
    await settle(page, 6);

    await page.evaluate(id => window.midas.select([id]), id);
    await page.locator('#play').click();
    await page.waitForSelector('.play-overlay [data-popup]', { state: 'attached' });
    await settle(page, 6);
    const text = () => page.evaluate(() => document.querySelector('.play-overlay [data-mirror-to]')?.textContent);
    const shown = () => page.evaluate(() => [...document.querySelectorAll('.play-overlay [data-popup] > [data-toggle]')].filter(n => getComputedStyle(n).display !== 'none').map(n => n.textContent.trim()));
    const open = () => page.evaluate(() => { const b = document.querySelector('.play-overlay [data-popup]'); return b.closest('[data-press-root]').hasAttribute(b.getAttribute('data-popup')); });

    await page.locator('.play-overlay [data-press="toggle"]').first().click();
    await settle(page, 4);
    assert.equal(await open(), true, 'the trigger opens the tree');
    assert.deepEqual(await shown(), labels, 'every node shows');
    await page.locator('.play-overlay').first().screenshot({ path: `${ARTIFACTS}/tree-select-open.png` });
    // The chevron of Fruit folds Apple under it.
    await page.locator('.play-overlay [data-popup] > [data-toggle]').first().locator('[data-press]').click();
    await settle(page, 4);
    assert.deepEqual(await shown(), ['Fruit', 'Car', 'Bike'], 'the fold hides the node under it');
    await page.locator('.play-overlay [data-popup] > [data-toggle]').nth(2).click();
    await settle(page, 4);
    assert.equal(await text(), 'Car', 'the pick writes its label');
    assert.equal(await open(), false, 'the pick closes the tree');
    assert.deepEqual(errors, [], 'console errors');
});

test('TreeSelect treeCheckable: a node\'s checkbox picks it, several at a time, and a click on the node unpicks it', async t => {
    const stop = await ensureDevServers();
    t.after(stop);
    const browser = await launchBrowser();
    t.after(() => browser.close());
    const { page, errors } = await openImportedFile(browser, isolatedStage({ name: 'tree-select-checkable.midas' }));
    for (const dep of ['checkbox', 'antd-tree-node', 'antd-tag']) await templateAlone(page, dep, { name: dep });
    const id = await templateAlone(page, 'antd-tree-select', { name: 'TreeSelect' });
    await settle(page, 4);
    const nodes = await page.evaluate(id => { const d = window.midas.doc; return d.children(d.descendants(id).find(n => n.propBind?.slot === 'options').id).map(n => n.id); }, id);
    for (const [i, n] of nodes.entries()) {
        await page.evaluate(n => window.midas.select([n]), n);
        await page.locator('#inspector-tab-behavior').click({ force: true });
        await setProp(page, 'label', ['Fruit', 'Apple', 'Car', 'Bike'][i]);
        await settle(page, 2);
    }
    await page.evaluate(id => window.midas.select([id]), id);
    await setProp(page, 'treeCheckable', true);
    await settle(page, 8);
    const checks = await page.evaluate(nodes => nodes.map(n => window.midas.doc.descendants(n).some(c => window.midas.componentById(c.sourceId)?.behavior?.templateId === 'checkbox')), nodes);
    assert.deepEqual(checks, [true, true, true, true], 'every node holds a checkbox');

    await page.evaluate(id => window.midas.select([id]), id);
    await page.locator('#play').click();
    await page.waitForSelector('.play-overlay [data-popup]', { state: 'attached' });
    await settle(page, 6);
    const text = () => page.evaluate(() => document.querySelector('.play-overlay [data-mirror-to]')?.textContent);
    const item = n => page.locator('.play-overlay [data-popup] > [data-toggle]').nth(n);
    await page.locator('.play-overlay [data-press="toggle"]').first().click();
    await settle(page, 4);
    await item(0).locator('[role="checkbox"]').click();
    await item(2).locator('[role="checkbox"]').click();
    await settle(page, 4);
    assert.equal(await text(), 'Fruit, Car', 'the checked nodes are picked');
    assert.equal(await item(0).evaluate(e => e.hasAttribute('data-selected')), true);
    await page.screenshot({ path: `${ARTIFACTS}/tree-select-checkable.png` });
    await item(2).click({ position: { x: 120, y: 8 } });
    await settle(page, 4);
    assert.equal(await text(), 'Fruit', 'a click on a picked node unpicks it');
    assert.equal(await item(2).locator('[role="checkbox"]').getAttribute('aria-checked'), 'false', 'and unchecks its box');
    assert.deepEqual(errors, [], 'console errors');
});
