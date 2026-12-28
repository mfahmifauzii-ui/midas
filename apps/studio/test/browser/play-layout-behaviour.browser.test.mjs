// What a user does in Play with the components whose props arrange, sort, count or scroll: each one is built alone (its dependencies first), framed, and used with real
// clicks and keys. Read from the Play DOM.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { ARTIFACTS, ensureDevServers, openImportedFile, launchBrowser, settle } from './harness.mjs';
import { frameComponent, isolatedStage, setProp, templateAlone } from './parity-helpers.mjs';

/** A test on a fresh file: `deps` are built first, then `templateId`, whose instance `run` gets. */
function inStudio(title, templateId, deps, run) {
    test(title, async t => {
        const stop = await ensureDevServers();
        t.after(stop);
        mkdirSync(ARTIFACTS, { recursive: true });
        const browser = await launchBrowser();
        t.after(() => browser.close());
        const { page, errors } = await openImportedFile(browser, isolatedStage({ name: `layout-${templateId}.midas`, allIcons: true }));
        for (const [dep, name] of deps) await templateAlone(page, dep, { name });
        const id = await templateAlone(page, templateId);
        await settle(page, 4);
        await run(page, id);
        assert.deepEqual(errors, [], 'console errors');
    });
}

/** The instances directly or deeply under an instance whose master has the template. */
const partsOf = (page, id, templateId) => page.evaluate(([id, templateId]) => {
    const doc = window.midas.doc, all = doc.data.pages.flatMap(p => p.nodes);
    return doc.descendants(id).filter(n => n.isInstance && all.find(m => m.id === n.sourceId)?.behavior?.templateId === templateId).map(n => n.id);
}, [id, templateId]);

async function setOn(page, nodeId, name, value) {
    await page.evaluate(id => window.midas.select([id]), nodeId);
    await setProp(page, name, value);
}

async function play(page, id, shot) {
    await frameComponent(page, id, { fill: '#ffffff' });
    await page.evaluate(id => window.midas.select([id]), id);
    await page.locator('#play').click();
    const root = `.play-overlay [data-node-id="${id}"]`;
    await page.waitForSelector(root, { state: 'attached' });
    await settle(page, 6);
    await page.screenshot({ path: resolve(ARTIFACTS, `play-${shot}.png`) });
    return page.locator(root);
}

/** The text of every item of `selector` that is drawn. */
const shownTexts = locator => locator.evaluateAll(els => els.filter(e => e.getClientRects().length).map(e => e.textContent.trim()));

const TABLE_DEPS = [['antd-tag', 'Tag'], ['antd-rate-star', 'Rate Star'], ['antd-rate', 'Rate'], ['antd-cell-value', 'CellValue'], ['antd-table-cell', 'Table Cell'], ['antd-table-row', 'Table Row']];
/** Each element's box, in layout px from the root. */
const boxes = (root, selector) => root.evaluate((el, selector) => {
    const o = el.getBoundingClientRect(), s = o.width / el.offsetWidth;
    return [...el.querySelectorAll(selector)].map(e => { const r = e.getBoundingClientRect(); return { x: (r.x - o.x) / s, w: r.width / s, text: e.textContent.trim() }; });
}, selector);

inStudio('Table: pinned columns stay while the rows scroll, and Fixed layout makes the columns equal', 'antd-table', TABLE_DEPS, async (page, id) => {
    for (const name of ['pinFirst', 'pinLast', 'alwaysShowScrollbar', 'fixedLayout']) await setOn(page, id, name, true);
    // Titles longer than the table is wide: the rows scroll sideways.
    const cells = await partsOf(page, id, 'antd-table-cell');
    for (const cell of cells.slice(0, 3)) await setOn(page, cell, 'label', 'A rather long column title that goes on and on past its share');
    await settle(page, 4);
    const root = await play(page, id, 'table-pinned');
    const widths = (await boxes(root, '.antd-table-headBox .antd-table-row-cellsBox > *')).map(b => b.w);
    assert.ok(widths.length >= 3 && Math.max(...widths) - Math.min(...widths) <= 1, `equal columns: ${widths}`);
    const size = await root.evaluate(el => ({ scroll: el.scrollWidth, client: el.clientWidth, overflow: getComputedStyle(el).overflowX }));
    assert.equal(size.overflow, 'scroll');
    assert.ok(size.scroll > size.client, `the rows are wider than the table: ${JSON.stringify(size)}`);
    const before = await boxes(root, '.antd-table-headBox .antd-table-row-cellsBox > *');
    await root.evaluate(el => { el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2; });
    await settle(page, 4);
    await page.screenshot({ path: resolve(ARTIFACTS, 'play-table-pinned-scrolled.png') });
    const after = await boxes(root, '.antd-table-headBox .antd-table-row-cellsBox > *');
    assert.ok(Math.abs(after[0].x - 0) <= 1.5, `the first column stays at the left: ${after[0].x}`);
    assert.ok(Math.abs(after.at(-1).x + after.at(-1).w - size.client) <= 1.5, `the last column stays at the right: ${after.at(-1).x + after.at(-1).w} of ${size.client}`);
    assert.notEqual(Math.round(after[1].x), Math.round(before[1].x), 'the middle column scrolls');
});

inStudio('Table Toolbar: the Filter button opens its panel and Reset filter shows', 'table-toolbar', [['button', 'Button'], ['antd-popover', 'Popover']], async (page, id) => {
    await setOn(page, id, 'hasFilter', true);
    await setOn(page, id, 'filtered', true);
    const root = await play(page, id, 'table-toolbar');
    assert.ok((await root.textContent()).includes('Reset filter'));
    const panel = root.locator('[data-popup]');
    assert.equal(await panel.isVisible(), false, 'closed at first');
    await root.locator('[data-press="toggle"]').first().click();
    await panel.waitFor({ state: 'visible', timeout: 3000 });
    await page.screenshot({ path: resolve(ARTIFACTS, 'play-table-toolbar-open.png') });
});

inStudio('Leaderboard: entries are ordered by score and ranked by place', 'antd-leaderboard', [['antd-avatar', 'Avatar'], ['antd-leaderboard-entry', 'Entry']], async (page, id) => {
    const entries = await partsOf(page, id, 'antd-leaderboard-entry');
    for (const [i, score] of ['10', '50', '30', '90', '20'].entries()) { await setOn(page, entries[i], 'name', `P${score}`); await setOn(page, entries[i], 'value', score); }
    await setOn(page, id, 'highlightTop', 2);
    await settle(page, 6);
    const root = await play(page, id, 'leaderboard');
    const rows = await root.locator('.antd-leaderboard-itemsBox > *').evaluateAll(els => els.map(e => ({ text: e.textContent.replace(/\s+/g, ''), fill: getComputedStyle(e).backgroundColor })));
    assert.deepEqual(rows.map(r => r.text.match(/P\d+/)[0]), ['P90', 'P50', 'P30', 'P20', 'P10']);
    assert.deepEqual(rows.map(r => r.text[0]), ['1', '2', '3', '4', '5']);
    assert.equal(rows[0].fill, rows[1].fill);
    assert.notEqual(rows[1].fill, rows[2].fill, 'the first two are highlighted');
});

inStudio('Goal Card: the share follows Current and Target', 'antd-goal-card', [['antd-tag', 'Tag'], ['antd-progress', 'Progress']], async (page, id) => {
    await setOn(page, id, 'current', '90');
    await setOn(page, id, 'target', 'of 120');
    await settle(page, 6);
    const root = await play(page, id, 'goal-card');
    assert.ok((await root.textContent()).includes('75%'), await root.textContent());
    const [rail] = await boxes(root, '.antd-progress-railBox');
    const [fill] = await boxes(root, '.antd-progress-fill');
    assert.ok(Math.abs(fill.w / rail.w - 0.75) <= 0.02, `fill ${fill.w} of ${rail.w}`);
});

inStudio('Anchor: a click makes its link the only active one', 'antd-anchor', [['antd-anchor-link', 'Anchor Link']], async (page, id) => {
    const root = await play(page, id, 'anchor');
    const links = root.locator('.antd-anchor-linksBox > *');
    const state = () => links.evaluateAll(els => els.map(e => ({ on: e.getAttribute('aria-selected'), line: getComputedStyle(e).boxShadow + getComputedStyle(e).borderLeftColor, colour: getComputedStyle(e.querySelector('span') ?? e).color })));
    const before = await state();
    assert.deepEqual(before.map(s => s.on), ['true', 'false', 'false']);
    await links.nth(1).click();
    await page.mouse.move(0, 0);
    await settle(page, 30);
    await page.screenshot({ path: resolve(ARTIFACTS, 'play-anchor-second.png') });
    const after = await state();
    assert.deepEqual(after.map(s => s.on), ['false', 'true', 'false']);
    assert.equal(after[1].line, before[0].line, 'the ink line moves');
    assert.equal(after[1].colour, before[0].colour, 'and the brand text');
});

inStudio('Tooltip: hover waits mouseEnterDelay and mouseLeaveDelay', 'antd-tooltip', [['button', 'Button']], async (page, id) => {
    await setOn(page, id, 'mouseEnterDelay', 1);
    await setOn(page, id, 'mouseLeaveDelay', 1);
    await settle(page, 4);
    const root = await play(page, id, 'tooltip-delay');
    const bubble = root.locator('.antd-tooltip-bubble');
    await root.locator('.antd-tooltip-trigger').hover();
    await page.waitForTimeout(300);
    assert.equal(await bubble.isVisible(), false, 'not yet');
    await bubble.waitFor({ state: 'visible', timeout: 3000 });
    await page.mouse.move(1, 400);
    await page.waitForTimeout(300);
    assert.equal(await bubble.isVisible(), true, 'still there');
    await bubble.waitFor({ state: 'hidden', timeout: 3000 });
});
