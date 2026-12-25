// The exported Image and Table Cell, compiled with esbuild and run in Chromium with their stylesheets. Image: a click opens the preview over the window, its toolbar
// zooms and turns the picture, Escape and a click on the mask close it. Table Cell: the funnel opens the filter panel, OK and Reset tell the host and close it, and
// Filtered colours the funnel.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { build } from 'esbuild';
import { ARTIFACTS, ROOT, launchBrowser } from './harness.mjs';
import { generateComponent, componentNameOf } from '../../../../packages/builder-core/src/behavior-engine/codegen.js';
import { TEMPLATES } from '../../../../packages/builder-core/src/behavior-engine/registry.js';
import { modelFor } from '../../../../packages/builder-core/test/helpers/box-template.js';

const DIR = resolve(ARTIFACTS, 'preview-filter-export');

function exportOf(id) {
    const t = TEMPLATES.get(id), m = modelFor(t);
    const out = generateComponent(t, m.binding, m.variables, componentNameOf(t), m.frame, x => m.created.filter(n => n.parentId === x), { composed: x => modelFor(TEMPLATES.get(x)).binding });
    assert.deepEqual(out.problems, []);
    return out.files;
}

test('the exported Image previews, and the exported Table Cell filters through its host', async t => {
    mkdirSync(DIR, { recursive: true });
    const files = { ...exportOf('antd-image'), ...exportOf('antd-image-group'), ...exportOf('antd-table-cell') };
    const css = Object.entries(files).filter(([f]) => f.endsWith('.css')).map(([, text]) => text).join('\n');
    for (const [file, text] of Object.entries(files)) writeFileSync(resolve(DIR, file), file.endsWith('.css') ? '' : text);
    const picture = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="160" height="100"><rect width="160" height="100" fill="#36f"/></svg>');
    writeFileSync(resolve(DIR, 'entry.jsx'), `import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Image } from './Image.tsx';
import { ImageGroup } from './ImageGroup.tsx';
import { TableCell } from './TableCell.tsx';
function App() {
  const [filtered, setFiltered] = useState(false);
  const [log, setLog] = useState([]);
  return <>
    <div style={{ padding: 40 }}><Image id="image" src=${JSON.stringify(picture)} alt="A blue box" /></div>
    <ImageGroup id="group">{['#f00', '#0a0', '#00f'].map((c, i) => <Image key={c} id={'g' + i} width={60} height={60} src={'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="60" height="60"><rect width="60" height="60" fill="' + c + '"/></svg>')} />)}</ImageGroup>
    <div style={{ padding: 40 }}><Image id="broken" src="data:image/png;base64,broken" fallback=${JSON.stringify(picture)} placeholder preview={false} /></div>
    <div style={{ padding: 40, width: 240 }}>
      <TableCell id="cell" header filterable label="Name" filtered={filtered}
        filters={<span id="filters">filters</span>} filterReset={<button id="reset">Reset</button>} filterOk={<button id="ok">OK</button>}
        onFilterConfirm={() => { setFiltered(true); setLog(l => [...l, 'confirm']); }} onFilterReset={() => { setFiltered(false); setLog(l => [...l, 'reset']); }} />
    </div>
    <output id="log">{log.join(',')}</output>
  </>;
}
createRoot(document.getElementById('app')).render(<App />);
`);
    const bundle = await build({ entryPoints: [resolve(DIR, 'entry.jsx')], bundle: true, write: false, format: 'iife', platform: 'browser', jsx: 'automatic', loader: { '.jsx': 'jsx', '.tsx': 'tsx', '.css': 'empty' }, define: { 'process.env.NODE_ENV': '"production"' }, absWorkingDir: ROOT });
    const browser = await launchBrowser();
    t.after(() => browser.close());
    const page = await browser.newPage({ viewport: { width: 1000, height: 700 } });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.setContent('<!doctype html><html><body style="margin:0;font-family:Inter,sans-serif"><div id="app"></div></body></html>');
    await page.addStyleTag({ content: css });
    await page.addScriptTag({ content: bundle.outputFiles[0].text });
    await page.waitForSelector('#image');

    // Image: open, zoom in twice, turn right, Escape; open again, a click on the mask closes.
    const preview = page.locator('.antd-image-preview');
    await page.click('#image');
    assert.equal(await preview.count(), 1, 'a click opens the preview');
    const cover = await preview.boundingBox();
    assert.deepEqual([cover.width, cover.height], [1000, 700], 'the preview covers the window');
    await page.click('[aria-label="zoomIn"]');
    await page.click('[aria-label="zoomIn"]');
    await page.click('[aria-label="rotateRight"]');
    await page.click('[aria-label="flipY"]');
    assert.equal(await page.locator('.antd-image-preview-image').evaluate(i => i.style.transform), 'scale(2, -2) rotate(90deg)');
    await page.screenshot({ path: `${ARTIFACTS}/image-export-preview.png` });
    await page.keyboard.press('Escape');
    assert.equal(await preview.count(), 0, 'Escape closes it');
    await page.click('#image');
    await page.mouse.click(10, 10);
    assert.equal(await preview.count(), 0, 'a click on the mask closes it');

    // A group: the preview opens on the clicked picture and steps through the others.
    await page.click('#g1');
    assert.equal(await page.locator('.antd-image-preview-count').textContent(), '2 / 3');
    await page.click('.antd-image-preview-next');
    assert.equal(await page.locator('.antd-image-preview-count').textContent(), '3 / 3');
    assert.equal(await page.locator('.antd-image-preview-next').isDisabled(), true, 'no further than the last');
    assert.match(await page.locator('.antd-image-preview-image').getAttribute('src'), /%2300f/);
    await page.keyboard.press('ArrowLeft');
    assert.equal(await page.locator('.antd-image-preview-count').textContent(), '2 / 3');
    await page.keyboard.press('Escape');

    // A picture that fails shows its fallback, and the placeholder fill is gone once it settled.
    await page.waitForFunction(() => getComputedStyle(document.querySelector('#broken')).backgroundImage.includes('svg'));
    assert.equal(await page.locator('#broken').evaluate(e => e.hasAttribute('data-image-loading')), false);

    // Table Cell: the funnel opens the panel; OK tells the host and closes; the host's Filtered lights the funnel; Reset clears it.
    const cell = page.locator('#cell');
    const open = () => cell.evaluate(c => c.hasAttribute('data-filter-open'));
    const funnel = () => cell.locator('.antd-table-cell-filterIcon').evaluate(e => getComputedStyle(e).color);
    const rest = await funnel();
    await cell.locator('.antd-table-cell-filterBox').click();
    assert.equal(await open(), true, 'the funnel opens the panel');
    assert.equal(await page.locator('#filters').isVisible(), true);
    await page.click('#ok');
    assert.equal(await open(), false, 'OK closes the panel');
    assert.equal(await cell.evaluate(c => c.hasAttribute('data-filtered')), true);
    assert.notEqual(await funnel(), rest, 'a filtered column lights its funnel');
    await cell.locator('.antd-table-cell-filterBox').click();
    await page.click('#reset');
    assert.equal(await funnel(), rest);
    assert.equal(await page.locator('#log').textContent(), 'confirm,reset');
    assert.deepEqual(errors, [], 'page errors');
});
