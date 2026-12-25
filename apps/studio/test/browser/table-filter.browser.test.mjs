// Column filter: Filterable gives each header cell a funnel; in Play it opens the panel under the cell (a Checkbox Group, Reset and OK). OK keeps the body rows
// whose text in the column is checked and colours the funnel, Reset shows every row again; both close the panel.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { ARTIFACTS, ensureDevServers, openImportedFile, launchBrowser, settle } from './harness.mjs';
import { createFromPanel, isolatedStage, setProp } from './parity-helpers.mjs';


test('a column filter keeps the checked rows in Play and Reset shows them all', async t => {
    const stop = await ensureDevServers();
    t.after(stop);
    mkdirSync(ARTIFACTS, { recursive: true });
    const browser = await launchBrowser();
    t.after(() => browser.close());
    const { page, errors } = await openImportedFile(browser, isolatedStage({ name: 'table-filter.midas' }));

    const id = await createFromPanel(page, 'antd-table');
    await settle(page, 4);
    await page.evaluate(id => window.midas.select([id]), id);
    await page.locator('#inspector-tab-behavior').click({ force: true });
    await page.locator('[data-bp-action="slot-add"][data-bp-slot="rows"]').first().evaluate(el => el.click());
    await settle(page, 6);
    await page.evaluate(id => window.midas.select([id]), id);
    await setProp(page, 'filterable', true);
    await settle(page, 8);

    // The canvas: every header cell has the funnel and its panel (hidden), whose Checkbox Group holds the filters; body cells have none.
    const tree = await page.evaluate(id => {
        const d = window.midas.doc, all = d.descendants(id);
        const tpl = n => window.midas.componentById(n.sourceId)?.behavior?.templateId;
        const cells = all.filter(n => tpl(n) === 'antd-table-cell');
        const has = (c, key) => d.descendants(c.id).some(n => n.behavior?.slot === key || n.behavior?.group === key);
        return cells.map(c => ({ header: c.behavior?.props?.header === true, funnel: has(c, 'filterBox'), group: d.descendants(c.id).some(n => tpl(n) === 'antd-checkbox-group') }));
    }, id);
    const heads = tree.filter(c => c.header), body = tree.filter(c => !c.header);
    assert.ok(heads.length >= 3 && heads.every(c => c.funnel && c.group), 'every header cell has the funnel and the filters');
    assert.ok(body.every(c => !c.funnel), 'no body cell has a funnel');

    // The second column holds a, b, a; its first two filters say a and b.
    const values = ['a', 'b', 'a'];
    const valueIds = await page.evaluate(id => {
        const d = window.midas.doc;
        const boxOf = slot => d.descendants(id).find(n => n.propBind?.slot === slot);
        const cellsOf = row => d.children(d.descendants(row.id).find(n => n.propBind?.slot === 'cells').id);
        return d.children(boxOf('rows').id).map(row => d.descendants(cellsOf(row)[1].id).find(n => window.midas.componentById(n.sourceId)?.behavior?.templateId === 'antd-cell-value')?.id);
    }, id);
    for (const [i, valueId] of valueIds.entries()) {
        await page.evaluate(v => window.midas.select([v]), valueId);
        await setProp(page, 'value', values[i]);
        await settle(page, 4);
    }
    const filterIds = await page.evaluate(id => {
        const d = window.midas.doc;
        const head = d.descendants(id).find(n => n.propBind?.slot === 'head');
        const cells = d.children(d.descendants(head.id).find(n => n.propBind?.slot === 'cells').id);
        return d.descendants(cells[1].id).filter(n => window.midas.componentById(n.sourceId)?.behavior?.templateId === 'checkbox').map(n => n.id);
    }, id);
    assert.ok(filterIds.length >= 2, 'the second column has its filters');
    for (const [i, label] of ['a', 'b'].entries()) {
        await page.evaluate(v => window.midas.select([v]), filterIds[i]);
        await setProp(page, 'label', label);
        await settle(page, 4);
    }

    await page.evaluate(id => window.midas.select([id]), id);
    await page.locator('#play').click();
    await page.waitForSelector('.play-overlay .play-stage');
    await settle(page, 8);
    const root = `.play-overlay [data-node-id="${id}"]`;
    const header = page.locator(`${root} [role="cell"][data-header]`).nth(1);
    const shownTexts = () => page.evaluate(sel => [...document.querySelectorAll(`${sel} [role="row"]`)].filter(r => !r.querySelector('[data-header]') && getComputedStyle(r).display !== 'none').map(r => [...r.querySelectorAll('[role="cell"]')][1]?.textContent.trim()), root);
    const panelOpen = () => header.evaluate(c => c.hasAttribute('data-filter-open'));
    assert.deepEqual(await shownTexts(), values, 'every row before a filter');
    assert.equal(await panelOpen(), false, 'the panel starts closed');
    const funnelColour = () => header.locator('.antd-table-cell-filterIcon').evaluate(e => getComputedStyle(e).color);
    const restColour = await funnelColour();

    await header.locator('.antd-table-cell-filterBox').click();
    await settle(page, 4);
    assert.equal(await panelOpen(), true, 'the funnel opens the panel');
    await header.locator('[role="checkbox"]').first().click();
    await settle(page, 2);
    await page.locator(`${root}`).first().screenshot({ path: `${ARTIFACTS}/table-filter-open.png` });
    await header.locator('[data-filter="apply"]').click();
    await settle(page, 4);
    assert.deepEqual(await shownTexts(), ['a', 'a'], 'OK keeps the rows of the checked value');
    assert.equal(await panelOpen(), false, 'OK closes the panel');
    assert.notEqual(await funnelColour(), restColour, 'the funnel of a filtered column takes the active colour');
    await page.locator(`${root}`).first().screenshot({ path: `${ARTIFACTS}/table-filter-applied.png` });

    await header.locator('.antd-table-cell-filterBox').click();
    await settle(page, 4);
    await header.locator('[data-filter="reset"]').click();
    await settle(page, 4);
    assert.deepEqual(await shownTexts(), values, 'Reset shows every row');
    assert.equal(await funnelColour(), restColour, 'and the funnel is at rest again');
    assert.deepEqual(errors, [], 'console errors');
});
