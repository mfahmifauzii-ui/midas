// Importing a file while the open one still streams its pages: the pages left over belong to the old file and are never asked of the new one.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { ARTIFACTS, ensureDevServers, openImportedFile, launchBrowser, settle } from './harness.mjs';
import { isolatedStage } from './parity-helpers.mjs';

test('a file imported while pages still stream does not ask for the old file\'s pages', async t => {
    const stop = await ensureDevServers();
    t.after(stop);
    const browser = await launchBrowser();
    t.after(() => browser.close());
    // A file of six pages: more than three load lazily.
    const small = isolatedStage({ name: 'lazy-small.midas' });
    const data = JSON.parse(readFileSync(small, 'utf8'));
    data.name = 'lazy-big';
    for (let i = 0; i < 6; i++) data.pages.push({ id: `lazy-extra-${i}`, name: `Extra ${i}`, nodes: [], parentId: null });
    const big = resolve(ARTIFACTS, 'lazy-big.midas');
    writeFileSync(big, JSON.stringify(data));
    const { page, errors } = await openImportedFile(browser, big);
    // Reopened, with its other pages held back: they are still streaming while the next file is imported.
    await page.route(/\/api\/files\/[^/]+\/pages\/lazy-extra-/, route => new Promise(r => setTimeout(r, 4000)).then(() => route.continue()).catch(() => {}));
    await page.reload();
    await page.waitForFunction(() => window.midas?.ready && window.midas.doc.data.name === 'lazy-big', null, { timeout: 180000 });
    await page.locator('#go-home').click();
    await page.locator('#home-import').setInputFiles(small);
    await page.waitForFunction(() => window.midas.doc.data.name !== 'lazy-big' && !document.getElementById('busy-overlay'));
    errors.length = 0;
    // An action that waits for every page: nothing of the old file may be among them.
    await page.getByRole('button', { name: 'Components' }).first().click();
    await page.locator('[data-generate-design-system]').click();
    await page.waitForFunction(() => window.midas.doc.data.pages.some(p => p.name === 'Design System'), null, { timeout: 60000 }).catch(async e => { throw new Error(e.message + JSON.stringify([errors.length, errors.slice(0, 3), await page.evaluate(() => ({ name: window.midas.doc.data.name, pages: window.midas.doc.data.pages.map(p => p.name).slice(0, 12), text: document.body.innerText.slice(0, 600), button: !!document.querySelector('[data-generate-design-system]') }))])); });
    await settle(page, 8);
    assert.deepEqual(errors, [], 'no console errors');
});
