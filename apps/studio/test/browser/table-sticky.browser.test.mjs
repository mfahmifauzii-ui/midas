// Sticky header: a Table with a height of its own and Sticky header on scrolls its rows under the header in Play; with it off the header scrolls away with the rows.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { ARTIFACTS, ensureDevServers, openImportedFile, launchBrowser, settle } from './harness.mjs';
import { createFromPanel, isolatedStage, setProp } from './parity-helpers.mjs';

test('Sticky header keeps the header at the top of a scrolling Table in Play', async t => {
    const stop = await ensureDevServers();
    t.after(stop);
    mkdirSync(ARTIFACTS, { recursive: true });
    const browser = await launchBrowser();
    t.after(() => browser.close());
    const { page } = await openImportedFile(browser, isolatedStage({ name: 'table-sticky.midas' }));

    const id = await createFromPanel(page, 'antd-table');
    await settle(page, 4);
    await page.evaluate(id => window.midas.select([id]), id);
    await page.locator('#inspector-tab-behavior').click({ force: true });
    for (let i = 0; i < 5; i++) {
        await page.locator('[data-bp-action="slot-add"][data-bp-slot="rows"]').first().evaluate(el => el.click());
        await settle(page, 4);
    }
    await page.evaluate(id => window.midas.select([id]), id);
    // The Table's own height: a designer sets it, and the rows are taller than it.
    await page.evaluate(() => window.midas.setProperty('h', 160));
    await setProp(page, 'stickyHeader', true);
    await settle(page, 8);

    await page.evaluate(id => window.midas.select([id]), id);
    await page.locator('#play').click();
    await page.waitForSelector('.play-overlay .play-stage');
    await settle(page, 8);
    const root = `.play-overlay [data-node-id="${id}"]`;
    const measure = () => page.evaluate(sel => { const r = document.querySelector(sel); r.scrollIntoView({ block: 'center' }); const head = r.querySelector('[role="row"][data-header]'), rows = [...r.querySelectorAll('[role="row"]:not([data-header])')]; const top = r.getBoundingClientRect().top; return { scroll: r.scrollTop, scrollable: r.scrollHeight > r.clientHeight, headTop: Math.round(head.getBoundingClientRect().top - top), firstRowTop: Math.round(rows[0].getBoundingClientRect().top - top), overflowY: getComputedStyle(r).overflowY, headOnTop: (() => { const b = head.getBoundingClientRect(); const hit = document.elementFromPoint(b.left + 40, b.top + b.height / 2); return !!hit && !hit.closest('[role="row"]:not([data-header])'); })() }; }, root);
    const rest = await measure();
    assert.equal(rest.overflowY, 'auto', 'the Table scrolls on its own');
    assert.ok(rest.scrollable, 'the rows are taller than the Table');
    await page.evaluate(sel => { document.querySelector(sel).scrollTop = 120; }, root);
    await settle(page, 4);
    const scrolled = await measure();
    assert.ok(scrolled.scroll > 60, `the rows scrolled (${scrolled.scroll})`);
    assert.ok(scrolled.firstRowTop < rest.firstRowTop - 40, 'the first body row moved up');
    assert.ok(scrolled.headOnTop, 'no body row is drawn over the header (Play\'s own bar may cover the point)');
    assert.ok(Math.abs(scrolled.headTop) <= 1, `the header stays at the top (${scrolled.headTop})`);
    await page.locator(root).first().screenshot({ path: `${ARTIFACTS}/table-play-sticky.png` });
});
