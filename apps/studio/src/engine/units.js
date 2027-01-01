// Document unit conversion helpers (mirrors Bleed's `DocUnit`: Px, Pt, Mm, Cm, In, Pc).
// Reference DPI is CSS standard 96 px/in.

export const DOC_UNITS = ['px', 'pt', 'mm', 'cm', 'in', 'pc'];

const PX_PER_UNIT = {
    px: 1,
    pt: 96 / 72,
    mm: 96 / 25.4,
    cm: 96 / 2.54,
    in: 96,
    pc: 96 / 6,
};

/** Converts pixels to `unit`. */
export function fromPx(px, unit = 'px') {
    const factor = PX_PER_UNIT[unit] ?? 1;
    return Number(px || 0) / factor;
}

/** Converts a value in `unit` back to pixels. */
export function toPx(value, unit = 'px') {
    const factor = PX_PER_UNIT[unit] ?? 1;
    return Number(value || 0) * factor;
}

/** Formats a pixel measurement cleanly in `unit`. */
export function formatUnit(px, unit = 'px') {
    const v = fromPx(px, unit);
    const digits = unit === 'px' ? 0 : unit === 'pt' || unit === 'pc' ? 1 : 2;
    return `${Number(v.toFixed(digits))}${unit}`;
}
