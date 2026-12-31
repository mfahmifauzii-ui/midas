// Generate Design System on an empty file leaves no problem: the toast names none, and the document check finds none once it is drawn.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { ARTIFACTS, ensureDevServers, openImportedFile, launchBrowser, settle } from './harness.mjs';
import { diagnoseDocument } from '../../../../packages/builder-core/src/index.js';

const FILE = {
    format: 'midas', version: 1, name: 'Problems', pageId: 'p1', assets: {}, variables: { collections: [], items: [] },
    pages: [{ id: 'p1', name: 'Page 1', nodes: [{ id: 'f', type: 'frame', name: 'f', parentId: null, x: 0, y: 0, w: 300, h: 200 }] }]
};

test('generate leaves no problem', { timeout: 500000 }, async t => {
    const stop = await ensureDevServers();
    t.after(stop);
    const browser = await launchBrowser();
    t.after(() => browser.close());
    mkdirSync(ARTIFACTS, { recursive: true });
    const file = resolve(ARTIFACTS, 'design-system-problems.midas');
    writeFileSync(file, JSON.stringify(FILE));
    const { page, errors } = await openImportedFile(browser, file, { dpr: 1 });
    await page.getByRole('button', { name: 'Components' }).first().click();
    await settle(page, 4);
    await page.locator('[data-generate-design-system]').click();
    await page.getByText(/masters created \(\d+ already present\), 0 problems\./).first().waitFor({ timeout: 400000 });
    await settle(page, 30);
    const data = await page.evaluate(() => JSON.parse(JSON.stringify(window.midas.doc.data)));
    const found = diagnoseDocument(data).filter(f => f.severity === 'error' || f.severity === 'warning');
    assert.deepEqual(found.map(f => f.code), []);
    assert.deepEqual(errors, []);
});
