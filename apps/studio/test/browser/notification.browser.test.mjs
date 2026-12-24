// Show notification in Play: a Button's click shows the notices of another top-level frame (a Notification and a Message) at their placements, over the frame on
// screen; the Message leaves after its duration, the Notification stays while the pointer holds it, its close takes it away, and its progress bar shrinks.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { ARTIFACTS, ensureDevServers, openImportedFile, launchBrowser, settle } from './harness.mjs';
import { cleanStage, isolatedStage, setProp, templateAlone } from './parity-helpers.mjs';

test('a click shows the notices at their placements; one leaves after its duration, the pointer holds the other, the close takes it away', async t => {
    const stop = await ensureDevServers();
    t.after(stop);
    mkdirSync(ARTIFACTS, { recursive: true });
    const browser = await launchBrowser();
    t.after(() => browser.close());
    const { page, errors } = await openImportedFile(browser, cleanStage(isolatedStage({ name: 'notification.midas', allIcons: true })));
    const button = await templateAlone(page, 'button');
    const notice = await templateAlone(page, 'antd-notification');
    const message = await templateAlone(page, 'antd-message');
    await page.evaluate(id => window.midas.select([id]), notice);
    for (const [name, value] of [['type', 'success'], ['showProgress', true], ['duration', 1.5]]) await setProp(page, name, value);
    await page.evaluate(id => window.midas.select([id]), message);
    await setProp(page, 'duration', 1);
    await page.evaluate(({ button, notice, message }) => window.midas.transaction('Scene', () => {
        const doc = window.midas.doc;
        const frame = (id, name, x, w, h) => doc.add({ id, type: 'frame', name, parentId: null, x, y: 0, w, h, fills: [{ type: 'solid', color: '#f5f5f5', opacity: 1, visible: true }], clip: true, component: false, visible: true, opacity: 1 });
        const screen = frame('screen', 'Screen', 0, 960, 600), notices = frame('notices', 'Notices', 1200, 500, 300);
        const place = (id, parent, x, y) => { const n = doc.get(id); n.parentId = parent; n.x = x; n.y = y; doc.touch(n); };
        place(button, screen.id, 40, 40);
        place(notice, notices.id, 20, 20);
        place(message, notices.id, 20, 220);
        const b = doc.get(button);
        b.prototype = { version: 2, interactions: [{ id: 'show', trigger: { type: 'on-click' }, actions: [{ type: 'show-notification', destinationId: notices.id }] }] };
        doc.refresh(); doc.touch(b);
    }), { button, notice, message });
    const ids = { screen: 'screen' };
    await settle(page, 6);
    // The Prototype tab shows the action with its frame.
    await page.evaluate(id => window.midas.select([id]), button);
    await page.locator('[data-inspector-tab="prototype"]').click();
    await settle(page, 4);
    assert.equal(await page.locator('select[data-pt="action"]').first().inputValue(), 'show-notification');
    assert.equal(await page.locator('select[data-pt="destination"]').first().inputValue(), 'notices');
    await page.locator('#right-panel').screenshot({ path: resolve(ARTIFACTS, 'notification-prototype-panel.png') });
    await page.evaluate(id => window.midas.select([id]), ids.screen);
    await page.locator('#play').click();
    await page.waitForSelector('.play-overlay');
    await page.locator('.play-overlay [aria-label="View options"]').click();
    await page.locator('.play-overlay [data-mode="actual-size"]').click();
    await settle(page, 6);
    assert.equal(await page.locator('.play-notice-layer [data-notice]').count(), 0, 'nothing before the click');

    await page.locator(`.play-overlay .play-stage:not(.play-notice-layer) [data-node-id="${button}"]`).click();
    await settle(page, 4);
    const layer = page.locator('.play-notice-layer');
    const stage = await page.locator('.play-overlay .play-stage:not(.play-notice-layer)').boundingBox();
    const box = sel => layer.locator(sel).boundingBox();
    const n = await box('.antd-notification'), m = await box('.antd-message');
    assert.ok(n && m, 'both notices are shown');
    // antd: the Notification at the top right, 24 from the edges; the Message at the top centre, 8 from the top.
    assert.ok(Math.abs(stage.x + stage.width - (n.x + n.width) - 24) < 1, `the Notification is 24 from the right (${stage.x + stage.width - (n.x + n.width)})`);
    assert.ok(Math.abs(n.y - stage.y - 24) < 1, `the Notification is 24 from the top (${n.y - stage.y})`);
    assert.ok(Math.abs(m.x + m.width / 2 - (stage.x + stage.width / 2)) < 1, 'the Message is centred');
    assert.ok(Math.abs(m.y - stage.y - 8) < 1, `the Message is 8 from the top (${m.y - stage.y})`);
    await page.screenshot({ path: resolve(ARTIFACTS, 'notification-play.png') });
    // Where they meet the Notification is on top, as in antd: the point both cover belongs to it.
    const over = await page.evaluate(([n, m]) => {
        const x = Math.max(n.x, m.x) + 2, y = Math.max(n.y, m.y) + 2;
        return x < Math.min(n.x + n.width, m.x + m.width) && y < Math.min(n.y + n.height, m.y + m.height) ? document.elementFromPoint(x, y)?.closest('.antd-notification, .antd-message')?.className.split(' ')[0] : 'apart';
    }, [n, m]);
    assert.ok(over === 'antd-notification' || over === 'apart', `the Notification is on top (${over})`);
    const z = sel => layer.locator(sel).first().evaluate(el => Number(getComputedStyle(el).zIndex));
    assert.ok(await z('.antd-notification-stack') > await z('.antd-message-stack'), 'its stack is on the higher layer');
    const barAt = () => layer.locator('[data-notice-progress]').evaluate(el => el.getBoundingClientRect().width);
    const full = await barAt();

    // The pointer holds the Notification past its duration; the Message leaves after its own.
    await layer.locator('.antd-notification').hover();
    await page.waitForTimeout(1700);
    assert.equal(await layer.locator('.antd-message').count(), 0, 'the Message left after 1 s');
    assert.equal(await layer.locator('.antd-notification').count(), 1, 'the pointer holds the Notification');
    assert.ok(await barAt() < full, 'the bar shrank while it ran');
    await layer.locator('.antd-notification-closer').click();
    await page.waitForTimeout(600);
    assert.equal(await layer.locator('.antd-notification:visible').count(), 0, 'the close takes it away');

    // antd's stack: four at once pile up, each older one 8 (the stack peek at the middle Size) further down; the pointer spreads them.
    await page.mouse.move(stage.x + 40, stage.y + stage.height - 40);
    for (let i = 0; i < 4; i++) await page.locator(`.play-overlay .play-stage:not(.play-notice-layer) [data-node-id="${button}"]`).click();
    await page.mouse.move(stage.x + 40, stage.y + stage.height - 40);
    await page.waitForTimeout(400);
    const pile = layer.locator('[data-stack="topRight"]');
    assert.notEqual(await pile.getAttribute('data-collapsed'), null, 'four pile up');
    const tops = await pile.locator('.antd-notification').evaluateAll(els => els.map(el => el.getBoundingClientRect().top));
    assert.ok(Math.abs(tops[1] - tops[0] - 8) < 1 && Math.abs(tops[2] - tops[0] - 16) < 1, `each older one peeks 8 lower (${tops.join(', ')})`);
    await page.screenshot({ path: resolve(ARTIFACTS, 'notification-play-stack.png') });
    await pile.locator('.antd-notification').first().hover();
    await page.waitForTimeout(400);
    const spread = await pile.locator('.antd-notification').evaluateAll(els => els.map(el => el.getBoundingClientRect()));
    assert.ok(spread[1].top >= spread[0].bottom, 'the pointer spreads them');
    assert.deepEqual(errors, [], 'console errors');
});
