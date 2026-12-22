// The SVG of a chart's layer specs (chart-nodes.js), for the React export: the canvas and Play draw the same specs as layers. Self-contained: the export embeds this function's source.
export function chartSvgRuntime() {
    const round = value => Math.round(value * 1000) / 1000;

    /** A slice, a ring or a gauge: `start` in degrees from +x, clockwise; sweep and ratio (the hole) as percentages. */
    function arcPath({ x, y, w, arcStart, arcSweep, arcRatio }) {
        const r = w / 2, cx = x + r, cy = y + r, inner = (r * arcRatio) / 100, sweep = Math.min(360, arcSweep * 3.6);
        if (!(sweep > 0)) return '';
        const at = (radius, degrees) => `${round(cx + radius * Math.cos((degrees * Math.PI) / 180))} ${round(cy + radius * Math.sin((degrees * Math.PI) / 180))}`;
        // One SVG arc cannot close on itself: a full circle is two halves.
        const steps = sweep >= 359.999 ? [180, 360] : [sweep];
        const turn = (radius, from, to, clockwise) => `A ${round(radius)} ${round(radius)} 0 ${Math.abs(to - from) > 180 ? 1 : 0} ${clockwise ? 1 : 0} ${at(radius, to)}`;
        const outer = steps.map((end, i) => turn(r, arcStart + (i ? steps[i - 1] : 0), arcStart + end, true)).join(' ');
        const end = arcStart + sweep, back = steps.slice(0, -1).reverse().map(step => arcStart + step).concat(arcStart);
        const hole = inner > 0 ? back.map((to, i) => turn(inner, i ? back[i - 1] : end, to, false)).join(' ') : '';
        if (steps.length > 1) return `M ${at(r, arcStart)} ${outer} Z${inner > 0 ? ` M ${at(inner, end)} ${hole} Z` : ''}`;
        return `M ${at(r, arcStart)} ${outer} ${inner > 0 ? `L ${at(inner, end)} ${hole}` : `L ${round(cx)} ${round(cy)}`} Z`;
    }

    /** A line, an area or a polygon: the points and their handles are relative to the spec's box. */
    function pointsPath({ x, y, points, closed }) {
        const at = p => `${round(x + p.x)} ${round(y + p.y)}`;
        const segment = (a, b) => (a.out || b.in ? `C ${at(a.out ?? a)} ${at(b.in ?? b)} ${at(b)}` : `L ${at(b)}`);
        const parts = points.map((p, i) => (i ? segment(points[i - 1], p) : `M ${at(p)}`));
        if (closed && points.length > 1) parts.push(segment(points[points.length - 1], points[0]), 'Z');
        return parts.join(' ');
    }

    return { arcPath, pointsPath };
}
