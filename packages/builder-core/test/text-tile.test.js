// The tile of a watermark: one SVG of repeated text, rotated, at an opacity.
import test from 'node:test';
import assert from 'node:assert/strict';
import { textTileOf } from '../src/behavior-engine/text-tile.js';

const svgOf = tile => decodeURIComponent(tile.url.slice('data:image/svg+xml;charset=utf-8,'.length));

test('a tile holds the text rotated about its centre, at its opacity and colour, with the gaps around the box', () => {
    const t = textTileOf('Draft', 16, 0, 15, 40, 20, '#112233');
    assert.deepEqual([t.w, t.h], [Math.ceil(5 * 16 * 0.6 + 40), Math.ceil(16 * 1.4 + 20)]);
    const svg = svgOf(t);
    assert.match(svg, /fill="#112233"/);
    assert.match(svg, /fill-opacity="0.15"/);
    assert.match(svg, /rotate\(-0 |rotate\(0 /);
    assert.match(svgOf(textTileOf('Draft', 16, 22, 15, 0, 0, '#000000')), /rotate\(-22 /);
    assert.match(svg, new RegExp(`width="${t.w}" height="${t.h}"`));
});

test('rotating a tile makes room for the turned text', () => {
    const flat = textTileOf('Confidential', 14, 0, 20, 0, 0, '#000000');
    const turned = textTileOf('Confidential', 14, 22, 20, 0, 0, '#000000');
    assert.ok(turned.h > flat.h && turned.w <= flat.w + 14 * 1.4);
});

test('several lines stack, the text is escaped, an empty text or size has no tile, a bad colour falls back to black', () => {
    const t = textTileOf('A & B\n<C>', 10, 0, 100, 0, 0, 'red');
    const svg = svgOf(t);
    assert.match(svg, /A &amp; B/);
    assert.match(svg, /&lt;C&gt;/);
    assert.equal((svg.match(/<tspan /g) ?? []).length, 2);
    assert.match(svg, /fill="#000000"/);
    assert.equal(textTileOf('', 16, 0, 15, 0, 0, '#000'), null);
    assert.equal(textTileOf('x', 0, 0, 15, 0, 0, '#000'), null);
});
