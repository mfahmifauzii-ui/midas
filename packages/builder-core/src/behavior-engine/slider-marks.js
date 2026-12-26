// A slider's marks (antd's marks): labels at points of the scale, under the rail (beside it when it stands up). The marks prop is text, one mark per comma: `value:label`,
// or a value alone, which is its own label. The studio's sync places a label at its point; the export draws the same list from the same rule.

/**
 * The marks a text gives, in the order written; an entry that is not a number is left out.
 * @param {unknown} text
 * @returns {{ value: number, label: string }[]}
 */
export function parseMarks(text) {
    return String(text ?? '').split(',').map(part => part.trim()).filter(Boolean).flatMap(part => {
        const at = part.indexOf(':');
        const value = Number((at < 0 ? part : part.slice(0, at)).trim());
        if (!Number.isFinite(value)) return [];
        const label = at < 0 ? String(value) : part.slice(at + 1).trim();
        return [{ value, label }];
    });
}

/**
 * Where a mark's middle sits along the rail, in px from the rail's start: half a thumb in, then its share of the room the thumb leaves (the thumb's centre at that value).
 * @param {{ value: number, min: number, max: number, rail: number, thumb: number }} spec
 */
export function markCentre({ value, min, max, rail, thumb }) {
    const span = Number(max) - Number(min);
    const share = span > 0 ? Math.min(1, Math.max(0, (value - Number(min)) / span)) : 0;
    return Math.round((thumb / 2 + share * Math.max(0, rail - thumb)) * 100) / 100;
}

/** The text of a thumb's value bubble (antd's tooltip formatter as a text): the format with {value} the value. */
export function tipLabel(format, value) {
    return String(format ?? '').replaceAll('{value}', String(value ?? ''));
}
