// Popconfirm in Play: the trigger opens the panel, Cancel and OK close it, a disabled one never opens; okText and okType reach the OK Button on the canvas.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ensureDevServers, openImportedFile, launchBrowser, settle } from './harness.mjs';
import { isolatedStage, setProp, templateAlone } from './parity-helpers.mjs';

const panelShown = page => page.evaluate(async () => {
    await Promise.all(document.getAnimations().filter(a => a.effect?.getComputedTiming().iterations !== Infinity).map(a => a.finished.catch(() => {})));
    const box = document.querySelector('.play-overlay [data-popup]');
    return !!box && getComputedStyle(box).display !== 'none';
});

test('Popconfirm: the composed Buttons follow its props, and Play opens and closes the panel', async t => {
    const stop = await ensureDevServers();
    t.after(stop);
    const browser = await launchBrowser();
    t.after(() => browser.close());
    const { page, errors } = await openImportedFile(browser, isolatedStage({ name: 'popconfirm.midas', allIcons: true }));
    await templateAlone(page, 'button', { name: 'Button' });
    const id = await templateAlone(page, 'antd-popconfirm', { name: 'Popconfirm', w: 400, h: 300 });
    await setProp(page, 'okText', 'Yes');
    await setProp(page, 'okType', 'dashed');
    await settle(page, 4);
    const buttons = await page.evaluate(id => window.midas.doc.descendants(id).filter(n => n.isInstance).map(n => ({ label: n.behavior?.props?.label, modes: Object.values(n.varModes ?? {}) })), id);
    assert.deepEqual(buttons.map(b => b.label).filter(Boolean), ['Delete', 'Cancel', 'Yes'], 'the trigger, Cancel and OK, in order');

    const look = await page.evaluate(id => {
        const ok = window.midas.doc.descendants(id).filter(n => n.isInstance && n.behavior?.props?.label === 'Yes')[0];
        const master = window.midas.componentById(ok.sourceId) ?? window.midas.doc.data.pages.flatMap(p => p.nodes).find(n => n.id === ok.sourceId);
        return Object.fromEntries(['variant', 'color'].map(prop => { const c = window.midas.doc.data.variables.collections.find(x => x.id === master.behavior.variables[prop]); return [prop, c.modes.find(m => m.id === ok.varModes?.[c.id])?.name]; }));
    }, id);
    assert.deepEqual(look, { variant: 'Dashed', color: 'Default' }, 'okType sets the OK Button\'s Variant and Color');
    await page.evaluate(id => window.midas.transaction('Frame it', () => {
        const doc = window.midas.doc, inst = doc.get(id);
        const frame = doc.add({ id: 'popconfirm-frame', type: 'frame', name: 'Frame', parentId: null, x: 0, y: 0, w: 480, h: 360, fills: [], clip: true, component: false });
        inst.parentId = frame.id; inst.x = 160; inst.y = 200;
        doc.touch(inst);
    }), id);
    await settle(page, 6);
    await page.evaluate(id => window.midas.select([id]), id);
    await page.locator('#play').click();
    await page.waitForSelector('.play-overlay [data-popup]', { state: 'attached' });
    const trigger = page.locator('.play-overlay [data-press="toggle"]').first();
    assert.equal(await panelShown(page), false, 'closed at first');
    for (const [label, name] of [['Cancel', 'cancel'], ['Yes', 'ok']]) {
        await trigger.click();
        assert.equal(await panelShown(page), true, `open before ${name}`);
        if (name === 'ok') await page.screenshot({ path: '../../.artifacts/popconfirm-play.png' });
        await page.locator('.play-overlay [data-popup-close]', { hasText: label }).click();
        await settle(page, 2);
        assert.equal(await panelShown(page), false, `${name} closes it`);
    }
    await page.evaluate(() => { const o = document.querySelector('.play-overlay'); o.tabIndex = -1; o.focus({ preventScroll: true }); });
    await page.keyboard.press('Escape');
    await page.waitForSelector('.play-overlay', { state: 'detached' });

    // trigger: hover and contextMenu open without a click, and the pointer may cross to the OK Button.
    for (const trigger of ['hover', 'contextMenu']) {
        await page.evaluate(id => window.midas.select([id]), id);
        await setProp(page, 'trigger', trigger);
        await page.locator('#play').click();
        await page.waitForSelector('.play-overlay [data-popup]', { state: 'attached' });
        const button = page.locator('.play-overlay .antd-popconfirm-trigger');
        if (trigger === 'hover') await button.hover(); else await button.click({ button: 'right' });
        await settle(page, 2);
        assert.equal(await panelShown(page), true, `${trigger} opens it`);
        const ok = await page.locator('.play-overlay [data-popup-close]', { hasText: 'Yes' }).boundingBox();
        await page.mouse.move(ok.x + ok.width / 2, ok.y + ok.height / 2, { steps: 20 });
        assert.equal(await panelShown(page), true, `${trigger}: still open with the pointer on OK`);
        await page.mouse.click(ok.x + ok.width / 2, ok.y + ok.height / 2);
        await page.mouse.move(2, 2);
        await settle(page, 2);
        assert.equal(await panelShown(page), false, `${trigger}: OK closes it`);
        await page.evaluate(() => { const o = document.querySelector('.play-overlay'); o.tabIndex = -1; o.focus({ preventScroll: true }); });
        await page.keyboard.press('Escape');
        await page.waitForSelector('.play-overlay', { state: 'detached' });
    }

    await page.evaluate(id => window.midas.select([id]), id);
    await setProp(page, 'trigger', 'click');
    await setProp(page, 'disabled', true);
    await page.locator('#play').click();
    await page.waitForSelector('.play-overlay [data-popup]', { state: 'attached' });
    await page.locator('.play-overlay .antd-popconfirm-trigger').click();
    await settle(page, 2);
    assert.equal(await panelShown(page), false, 'a disabled Popconfirm does not open');
    assert.deepEqual(errors, []);
});
