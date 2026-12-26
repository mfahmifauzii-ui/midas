// Avatar Group in Play (antd's max.popover): hovering the "+N" shows the hidden Avatars in a panel under it; leaving it hides them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ensureDevServers, openImportedFile, launchBrowser, settle } from './harness.mjs';
import { isolatedStage, setProp, templateAlone } from './parity-helpers.mjs';

test('Avatar Group in Play: the "+N" holds the hidden Avatars in a panel shown on hover', async t => {
    const stop = await ensureDevServers();
    t.after(stop);
    const browser = await launchBrowser();
    t.after(() => browser.close());
    const { page, errors } = await openImportedFile(browser, isolatedStage({ name: 'avatar-group.midas' }));
    await templateAlone(page, 'antd-avatar', { name: 'Avatar' });
    const id = await templateAlone(page, 'antd-avatar-group', { name: 'Avatar Group' });
    await settle(page, 4);
    await page.evaluate(id => window.midas.select([id]), id);
    await setProp(page, 'maxCount', 2);
    await page.evaluate(id => window.midas.transaction('Frame', () => {
        const doc = window.midas.doc, inst = doc.get(id);
        const frame = doc.add({ id: `group-frame-${id}`, type: 'frame', name: 'Frame', parentId: null, x: 0, y: 0, w: 400, h: 240, fills: [], clip: true, component: false });
        inst.parentId = frame.id; inst.x = 100; inst.y = 60; doc.touch(inst);
    }), id);
    await settle(page, 6);
    await page.evaluate(id => window.midas.select([id]), id);
    await page.locator('#play').click();
    await page.waitForSelector('.play-overlay .antd-avatar-group');
    await settle(page, 6);
    const state = () => page.evaluate(() => {
        const root = document.querySelector('.play-overlay .antd-avatar-group'), more = root.querySelector('.antd-avatar-group-moreBox'), panel = more.querySelector('.antd-avatar-group-morePanel');
        const box = root.querySelector('.antd-avatar-group-itemsBox');
        return { shown: [...box.children].filter(c => getComputedStyle(c).display !== 'none').length, text: more.querySelector('.antd-avatar-group-moreText')?.textContent, inPanel: panel?.children.length ?? 0, panelShown: panel ? getComputedStyle(panel).display !== 'none' : false, more: more.getBoundingClientRect().toJSON(), panelRect: panel?.getBoundingClientRect().toJSON() };
    });
    const rest = await state();
    assert.deepEqual([rest.shown, rest.text, rest.inPanel, rest.panelShown], [2, '+2', 2, false], 'two shown, "+2", the two hidden ones wait in the panel');
    await page.mouse.move(rest.more.x + rest.more.width / 2, rest.more.y + rest.more.height / 2);
    await settle(page, 4);
    const hovered = await state();
    assert.equal(hovered.panelShown, true, 'hovering the "+N" shows the panel');
    assert.ok(hovered.panelRect.y >= hovered.more.y + hovered.more.height - 1, 'the panel opens under the "+N"');
    await page.mouse.move(5, 5);
    await settle(page, 4);
    assert.equal((await state()).panelShown, false, 'leaving it hides the panel');
    assert.deepEqual(errors, []);
});
