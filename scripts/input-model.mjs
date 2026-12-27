import { SIZE_MODES } from '../packages/builder-core/src/templates/size-modes.js';
// The Input variable model shared by the fixtures and the tests. Three collections: Variant (outlined | filled | borderless)
// drives the box, Status (default | error | warning) drives the border and focus colours through aliases, Size
// (large | middle | small) holds the metrics. Every literal sits in a Primitive and is reached through a Semantic alias (see
// literal-bank.mjs), so a fixture is self-contained. Every fixture and every test builds its Input variables here.
import { motionModel } from './motion-model.mjs';
import { literalBank, textStyleBank } from './literal-bank.mjs';

export const INPUT_VARIANTS = ['outlined', 'filled', 'borderless', 'underlined'];
export const INPUT_STATUSES = ['default', 'error', 'warning'];
export const INPUT_SIZES = SIZE_MODES.map(id => ({ id, name: id }));

/** Status tokens: the border and focus colours of each status. */
const STATUS_VALUES = {
    'status-border': { default: '#d9d9d9', error: '#ff4d4f', warning: '#faad14' },
    'status-border-hover': { default: '#4096ff', error: '#ff4d4f', warning: '#faad14' },
    'status-border-focus': { default: '#4096ff', error: '#ff4d4f', warning: '#faad14' },
    'status-outline': { default: '#4096ff33', error: '#ff4d4f33', warning: '#faad1433' },
    'status-fill': { default: '#0000000a', error: '#fff2f0', warning: '#fffbe6' },
    'status-fill-hover': { default: '#0000000f', error: '#fff1f0', warning: '#fff1b8' },
    'status-fg': { default: '#18181b', error: '#ff4d4f', warning: '#faad14' },
    'feedback-success': { default: '#52c41a', error: '#52c41a', warning: '#52c41a' },
    'feedback-warning': { default: '#faad14', error: '#faad14', warning: '#faad14' },
    'feedback-error': { default: '#ff4d4f', error: '#ff4d4f', warning: '#ff4d4f' },
    'feedback-validating': { default: '#1677ff', error: '#1677ff', warning: '#1677ff' },
};

/** Variant values per mode: `st:` a Status token, a hex literal, or `transparent`. */
// The colours every variant shares: the placeholder, the glyphs, the counter, the sides (the status's colour) and the disabled text.
const COMMON = {
    placeholder: '#bfbfbf', 'clear-hover': '#00000073', 'glyph-fg': '#00000073', 'glyph-fg-hover': '#18181b', 'glyph-fg-disabled': '#a1a1aa', 'count-fg': '#00000073',
    'affix-fg': 'st:status-fg', 'fg-disabled': '#a1a1aa', 'outline-color': 'transparent',
};
const OUTLINED = {
    ...COMMON, bg: '#ffffff', fg: '#18181b', border: 'st:status-border',
    'bg-hover': '#ffffff', 'bg-focus': '#ffffff', 'border-hover': 'st:status-border-hover', 'border-focus': 'st:status-border-focus',
    'bg-disabled': '#f5f5f5', 'outline-color-active': 'st:status-outline', 'outline-color-visible': 'st:status-outline',
};
// Filled (antd v6): the status's fill, its hover fill, white with the focus border on focus; no halo.
const FILLED = {
    ...COMMON, bg: 'st:status-fill', fg: 'st:status-fg', border: 'transparent',
    'bg-hover': 'st:status-fill-hover', 'bg-focus': '#ffffff', 'border-hover': 'transparent', 'border-focus': 'st:status-border-focus',
    'bg-disabled': '#f5f5f5', 'outline-color-active': 'transparent', 'outline-color-visible': 'transparent',
};
// Borderless: no halo; a keyboard focus ring in the focus colour.
const BORDERLESS = {
    ...COMMON, bg: 'transparent', fg: 'st:status-fg', border: 'transparent',
    'bg-hover': 'transparent', 'bg-focus': 'transparent', 'border-hover': 'transparent', 'border-focus': 'transparent',
    'bg-disabled': 'transparent', 'outline-color-active': 'transparent', 'outline-color-visible': 'st:status-border-focus',
};
// Underlined: the bottom side alone, on white, no halo.
const UNDERLINED = {
    ...COMMON, bg: '#ffffff', fg: '#18181b', border: 'st:status-border',
    'bg-hover': '#ffffff', 'bg-focus': '#ffffff', 'border-hover': 'st:status-border-hover', 'border-focus': 'st:status-border-focus',
    'bg-disabled': '#ffffff', 'outline-color-active': 'transparent', 'outline-color-visible': 'transparent',
};
const VARIANT_VALUES = { outlined: OUTLINED, filled: FILLED, borderless: BORDERLESS, underlined: UNDERLINED };
const VARIANT_TOKENS = Object.keys(OUTLINED);
/** The Variant's numbers: `sz:` a Size token, or a literal. Underlined draws its bottom side alone and has no corner. */
const VARIANT_NUMBERS = {
    radius: { outlined: 'sz:radiusSize', filled: 'sz:radiusSize', borderless: 'sz:radiusSize', underlined: 0 },
    borderLeftWidth: { outlined: 1, filled: 1, borderless: 1, underlined: 0 },
    borderTopWidth: { outlined: 1, filled: 1, borderless: 1, underlined: 0 },
    borderRightWidth: { outlined: 1, filled: 1, borderless: 1, underlined: 0 },
    borderBottomWidth: { outlined: 1, filled: 1, borderless: 1, underlined: 1 },
};
const DEFAULT_SIZE_VALUES = {
    height: { xs: 16, sm: 24, md: 32, lg: 40, xl: 48 },
    paddingX: { xs: 4, sm: 8, md: 12, lg: 16, xl: 16 }, paddingY: { xs: 4, sm: 6, md: 6, lg: 8, xl: 8 },
    gap: { xs: 4, sm: 6, md: 8, lg: 8, xl: 10 }, radiusSize: { xs: 2, sm: 4, md: 6, lg: 8, xl: 8 }, iconSize: { xs: 10, sm: 12, md: 14, lg: 16, xl: 20 }, borderWidth: { xs: 1, sm: 1, md: 1, lg: 1, xl: 1 }, outlineWidth: { xs: 2, sm: 2, md: 2, lg: 2, xl: 2 },
};
/** The Size modes of the Input's typography tokens (value, addon, placeholder, clear, count), as the Semantic text style each takes. */
const INPUT_TYPOGRAPHY_STYLE = { xs: 'textXs', sm: 'textSm', md: 'textBase', lg: 'textLg', xl: 'textXl' };
const INPUT_TYPOGRAPHY = ['valueTypography', 'addonTypography', 'placeholderTypography', 'clearTypography', 'countTypography'];
const titled = id => ({ id, name: id[0].toUpperCase() + id.slice(1) });

/**
 * The Input collections and variables. Item ids: `{prefix}st-<token>` (Status), `{prefix}v-<token>` (Variant),
 * `{prefix}s-<token>` (Size). Literal Primitives and Semantic items are created once per fixture.
 */
export function inputModel({ ids = {}, prefix = '', variantModes = INPUT_VARIANTS, statusModes = INPUT_STATUSES, sizeModes = INPUT_SIZES, sizeValues = {}, shared = null } = {}) {
    const sizes = { ...DEFAULT_SIZE_VALUES, ...sizeValues };
    // The clear icon is the icon size minus 2 in every Size mode, derived here as the base data derives it (antd-sizes.json clearIconSize*).
    sizes.clearIconSize = Object.fromEntries(Object.entries(sizes.iconSize).map(([mode, value]) => [mode, value - 2]));
    sizes.glyphInset = { xs: 2, sm: 2, md: 2, lg: 2, xl: 2 };
    const variant = ids.variant ?? 'c-variant';
    const status = ids.status ?? 'c-status';
    const size = ids.size ?? 'c-size';
    // `shared` reuses the Semantic and Primitives collections of another call (its ids): the literal and typography items then share ids with it.
    const semantic = shared?.semantic ?? ids.semantic ?? 'c-semantic';
    const primitives = shared?.primitives ?? ids.primitives ?? 'c-primitives';
    const common = shared ? '' : prefix;
    const semItem = `${common}sem-outlineTransparent`;
    const bank = literalBank(primitives, semantic);
    const text = textStyleBank(primitives, semantic, common);
    const collections = [
        { id: variant, name: 'Input Variant', modes: variantModes.map(titled) },
        { id: status, name: 'Input Status', modes: statusModes.map(titled) },
        { id: size, name: 'Input Size', modes: sizeModes },
        ...(shared ? [] : [
            { id: semantic, name: 'Semantic', modes: [{ id: 'base', name: 'Base' }] },
            { id: primitives, name: 'Primitives', modes: [{ id: 'base', name: 'Base' }] },
        ]),
    ];
    const items = [{ id: semItem, name: 'outlineTransparent', type: 'color', collectionId: semantic, values: { base: { alias: bank.primitiveOf('#00000000') } } }];
    for (const [token, values] of Object.entries(STATUS_VALUES)) {
        items.push({ id: `${prefix}st-${token}`, name: token, type: 'color', collectionId: status, values: Object.fromEntries(statusModes.map(m => [m, { alias: bank.ref(values[m]) }])) });
    }
    for (const [token, values] of Object.entries(sizes)) {
        items.push({ id: `${prefix}s-${token}`, name: token, type: 'number', collectionId: size, values: Object.fromEntries(sizeModes.map(m => [m.id, { alias: bank.ref(values[m.id]) }])) });
    }
    for (const token of INPUT_TYPOGRAPHY) {
        items.push({ id: `${prefix}s-${token}`, name: token, type: 'typography', collectionId: size, values: Object.fromEntries(sizeModes.map(m => [m.id, { alias: text.ref(INPUT_TYPOGRAPHY_STYLE[m.id]) }])) });
    }
    for (const token of VARIANT_TOKENS) {
        const values = {};
        for (const mode of variantModes) {
            const spec = VARIANT_VALUES[mode][token];
            if (spec === 'transparent') values[mode] = { alias: semItem };
            else if (spec.startsWith('st:')) values[mode] = { alias: `${prefix}st-${spec.slice(3)}` };
            else values[mode] = { alias: bank.ref(spec) };
        }
        items.push({ id: `${prefix}v-${token}`, name: token, type: 'color', collectionId: variant, values });
    }
    for (const [token, spec] of Object.entries(VARIANT_NUMBERS)) {
        const values = Object.fromEntries(variantModes.map(mode => [mode, typeof spec[mode] === 'string' ? { alias: `${prefix}s-${spec[mode].slice(3)}` } : { alias: bank.ref(spec[mode]) }]));
        items.push({ id: `${prefix}v-${token}`, name: token, type: 'number', collectionId: variant, values });
    }
    items.unshift(...bank.items(), ...text.items);
    if (!shared) {
        const motion = motionModel();
        collections.push(...motion.collections);
        items.push(...motion.items);
    }
    return { collections, items, ids: { variant, status, size, semantic, primitives }, binding: { version: 2, templateId: 'input', variables: { variant, status, size } } };
}
