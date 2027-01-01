// Typography variables (pure metadata + Rust core resolution). A typography value is one composite per mode: fontFamily, fontSize, fontWeight,
// lineHeight and letterSpacing, each a literal or an alias to a scalar variable of its type. The whole value may alias another typography variable.
import { coreTypographyOf } from '../core/index.js';
import { modesMap } from './variable-value.js';

/** The members of a typography value, and the variable type each takes. The weight is a name the font family has ("SemiBold"). */
export const TYPOGRAPHY_MEMBERS = { fontFamily: 'string', fontSize: 'number', fontWeight: 'string', lineHeight: 'number', letterSpacing: 'number' };

/** The CSS number of each weight name. A name not here is refused: the CSS has no number for it. */
export const WEIGHT_NUMBER = { Thin: 100, ExtraLight: 200, Light: 300, Regular: 400, Medium: 500, SemiBold: 600, Bold: 700, ExtraBold: 800, Black: 900 };

/** The CSS family list of Inter, the studio's default face; other families are quoted with a generic fallback. */
export const INTER_FONT_STACK = 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif';

/**
 * The CSS font-family list of a family name, the same list the canvas measures with.
 * @param {string} family
 */
export const fontFamilyCss = family => (family === 'Inter' ? INTER_FONT_STACK : `"${String(family).replace(/["\\]/g, '')}", sans-serif`);

/**
 * Follows a typography variable to its resolved style via the Rust core.
 * @param {{ collections: any[], items: any[] } | undefined} variables
 * @param {any} item a typography variable
 * @param {(collection: any) => string | undefined} modeOf the mode a collection is read in
 * @returns {{ style: Record<string, string | number> | null, problems: string[] }}
 */
export function typographyOf(variables, item, modeOf) {
    if (!variables || item?.type !== 'typography' || !item?.id) return { style: null, problems: ['not a typography variable'] };
    return coreTypographyOf(variables, item.id, modesMap(variables, modeOf));
}

/**
 * The CSS declarations of a resolved style: font-family, font-size, font-weight, line-height and letter-spacing, lengths in px.
 * @param {Record<string, string | number>} style
 * @returns {Record<string, string>}
 */
export function typographyCss(style) {
    return {
        'font-family': fontFamilyCss(style.fontFamily),
        'font-size': `${style.fontSize}px`,
        'font-weight': String(WEIGHT_NUMBER[style.fontWeight]),
        'line-height': `${style.lineHeight}px`,
        'letter-spacing': `${style.letterSpacing}px`,
    };
}
