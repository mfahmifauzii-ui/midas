// A tile of repeated text (a Watermark): one SVG that draws the text rotated about its centre, at an opacity, with gaps around it, as a data URL a background repeats. The function stands
// alone (no import, no outer name), because the export embeds its source text; Play and the studio call it too, so the three draw one tile.

/**
 * The tile of a text: its size in px and the SVG as a data URL. The text's box is estimated from its length and size (0.6 em a character, 1.4 em a line); the tile holds that box turned by
 * `tilt` degrees, plus the gaps. An empty text has no tile (null).
 * @param {string} text
 * @param {number} size the font size in px
 * @param {number} tilt degrees, turned counter-clockwise (a prop is a whole number, 0 or more)
 * @param {number} opacity 0 to 100
 * @param {number} gapX
 * @param {number} gapY
 * @param {string} color a hex colour
 * @returns {{ url: string, w: number, h: number } | null}
 */
export function textTileOf(text, size, tilt, opacity, gapX, gapY, color) {
    const lines = String(text ?? '').split('\n').filter(line => line !== '');
    if (!lines.length || !(size > 0)) return null;
    const width = Math.max(...lines.map(line => line.length)) * size * 0.6, height = lines.length * size * 1.4;
    const angle = (Number(tilt) || 0) * Math.PI / 180, cos = Math.abs(Math.cos(angle)), sin = Math.abs(Math.sin(angle));
    const w = Math.ceil(width * cos + height * sin + (Number(gapX) || 0)), h = Math.ceil(width * sin + height * cos + (Number(gapY) || 0));
    const esc = line => line.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const top = h / 2 - ((lines.length - 1) * size * 1.4) / 2;
    const spans = lines.map((line, i) => `<tspan x="${w / 2}" y="${Math.round((top + i * size * 1.4) * 100) / 100}">${esc(line)}</tspan>`).join('');
    const fill = /^#[0-9a-fA-F]{3,8}$/.test(String(color)) ? color : '#000000';
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><text text-anchor="middle" dominant-baseline="central" font-family="sans-serif" font-size="${size}" fill="${fill}" fill-opacity="${Math.min(100, Math.max(0, Number(opacity) || 0)) / 100}" transform="rotate(${-(Number(tilt) || 0)} ${w / 2} ${h / 2})">${spans}</text></svg>`;
    return { url: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`, w, h };
}
