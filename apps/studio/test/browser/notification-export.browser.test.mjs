// The exported Notification and Message, used as antd's are: a page calls `useNotification()` / `useMessage()`, draws the holder, and opens notices from a click.
// Compiled with esbuild and run in Chromium on a blank page with the exported stylesheets: the stack stands at its placement, a notice leaves after its duration, the
// pointer holds one that pauses, its progress bar runs, and its close takes it away.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { build } from 'esbuild';
import { ARTIFACTS, ROOT, launchBrowser } from './harness.mjs';
import { generateComponent, componentNameOf } from '../../../../packages/builder-core/src/behavior-engine/codegen.js';
import { TEMPLATES } from '../../../../packages/builder-core/src/behavior-engine/registry.js';
import { modelFor } from '../../../../packages/builder-core/test/helpers/box-template.js';

const DIR = resolve(ARTIFACTS, 'notice-export');

/** The export of a template over the engine tests' model: its files, and the mode id of its default Size. */
function exportOf(id) {
    const t = TEMPLATES.get(id), m = modelFor(t);
    const out = generateComponent(t, m.binding, m.variables, componentNameOf(t), m.frame, x => m.created.filter(n => n.parentId === x), { composed: x => modelFor(TEMPLATES.get(x)).binding });
    assert.deepEqual(out.problems, []);
    return out.files;
}

test('the exported hooks open notices at their placements; one leaves after its duration, the pointer holds the other, the close takes it away', async t => {
    mkdirSync(DIR, { recursive: true });
    const files = { ...exportOf('antd-notification'), ...exportOf('antd-message') };
    const css = Object.entries(files).filter(([f]) => f.endsWith('.css')).map(([, text]) => text).join('\n');
    for (const [file, text] of Object.entries(files)) writeFileSync(resolve(DIR, file), file.endsWith('.css') ? '' : text);
    writeFileSync(resolve(DIR, 'entry.jsx'), `import React from 'react';
import { createRoot } from 'react-dom/client';
import { useNotification } from './Notification.tsx';
import { useMessage } from './Message.tsx';
function App() {
  const [api, holder] = useNotification();
  const [message, messageHolder] = useMessage();
  return <>
    <button id="open" onClick={() => api.success({ label: 'Saved', description: 'Your changes are saved.', duration: 1.5, showProgress: true })}>Open</button>
    <button id="message" onClick={() => message.info('Hello', 1)}>Message</button>
    <button id="bottom" onClick={() => api.open({ label: 'Bottom left', placement: 'bottomLeft', duration: 0 })}>Bottom</button>
    {holder}{messageHolder}
  </>;
}
createRoot(document.getElementById('app')).render(<App />);
`);
    const bundle = await build({ entryPoints: [resolve(DIR, 'entry.jsx')], bundle: true, write: false, format: 'iife', platform: 'browser', jsx: 'automatic', loader: { '.jsx': 'jsx', '.tsx': 'tsx', '.css': 'empty' }, define: { 'process.env.NODE_ENV': '"production"' }, absWorkingDir: ROOT });
    const browser = await launchBrowser();
    t.after(() => browser.close());
    const page = await browser.newPage({ viewport: { width: 1200, height: 800 } });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.setContent('<!doctype html><html><body style="margin:0;font-family:Inter,sans-serif"><div id="app"></div></body></html>');
    await page.addStyleTag({ content: css });
    await page.addScriptTag({ content: bundle.outputFiles[0].text });
    await page.waitForSelector('#open');

    await page.click('#open');
    await page.click('#message');
    await page.click('#bottom');
    await page.waitForTimeout(100);
    const box = sel => page.locator(sel).first().boundingBox();
    const n = await box('[data-stack="topRight"] .antd-notification'), m = await box('[data-stack="top"] .antd-message'), b = await box('[data-stack="bottomLeft"] .antd-notification');
    assert.ok(n && m && b, 'the three are shown');
    // Each stands off its edge by its own inset token: 24 for a Notification, 8 for a Message (the model's middle Size).
    assert.ok(Math.abs(1200 - (n.x + n.width) - 24) < 1 && Math.abs(n.y - 24) < 1, `top right at 24 (${1200 - (n.x + n.width)}, ${n.y})`);
    assert.ok(Math.abs(m.x + m.width / 2 - 600) < 1 && Math.abs(m.y - 8) < 1, `top centre at 8 (${m.y})`);
    assert.ok(Math.abs(b.x - 24) < 1 && Math.abs(800 - (b.y + b.height) - 24) < 1, `bottom left at 24 (${b.x}, ${800 - (b.y + b.height)})`);
    assert.equal(await page.locator('.antd-notification-progressBar').count(), 1, 'the bar of the one that shows progress');
    assert.match(await page.locator('.antd-notification-progressBar').evaluate(el => getComputedStyle(el).animationName), /antd-notification-progress/);
    await page.screenshot({ path: resolve(ARTIFACTS, 'notification-export.png') });
    // antd: a notification stands above a message where the two meet (a narrow window); each stack is on its own Z-index layer.
    const z = sel => page.locator(sel).first().evaluate(el => Number(getComputedStyle(el).zIndex));
    assert.ok(await z('.antd-notification-stack') > await z('.antd-message-stack'), 'the Notification is above the Message');

    // The pointer holds the top right one past its 1.5 s; the Message leaves after its 1 s.
    await page.hover('[data-stack="topRight"] .antd-notification');
    await page.waitForTimeout(1800);
    assert.equal(await page.locator('.antd-message').count(), 0, 'the Message left');
    assert.equal(await page.locator('[data-stack="topRight"] .antd-notification').count(), 1, 'the pointer holds the Notification');
    assert.equal(await page.locator('.antd-notification-progressBar').evaluate(el => getComputedStyle(el).animationPlayState), 'paused', 'its bar stops');
    // The clock goes on from where it stopped (about 1.3 s were left), not from the start.
    await page.mouse.move(600, 400);
    await page.waitForTimeout(600);
    assert.equal(await page.locator('[data-stack="topRight"] .antd-notification').count(), 1, 'still there: time was left');
    await page.waitForTimeout(1000);
    assert.equal(await page.locator('[data-stack="topRight"] .antd-notification').count(), 0, 'it leaves once its time is spent');
    // A duration of 0 stays until it is closed.
    assert.equal(await page.locator('[data-stack="bottomLeft"] .antd-notification').count(), 1);
    await page.click('[data-stack="bottomLeft"] .antd-notification-closer');
    await page.waitForTimeout(100);
    assert.equal(await page.locator('.antd-notification').count(), 0, 'the close takes it away');

    // antd's stack: past 3 at a placement they pile up, the newest in front, each older one a peek (8, the model's middle Size) further from the edge, the fourth hidden;
    // the pointer spreads them.
    await page.mouse.move(600, 300);
    for (let i = 0; i < 4; i++) await page.click('#bottom');
    await page.mouse.move(600, 300);
    await page.waitForTimeout(400);
    const pile = page.locator('[data-stack="bottomLeft"]');
    assert.notEqual(await pile.getAttribute('data-collapsed'), null, 'four pile up');
    const boxes = () => pile.locator('.antd-notification').evaluateAll(els => els.map(el => { const r = el.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, opacity: getComputedStyle(el).opacity }; }));
    const piled = await boxes();
    assert.ok(Math.abs(piled[0].bottom - piled[1].bottom - 8) < 1, `the second peeks 8 above the first (${piled[0].bottom - piled[1].bottom})`);
    assert.ok(Math.abs(piled[0].bottom - piled[2].bottom - 16) < 1, 'the third 16');
    assert.equal(piled[3].opacity, '0', 'the fourth is hidden');
    await page.screenshot({ path: resolve(ARTIFACTS, 'notification-export-stack.png') });
    await pile.locator('.antd-notification').first().hover();
    await page.waitForTimeout(400);
    const spread = await boxes();
    assert.ok(spread[1].bottom <= spread[0].top, 'the pointer spreads them');
    assert.equal(spread[3].opacity, '1');
    assert.deepEqual(errors, []);
});
