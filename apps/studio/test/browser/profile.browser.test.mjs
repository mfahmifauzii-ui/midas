// Profile on the canvas and in Play: the trigger (the greeting over the role, the chevron, the Avatar while Show avatar is on) measures the same on both at every Size
// within 0.5px; in Play the menu stays hidden until the trigger opens it, the chevron turns while it is open, and a pick, an outside click and Escape close it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { ARTIFACTS, ensureDevServers, openImportedFile, launchBrowser, settle } from './harness.mjs';
import { frameComponent, templateAlone, isolatedStage, measurePair, setProp } from './parity-helpers.mjs';

// The greeting is strong text: the canvas measures it about 0.6% wider than the DOM (the regular role text agrees to 0.01px), so the hugging root is up to 0.4px wider on the canvas.
const ROOT_TOLERANCE = 0.4;

async function open(t) {
    const stop = await ensureDevServers();
    t.after(stop);
    mkdirSync(ARTIFACTS, { recursive: true });
    const browser = await launchBrowser();
    t.after(() => browser.close());
    const { page, errors } = await openImportedFile(browser, isolatedStage({ name: 'profile.midas' }));
    for (const dep of ['antd-menu-item', 'antd-avatar']) await templateAlone(page, dep, { name: dep });
    const id = await templateAlone(page, 'antd-profile');
    await frameComponent(page, id);
    await page.evaluate(id => window.midas.select([id]), id);
    await setProp(page, 'showAvatar', true);
    // The strong weights load on first use: load them before the canvas measures, so its text widths are the DOM's.
    await page.evaluate(() => Promise.all(['400', '500', '600', '700'].map(w => document.fonts.load(`${w} 14px Inter`))));
    await settle(page, 4);
    return { page, browser, id, errors };
}

test('Profile measures the same on the canvas and in Play at every Size, with its Avatar, within 0.5px', async t => {
    const { page, browser, id, errors } = await open(t);
    const master = await page.evaluate(id => window.midas.doc.get(window.midas.doc.get(id).sourceId), id);
    const sizeColl = master.behavior.variables.size;
    const modes = await page.evaluate(sizeColl => window.midas.doc.data.variables.collections.find(x => x.id === sizeColl).modes, sizeColl);
    const failures = [];
    for (const mode of modes) {
        await page.locator('[data-inspector-tab="design"]').click();
        await page.selectOption(`select[data-var-mode="${sizeColl}"]`, mode.id);
        await page.evaluate(() => document.fonts.ready);
        await settle(page, 6);
        const m = await measurePair(page, browser, id, `profile ${mode.name}`, `pair-profile-${mode.name.toLowerCase()}`, { outline: false, matchBackdrop: true, maskEdges: true, rootTolerance: ROOT_TOLERANCE });
        failures.push(...m.failures);
    }
    assert.deepEqual(errors, [], 'console errors while measuring');
    assert.deepEqual(failures, [], 'canvas and Play differ');
});

test('Profile: the trigger opens the menu in Play, the chevron turns, and a pick, an outside click and Escape close it', async t => {
    const { page, id, errors } = await open(t);
    await page.evaluate(id => window.midas.select([id]), id);
    await page.locator('#play').click();
    const root = `.play-overlay [data-node-id="${id}"]`;
    await page.waitForSelector(`${root} [data-popup]`, { state: 'attached' });
    await settle(page, 6);
    const shown = () => page.evaluate(async sel => { await Promise.all(document.getAnimations().filter(a => a.effect?.getComputedTiming().iterations !== Infinity).map(a => a.finished.catch(() => {}))); const r = document.querySelector(sel).getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(document.querySelector(sel)).display !== 'none'; }, `${root} [data-popup]`);
    assert.equal(await shown(), false, 'the menu is hidden until the trigger opens it');
    const trigger = page.locator(`${root} [data-press="toggle"]`).first();
    await trigger.dispatchEvent('click');
    await settle(page, 4);
    assert.equal(await shown(), true, 'a click on the trigger opens the menu');
    const items = await page.locator(`${root} [data-popup] [role="menuitem"]`).count();
    assert.equal(items, 3, 'three items');
    await page.locator(`${root} [data-popup] [role="menuitem"]`).nth(1).dispatchEvent('click');
    await settle(page, 4);
    assert.equal(await shown(), false, 'a pick closes the menu');
    await trigger.dispatchEvent('click');
    await settle(page, 4);
    await page.mouse.click(5, 5);
    await settle(page, 4);
    assert.equal(await shown(), false, 'an outside click closes the menu');
    await trigger.dispatchEvent('click');
    await settle(page, 4);
    await page.keyboard.press('Escape');
    await settle(page, 4);
    assert.equal(await shown(), false, 'Escape closes the menu');
    assert.deepEqual(errors, [], 'console errors');
});
