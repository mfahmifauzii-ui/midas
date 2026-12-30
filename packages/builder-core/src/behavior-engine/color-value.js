// The ColorPicker's colour value (antd ColorPicker's formats): a text is read into hue, saturation, brightness and alpha, which the palette and the two sliders move, and written
// back as hex, rgb or hsb. An empty value is antd's cleared colour. Pure.
/** @typedef {{ h: number, s: number, v: number, a: number }} Hsva */

/** The colour functions as one self-contained factory: the export embeds its text (export-sources). */
export function colorRuntime() {
    const part = (value, max) => Math.min(max, Math.max(0, Number(value)));
    const byte = v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');

    function toHsv(r, g, b) {
        r /= 255; g /= 255; b /= 255;
        const max = Math.max(r, g, b), d = max - Math.min(r, g, b);
        const h = !d ? 0 : max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
        return { h: (h * 60 + 360) % 360, s: max ? d / max : 0, v: max };
    }

    function toRgb({ h, s, v }) {
        const c = v * s, x = c * (1 - Math.abs(((h % 360) / 60) % 2 - 1)), m = v - c, at = h % 360;
        const rgb = at < 60 ? [c, x, 0] : at < 120 ? [x, c, 0] : at < 180 ? [0, c, x] : at < 240 ? [0, x, c] : at < 300 ? [x, 0, c] : [c, 0, x];
        return rgb.map(n => Math.round((n + m) * 255));
    }

    /** A hex (#rgb, #rrggbb, #rrggbbaa), rgb()/rgba() or hsb()/hsba() text; null for an empty or unknown one. */
    function parseColor(text) {
        const s = String(text ?? '').trim();
        const hex = /^#([\da-f]{3}|[\da-f]{6}|[\da-f]{8})$/i.exec(s)?.[1];
        if (hex) {
            const long = hex.length === 3 ? [...hex].map(c => c + c).join('') : hex;
            const at = i => parseInt(long.slice(i, i + 2), 16);
            return { ...toHsv(at(0), at(2), at(4)), a: long.length === 8 ? at(6) / 255 : 1 };
        }
        const fn = /^(rgb|hsb)a?\(\s*([\d.]+)\s*,\s*([\d.]+)%?\s*,\s*([\d.]+)%?\s*(?:,\s*([\d.]+)\s*)?\)$/i.exec(s);
        if (!fn) return null;
        const [, kind, x, y, z, alpha] = fn, a = alpha === undefined ? 1 : part(alpha, 1);
        return kind.toLowerCase() === 'rgb' ? { ...toHsv(part(x, 255), part(y, 255), part(z, 255)), a } : { h: part(x, 360), s: part(y, 100) / 100, v: part(z, 100) / 100, a };
    }

    /** The colour as the hex the document stores: #rrggbb, or #rrggbbaa while it is not opaque. */
    function colorHex(c) {
        const alpha = Math.round(c.a * 255);
        return `#${toRgb(c).map(byte).join('')}${alpha < 255 ? byte(alpha) : ''}`;
    }

    /** hex | rgb | hsb. */
    function colorText(c, format) {
        const a = Math.round(c.a * 100) / 100;
        if (format === 'rgb') {
            const rgb = toRgb(c).join(',');
            return a < 1 ? `rgba(${rgb},${a})` : `rgb(${rgb})`;
        }
        if (format === 'hsb') {
            const hsb = `${Math.round(c.h)}, ${Math.round(c.s * 100)}%, ${Math.round(c.v * 100)}%`;
            return a < 1 ? `hsba(${hsb}, ${a})` : `hsb(${hsb})`;
        }
        return colorHex(c);
    }

    /** The text beside the trigger's colour block (antd showText). */
    function triggerText(value, format) {
        const c = parseColor(value);
        if (!c) return 'Transparent';
        if (format === 'rgb' || format === 'hsb') return colorText(c, format);
        const hex = colorHex({ ...c, a: 1 }).toUpperCase(), alpha = Math.round(c.a * 100);
        return alpha < 100 ? `${hex},${alpha}%` : hex;
    }

    return { parseColor, colorHex, colorText, triggerText };
}

export const { parseColor, colorHex, colorText, triggerText } = colorRuntime();
