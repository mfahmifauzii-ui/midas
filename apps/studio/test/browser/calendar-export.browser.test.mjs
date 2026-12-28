// The exported Calendar as antd's Calendar, compiled with esbuild and run in Chromium with its stylesheets: it draws its own grid of Calendar Rows and Day Cells and
// holds its view and value. A Calendar alone has antd's header (a year Select, a month Select, a Month | Year switch) whose picks move the view; a day picked is the value
// (onChange, onSelect); in a picker's panel (embedded) the arrows and the title move the view (onPanelChange). The templates share one set of variables, as in a file.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { build } from 'esbuild';
import { ARTIFACTS, ROOT, launchBrowser } from './harness.mjs';
import { generateComponent, componentNameOf } from '../../../../packages/builder-core/src/behavior-engine/codegen.js';
import { TEMPLATES } from '../../../../packages/builder-core/src/behavior-engine/registry.js';
import { modelFor } from '../../../../packages/builder-core/test/helpers/box-template.js';

const DIR = resolve(ARTIFACTS, 'calendar-export');
const IDS = ['antd-calendar', 'antd-calendar-row', 'antd-day-cell', 'antd-select', 'antd-select-option', 'antd-tag', 'antd-radio-group', 'radio'];
const models = Object.fromEntries(IDS.map(id => [id, modelFor(TEMPLATES.get(id))]));
const variables = { collections: IDS.flatMap(id => models[id].variables.collections), items: IDS.flatMap(id => models[id].variables.items) };

function exportOf(id) {
    const t = TEMPLATES.get(id), m = models[id];
    const out = generateComponent(t, m.binding, variables, componentNameOf(t), m.frame, x => m.created.filter(n => n.parentId === x), { composed: x => models[x]?.binding });
    assert.deepEqual(out.problems, []);
    return out.files;
}

let page, browser;
test.after(() => browser?.close());
test.before(async () => {
    mkdirSync(DIR, { recursive: true });
    const files = Object.assign({}, ...IDS.map(exportOf));
    const css = Object.entries(files).filter(([f]) => f.endsWith('.css')).map(([, text]) => text).join('\n');
    for (const [file, text] of Object.entries(files)) writeFileSync(resolve(DIR, file), file.endsWith('.css') ? '' : text);
    writeFileSync(resolve(DIR, 'entry.jsx'), `import React from 'react';
import { createRoot } from 'react-dom/client';
import { Calendar } from './Calendar.tsx';
window.events = [];
const log = (kind) => (...args) => window.events.push(JSON.stringify([kind, ...args]));
createRoot(document.getElementById('app')).render(<div style={{ padding: 40, display: 'flex', gap: 40, flexDirection: 'column' }}>
  <Calendar id="mini" fullscreen={false} year={2026} month={12} defaultValue="2026-12-13" onChange={log('change')} onSelect={log('select')} onPanelChange={log('panel')} disabledDate={d => d === '2025-03-21'} />
  <Calendar id="panel" embedded year={2026} month={12} onPanelChange={log('panel')} onChange={log('change')} />
  <Calendar id="ranged" embedded year={2026} month={12} validRange={['2026-12-10', '2026-12-20']} />
</div>);
`);
    const bundle = await build({ entryPoints: [resolve(DIR, 'entry.jsx')], bundle: true, write: false, format: 'iife', platform: 'browser', jsx: 'automatic', loader: { '.jsx': 'jsx', '.tsx': 'tsx', '.ts': 'ts', '.css': 'empty' }, define: { 'process.env.NODE_ENV': '"production"' }, absWorkingDir: ROOT });
    browser = await launchBrowser();
    page = await browser.newPage({ viewport: { width: 900, height: 1400 } });
    page.errors = [];
    page.on('pageerror', e => page.errors.push(e.message));
    await page.setContent('<!doctype html><html><body style="margin:0;font-family:Inter,sans-serif"><div id="app"></div></body></html>');
    await page.addStyleTag({ content: css });
    await page.addScriptTag({ content: bundle.outputFiles[0].text });
    await page.waitForSelector('#mini');
    await page.screenshot({ path: resolve(DIR, 'calendar-export.png') });
});

const events = () => page.evaluate(() => window.events.splice(0).map(e => JSON.parse(e)));
const cells = id => page.locator(`#${id} .antd-day-cell`);
const firstDay = id => cells(id).evaluateAll(list => list.find(n => !n.hasAttribute('data-outside'))?.getAttribute('data-value'));
/** Opens a header Select and picks the option that says `text`. */
async function pick(id, box, text) {
    await page.locator(`#${id} .antd-calendar-${box} .antd-select-trigger`).click();
    await page.locator(`#${id} .antd-calendar-${box} .antd-select-option`).filter({ hasText: new RegExp(`^${text}$`) }).click();
}

test("a Calendar alone draws its grid and antd's header; a year or a month picked moves the view and the date", async () => {
    assert.equal(await cells('mini').count(), 42, 'six weeks of seven days');
    assert.equal(await firstDay('mini'), '2026-12-01');
    assert.equal(await page.locator('#mini .antd-day-cell[data-selected]').getAttribute('data-value'), '2026-12-13');
    assert.equal(await page.locator('#mini .antd-calendar-yearSelect .antd-select-option').count(), 20, "antd's twenty years");
    await pick('mini', 'yearSelect', '2025');
    assert.equal(await firstDay('mini'), '2025-12-01');
    assert.deepEqual(await events(), [['change', '2025-12-13'], ['select', '2025-12-13', { source: 'year' }], ['panel', { year: 2025, month: 12 }, 'date']]);
    await pick('mini', 'monthSelect', 'Mar');
    assert.equal(await firstDay('mini'), '2025-03-01');
    await events();
    await cells('mini').filter({ hasText: /^20$/ }).first().click();
    assert.deepEqual(await events(), [['change', '2025-03-20'], ['select', '2025-03-20', { source: 'date' }]]);
    // antd's disabledDate: that day is disabled and takes no pick.
    const off = page.locator('#mini .antd-day-cell[data-value="2025-03-21"]');
    assert.equal(await off.getAttribute('aria-disabled'), 'true');
    await off.click({ force: true });
    assert.deepEqual(await events(), []);
    assert.equal(page.errors.length, 0, page.errors.join('\n'));
});

test('the Month | Year switch shows the months; a month picked there is the view and the date, and the view stays', async () => {
    await page.locator('#mini .antd-calendar-modeSwitch .radio').filter({ hasText: 'Year' }).click();
    assert.equal(await cells('mini').count(), 12);
    assert.equal(await page.locator('#mini .antd-calendar-monthSelect').count(), 0, 'the month Select is for the days only');
    assert.deepEqual((await events()).at(-1), ['panel', { year: 2025, month: 3 }, 'month']);
    await cells('mini').filter({ hasText: 'Jun' }).click();
    assert.equal(await cells('mini').count(), 12, 'the view stays on the months');
    assert.deepEqual(await events(), [['change', '2025-06-20'], ['select', '2025-06-20', { source: 'month' }], ['panel', { year: 2025, month: 6 }, 'month']]);
    await page.locator('#mini .antd-calendar-modeSwitch .radio').filter({ hasText: 'Month' }).click();
    assert.equal(await firstDay('mini'), '2025-06-01');
});

test("in a picker's panel the arrows and the title move the view; a month picked in the month view goes back to the days", async () => {
    const title = () => page.locator('#panel .antd-calendar-title').textContent();
    await events();
    assert.equal(await title(), 'Dec 2026');
    await page.locator('#panel .antd-calendar-nextBox').click();
    assert.equal(await title(), 'Jan 2027');
    await page.locator('#panel .antd-calendar-superPrevBox').click();
    assert.equal(await title(), 'Jan 2026');
    await page.locator('#panel .antd-calendar-titleBox').click();
    assert.equal(await title(), '2026');
    assert.equal(await cells('panel').count(), 12);
    await cells('panel').filter({ hasText: 'Apr' }).click();
    assert.equal(await title(), 'Apr 2026');
    assert.deepEqual((await events()).map(e => e[0]), ['panel', 'panel', 'panel', 'panel']);
    assert.equal(page.errors.length, 0, page.errors.join('\n'));
});

test('validRange offers only the days between its two dates', async () => {
    const off = day => page.locator(`#ranged .antd-day-cell[data-value="${day}"]`).getAttribute('aria-disabled');
    assert.equal(await off('2026-12-09'), 'true');
    assert.equal(await off('2026-12-10'), null);
    assert.equal(await off('2026-12-21'), 'true');
});
