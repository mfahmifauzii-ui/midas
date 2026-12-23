// The rows of a Descriptions (antd components/descriptions/hooks/useRow): items are put in rows of `column` places in order. A span past the end of its row is cut
// to what is left, 'filled' takes the rest of the row, and the last item of a row that is not full is widened to fill it.

/**
 * @param {(number | 'filled')[]} spans each item's span, in order
 * @param {number} column places in a row
 * @returns {{ row: number, column: number, span: number }[]} where each item sits
 */
export function packRows(spans, column) {
    let row = 0, used = 0;
    const out = spans.map(want => {
        const rest = column - used;
        const span = want === 'filled' ? rest : Math.min(want, rest);
        const at = { row, column: used, span };
        used += span;
        if (used >= column) { row++; used = 0; }
        return at;
    });
    if (used > 0) out[out.length - 1].span += column - used;
    return out;
}

/** The Col span (of 24) of each item of a Descriptions: its places in its row (packRows), as a share of `column`. A span prop is text ('2', 'filled'). @param {string[]} spans @param {number} column */
export function descriptionColSpans(spans, column) {
    return packRows(spans.map(span => (span === 'filled' ? 'filled' : Number(span))), Math.max(1, Math.round(column) || 1)).map(item => (item.span * 24) / Math.max(1, Math.round(column) || 1));
}
