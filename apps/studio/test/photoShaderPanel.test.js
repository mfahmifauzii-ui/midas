import test from 'node:test';
import assert from 'node:assert/strict';
import { fillShaderButtonsHtml, photoTabHtml } from '../src/engine/photoShaderPanel.js';

test('fillShaderButtonsHtml renders compact Bleed-style buttons inside Fill section', () => {
    const empty = fillShaderButtonsHtml({ id: 'r1', type: 'rect' });
    assert.match(empty, /data-open-shader-dialog/);
    assert.match(empty, />Shader</);
    assert.match(empty, /Edit in Photo/);

    const withShader = fillShaderButtonsHtml({ id: 'r2', type: 'rect', liveShader: { id: 'aurora', wgsl: '' } });
    assert.match(withShader, />Edit shader</);
});

test('photoTabHtml renders Bleed Photo mode sections (Histogram, Quick edits, Adjustments, Filters)', () => {
    const html = photoTabHtml({
        id: 'img1',
        type: 'rect',
        photoStack: [{ id: 'exposure', value: 1.2, enabled: true }, { id: 'gaussianBlur', value: 8, enabled: true }],
        photoLut: { id: 'teal-orange' },
    });
    assert.match(html, />Histogram</);
    assert.match(html, />Quick edits</);
    assert.match(html, />Adjustments</);
    assert.match(html, />Filters</);
    assert.match(html, /Select subject/);
    assert.match(html, /Remove BG/);
    assert.match(html, /Teal &amp; Orange/);
    assert.match(html, /data-ph-val="exposure"/);
    assert.match(html, /data-ph-val="gaussianBlur"/);
    assert.doesNotMatch(html, /<ul|<li/);
});
