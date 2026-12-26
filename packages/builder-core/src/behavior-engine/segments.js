// A line drawn as blocks (antd's Progress steps): how many of them a value of 0 to 100 fills. The studio's sync and the export read the same rule; the export embeds it
// (export-sources.js).

/** The blocks of `count` a percent fills: its share of them, to the nearest block, 0 for an empty or a negative value. */
export function segmentsOn(count, percent) {
    const n = Math.max(0, Math.floor(Number(count) || 0)), p = Number(percent);
    return Math.round((n * (Number.isFinite(p) ? Math.min(100, Math.max(0, p)) : 0)) / 100);
}
