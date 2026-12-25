// Ratio widths (a template's `ratio`): a slider's filled part is as wide as its share of the track. The node model has no percentage width, so the studio writes the share as px
// on the layer (the track's width less the thumbs' room, times the share) every time the props are written; the export writes the same share as a custom property and the
// stylesheet takes it of the same room. The share is computed here, once, for both.

/** Where `value` sits between `min` and `max`, from 0 to 1 (0 for an empty or backwards span, and for a value that is not a number). */
export function shareOf(value, min, max) {
    const span = Number(max) - Number(min);
    if (!(span > 0) || !Number.isFinite(Number(value))) return 0;
    return Math.min(1, Math.max(0, (Number(value) - Number(min)) / span));
}

/** The share a layer covers: from `from` to `to` on the scale, 0 when it would run backwards. */
export function ratioShare({ from, to, min, max }) {
    return Math.max(0, Math.round((shareOf(to, min, max) - shareOf(from, min, max)) * 1e6) / 1e6);
}

/**
 * The width in px of a layer that covers `ratioShare`: the share of the track's width less the room the thumbs take, to two decimals.
 * @param {{ from: number, to: number, min: number, max: number, total: number, reserve: number }} spec
 */
export function ratioPx({ from, to, min, max, total, reserve }) {
    return Math.round(ratioShare({ from, to, min, max }) * Math.max(0, total - reserve) * 100) / 100;
}

/** A bound of a ratio's scale (`ratio.min`, `ratio.max`): a fixed number, or the value of the number prop it names. */
export const ratioBound = (bound, props) => (typeof bound === 'number' ? bound : props[bound]);

/**
 * The ways a template's ratio is drawn: along its rail's width, and, when it has one, the vertical way (`ratio.vertical`: another rail and thumb, the same scale, whose
 * layers take a share of the rail's height) while its boolean prop holds (a vertical Slider).
 * @param {any} ratio the template's `ratio`
 * @returns {{ rail?: string, thumb?: string, double?: string, layers: any[], axis: 'width' | 'height', when?: string }[]}
 */
export function ratioSpecsOf(ratio) {
    if (!ratio) return [];
    const across = { rail: ratio.rail, thumb: ratio.thumb, double: ratio.double, layers: ratio.layers, axis: /** @type {const} */ ('width') };
    if (!ratio.vertical) return [across];
    const v = ratio.vertical;
    return [across, { rail: v.rail, thumb: v.thumb, double: ratio.double, layers: v.layers, axis: /** @type {const} */ ('height'), when: v.when }];
}

/** The way a ratio is drawn at these props: the vertical one while its prop holds, else along the width. */
export function activeRatioSpec(ratio, props) {
    const specs = ratioSpecsOf(ratio);
    return specs.find(s => s.when !== undefined && props[s.when] === true) ?? specs[0];
}
