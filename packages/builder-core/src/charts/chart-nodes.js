// Chart marks as layers (Modula WDS Chart): the pure half of the studio's chart sync. Each mark of chartMarks becomes the properties of one layer of the chart's plot frame, in the frame's
// own space (the frame lays nothing out, so x and y place a layer). A layer never carries a colour of its own: it names the token that paints it (`token`, and `fill` or `stroke` for where
// it goes) and the studio binds that token's variable, so a chart follows the variables like any component. A series is painted by the series token of its index (`seriesToken`).

// Everything sits inside one function: the React export embeds its source (codegen.js), which must hold after the studio build minified it.
export function chartNodesRuntime() {
    /** The series tokens: a chart has eight series colours and a ninth series paints with the first again. */
    const SERIES_TOKENS = ['series-1', 'series-2', 'series-3', 'series-4', 'series-5', 'series-6', 'series-7', 'series-8'];

    /** The token that paints a series (or a point, when the chart is coloured by point or is a pie). */
    const seriesToken = index => SERIES_TOKENS[((index % SERIES_TOKENS.length) + SERIES_TOKENS.length) % SERIES_TOKENS.length];

    /** The token a mark of a waterfall takes by its role. */
    const WATERFALL_TOKENS = { up: 'series-up', down: 'series-down', sum: 'series-sum' };

    /** Every token a chart paints with. */
    const CHART_TOKENS = [...SERIES_TOKENS, ...Object.values(WATERFALL_TOKENS), 'grid', 'axis-text', 'label-text', 'track'];

    /**
     * The layer properties of a chart's marks.
     * @param {{ marks: any[] }} result chartMarks' result
     * @param {{ type: string, colorByPoint?: boolean, strokeWidth: number, dotRadius?: number, textBox: { width: number, height: number } }} options the chart type, and the size of a text layer (the caller measures its font)
     * @returns {{ type: 'frame' | 'ellipse' | 'path' | 'text', name: string, x: number, y: number, w: number, h: number, token: string, paint: 'fill' | 'stroke' | 'both' | 'text', [key: string]: any }[]}
     */
    function chartNodes(result, options) {
        const { type, colorByPoint = false, strokeWidth, textBox } = options;
        const byPoint = type === 'pie' || type === 'donut' || type === 'funnel' || colorByPoint;
        const tokenOf = mark => {
            if (mark.role === 'track') return 'track';
            if (type === 'waterfall' && mark.role) return WATERFALL_TOKENS[mark.role];
            return seriesToken(byPoint && mark.point !== undefined ? mark.point : mark.series);
        };
        const nodes = [];
        result.marks.forEach((mark, i) => {
            const name = `${mark.shape}-${i}`;
            if (mark.shape === 'rect') nodes.push({ type: 'frame', name, x: mark.x, y: mark.y, w: mark.w, h: mark.h, token: tokenOf(mark), paint: 'fill', layout: 'none' });
            else if (mark.shape === 'arc') nodes.push({ type: 'ellipse', name, x: mark.cx - mark.r, y: mark.cy - mark.r, w: mark.r * 2, h: mark.r * 2, token: tokenOf(mark), paint: 'fill', arcStart: mark.start, arcSweep: (mark.sweep / 360) * 100, arcRatio: mark.inner * 100 });
            else if (mark.shape === 'dot') nodes.push({ type: 'ellipse', name, x: mark.cx - mark.r, y: mark.cy - mark.r, w: mark.r * 2, h: mark.r * 2, token: tokenOf(mark), paint: 'fill' });
            else if (mark.shape === 'line') nodes.push(pathNode(name, [{ x: mark.x1, y: mark.y1 }, { x: mark.x2, y: mark.y2 }], false, mark.role === 'axis' ? 'axis-text' : 'grid', 'stroke', strokeWidth));
            else if (mark.shape === 'path') {
                const grid = mark.series < 0, token = grid ? 'grid' : tokenOf(mark);
                nodes.push(pathNode(name, mark.points, mark.closed, token, mark.filled && mark.stroked ? 'both' : mark.filled ? 'fill' : 'stroke', strokeWidth));
            } else if (mark.shape === 'text') {
                const x = mark.anchor === 'middle' ? mark.x - textBox.width / 2 : mark.anchor === 'end' ? mark.x - textBox.width : mark.x;
                const above = mark.role === 'label', right = mark.role === 'center';
                const y = mark.role === 'category' || mark.role === 'tick' && mark.anchor === 'middle' ? mark.y : above || right ? mark.y - textBox.height : mark.y - textBox.height / 2;
                nodes.push({ type: 'text', name, x, y, w: textBox.width, h: textBox.height, token: mark.role === 'label' || mark.role === 'center' ? 'label-text' : 'axis-text', paint: 'text', text: mark.text, textAlign: mark.anchor === 'middle' ? 'center' : mark.anchor === 'end' ? 'right' : 'left' });
            }
        });
        return nodes;
    }

    /** A vector layer for points in the plot space: its box is their bounds, and its points are relative to the box. */
    function pathNode(name, points, closed, token, paint, strokeWidth) {
        const xs = points.flatMap(p => [p.x, p.inX ?? p.x, p.outX ?? p.x]), ys = points.flatMap(p => [p.y, p.inY ?? p.y, p.outY ?? p.y]);
        const x = Math.min(...xs), y = Math.min(...ys), w = Math.max(...xs) - x, h = Math.max(...ys) - y;
        const rel = points.map(p => ({ x: p.x - x, y: p.y - y, ...(p.outX !== undefined ? { in: { x: p.inX - x, y: p.inY - y }, out: { x: p.outX - x, y: p.outY - y } } : {}) }));
        return { type: 'path', name, x, y, w, h, pathW: w, pathH: h, points: rel, closed, token, paint, strokeWidth };
    }

    return { SERIES_TOKENS, seriesToken, CHART_TOKENS, chartNodes };
}

export const { SERIES_TOKENS, seriesToken, CHART_TOKENS, chartNodes } = chartNodesRuntime();
