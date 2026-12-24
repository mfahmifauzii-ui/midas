// The rows of a Descriptions (antd components/descriptions/hooks/useRow): items are put in rows of `column` places in order. A span past the end of its row is cut
// to what is left, 'filled' takes the rest of the row, and the last item of a row that is not full is widened to fill it.

/**
 * The rows rule and the responsive column spans, as one function: the React export embeds its text (export-sources.js), so it may name nothing outside itself.
 */
export function descriptionsRuntime() {
    const BREAKPOINT_NAMES = ['Xs', 'Sm', 'Md', 'Lg', 'Xl', 'Xxl', 'Xxxl'];
    /**
     * @param {(number | 'filled')[]} spans each item's span, in order
     * @param {number} column places in a row
     * @returns {{ row: number, column: number, span: number }[]} where each item sits
     */
    function packRows(spans, column) {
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

    /**
     * The Col span (of 24) of each item of a Descriptions: its places in its row (packRows) as a share of the column count, and again from each
     * breakpoint up where the column count or a span says otherwise (`columnMd`, `spanMd`; each holds until a later one). A span is text ('2', 'filled').
     * @param {Record<string, any>[]} items each item's span props
     * @param {Record<string, any>} owner the Descriptions' column props
     * @returns {Record<string, number | undefined>[]} per item `colSpan` and `colSpanXs` to `colSpanXxxl`, the latter unset where nothing is responsive
     */
    function descriptionColSpans(items, owner) {
        const said = value => value !== null && value !== undefined && value !== '';
        const layout = (column, spans) => {
            const places = Math.max(1, Math.round(column) || 1);
            return packRows(spans.map(span => (span === 'filled' ? 'filled' : Number(span) || 1)), places).map(item => (item.span * 24) / places);
        };
        let column = owner.column, spans = items.map(item => item.span);
        const base = layout(column, spans);
        const out = base.map(colSpan => ({ colSpan }));
        const responsive = BREAKPOINT_NAMES.some(name => said(owner[`column${name}`]) || items.some(item => said(item[`span${name}`])));
        for (const name of BREAKPOINT_NAMES) {
            if (said(owner[`column${name}`])) column = owner[`column${name}`];
            spans = spans.map((span, i) => (said(items[i][`span${name}`]) ? items[i][`span${name}`] : span));
            const at = responsive ? layout(column, spans) : null;
            out.forEach((item, i) => { item[`colSpan${name}`] = at?.[i]; });
        }
        return out;
    }
    return { packRows, descriptionColSpans };
}

export const { packRows, descriptionColSpans } = descriptionsRuntime();
