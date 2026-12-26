// The ring sector a percent sweeps (a Progress or a Step's percent ring) as an SVG path, as the canvas draws the arc (geometry/shapes.js arcCommands): from `start` degrees
// clockwise, `share` percent of `span` percent of the circle, a hole of `ratio` percent of the radius, and its ends (antd's strokeLinecap: round half circles across the
// ring, square ones run on by half its width, butt cut straight). Self-contained: the export embeds it (export-sources.js).

/**
 * @param {number} size the box the ring fills
 * @param {number} start degrees clockwise from the right
 * @param {number} ratio the hole, percent of the radius
 * @param {unknown} share percent of the span (0 to 100)
 * @param {number} span percent of the circle the share is of
 * @param {unknown} cap 'round' | 'square' | 'butt'
 */
export function ringSectorPath(size, start, ratio, share, span, cap) {
    const n = Number(share), part = share == null || !Number.isFinite(n) ? 0 : Math.min(100, Math.max(0, n));
    if (part <= 0) return '';
    const r = size / 2, k = ratio / 100, inner = r * k;
    const capR = (1 - k) / 2, ext = cap === 'square' && capR > 0 ? capR / ((1 + k) / 2) : 0;
    const sweep = Math.min(2 * Math.PI - 1e-4, (part * 3.6 * (span / 100) * Math.PI) / 180), a0 = (start * Math.PI) / 180 - ext, a1 = (start * Math.PI) / 180 + sweep + ext;
    // The four corners of the sector: the outer and inner ends at each side.
    const outer0 = `${(r + r * Math.cos(a0)).toFixed(3)} ${(r + r * Math.sin(a0)).toFixed(3)}`, outer1 = `${(r + r * Math.cos(a1)).toFixed(3)} ${(r + r * Math.sin(a1)).toFixed(3)}`;
    const inner0 = `${(r + inner * Math.cos(a0)).toFixed(3)} ${(r + inner * Math.sin(a0)).toFixed(3)}`, inner1 = `${(r + inner * Math.cos(a1)).toFixed(3)} ${(r + inner * Math.sin(a1)).toFixed(3)}`;
    const large = a1 - a0 > Math.PI ? 1 : 0;
    if (cap === 'round' && k > 0) {
        const cr = r * capR;
        return `M ${outer0} A ${r} ${r} 0 ${large} 1 ${outer1} A ${cr} ${cr} 0 0 1 ${inner1} A ${inner} ${inner} 0 ${large} 0 ${inner0} A ${cr} ${cr} 0 0 1 ${outer0} Z`;
    }
    return `M ${outer0} A ${r} ${r} 0 ${large} 1 ${outer1} L ${inner1} A ${inner} ${inner} 0 ${large} 0 ${inner0} Z`;
}

/**
 * A dashboard's open ring (antd's gapDegree and gapPosition): where the ring starts (degrees clockwise from the right) and the share of the circle it spans, the gap
 * centred on its side.
 * @param {unknown} degree the gap in degrees (0 to 295)
 * @param {unknown} position 'bottom' | 'top' | 'left' | 'right'
 */
export function gapArc(degree, position) {
    const n = Number(degree), gap = Number.isFinite(n) ? Math.min(295, Math.max(0, n)) : 75;
    const centre = { bottom: 90, left: 180, top: 270, right: 0 }[String(position)] ?? 90;
    return { start: centre + gap / 2, span: Math.round(((360 - gap) / 360) * 1e4) / 100 };
}
