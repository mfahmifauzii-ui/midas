// A slot of one (a Form Item's Control) is changed from the Behavior tab, not added to: the button names the instance it holds, and picking another
// component puts that one in its place, in the Form Item's Size.
import test from 'node:test';
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { mkdirSync } from 'node:fs';
import { ARTIFACTS, ensureDevServers, openImportedFile, launchBrowser, settle } from './harness.mjs';
import { cleanStage, isolatedStage, templateAlone, setProp } from './parity-helpers.mjs';

test('the Control of a Form Item is changed from the Behavior tab', async t => {
    const stop = await ensureDevServers();
    t.after(stop);
    mkdirSync(ARTIFACTS, { recursive: true });
    const browser = await launchBrowser();
    t.after(() => browser.close());
    const { page, errors } = await openImportedFile(browser, cleanStage(isolatedStage({ allIcons: true, name: 'slot-change.midas' })));
    await templateAlone(page, 'input', { name: 'input' });
    const checkbox = await templateAlone(page, 'checkbox', { name: 'checkbox' });
    const id = await templateAlone(page, 'formitem', { name: 'formitem' });
    await page.evaluate(id => window.midas.select([id]), id);
    await setProp(page, 'size', 'lg');
    const button = page.locator('[data-bp-action="slot-fill"][data-bp-slot="control"]');
    await button.waitFor();
    assert.equal(await button.textContent(), 'input');
    await page.screenshot({ path: resolve(ARTIFACTS, 'slot-change-panel.png') });
    const master = await page.evaluate(id => window.midas.doc.get(id).sourceId, checkbox);
    await button.click();
    await page.locator('[data-ai-search]').fill('checkbox');
    await page.screenshot({ path: resolve(ARTIFACTS, 'slot-change-picker.png') });
    await page.locator(`[data-ai-comp="${master}"]`).click();
    await settle(page, 6);
    const held = await page.evaluate(id => {
        const { doc } = window.midas, slot = doc.descendants(id).find(n => n.propBind?.slot === 'control');
        return doc.children(slot.id).map(c => ({ source: c.sourceId, modes: Object.values(c.varModes ?? {}).map(m => doc.data.variables.collections.flatMap(k => k.modes).find(x => x.id === m)?.name) }));
    }, id);
    assert.equal(held.length, 1);
    assert.equal(held[0].source, master);
    assert.ok(held[0].modes.includes('lg'), JSON.stringify(held[0].modes));
    assert.equal(await button.textContent(), 'checkbox');
    await page.screenshot({ path: resolve(ARTIFACTS, 'slot-change-after.png') });
    assert.deepEqual(errors, []);
});
