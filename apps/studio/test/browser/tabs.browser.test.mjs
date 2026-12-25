// Tabs in the studio (antd Tabs with its panes): a new Tabs holds two tabs, the first selected, and two Tab Panes, of which only the first shows. The Plus row adds a
// tab and its pane; the minus on a tab takes its own pane; Active on a tab shows its pane on the canvas; in Play a click on a tab selects it and shows its pane. The
// Tabs measures the same on the canvas and in Play. Read from the document and the Play DOM.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { ARTIFACTS, ensureDevServers, openImportedFile, launchBrowser, settle } from './harness.mjs';
import { frameComponent, templateAlone, isolatedStage, measurePair, setProp } from './parity-helpers.mjs';

test('a Tabs shows the pane of its active tab; Plus and minus add and take a tab with its pane; in Play a click on a tab shows its pane', async t => {
    const stop = await ensureDevServers();
    t.after(stop);
    mkdirSync(ARTIFACTS, { recursive: true });
    const browser = await launchBrowser();
    t.after(() => browser.close());
    const { page, errors } = await openImportedFile(browser, isolatedStage({ name: 'tabs.midas' }));
    for (const dep of ['antd-tab', 'antd-tab-pane']) await templateAlone(page, dep, { name: dep });
    const id = await templateAlone(page, 'antd-tabs');
    await settle(page, 6);

    // The tabs and the panes, in order: a tab's Active and a pane's visibility.
    const state = () => page.evaluate(id => {
        const doc = window.midas.doc, all = doc.descendants(id);
        const box = name => all.find(n => n.propBind?.slot === name || n.behavior?.group === name);
        const kids = name => doc.children(box(name).id).filter(c => c.isInstance);
        return { tabs: kids('items').map(c => c.behavior?.props?.active === true), panes: kids('panes').map(c => c.visible !== false), paneIds: kids('panes').map(c => c.id) };
    }, id);
    let s = await state();
    assert.deepEqual([s.tabs, s.panes], [[true, false], [true, false]], 'two tabs, the first selected; two panes, the first shown');

    // Plus adds a tab and its pane.
    await page.evaluate(id => window.midas.select([id]), id);
    await page.locator('#inspector-tab-behavior').click();
    await page.locator('[data-bp-action="slot-add"][data-bp-slot="items"]').click();
    await settle(page, 6);
    s = await state();
    assert.deepEqual([s.tabs, s.panes], [[true, false, false], [true, false, false]], 'Plus adds a tab and its pane');
    const third = s.paneIds[2];
    // Active on the second tab shows its pane.
    const secondTab = await page.evaluate(id => { const doc = window.midas.doc; const box = doc.descendants(id).find(n => n.propBind?.slot === 'items'); return doc.children(box.id).filter(c => c.isInstance)[1].id; }, id);
    await page.evaluate(id => window.midas.select([id]), secondTab);
    await setProp(page, 'active', true);
    await settle(page, 6);
    s = await state();
    assert.deepEqual([s.tabs, s.panes], [[false, true, false], [false, true, false]], 'the second tab selected shows its pane alone');
    // The minus on the first tab takes the first pane, not the last.
    await page.evaluate(id => window.midas.select([id]), id);
    await page.locator('#inspector-tab-behavior').click();
    await page.locator('[data-bp-action="slot-remove"][data-bp-slot="items"]').first().click();
    await settle(page, 6);
    s = await state();
    assert.deepEqual([s.tabs, s.panes, s.paneIds[1]], [[true, false], [true, false], third], 'the minus takes the tab and its own pane');

    // The canvas and Play measure the same (the shown pane, the hidden one left out).
    await frameComponent(page, id, { fill: '#ffffff' });
    await settle(page, 6);
    const r = await measurePair(page, browser, id, 'tabs with panes', 'pair-antd-tabs-panes', { outline: false, matchBackdrop: true, maskEdges: true });
    assert.deepEqual(r.failures, [], 'canvas and Play differ');

    // Play: a click on the second tab selects it and shows its pane.
    await page.evaluate(id => window.midas.select([id]), id);
    await page.locator('#play').click();
    const root = `.play-overlay [data-node-id="${id}"]`;
    await page.waitForSelector(`${root} [role="tab"]`);
    await settle(page, 6);
    const playState = () => page.evaluate(sel => ({
        tabs: [...document.querySelectorAll(`${sel} [role="tab"]`)].map(el => el.getAttribute('aria-selected')),
        panes: [...document.querySelectorAll(`${sel} [role="tabpanel"]`)].map(el => getComputedStyle(el).display !== 'none'),
    }), root);
    assert.deepEqual(await playState(), { tabs: ['true', 'false'], panes: [true, false] }, 'Play starts on the first tab and its pane');
    await page.locator(`${root} [role="tab"]`).nth(1).click();
    await settle(page, 6);
    assert.deepEqual(await playState(), { tabs: ['false', 'true'], panes: [false, true] }, 'a click shows the second tab\'s pane');
    await page.screenshot({ path: resolve(ARTIFACTS, 'tabs-panes-play.png') });
    assert.deepEqual(errors, [], 'no page errors');
});
