// The ColorPicker's colour value (antd ColorPicker's formats): a text is read into hue, saturation, brightness and alpha, which the palette and the two sliders move, and written
// back as hex, rgb or hsb. An empty value is antd's cleared colour. Pure.
import { hexToRgb, hsvToRgb, rgbToHex, rgbToHsv } from '../geometry/fills.js';

/** @typedef {{ h: number, s: number, v: number, a: number }} Hsva */

const part = (value, max) => Math.min(max, Math.max(0, Number(value)));

/**
 * @param {unknown} text a hex (#rgb, #rrggbb, #rrggbbaa), rgb()/rgba() or hsb()/hsba() text
 * @returns {Hsva | null} null for an empty or unknown text
 */
export function parseColor(text) {
    const s = String(text ?? '').trim();
    const hex = /^#([\da-f]{3}|[\da-f]{6}|[\da-f]{8})$/i.exec(s)?.[1];
    if (hex) {
        const long = hex.length === 3 ? [...hex].map(c => c + c).join('') : hex;
        return { ...rgbToHsv(...hexToRgb(`#${long.slice(0, 6)}`)), a: long.length === 8 ? parseInt(long.slice(6), 16) / 255 : 1 };
    }
    const fn = /^(rgb|hsb)a?\(\s*([\d.]+)\s*,\s*([\d.]+)%?\s*,\s*([\d.]+)%?\s*(?:,\s*([\d.]+)\s*)?\)$/i.exec(s);
    if (!fn) return null;
    const [, kind, x, y, z, alpha] = fn, a = alpha === undefined ? 1 : part(alpha, 1);
    return kind.toLowerCase() === 'rgb'
        ? { ...rgbToHsv(part(x, 255), part(y, 255), part(z, 255)), a }
        : { h: part(x, 360), s: part(y, 100) / 100, v: part(z, 100) / 100, a };
}

/** The colour as the hex the document stores: #rrggbb, or #rrggbbaa while it is not opaque. @param {Hsva} c */
export function colorHex({ h, s, v, a }) {
    const alpha = Math.round(a * 255);
    return rgbToHex(...hsvToRgb(h % 360, s, v)) + (alpha < 255 ? alpha.toString(16).padStart(2, '0') : '');
}

/** @param {Hsva} c @param {string} format hex | rgb | hsb */
export function colorText(c, format) {
    const a = Math.round(c.a * 100) / 100;
    if (format === 'rgb') {
        const rgb = hsvToRgb(c.h % 360, c.s, c.v).map(Math.round).join(',');
        return a < 1 ? `rgba(${rgb},${a})` : `rgb(${rgb})`;
    }
    if (format === 'hsb') {
        const hsb = `${Math.round(c.h)}, ${Math.round(c.s * 100)}%, ${Math.round(c.v * 100)}%`;
        return a < 1 ? `hsba(${hsb}, ${a})` : `hsb(${hsb})`;
    }
    return colorHex(c);
}

/** The text beside the trigger's colour block (antd showText). @param {unknown} value @param {string} format */
export function triggerText(value, format) {
    const c = parseColor(value);
    if (!c) return 'Transparent';
    if (format !== 'hex') return colorText(c, format);
    const hex = colorHex({ ...c, a: 1 }).toUpperCase(), alpha = Math.round(c.a * 100);
    return alpha < 100 ? `${hex},${alpha}%` : hex;
}
