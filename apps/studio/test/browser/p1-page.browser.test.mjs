// The P1 to P2 gate (docs/prioritas-p0-p3.md §9): one whole page built from P1 components only, in one file. The Layout's Content holds
// a form (login, choices), a list (Table with Pagination) and a detail (Card), its header and sider the navigation, and a button opens a
// confirmation Dialog. The page is measured canvas against Play, then used with real clicks and keys.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { ARTIFACTS, ensureDevServers, openImportedFile, launchBrowser, settle } from './harness.mjs';
import { emptySlot, frameComponent, isolatedStage, measurePair, setProp, templateAlone } from './parity-helpers.mjs';

// Every master, dependencies before what is seeded from them. All are P1 (§4.1).
const MASTERS = [
    'button', 'icon-button', 'antd-avatar', 'antd-menu-item', 'antd-profile', 'antd-breadcrumb-item', 'antd-breadcrumb',
    'antd-page-header', 'antd-menu', 'antd-content', 'antd-footer', 'antd-layout',
    'antd-title', 'antd-tab', 'antd-tabs', 'input', 'antd-select-option', 'antd-select', 'formitem', 'checkbox', 'radio', 'antd-radio-group', 'switch', 'antd-divider',
    'antd-link', 'antd-tag', 'antd-card',
    'antd-rate-star', 'antd-rate', 'antd-cell-value', 'antd-table-cell', 'antd-table-row', 'antd-table', 'antd-pagination-item', 'antd-pagination',
    'antd-dialog',
];

/** The instances under an instance (or in it) whose master has the template, in layer order. */
const partsOf = (page, id, templateId) => page.evaluate(([id, templateId]) => {
    const doc = window.midas.doc, all = doc.data.pages.flatMap(p => p.nodes);
    return doc.descendants(id).filter(n => n.isInstance && all.find(m => m.id === n.sourceId)?.behavior?.templateId === templateId).map(n => n.id);
}, [id, templateId]);

test('a full page of P1 components: canvas and Play agree, and the page works in Play', async t => {
    const stop = await ensureDevServers();
    t.after(stop);
    mkdirSync(ARTIFACTS, { recursive: true });
    const browser = await launchBrowser();
    t.after(() => browser.close());
    const { page, errors } = await openImportedFile(browser, isolatedStage({ name: 'p1-page.midas', allIcons: true }));
    await page.setViewportSize({ width: 1800, height: 1600 });

    const masters = {};
    for (const templateId of MASTERS) {
        const instance = await templateAlone(page, templateId, { name: templateId });
        assert.ok(instance, `${templateId} builds`);
        masters[templateId] = await page.evaluate(id => window.midas.doc.get(id).sourceId, instance);
        // The demo instance is not part of the page: only the Layout and what is put into it stay.
        await page.evaluate(id => window.midas.transaction('Drop the demo instance', () => window.midas.doc.remove(id)), instance);
    }
    const layout = await page.evaluate(id => { window.midas.instantiate(id); return window.midas.state.selection ? [...window.midas.state.selection][0] : null; }, masters['antd-layout']);
    await settle(page, 6);
    for (const part of ['antd-page-header', 'antd-menu', 'antd-content', 'antd-footer'])
        assert.equal((await partsOf(page, layout, part)).length, 1, `the Layout starts with its ${part}`);

    const body = await page.evaluate(contentId => window.midas.doc.descendants(contentId).find(n => n.propBind?.slot === 'body')?.id, (await partsOf(page, layout, 'antd-content'))[0]);
    assert.ok(body, 'the Content has a body slot');
    const put = async templateId => {
        const before = await page.evaluate(body => window.midas.doc.children(body).map(n => n.id), body);
        await page.evaluate(([master, body]) => window.midas.instantiate(master, null, window.midas.doc.get(body), { keepSelection: true }), [masters[templateId], body]);
        await settle(page, 4);
        const id = await page.evaluate(([body, before]) => window.midas.doc.children(body).map(n => n.id).find(id => !before.includes(id)), [body, before]);
        assert.ok(id, `${templateId} goes into the Content`);
        return id;
    };
    const set = async (id, name, value) => { await page.evaluate(id => window.midas.select([id]), id); await setProp(page, name, value); };

    const parts = {};
    for (const templateId of ['antd-title', 'antd-tabs', 'formitem', 'formitem', 'antd-select', 'checkbox', 'antd-radio-group', 'switch', 'button', 'antd-divider', 'antd-card', 'antd-table'])
        (parts[templateId] ??= []).push(await put(templateId));
    // A Form Item starts with a seeded Input: it is taken out, then an Input or a Select goes into each one's slot.
    const inputs = [];
    for (const [index, item] of parts.formitem.entries()) {
        const control = ['input', 'antd-select'][index];
        const slot = await page.evaluate(item => window.midas.doc.descendants(item).find(n => n.propBind?.slot === 'control')?.id, item);
        assert.ok(slot, 'the FormItem has a control slot');
        await emptySlot(page, slot);
        await page.evaluate(([master, slot]) => window.midas.instantiate(master, null, window.midas.doc.get(slot), { keepSelection: true }), [masters[control], slot]);
        await settle(page, 4);
        const [placed] = await partsOf(page, item, control);
        assert.ok(placed, `the FormItem takes a ${control}`);
        inputs.push(placed);
    }
    const [table] = parts['antd-table'];
    await set(table, 'hasPagination', true);
    await set(table, 'selectable', true);
    await settle(page, 6);

    // The confirmation: a Dialog in a frame of its own, opened over the page by the page's button.
    const [button] = parts.button;
    await page.evaluate(([button, master]) => window.midas.transaction('Wire the confirmation', () => {
        const doc = window.midas.doc;
        const dialog = window.midas.createAtCenter('frame', { name: 'Confirm', w: 480, h: 260, fills: [] });
        window.midas.instantiate(master, null, doc.get(dialog.id), { keepSelection: true });
        const n = doc.get(button);
        n.prototype = { version: 2, interactions: [{ id: 'i-confirm', trigger: { type: 'on-click' }, actions: [{ type: 'open-overlay', destinationId: dialog.id, placement: 'center', closeOnOutside: true, transition: { type: 'instant', durationMs: 0 } }] }] };
        doc.touch(n);
    }), [button, masters['antd-dialog']]);
    await settle(page, 4);

    await page.evaluate(id => window.midas.select([id]), layout);
    await page.evaluate(() => window.midas.setProperty('fill', '#ffffff'));
    await frameComponent(page, layout, { fill: '#ffffff' });
    await page.evaluate(id => window.midas.fit([id]), layout);
    await settle(page, 8);

    await t.test('a Switch and a Button keep their width in the grid, and the Pagination fills the Table', async () => {
        const width = id => page.evaluate(id => window.midas.doc.get(id).w, id);
        const [pagination] = await partsOf(page, table, 'antd-pagination');
        assert.ok(await width(parts.switch[0]) < 100, 'the Switch is as wide as its track');
        assert.ok(await width(button) < 200, 'the Button hugs its label');
        assert.equal(await width(pagination), await width(table), 'the Pagination is as wide as the Table');
        assert.equal(await width(parts['antd-tabs'][0]), await width(table), 'the Tabs take the row');
    });

    await t.test('canvas and Play agree on every layer within 0.5px', async () => {
        const m = await measurePair(page, browser, layout, 'P1 page', 'p1-page', { outline: false, maskEdges: true });
        assert.deepEqual(m.failures, []);
    });

    await t.test('login, choices, list and confirmation work in Play', async () => {
        await page.evaluate(id => window.midas.select([id]), layout);
        await page.locator('#play').click();
        await page.waitForSelector('.play-overlay');
        const at = id => page.locator(`.play-overlay [data-node-id="${id}"]`).first();
        await at(layout).waitFor({ state: 'attached' });
        await settle(page, 6);
        await page.screenshot({ path: resolve(ARTIFACTS, 'p1-page-play.png') });

        const input = at(inputs[0]).locator('input').first();
        await input.click();
        await page.keyboard.type('fahmi');
        assert.equal(await input.inputValue(), 'fahmi', 'the field takes typing');

        const select = at(parts['antd-select'][0]);
        await select.locator('[data-press="toggle"]').first().click();
        const options = select.locator('[data-popup] [data-node-id].antd-select-option');
        await options.nth(1).click();
        // The list leaves with a transition: wait until it is gone.
        await select.locator('[data-popup]').waitFor({ state: 'hidden', timeout: 5000 });

        for (const [name, root] of [['Checkbox', at(parts.checkbox[0])], ['Switch', at(parts.switch[0])]]) {
            const was = await root.getAttribute('aria-checked');
            await root.click();
            assert.notEqual(await root.getAttribute('aria-checked'), was, `${name} toggles`);
        }

        const tabs = at(parts['antd-tabs'][0]).locator('.antd-tab');
        await tabs.nth(1).click();
        assert.equal(await tabs.nth(1).getAttribute('aria-selected'), 'true', 'the second tab is selected');
        assert.notEqual(await tabs.nth(0).getAttribute('aria-selected'), 'true', 'the first tab is not');

        const row = at(table).locator('.antd-table-row:not([data-header])').first();
        await row.click();
        assert.equal(await row.getAttribute('data-selected'), '', 'a row click selects the row');

        await at(button).click();
        await settle(page, 6);
        assert.equal(await page.locator('.play-overlay-frame').count(), 1, 'the button opens the confirmation');
        await page.screenshot({ path: resolve(ARTIFACTS, 'p1-page-confirm.png') });
        await page.locator('.play-overlay-frame .antd-dialog').waitFor({ state: 'visible' });
    });

    assert.deepEqual(errors, [], 'console errors');
});
