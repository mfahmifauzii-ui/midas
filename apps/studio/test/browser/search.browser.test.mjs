// Search (antd Input.Search): the Input and its search button sit in one joined bar on the canvas and in Play; enterButton makes the button primary.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ensureDevServers, openImportedFile, launchBrowser, settle } from './harness.mjs';
import { isolatedStage, setProp, templateAlone } from './parity-helpers.mjs';

test('Search: an Input that fills the bar and a search button after it, joined; enterButton makes it the primary one', async t => {
    const stop = await ensureDevServers();
    t.after(stop);
    const browser = await launchBrowser();
    t.after(() => browser.close());
    const { page, errors } = await openImportedFile(browser, isolatedStage({ name: 'search.midas', allIcons: true }));
    await templateAlone(page, 'input', { name: 'Input' });
    await templateAlone(page, 'icon-button', { name: 'Icon Button' });
    const id = await templateAlone(page, 'antd-search', { name: 'Search' });
    await settle(page, 6);
    const canvas = await page.evaluate(id => {
        const d = window.midas.doc, bar = d.descendants(id).find(n => n.name === 'searchBar');
        return { root: d.get(id).w, items: d.children(bar.id).map(n => ({ name: n.name, x: n.x, w: n.w, sizing: n.layoutSizingH })) };
    }, id);
    console.log('CANVAS', JSON.stringify(canvas));
    assert.equal(canvas.items.length, 2, 'the Input and the button');
    assert.ok(canvas.items[0].w > canvas.items[1].w && Math.abs(canvas.items[0].w + canvas.items[1].w - 1 - canvas.root) < 1, 'the Input fills what the button leaves, overlapping it by the border');
    await page.evaluate(id => window.midas.select([id]), id);
    await setProp(page, 'enterButton', true);
    await settle(page, 4);
    await page.evaluate(id => window.midas.select([id]), id);
    await page.locator('#play').click();
    await page.waitForSelector('.play-overlay .antd-search');
    await settle(page, 6);
    const play = await page.evaluate(() => {
        const bar = document.querySelector('.play-overlay .antd-search-searchBar');
        return [...bar.children].map(c => ({ cls: c.className, w: c.getBoundingClientRect().width, radius: getComputedStyle(c).borderTopLeftRadius, bg: getComputedStyle(c).backgroundColor }));
    });
    console.log('PLAY', JSON.stringify(play));
    assert.equal(play.length, 2);
    assert.equal(play[1].radius, '0px', 'the button\'s corners where it meets the Input are square');
    assert.notEqual(play[1].bg, 'rgba(0, 0, 0, 0)', 'the enter button is filled');
    assert.deepEqual(errors, []);
});
