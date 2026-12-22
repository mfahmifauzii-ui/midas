// The fill serializers an export carries: a per-instance gradient or pattern struct as one CSS background layer. Pure and self-contained: the export embeds each one's source
// (export-sources.js) and unit tests call them directly.

/**
 * A per-instance gradient struct as one CSS background layer: the same shapes the one pure gradient function draws (a plain linear gradient is CSS;
 * angular is conic from its axis; a handled or many-stop linear, radial or diamond is an SVG gradient in the layer's unit space), so the export draws
 * what the canvas holds. Emitted into the component source (the export is standalone); unit tests call it directly against the canvas strings.
 * @param {{ type?: string, angle?: number, stops?: { pos: number, color: string, alpha?: number }[], handles?: { a?: { x: number, y: number }, b?: { x: number, y: number }, c?: { x: number, y: number } } } | undefined} g
 * @returns {string | undefined}
 */
export function gradientLayerOf(g) {
    if (!g) return undefined;
    const stops = [...(g.stops || [])].sort((a, b) => a.pos - b.pos);
    const list = stops.length >= 2 ? stops : [{ pos: 0, color: '#d9d9d9' }, { pos: 1, color: '#ffffff' }];
    const alpha = (c, a) => (a === undefined || a >= 1 ? c : /^#[0-9a-f]{6}$/i.test(c) ? `${c}${Math.round(a * 255).toString(16).padStart(2, '0')}` : `color-mix(in srgb, ${c} ${Math.round(a * 100)}%, transparent)`);
    const css = list.map(s => `${alpha(s.color, s.alpha)} ${Math.round(s.pos * 10000) / 100}%`).join(', ');
    const plain = list.map(s => alpha(s.color, s.alpha)).join(', ');
    const type = g.type || 'linear';
    if (type === 'linear' && list.length <= 2 && !g.handles && !list.some(s => (s.alpha ?? 1) < 1)) return `linear-gradient(${(g.angle ?? 90) + 90}deg, ${plain})`;
    if (type === 'angular') {
        const a = g.handles?.a ?? { x: 0.5, y: 0.5 }, b = g.handles?.b ?? { x: 1, y: 0.5 };
        const from = Math.round((Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI + 90) * 100) / 100;
        return `conic-gradient(from ${from}deg at ${Math.round(a.x * 10000) / 100}% ${Math.round(a.y * 10000) / 100}%, ${css})`;
    }
    const svgStops = list.map(s => `<stop offset="${s.pos}" stop-color="${s.color}"${(s.alpha ?? 1) < 1 ? ` stop-opacity="${s.alpha}"` : ''}/>`).join('');
    const a = type === 'linear' ? g.handles?.a ?? { x: 0, y: 0.5 } : g.handles?.a ?? { x: 0.5, y: 0.5 };
    const b = type === 'linear' ? g.handles?.b ?? { x: 1, y: 0.5 } : g.handles?.b ?? { x: 1, y: 0.5 };
    const c = g.handles?.c ?? { x: 0.5, y: 1 };
    const gradient = type === 'linear'
        ? `<linearGradient id="g" x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}">${svgStops}</linearGradient>`
        : `<radialGradient id="g" cx="0" cy="0" r="${type === 'diamond' ? 1.2 : 1}" gradientTransform="matrix(${b.x - a.x} ${b.y - a.y} ${c.x - a.x} ${c.y - a.y} ${a.x} ${a.y})">${svgStops}</radialGradient>`;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1" preserveAspectRatio="none"><defs>${gradient}</defs><rect x="-1000" y="-1000" width="2001" height="2001" fill="url(#g)"/></svg>`;
    return `url("data:image/svg+xml,${encodeURIComponent(svg)}") 0 0 / 100% 100% no-repeat`;
}

/**
 * A per-instance pattern struct as one CSS background layer: one SVG tile repeated at its tile size (the recorded natural size times the scale,
 * stepped by the spacing percentages, a doubled row or column for the hexagonal types), positioned by the 9-point alignment; without a natural size the raw picture repeats at the
 * scale. The same numbers the canvas tile loop and the one pure pattern function read. Emitted into the component source; unit tests call it directly.
 * @param {{ source?: string, tileType?: string, scale?: number, spacingX?: number, spacingY?: number, align?: string, iw?: number, ih?: number } | undefined} p
 * @returns {string | undefined}
 */
export function patternLayerOf(p) {
    if (!p || !p.source) return undefined;
    const scale = p.scale || 1;
    const position = { 'top-left': '0% 0%', top: '50% 0%', 'top-right': '100% 0%', left: '0% 50%', center: '50% 50%', right: '100% 50%', 'bottom-left': '0% 100%', bottom: '50% 100%', 'bottom-right': '100% 100%' }[p.align || ''] || '0 0';
    const src = String(p.source).replace(/"/g, '%22');
    if (p.iw && p.ih) {
        const tileW = Math.round(p.iw * scale * 100) / 100, tileH = Math.round(p.ih * scale * 100) / 100;
        const stepX = Math.round(tileW * (1 + (p.spacingX || 0) / 100) * 100) / 100, stepY = Math.round(tileH * (1 + (p.spacingY || 0) / 100) * 100) / 100;
        const hex = p.tileType === 'HORIZONTAL_HEXAGONAL', vex = p.tileType === 'VERTICAL_HEXAGONAL', W = vex ? stepX * 2 : stepX, H = hex ? stepY * 2 : stepY;
        const img = (x, y) => `<image href="${src}" x="${x}" y="${y}" width="${tileW}" height="${tileH}"/>`;
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${hex ? img(0, 0) + img(stepX / 2, stepY) : vex ? img(0, 0) + img(stepX, stepY / 2) : img(0, 0)}</svg>`;
        return `url("data:image/svg+xml,${encodeURIComponent(svg)}") ${position} / ${Math.round(W * 100) / 100}px ${Math.round(H * 100) / 100}px repeat`;
    }
    const size = scale !== 1 ? ` / ${Math.round(scale * 10000) / 100}%` : '';
    return `url("${src}") ${position}${size} repeat`;
}
