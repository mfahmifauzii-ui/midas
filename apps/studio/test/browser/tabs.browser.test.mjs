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

test('tabPlacement: top, bottom, left and right put the bar above, under or beside the panes, the line and the active bar on the side facing them; canvas and Play measure the same', async t => {
    const stop = await ensureDevServers();
    t.after(stop);
    mkdirSync(ARTIFACTS, { recursive: true });
    const browser = await launchBrowser();
    t.after(() => browser.close());
    const { page, errors } = await openImportedFile(browser, isolatedStage({ name: 'tabs-placement.midas' }));
    for (const dep of ['antd-tab', 'antd-tab-pane']) await templateAlone(page, dep, { name: dep });
    const id = await templateAlone(page, 'antd-tabs');
    await frameComponent(page, id, { fill: '#ffffff' });
    await settle(page, 6);
    const failures = [];
    // A card rounds the two corners away from the panes, and the active one opens the side that meets them (antd).
    const CARD = {
        top: { round: ['TopLeft', 'TopRight'], open: 'Bottom' },
        bottom: { round: ['BottomLeft', 'BottomRight'], open: 'Top' },
        left: { round: ['TopLeft', 'BottomLeft'], open: 'Right' },
        right: { round: ['TopRight', 'BottomRight'], open: 'Left' },
    };
    for (const type of ['normal', 'card']) for (const placement of ['top', 'bottom', 'left', 'right']) {
        await page.evaluate(id => window.midas.select([id]), id);
        await page.locator('#inspector-tab-behavior').click();
        await page.locator(`[data-bp-action="mode-segment"][data-bp-prop="type"]:text-is("${type}")`).click();
        await settle(page, 4);
        await setProp(page, 'tabPlacement', placement);
        await settle(page, 8);
        const r = await measurePair(page, browser, id, `tabs ${type} ${placement}`, `pair-antd-tabs-${type}-${placement}`, { outline: false, matchBackdrop: true, maskEdges: true });
        failures.push(...r.failures);
        await page.evaluate(id => window.midas.select([id]), id);
        await page.locator('#play').click();
        const root = `.play-overlay [data-node-id="${id}"]`;
        await page.waitForSelector(`${root} [role="tab"]`);
        await settle(page, 6);
        const g = await page.evaluate(sel => {
            const box = q => { const el = document.querySelector(`${sel} ${q}`); if (!el) return null; const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, r: r.right, b: r.bottom, w: r.width, h: r.height }; };
            const row = document.querySelector(`${sel} [role="tab"][aria-selected="true"] .antd-tab-row`);
            const cs = getComputedStyle(row);
            const corners = Object.fromEntries(['TopLeft', 'TopRight', 'BottomLeft', 'BottomRight'].map(c => [c, parseFloat(cs[`border${c}Radius`])]));
            // The sides are inset bands (box-shadow), each at its own width variable.
            const sides = Object.fromEntries(['Top', 'Right', 'Bottom', 'Left'].map(c => [c, parseFloat(cs.getPropertyValue(`--antd-tab-border-${c.toLowerCase()}-width`))]));
            // The active bar is on top where it is drawn: nothing paints over its middle.
            const barEl = document.querySelector(`${sel} [role="tab"][aria-selected="true"] .antd-tab-indicator`) ?? document.querySelector(`${sel} [role="tab"][aria-selected="true"] .antd-tab-sideIndicator`);
            const br = barEl.getBoundingClientRect();
            const top = document.elementFromPoint(br.x + br.width / 2, br.y + br.height / 2);
            const barShows = top === barEl;
            const over = top?.className;
            return { barShows, over, corners, sides, nav: box('.antd-tabs-navBox'), panes: box('.antd-tabs-panesBox'), line: box('.antd-tabs-baseline') ?? box('.antd-tabs-sideBaseline'), bar: box('[role="tab"][aria-selected="true"] .antd-tab-indicator') ?? box('[role="tab"][aria-selected="true"] .antd-tab-sideIndicator'), tab: box('[role="tab"][aria-selected="true"]') };
        }, root);
        await page.screenshot({ path: resolve(ARTIFACTS, `tabs-placement-${type}-${placement}.png`) });
        assert.ok(g.barShows, `${type} ${placement}: the active bar is covered by ${g.over}`);
        if (type === 'card') {
            const { round, open } = CARD[placement];
            for (const [c, r] of Object.entries(g.corners)) assert.equal(r > 0, round.includes(c), `card ${placement}: corner ${c} ${JSON.stringify(g.corners)}`);
            for (const [side, w] of Object.entries(g.sides)) assert.equal(w === 0, side === open, `card ${placement}: side ${side} ${JSON.stringify(g.sides)}`);
        }
        const near = (a, b) => Math.abs(a - b) < 1.5;
        if (placement === 'top') assert.ok(g.nav.b <= g.panes.y + 0.5 && near(g.line.b, g.nav.b) && near(g.bar.b, g.tab.b) && g.line.h < 2, `top: ${JSON.stringify(g)}`);
        if (placement === 'bottom') assert.ok(g.panes.b <= g.nav.y + 0.5 && near(g.line.y, g.nav.y) && near(g.bar.y, g.tab.y) && g.line.h < 2, `bottom: ${JSON.stringify(g)}`);
        if (placement === 'left') assert.ok(g.nav.r <= g.panes.x + 0.5 && near(g.line.r, g.nav.r) && near(g.bar.r, g.tab.r) && g.line.w < 2 && g.line.h > g.tab.h, `left: ${JSON.stringify(g)}`);
        if (placement === 'right') assert.ok(g.panes.r <= g.nav.x + 0.5 && near(g.line.x, g.nav.x) && near(g.bar.x, g.tab.x) && g.line.w < 2 && g.line.h > g.tab.h, `right: ${JSON.stringify(g)}`);
        await page.mouse.move(400, 4);
        await settle(page, 4);
        await page.locator('button[aria-label="Close (Esc)"]').click();
        await settle(page, 4);
    }
    assert.deepEqual(failures, [], 'canvas and Play differ');
    assert.deepEqual(errors, [], 'no page errors');
});
