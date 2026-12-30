import { colorHex, parseColor, triggerText } from './color-value.js';
import { gapArc } from './ring-path.js';
import { BREAKPOINTS, BREAKPOINT_FIELDS, ROW_BREAKPOINT_FIELDS, ROW_OPTIONS, GRID_COLUMNS, colAt, colFlexCss, colSpanPatch } from '../geometry/grid.js';
// Display mapping. A template's `display` says which token drives which property of which node. A literal prop writes its node field
// (`node` in the prop's schema). The code generator and the diagnostics both read these tables.

/**
 * What each node kind takes from the token mapping: `kind` is the value format a token must hold, `css` the CSS properties it is
 * written to by the code generator (null: the generator does not write it).
 * @type {Record<'frame' | 'text' | 'icon', Record<string, { kind: string, css: string | string[] | null }>>}
 */
export const NODE_PROPERTIES = {
    frame: {
        fill: { kind: 'color', css: 'background-color' },
        // The colour a layer shows under its picture until it loads, or when it fails: bound to a variable, and no entry of the Fill list (no hidden fill).
        fillFallback: { kind: 'color', css: 'background-color' },
        stroke: { kind: 'color', css: 'border-color' },
        // A left to right gradient between two colour variables: the two stops of the layer's first fill (no css: codegen writes the one background-image).
        gradientFrom: { kind: 'color' },
        gradientTo: { kind: 'color' },
        // No css: the root draws no border itself (its stroke is the ::before overlay, read from the node).
        strokeWidth: { kind: 'length' },
        radius: { kind: 'length', css: 'border-radius' },
        paddingX: { kind: 'length', css: 'padding-inline' },
        paddingY: { kind: 'length', css: 'padding-block' },
        paddingStart: { kind: 'length', css: 'padding-inline-start' },
        paddingEnd: { kind: 'length', css: 'padding-inline-end' },
        paddingTop: { kind: 'length', css: 'padding-block-start' },
        paddingBottom: { kind: 'length', css: 'padding-block-end' },
        gap: { kind: 'length', css: 'gap' },
        // The gap between wrapped rows (the canvas's gapCross).
        gapCross: { kind: 'length', css: 'row-gap' },
        // The width of the bottom border alone, as CSS (a row's split line). A template that maps all four sides as bands takes no CSS width.
        bottomBorder: { kind: 'length', css: 'border-bottom-width' },
        height: { kind: 'length', css: 'height' },
        // The two top corners only (a card tab's top, antd's card tabs): the box's radius is the top's, the bottom corners stay square.
        radiusTop: { kind: 'length', css: ['border-top-left-radius', 'border-top-right-radius'] },
        // Each corner on its own (the node's rTL, rTR, rBR, rBL): a card tab rounds its top two and keeps its bottom square.
        radiusTopLeft: { kind: 'length', css: 'border-top-left-radius' },
        radiusTopRight: { kind: 'length', css: 'border-top-right-radius' },
        radiusBottomRight: { kind: 'length', css: 'border-bottom-right-radius' },
        radiusBottomLeft: { kind: 'length', css: 'border-bottom-left-radius' },
        // The bottom edge's stroke colour, over the box's stroke (a card tab's bottom: an active tab takes it away, antd's card tabs).
        strokeBottom: { kind: 'color', css: 'border-bottom-color' },
        // Each side's width (the node's strokeL, strokeT, strokeR, strokeB): drawn from the node like the stroke width, so no css.
        strokeLeftWidth: { kind: 'length' },
        strokeTopWidth: { kind: 'length' },
        strokeRightWidth: { kind: 'length' },
        strokeBottomWidth: { kind: 'length' },
        // The corners at the end side only (the right ones in a left to right row): a handler column attached to the right edge.
        radiusEnd: { kind: 'length', css: ['border-top-right-radius', 'border-bottom-right-radius'] },
        // A floor under the box's height: the box hugs its content and is never shorter than the token.
        minHeight: { kind: 'length', css: 'min-height' },
        // A fixed width from a token, bound through the w variable like the height through h.
        width: { kind: 'length', css: 'width' },
        minWidth: { kind: 'length', css: 'min-width' },
        size: { kind: 'length', css: ['width', 'height'] },
        // An effect token: the elevation of the box, a list of drop shadows (an empty list is none).
        shadow: { kind: 'effect', css: 'box-shadow' },
        // An effect token drawn as drop shadows (antd v6's dropShadowPopover): it shades the box and its arrow together, so it is a filter, not a box-shadow.
        dropShadow: { kind: 'dropShadow', css: 'filter' },
    },
    text: {
        fill: { kind: 'color', css: 'color' },
        // A typography token drives every member: one custom property per member, each read in its own name (perMember).
        typography: { kind: 'typography', css: ['font-family', 'font-size', 'font-weight', 'line-height', 'letter-spacing'], perMember: true },
        placeholder: { kind: 'color', css: null },
    },
    icon: {
        size: { kind: 'length', css: ['width', 'height'] },
        // A glyph whose box is not square (a sort caret): its width and height from tokens of their own.
        width: { kind: 'length', css: 'width' },
        height: { kind: 'length', css: 'height' },
    },
    // A glyph (the Checkbox's checkmark): a vector drawn filled in the CSS colour (currentColor), of a token's size on both axes.
    glyph: {
        fill: { kind: 'color', css: 'color' },
        size: { kind: 'length', css: ['width', 'height'] },
        // A stretched glyph (the stepper's divider is a bar a column wide and a line thick) sizes its axes apart.
        width: { kind: 'length', css: 'width' },
        height: { kind: 'length', css: 'height' },
    },
    // A line (a divider rule): a vector line node. Its stroke colour and width bind like any stroke; the length of a vertical one is a height token. The export draws none yet (codegen reports the slot).
    line: {
        stroke: { kind: 'color', css: null },
        strokeWidth: { kind: 'length' },
        width: { kind: 'length', css: null },
        height: { kind: 'length', css: null },
        // The least length of a filling vertical rule: a hugging root would otherwise collapse it.
        minHeight: { kind: 'length', css: 'min-height' },
    },
    // An arc part (the spinner) is an SVG drawn with `currentColor`: its colour is the CSS colour, and it is the icon size wide and high.
    // An arc is a circle cut to a sector, so it takes a fill too (a donut when its ratio is set); the fill and the stroke both draw in the CSS colour.
    arc: {
        fill: { kind: 'color', css: 'color' },
        stroke: { kind: 'color', css: 'color' },
        size: { kind: 'length', css: ['width', 'height'] },
    },
};

/**
 * The node fields a literal prop or a part can write, per node kind: the value type it takes. `visible` is written by a part's
 * `shownWhen`; node sizing is never written by a template. A boolean field with a `values` map writes the mapped value
 * while the prop holds, and the field's default when it does not (opacity: 1), so a node never holds no opacity.
 * @type {Record<'frame' | 'text', Record<string, { kind: 'boolean' | 'string' | 'number', values?: Record<string, string | number> }>>}
 */
/**
 * The root opacity a loading Button draws at on the canvas and in Play (the export carries the same number in its
 * blocked rule, see codegen). No variable type holds an opacity, so like the wave and focus durations this constant
 * lives with the engine; the loading behaviour mandates 0.65.
 */
export const LOADING_OPACITY = 0.65;

export const NODE_FIELDS = {
    frame: { visible: { kind: 'boolean' }, primaryAlign: { kind: 'boolean', values: { true: 'end', false: 'start' } }, counterAlign: { kind: 'boolean', values: { true: 'start', false: 'center' } }, layout: { kind: 'enum', options: ['horizontal', 'vertical'] }, layoutReverse: { kind: 'boolean', values: { true: true, false: false } }, layoutWrap: { kind: 'boolean', values: { true: true, false: false } }, columnRow: { kind: 'boolean', values: { true: true, false: false } }, joinChildren: { kind: 'boolean', values: { true: true, false: false } }, wrapReverse: { kind: 'boolean', values: { true: true, false: false } }, justify: { kind: 'enum', options: ['start', 'center', 'end', 'space-between', 'space-around', 'space-evenly'] }, colSpan: { kind: 'number' }, colOffset: { kind: 'number' }, colOrder: { kind: 'number' }, colPush: { kind: 'number' }, colPull: { kind: 'number' }, colFlex: { kind: 'string' }, ...Object.fromEntries(ROW_BREAKPOINT_FIELDS.map(f => [f, { kind: 'enum', options: ['inherit', ...Object.values(ROW_OPTIONS).flat()] }])), ...Object.fromEntries(BREAKPOINT_FIELDS.map(f => [f, { kind: f.startsWith('colFlex') ? 'string' : 'number' }])), gap: { kind: 'number' }, width: { kind: 'number' }, height: { kind: 'number' }, widthSizing: { kind: 'enum', options: ['hug', 'fill', 'fixed'] }, opacity: { kind: 'boolean', values: { true: LOADING_OPACITY } }, imageFill: { kind: 'image' }, fillColor: { kind: 'color' } },
    // fontStyle: a boolean writes italic or normal. textDecoration: flags, each boolean prop that names one adds it to the one value (underline and line-through compose
    // as `underline line-through`, none is `none`).
    text: {
        text: { kind: 'string' }, visible: { kind: 'boolean' }, textAlign: { kind: 'boolean', values: { true: 'right', false: 'left' } }, width: { kind: 'number' }, heightSizing: { kind: 'enum', options: ['hug', 'fill'] },
        fontStyle: { kind: 'boolean', values: { true: 'italic', false: 'normal' } },
        textDecoration: { kind: 'boolean', flags: ['underline', 'line-through'] },
        // textTruncate clamps the text to its maxLines (a number of rows); a prop writes each.
        textTruncate: { kind: 'boolean', values: { true: true, false: false } },
        maxLines: { kind: 'number' },
    },
    arc: { visible: { kind: 'boolean' } },
};

/** The attribute selector a persistent state may be written as instead of a pseudo-class: `[data-<name>]`. */
export const STATE_ATTRIBUTE = /^\[(data-[a-z][a-z0-9-]*)\]$/;

/**
 * The persistent states the root says as an attribute: `{ state, attr, prop }` for each whose statePseudo is `[data-<name>]`. The export writes the
 * attribute from the prop and Play draws the same one, so the stylesheet's selector matches on every surface.
 * @param {any} template
 * @returns {{ state: string, attr: string, prop: string }[]}
 */
export function stateAttributesOf(template) {
    return Object.entries(template.persistentStates ?? {}).flatMap(([state, def]) => {
        const attr = STATE_ATTRIBUTE.exec(String(template.statePseudo?.[state] ?? ''))?.[1];
        return attr ? [{ state, attr, prop: def.prop }] : [];
    });
}

/**
 * A template's dismiss key: the key that takes the root out while the boolean prop holds (Play reads the root attribute, the export listens for the key).
 * Null when the template declares none.
 * @param {any} template
 * @returns {{ key: string, prop: string, attr: string } | null}
 */
export function dismissKeyOf(template) {
    return template.dismissKey ? { key: template.dismissKey.key, prop: template.dismissKey.prop, attr: 'data-dismiss-key' } : null;
}

/**
 * A template's click toggle: the root attribute of the state prop a click turns on (and off), the attribute of the state it clears, and whether the click
 * only turns it on. Null when the template declares none. Play reads it from data attributes on the root.
 * @param {any} template
 * @returns {{ attr: string, clearsAttr: string | undefined, unlessAttr?: string, once: boolean, exclusive: boolean, within?: string, aria: 'checked' | 'selected' } | null}
 */
export function toggleOf(template) {
    if (!template.toggle) return null;
    const attrs = stateAttributesOf(template);
    return { attr: attrs.find(a => a.prop === template.toggle.prop)?.attr, clearsAttr: attrs.find(a => a.prop === template.toggle.clears)?.attr, once: template.toggle.once === true, exclusive: template.toggle.exclusive === true, aria: template.toggle.aria ?? 'checked', ...(template.toggle.unless !== undefined ? { unlessAttr: attrs.find(a => a.prop === template.toggle.unless)?.attr } : {}), ...(template.toggle.within !== undefined ? { within: template.toggle.within } : {}), ...(template.toggle.slide !== undefined ? { slide: template.toggle.slide } : {}), ...(template.toggle.glideFill === true ? { glideFill: true } : {}) };
}

/**
 * The aria-checked of a toggle control for the resolved props: `mixed` while the state it clears holds, else true or false. Undefined for a template with no toggle.
 * @param {any} template
 * @param {Record<string, unknown>} props
 * @returns {'true' | 'false' | 'mixed' | undefined}
 */
export function ariaCheckedOf(template, props) {
    if (!template.toggle) return undefined;
    if (template.toggle.clears && props[template.toggle.clears] === true) return 'mixed';
    return props[template.toggle.prop] === true ? 'true' : 'false';
}

/**
 * The tag of a template's element for a mode of the prop its tag follows (`element.tagBy`, a Title's level), else its fixed tag. The mode is matched by its name.
 * @param {any} template
 * @param {string | undefined} modeName
 * @returns {string}
 */
export function elementTagOf(template, modeName) {
    const by = template.element.tagBy;
    return (by && modeName !== undefined && Object.entries(by.tags).find(([mode]) => mode.toLowerCase() === String(modeName).toLowerCase())?.[1]) || template.element.tag;
}

/** The root attribute a state prop is written as (`data-password-visible`), or undefined when no state with an attribute follows it. */
export const attrOfProp = (template, prop) => stateAttributesOf(template).find(a => a.prop === prop)?.attr;

/** The root attribute a local interaction state is written as (`data-revealed`): the state's kebab name. */
export const localAttrOf = name => `data-${kebabOf(name)}`;

/** The local interaction states of a template, in press order: the toggleState names of its press entries. */
export const toggleStatesOf = template => [...new Set([...(template.press ?? []).filter(p => p.toggleState).map(p => p.toggleState), ...(template.popups ?? []).filter(p => p.openOn === 'hover').map(p => p.state)])];

/**
 * What unmasks a masked control: a boolean prop, or a local interaction state of the template.
 * @returns {{ kind: 'prop', name: string } | { kind: 'local', name: string } | null}
 */
export const maskUnlessOf = template => {
    const m = template.control?.maskUnless;
    if (m === undefined) return null;
    return toggleStatesOf(template).includes(m) ? { kind: 'local', name: m } : { kind: 'prop', name: m };
};

/**
 * What a pressable glyph says about its click, as data attributes (Play reads them, see press.js): a toggle names the root attribute it flips, a step its direction.
 * @param {any} template
 * @param {string} slot the glyph slot's id
 * @returns {Record<string, string>}
 */
export function pressAttrsOf(template, slot) {
    const entry = (template.press ?? []).find(p => p.slot === slot);
    if (!entry) return {};
    if (entry.resize) return { 'data-press': 'resize' };
    // A copy press says which text it copies: the class of that slot's element, which Play reads the text from.
    if (entry.copy !== undefined) return { 'data-press': 'copy', 'data-press-copy': `${template.id}-${entry.copy}` };
    if (entry.dismiss) return { 'data-press': 'dismiss' };
    // A press that tells the host (an upload's preview or download); a preview says the class of the frame whose picture Play shows, and the tokens of the preview's look.
    if (entry.report !== undefined) return { 'data-press': 'report', ...(entry.preview ? { 'data-press-preview': `${template.id}-${entry.preview.frame}`, 'data-press-preview-vars': ['mask', 'fg', 'iconSize', 'gap'].map(k => `--${template.id}-${entry.preview[k].replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()}`).join(' ') } : {}) };
    // A clear press empties a picker (picker-play.js).
    if (entry.clear) return { 'data-press': 'clear' };
    // A page step (a Pagination arrow) moves the windowed page list of its root (window.js applyPageStep).
    if (entry.pageStep !== undefined) return { 'data-press': 'page', 'data-press-page': entry.pageStep };
    // A calendar press (an arrow, or the title that switches the view) is read by calendar-play.js.
    if (entry.calendar !== undefined) return { 'data-press': 'calendar', 'data-press-calendar': entry.calendar };
    // A sort press is read by press.js applySort (the glyph's click sorts the column of its root).
    if (entry.sort) return { 'data-press': 'sort' };
    if (entry.toggleState !== undefined) return { 'data-press': 'toggle', 'data-press-attr': localAttrOf(entry.toggleState) };
    return entry.toggle !== undefined ? { 'data-press': 'toggle', 'data-press-attr': attrOfProp(template, entry.toggle) } : { 'data-press': 'step', 'data-press-step': String(entry.step) };
}

/**
 * The press attributes of a group frame (an anatomy frame, such as a Select's trigger) that a toggleState press names. The frame is an ordinary layer: its
 * group key (behavior.group) identifies it, so no managed slot is needed. It is focusable, so a key can act on it (popup.js).
 * @returns {Record<string, string>}
 */
export function groupPressAttrsOf(template, group, props = {}) {
    // A press that a prop turns off (`disabledBy`), or whose popup the props open another way (`triggerBy`), is not there.
    const off = (template.press ?? []).some(p => p.slot === group && p.toggleState !== undefined && (props[p.disabledBy] === true || (template.popups ?? []).some(popup => popup.state === p.toggleState && popup.triggerBy !== undefined && props[popup.triggerBy] !== 'click' && !(popup.flowWhen !== undefined && props[popup.flowWhen] === true))));
    if (off) return {};
    const entry = (template.press ?? []).find(p => p.slot === group && p.toggleState !== undefined);
    return { ...pressAttrsOf(template, group), ...(entry ? { tabindex: '0' } : {}) };
}

/**
 * The anatomy box a popup shows: the box of its slot, drawn as `<template>-<box>`. Play (popupAttrsOf) and the export (codegen popupRules, popupLinesOf) both resolve through it.
 * @returns {string}
 */
export function popupBoxOf(template, popup) {
    return (template.slots ?? []).find(s => s.id === popup.slot)?.box;
}

/**
 * The attributes of a popup box (the anatomy box of a slot a template lists in `popups`): the root attribute that shows it (the local state its press flips), and whether a pick
 * closes it. The canvas draws the box always; Play and the export show it only while the root carries that attribute (codegen popupRules).
 * @returns {Record<string, string>}
 */
export function popupAttrsOf(template, box, props = {}) {
    const popup = (template.popups ?? []).find(p => popupBoxOf(template, p) === box);
    if (!popup) return {};
    // A popup whose way of opening is a prop (`triggerBy`: click, hover, focus or contextMenu): the box says it for popup.js.
    // In place (an inline sub menu) the popup opens on its press only.
    const by = popup.triggerBy === undefined || (popup.flowWhen !== undefined && props[popup.flowWhen] === true) ? undefined : String(props[popup.triggerBy]);
    const opens = { hover: 'data-popup-hover', focus: 'data-popup-focus', contextMenu: 'data-popup-context' }[by];
    const search = popup.search !== undefined && props[popup.search] === true ? { 'data-popup-search': '', 'data-popup-not-found': String(props[popup.notFound]), ...(popup.tags !== undefined && props[popup.tags] === true ? { 'data-popup-tags': '', ...(popup.separators !== undefined && props[popup.separators] ? { 'data-token-separators': String(props[popup.separators]) } : {}) } : {}) } : {};
    const limits = {
        ...(popup.maxCount !== undefined && props[(template.slots ?? []).find(s => s.box === box)?.multiple?.when] === true && Number(props[popup.maxCount]) > 0 ? { 'data-max-count': String(props[popup.maxCount]) } : {}),
        ...(popup.heightProp !== undefined && Number(props[popup.heightProp]) > 0 ? { 'data-popup-height': String(props[popup.heightProp]) } : {}),
    };
    // The pointer waits (`delays`: enter, leave, in seconds) before it opens or closes.
    const delay = opens === 'data-popup-hover' && popup.delays !== undefined ? { 'data-popup-delay': `${Number(props[popup.delays.enter]) || 0},${Number(props[popup.delays.leave]) || 0}` } : {};
    return { ...limits, ...search, ...delay, ...(opens ? { [opens]: '' } : {}), 'data-popup': localAttrOf(popup.state), ...(popup.closeOnPick ? { 'data-popup-pick': 'close' } : {}), ...(popup.openOn === 'hover' ? { 'data-popup-hover': '' } : {}), ...(popup.openOn === 'input' ? { 'data-popup-input': '' } : {}), ...(popup.cover ? { 'data-popup-cover': '' } : {}), ...(popup.flow || (popup.flowWhen !== undefined && props[popup.flowWhen] === true) ? { 'data-popup-flow': '' } : {}) };
}

/** The popup that is placed by an enum prop (`placement`): the prop's name and its options, or null. The root carries the value as `data-popup-placement`; the stylesheet and Play place the box from it. */
export function popupPlacementOf(template) {
    const popup = (template.popups ?? []).find(p => p.placement !== undefined);
    return popup ? { prop: popup.placement, options: template.props[popup.placement].options, layer: popup.layer ?? 'dropdown' } : null;
}

/**
 * The min and max height of a multiline control's text, from its rows: rows x line height (the metric is the bound layer's own, in px). The box adds its padding around it.
 * Without autoSize the box is at least `rows` tall and grows with its text; with it, `minRows` (else `rows`) is the floor and `maxRows` the ceiling (none when empty).
 * Null for a template with no multiline control.
 * @param {any} template
 * @param {Record<string, unknown>} props the resolved props
 * @param {{ lineHeight: number, paddingY: number }} metrics
 * @returns {{ minH: number, maxH: number | null } | null}
 */
export function rowsBounds(template, props, { lineHeight }) {
    const ml = multilineOf(template, props);
    if (!ml) return null;
    const box = rows => rows * lineHeight;
    const auto = props[ml.autoSize] === true;
    const min = auto && props[ml.minRows] != null ? props[ml.minRows] : props[ml.rows];
    const max = auto && props[ml.maxRows] != null ? props[ml.maxRows] : null;
    return { minH: box(Number(min)), maxH: max === null ? null : box(Number(max)) };
}

/**
 * The min and max height of a multiline control's text layer, from its own line height: a ratio below 4 is measured at the font size.
 * @param {any} template
 * @param {Record<string, unknown>} props the resolved props
 * @param {{ lineHeight: number, fontSize: number }} layer
 * @returns {{ minH: number | undefined, maxH: number | undefined }}
 */
export function multilineLayerBounds(template, props, layer) {
    const lineHeight = layer.lineHeight < 4 ? layer.lineHeight * layer.fontSize : layer.lineHeight;
    const bounds = rowsBounds(template, props, { lineHeight });
    return { minH: bounds?.minH, maxH: bounds?.maxH ?? undefined };
}

const kebabOf = name => name.replace(/[A-Z]/g, c => `-${c.toLowerCase()}`);

/**
 * What a multiline control puts on the root of Play and of the export: the resize option and autoSize as data attributes, the rows as custom properties
 * (`--<template>-rows`, and the autoSize min and max), which the stylesheet turns into the box's height with the line height and padding tokens.
 * @param {any} template
 * @param {Record<string, unknown>} props the resolved props
 * @returns {{ attrs: Record<string, string | true>, vars: Record<string, string> }}
 */
export function multilineStyleOf(template, props) {
    const ml = multilineOf(template, props);
    /** @type {Record<string, string | true>} */
    const attrs = {}, vars = {};
    if (!ml) return { attrs, vars };
    // The whole box acts as the field: the cursor is the text cursor over it and a click on its padding focuses the field (see forwardFocus).
    attrs['data-field-box'] = '';
    attrs[`data-${kebabOf(ml.resize)}`] = String(props[ml.resize]);
    vars[`--${template.id}-${kebabOf(ml.rows)}`] = String(props[ml.rows]);
    if (props[ml.autoSize] === true) {
        attrs[`data-${kebabOf(ml.autoSize)}`] = true;
        for (const key of [ml.minRows, ml.maxRows]) if (props[key] != null) vars[`--${template.id}-${kebabOf(key)}`] = String(props[key]);
    }
    return { attrs, vars };
}

/** The root attribute an enum prop is written as (`data-kind`): the prop lays the box out, or is the multiline control's resize option. Undefined when none is. */
export function enumAttrOf(template, prop) {
    const written = template.props[prop]?.dataAttr === true || nodeWritersOf(template).some(w => w.prop === prop && w.field === 'layout') || template.control?.multiline?.resize === prop;
    return written ? `data-${kebabOf(prop)}` : undefined;
}

/** The node kind a display key targets: `root` is the instance's frame, otherwise the anatomy slot's or the part's kind. */
export const targetKindOf = (template, key) => {
    if (key === 'root') return 'frame';
    const slot = Array.isArray(template.anatomy) ? template.anatomy.find(s => s.id === key) : undefined;
    const part = Array.isArray(template.parts) ? template.parts.find(p => p.id === key) : undefined;
    const kind = slot ?? part;
    // A prop-only swap icon names no anatomy slot or part; its def still decides the kind.
    if (!kind) return (template.icons ?? []).some(d => d && typeof d === 'object' && d.slot === key) ? 'icon' : null;
    if (part?.arc) return 'arc';
    return kind.kind === 'icon' ? 'icon' : kind.kind === 'frame' ? 'frame' : kind.kind === 'glyph' ? 'glyph' : kind.kind === 'line' ? 'line' : 'text';
};

/** The text a counter part shows: the value's length, and `/ max` when the template has a maximum. */
export const counterLabel = (value, max) => `${String(value ?? '').length}${max != null ? ` / ${max}` : ''}`;

/** The text an overflow text shows: the count, or the limit and a plus once the count is above the limit (Badge's 99+). Never stored. */
export const overflowLabel = (count, limit) => (count != null && Number(count) > Number(limit) ? `${limit}+` : String(count ?? ''));

/** The text a derived text part or slot shows for these props, or undefined when it has none (a plain text). */
/**
 * A text of the items a page shows (antd's showTotal): `{total}` is the count of items, `{start}` and `{end}` the first and last item of the page.
 * @param {string} format
 * @param {unknown} total
 * @param {unknown} size the items a page holds
 * @param {unknown} page the current page, 1 first
 */
export function rangeLabel(format, total, size, page) {
    const n = Math.max(0, Number(total) || 0), per = Math.max(1, Number(size) || 1);
    const at = Math.min(Math.max(1, Number(page) || 1), Math.max(1, Math.ceil(n / per)));
    const start = n === 0 ? 0 : (at - 1) * per + 1, end = Math.min(n, at * per);
    return String(format ?? '').replaceAll('{total}', String(n)).replaceAll('{start}', String(start)).replaceAll('{end}', String(end));
}

/**
 * A number as antd's Statistic shows it: the whole part grouped by threes with the group separator, the decimals cut or padded to the precision (none given: as typed),
 * after the decimal separator. A value that is not a number is shown as it is.
 * @param {unknown} value
 * @param {unknown} precision the decimals (a negative or empty one keeps them as typed)
 * @param {unknown} group the group separator
 * @param {unknown} decimal the decimal separator
 */
export function numberLabel(value, precision, group, decimal) {
    const text = String(value ?? '').trim();
    const m = /^(-?)(\d+)(?:\.(\d+))?$/.exec(text);
    if (!m) return text;
    const p = precision === null || precision === undefined || precision === '' || Number(precision) < 0 ? undefined : Math.floor(Number(precision));
    const [, sign, whole, frac = ''] = m;
    let int = whole, dec = frac;
    if (p !== undefined) {
        const rounded = Number(`${whole}.${frac || '0'}`).toFixed(p);
        [int, dec = ''] = rounded.split('.');
    }
    const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, String(group ?? ''));
    return `${sign}${grouped}${dec ? `${String(decimal ?? '.')}${dec}` : ''}`;
}

/**
 * A duration as antd's Statistic timer writes it (formatTimeStr): each unit the format names (Y years, M months, D days, H hours, m minutes, s seconds, S milliseconds) takes
 * what is left of the time after the larger units, padded to as many digits as the format repeats its letter (HH:mm:ss); text in square brackets is kept as it is ([days]).
 * Self-contained: the export embeds its source (export-sources.js).
 * @param {number} ms the duration in milliseconds (less than nothing is nothing)
 * @param {unknown} format
 */
export function durationLabel(ms, format) {
    const letters = 'YMDHmsS', sizes = [31536e6, 2592e6, 864e5, 36e5, 6e4, 1e3, 1];
    let left = Math.max(0, Number.isFinite(ms) ? ms : 0);
    const escape = /\[[^\]]*]/g, kept = (String(format ?? '').match(escape) ?? []).map(t => t.slice(1, -1));
    let text = String(format ?? '').replace(escape, '[]');
    for (let i = 0; i < letters.length; i++) {
        if (!text.includes(letters[i])) continue;
        const value = Math.floor(left / sizes[i]);
        left -= value * sizes[i];
        text = text.replace(new RegExp(`${letters[i]}+`, 'g'), match => String(value).padStart(match.length, '0'));
    }
    let at = 0;
    return text.replace(/\[]/g, () => kept[at++] ?? '');
}

/** The milliseconds a timer starts from: its value in seconds (a countdown's time left, a countup's time passed). */
export const timerStartMs = value => { const n = Number(value); return Number.isFinite(n) ? n * 1000 : 0; };

/** Whether a number text is a timer at these props (a Statistic with Timer countdown or countup). */
export const timerOn = (number, props) => number?.timer !== undefined && ['countdown', 'countup'].includes(String(props[number.timer]));

/** The sweep of an arc a number gives (a percent): 0 to 100, nothing as 0. */
export function arcSweepOf(value) {
    const n = Number(value);
    return value == null || value === '' || !Number.isFinite(n) ? 0 : Math.min(100, Math.max(0, n));
}

/** The info of a Progress (antd's format, `{percent}%` by default): the format with {percent} the percent, held between 0 and 100 (antd's validProgress). */
export function percentLabel(format, percent) {
    const n = Number(percent);
    const held = !Number.isFinite(n) || n < 0 ? 0 : Math.min(100, n);
    return String(format ?? '').replaceAll('{percent}', String(held));
}

function derivedTextOf(text, props) {
    if (text?.color) return triggerText(props[text.color.value], props[text.color.format]);
    if (text?.percent) return percentLabel(props[text.percent.format], props[text.percent.value]);
    if (text?.number && timerOn(text.number, props)) return durationLabel(timerStartMs(props[text.number.value]), props[text.number.format]);
    if (text?.number) return numberLabel(props[text.number.value], props[text.number.precision], props[text.number.group], props[text.number.decimal]);
    if (text?.range) return rangeLabel(props[text.range.format], props[text.range.total], props[text.range.size], props[text.range.page]);
    if (text?.counter) return counterLabel(props[text.counter.value], props[text.counter.max]);
    if (text?.overflow) return overflowLabel(props[text.overflow.value], props[text.overflow.limit]);
    return undefined;
}

/**
 * Whether a persistent state is on: its own prop is set, or the prop of a state that is an alias of it (`as`: Read only is the disabled state turned on by
 * its own prop). Every surface asks this one question.
 * @param {any} template
 * @param {string} state
 * @param {Record<string, unknown>} props the resolved props
 */
export function stateOn(template, state, props) {
    return Object.entries(template.persistentStates).some(([name, def]) => (name === state || (/** @type {any} */ (def).as === state && /** @type {any} */ (def).inert !== true)) && props[/** @type {any} */ (def).prop] === true);
}

/** Whether one condition holds for the resolved props: `{ prop, is }`, `{ prop, empty }` (a string prop is empty), `{ all: [...] }` (every one holds) or `{ any: [...] }` (one holds). */
export function conditionHolds(cond, props) {
    if (cond.all) return cond.all.every(c => conditionHolds(c, props));
    if (cond.any) return cond.any.some(c => conditionHolds(c, props));
    const raw = props[cond.prop];
    if ('is' in cond) return raw === cond.is;
    return (String(raw ?? '') === '') === cond.empty;
}

/**
 * The id of the placeholder part the value outranks, or undefined: the part the control's placeholder prop writes, when the control declares
 * `hidePlaceholderWhenFilled`. Canvas, Play and the export all read this one rule.
 * @param {any} template
 * @returns {string | undefined}
 */
export function placeholderPartOf(template) {
    const control = template.control;
    if (!control?.hidePlaceholderWhenFilled || !control.placeholder) return undefined;
    return template.props[control.placeholder]?.node?.key;
}

/** The names of the props a condition reads, in order. */
export function conditionProps(cond) {
    return cond.all || cond.any ? (cond.all || cond.any).flatMap(conditionProps) : [cond.prop];
}

/**
 * The parts the canvas draws, as nodes in the master and in each instance: `{ id, kind, shownWhen, text, canvas, reason }`. A part
 * with `canvas: false` is play-only and has no node; `reason` says why.
 * @param {any} template
 */
export const canvasPartsOf = template => (template.parts ?? []).filter(p => p.canvas !== false);

/**
 * What the parts write to their nodes, for the resolved literal props: `visible` from `shownWhen`, and the counter text. A glyph or
 * a fixed text is written when the master is built, so it writes nothing here.
 * @param {any} template
 * @param {Record<string, unknown>} props
 * @returns {{ key: string, field: string, value: unknown }[]}
 */
export function partWrites(template, props) {
    /** @type {{ key: string, field: string, value: unknown }[]} */
    const out = [];
    if (template.control?.hideWhenEmpty) out.push({ key: template.control.slot, field: 'visible', value: String(props[template.control.value] ?? '') !== '' });
    const placeholderPart = placeholderPartOf(template);
    const valueFilled = template.control ? String(props[template.control.value] ?? '') !== '' : false;
    // A read-only input shows its value, never the placeholder: readOnly outranks it like a value does.
    const readOnly = template.control?.readonly ? props[template.control.readonly] === true : false;
    for (const part of canvasPartsOf(template)) {
        // The value wins: a placeholder part is hidden while the value is not empty (control.hidePlaceholderWhenFilled).
        const outranked = part.id === placeholderPart && (valueFilled || readOnly);
        out.push({ key: part.id, field: 'visible', value: conditionHolds(part.shownWhen, props) && !outranked });
        const partText = derivedTextOf(part.text, props);
        if (partText !== undefined) out.push({ key: part.id, field: 'text', value: partText });
        // An arc whose sweep a prop gives (a percent ring) takes that share of the circle, 0 to 100, or of its `span` (a dashboard's 285 degrees are a span of 79.17).
        // A dashboard's ring starts and spans where its gap props put it (`gapBy`, antd's gapDegree and gapPosition); its ends follow its cap prop (`capBy`, strokeLinecap).
        const gap = part.arc?.gapBy ? gapArc(props[part.arc.gapBy.degree], props[part.arc.gapBy.position]) : null;
        if (gap) out.push({ key: part.id, field: 'arcStart', value: gap.start });
        const span = gap ? gap.span : part.arc?.span ?? 100;
        if (part.arc?.sweepBy !== undefined) out.push({ key: part.id, field: 'arcSweep', value: Math.round(arcSweepOf(props[part.arc.sweepBy]) * span) / 100 });
        else if (gap) out.push({ key: part.id, field: 'arcSweep', value: span });
        if (part.arc?.capBy !== undefined) out.push({ key: part.id, field: 'arcCap', value: String(props[part.arc.capBy] ?? 'butt') });
    }
    // A text slot with a condition is a layer shown while it holds (an affix text, shown with its switch and a non-empty text).
    for (const slot of template.anatomy) {
        // A popup box that starts hidden (a collapsed item's tooltip) stays hidden on the canvas while it is made; the designer's eye shows it.
        if (slot.shownWhen && !(slot.startHidden === true && conditionHolds(slot.shownWhen, props))) out.push({ key: slot.id, field: 'visible', value: conditionHolds(slot.shownWhen, props) });
        // A derived text slot shows its counter's length or its overflow label, as a derived part does.
        const slotText = derivedTextOf(slot.text, props);
        if (slotText !== undefined) out.push({ key: slot.id, field: 'text', value: slotText });
    }
    // A text with `centerWhen` is centred while that state holds (the number between a spinner's buttons).
    for (const slot of (template.anatomy ?? []).filter(s => s.centerWhen !== undefined)) out.push({ key: slot.id, field: 'textAlign', value: props[slot.centerWhen] === true ? 'center' : 'left' });
    // A container with `hideWhen` is there but not drawn while that state holds (a Select's clear button while nothing is chosen): the last word on its visibility.
    // One with no condition of its own is drawn again once the state is off (a Pagination's page numbers after Simple).
    for (const slot of (template.anatomy ?? []).filter(s => s.hideWhen !== undefined)) {
        if (props[slot.hideWhen] === true) out.push({ key: slot.id, field: 'visible', value: false });
        else if (slot.shownWhen === undefined) out.push({ key: slot.id, field: 'visible', value: true });
    }
    return out;
}

/**
 * Problems in a template's display mapping, as messages. Every key must be `root` or an anatomy slot, every property must be one its
 * node kind takes, and every source must be a token of the template.
 * @param {any} template
 * @returns {string[]}
 */
export function displayProblems(template) {
    if (!template.display || typeof template.display !== 'object' || Array.isArray(template.display)) return ['schema has no display mapping'];
    const tokens = Object.values(template.tokens || {}).flat();
    const out = [];
    for (const [key, props] of Object.entries(template.display)) {
        const kind = targetKindOf(template, key);
        if (!kind) { out.push(`display maps "${key}", which is not root or an anatomy slot`); continue; }
        for (const [prop, source] of Object.entries(props)) {
            if (!NODE_PROPERTIES[kind][prop]) { out.push(`display maps "${key}" to "${prop}", which a ${kind} does not take`); continue; }
            if (!tokens.includes(source)) out.push(`display maps "${key}.${prop}" to "${source}", which is not a token`);
        }
    }
    return out;
}

/**
 * The node variable keys (`vars`) a mapped property is bound through in the editor. One property can take more than one key
 * (an icon's size binds both width and height). `paddingX` and `paddingY` use the editor's paired padding keys.
 * @type {Record<string, string[]>}
 */
export const VARIABLE_KEYS = {
    fill: ['fills.0'],
    fillFallback: ['fallbackFill'],
    gradientFrom: ['fills.0.stop.0'],
    gradientTo: ['fills.0.stop.1'],
    stroke: ['stroke'],
    // A length with no CSS mapping on purpose: the border width binds like any mapped property (so bind, Auto Fix
    // and the variables window pick it up), but the export draws it on the ::before overlay from the node, not as
    // a root declaration.
    strokeWidth: ['strokeWidth'],
    radius: ['radius'],
    paddingX: ['padH'],
    paddingY: ['padV'],
    paddingStart: ['padL'],
    paddingEnd: ['padR'],
    paddingTop: ['padT'],
    paddingBottom: ['padB'],
    gap: ['gap'],
    gapCross: ['gapCross'],
    fontSize: ['fontSize'],
    lineHeight: ['lineHeight'],
    typography: ['typography'],
    height: ['h'],
    width: ['w'],
    minWidth: ['minW'],
    minHeight: ['minH'],
    radiusEnd: ['rTR', 'rBR'],
    radiusTopLeft: ['rTL'],
    radiusTopRight: ['rTR'],
    radiusBottomRight: ['rBR'],
    radiusBottomLeft: ['rBL'],
    strokeLeftWidth: ['strokeL'],
    strokeTopWidth: ['strokeT'],
    strokeRightWidth: ['strokeR'],
    strokeBottomWidth: ['strokeB'],
    size: ['w', 'h'],
    shadow: ['effects'],
    dropShadow: ['effects'],
};

/**
 * The literal props that write a node field, in prop order, as [prop, node, field]. A prop with no `node` writes nothing
 * (hasIcon, disabled): hasIcon is handled by the anatomy and state sync. Loading writes the root opacity.
 * @param {import('../templates/schema.js').TemplateSchema} template
 */
function nodeWritersOf(template) {
    return Object.entries(template.props)
        .filter(([, def]) => def.source === 'literal')
        .flatMap(([prop, def]) => [/** @type {any} */ (def).node, .../** @type {any} */ (def).nodes ?? []].filter(Boolean).map(n => ({ prop, key: n.key, field: n.field, values: n.values, flag: n.flag, fillWhenNone: n.fillWhenNone })));
}

/**
 * The text decoration of the lines that are on, one value for the node, Play and the export: `underline`, `line-through`, both as `underline line-through`, or `none`.
 * @param {string[]} lines the decoration lines that are on (any order)
 * @returns {string}
 */
export function textDecorationOf(lines) {
    return NODE_FIELDS.text.textDecoration.flags.filter(f => lines.includes(f)).join(' ') || 'none';
}

/**
 * Which decoration lines a node's `textDecoration` value draws: the canvas draws the underline and the strike from this, not from an exact match.
 * @param {unknown} value
 * @returns {{ underline: boolean, strike: boolean }}
 */
export function decorationLinesOf(value) {
    const words = String(value ?? 'none').split(/\s+/);
    return { underline: words.includes('underline'), strike: words.includes('line-through') };
}

/**
 * Whether the canvas draws a prop's text as bullets: it is the control's value and the prop named by `control.maskUnless` is off. The value stays in its prop.
 * @param {any} template
 * @param {string} prop
 * @param {Record<string, unknown>} props the resolved props
 */
export const masked = (template, prop, props) => template.control?.value === prop && maskedOn(template, props);

/** Whether the control's text is masked for these props: it has a mask, the mask applies (`maskWhen`), and the prop that unmasks it is off. */
export const maskedOn = (template, props) => template.control?.maskUnless !== undefined && (template.control.maskWhen === undefined || conditionHolds(template.control.maskWhen, props)) && props[template.control.maskUnless] !== true;

/** The multiline control for these props, or null: the control has one and it applies (`when`). */
export function multilineOf(template, props) {
    const ml = template.control?.multiline;
    return ml && (ml.when === undefined || conditionHolds(ml.when, props)) ? ml : null;
}

/**
 * The prop that stores the text of a display key's layer: the literal prop whose `node` is `{ key, field: 'text' }`. Undefined when the key has none.
 * @param {any} template
 * @param {string} key
 * @returns {string | undefined}
 */
export function textPropOfKey(template, key) {
    return nodeWritersOf(template).find(w => w.key === key && w.field === 'text')?.prop;
}

/**
 * The canvas is the source of truth for text: the props to write back so each text prop holds the text its layer shows. A layer is read through
 * `textOf(key)` (undefined when the instance has no layer for it). A masked control's layer holds bullets, not the value, so it is never written back.
 * @param {any} template
 * @param {Record<string, unknown>} props the instance's resolved props
 * @param {(key: string) => string | undefined} textOf
 * @returns {Record<string, string | number>} prop -> text (a number for a number prop), only where the layer and the prop differ
 */
export function textWriteBacks(template, props, textOf) {
    /** @type {Record<string, string | number>} */
    const out = {};
    for (const { prop, key, field } of nodeWritersOf(template)) {
        if (field !== 'text' || masked(template, prop, props)) continue;
        const text = textOf(key);
        if (typeof text !== 'string' || text === String(props[prop] ?? '')) continue;
        // A number prop takes back only a whole numeral (the page typed in a Pagination's simple field); other text leaves it alone.
        if (template.props[prop]?.type === 'number') { if (/^\d+$/.test(text.trim())) out[prop] = Number(text.trim()); }
        else out[prop] = text;
    }
    return out;
}

/**
 * The node fields the literal props write, with the value each one writes. A boolean writes the field value its `values` map gives.
 * @param {import('../templates/schema.js').TemplateSchema} template
 * @param {Record<string, unknown>} props the instance's resolved literal props
 * @returns {{ key: string, field: string, value: string }[]}
 */
export function literalFields(template, props) {
    /** @type {{ key: string, field: string, value: unknown }[]} */
    const out = [];
    /** @type {Map<string, { entry: { key: string, field: string, value: unknown }, on: Set<string> }>} the one entry of a field several flag props write */
    const flagged = new Map();
    for (const { prop, key, field, values, flag } of nodeWritersOf(template)) {
        const spec = NODE_FIELDS[targetKindOf(template, key)][field];
        const raw = props[prop];
        // Flag props compose into one value: the flags that are on, in the field's order (`underline line-through`), else `none`.
        if (flag !== undefined) {
            const id = `${key}\0${field}`;
            if (!flagged.has(id)) { const entry = { key, field, value: 'none' }; flagged.set(id, { entry, on: new Set() }); out.push(entry); }
            const held = flagged.get(id);
            if (raw === true) held.on.add(flag);
            held.entry.value = textDecorationOf([...held.on]);
            continue;
        }
        // An enum prop may write a different value to each of its options (the kind lays the box out as a row or a column).
        // An option whose value follows another prop may name no value for some of its options: the field is then the node's own (a top Drawer's width).
        if (values) { const value = mappedValue(values, raw, props); if (value !== undefined) out.push({ key, field, value }); }
        else if (spec.kind === 'boolean') out.push({ key, field, value: spec.values[String(raw === true)] });
        else if (spec.kind === 'number') out.push({ key, field, value: raw == null ? null : Number(raw) });
        else if (spec.kind === 'image' || spec.kind === 'color') out.push({ key, field, value: raw == null || raw === '' ? null : String(raw) });
        else out.push({ key, field, value: masked(template, prop, props) ? '•'.repeat(String(raw).length) : String(raw) });
    }
    return out;
}

/**
 * The node fields literal props write, per display key: the label text. These fields belong to the instance
 * once a prop writes them, so the copy from the master never overwrites them.
 * @param {import('../templates/schema.js').TemplateSchema} template
 * @returns {{ key: string, field: string }[]}
 */
export function literalFieldNames(template) {
    return nodeWritersOf(template).flatMap(({ key, field }) => (OWNED_NODE_FIELDS[field] ?? [field]).map(name => ({ key, field: name })));
}

/** The node fields of a column besides its span (see geometry/grid.js). */
const COLUMN_MOVES = ['colOffset', 'colOrder', 'colPush', 'colPull'];

/** The node fields a prop's field writes: `width` is a fixed width (or hug), so it owns the width, its sizing and, for a text, whether it measures itself. */
const OWNED_NODE_FIELDS = { justify: ['primaryAlign', 'gapAuto', 'gapKeep', 'gapMode'], counterAlign: ['counterAlign', 'alignBaseline'], width: ['w', 'layoutSizingH', 'autoW'], height: ['h', 'layoutSizingV'], heightSizing: ['layoutSizingV'], widthSizing: ['layoutSizingH'], imageFill: ['fills'], fillColor: ['fills'] };

/** An image fill without the natural size of its old picture. */
function withoutNaturalSize({ iw, ih, ...rest }) {
    return rest;
}

/**
 * The fills of a node that holds a picture: its other fills stay as they are (none is hidden or added) and the picture is the top fill (the list is stored top first), covering the box. A picture
 * the node already has keeps everything but its asset (hidden, mode, scale, opacity are the designer's, set in the Fill panel); only the asset is the prop's. No asset removes the
 * picture. The result is the whole `fills` list.
 * @param {unknown} asset the asset id, or nothing
 * @param {{ fills?: any[] } | undefined} node
 */
function imageFillPatch(asset, node, assets) {
    const video = asset != null && typeof assets?.[asset] === 'string' && assets[asset].startsWith('data:video/');
    const kind = video ? 'video' : 'image', key = video ? 'video' : 'image';
    const colours = (node?.fills ?? []).filter(f => f.type !== 'image' && f.type !== 'video');
    const own = (node?.fills ?? []).find(f => f.type === kind);
    // The mode and the tile scale stay the designer's across a new source; the old picture's natural size goes with it.
    if (asset == null) return { fills: colours };
    // A template picture prop holds an asset id; a video asset is a video source, so the prop binds video sources and modes like image ones. A kept video keeps its poster.
    if (own) return { fills: [{ ...((video ? own.video === asset : own.image === asset) ? own : withoutNaturalSize(own)), [key]: asset }, ...colours] };
    return { fills: [video ? { type: 'video', video: asset, mode: 'fill', scale: 1, opacity: 1, visible: true } : { type: 'image', image: asset, mode: 'fill', scale: 1, opacity: 1, visible: true }, ...colours] };
}

/**
 * What a field write puts on a node: the field itself, except `width`, which is a fixed width (its sizing fixed, and a text no longer measures itself) or, with
 * no number, hug (and a text measures itself again); and `gap`, where no number is none.
 * @param {string} field
 * @param {unknown} value
 * @param {string} type the node's type (`text` or a frame)
 * @returns {Record<string, unknown>}
 */
export function nodeFieldPatch(field, value, type, node, assets) {
    if (field === 'imageFill') return imageFillPatch(value, node, assets);
    // A colour the user typed (a ColorPicker's value): the layer's one solid fill; an empty or unknown text is antd's cleared colour, no fill.
    if (field === 'fillColor') {
        const c = parseColor(value);
        return { fills: c ? [{ type: 'solid', color: colorHex({ ...c, a: 1 }), opacity: Math.round(c.a * 100) / 100, visible: true }] : [] };
    }
    if (field === 'width') {
        if (value == null) return type === 'text' ? { layoutSizingH: 'hug', autoW: true } : { layoutSizingH: 'hug' };
        return type === 'text' ? { w: value, layoutSizingH: 'fixed', autoW: false } : { w: value, layoutSizingH: 'fixed' };
    }
    // Justify packs the items at one side, or spreads them over the free space (the canvas's auto gap). As CSS, the gap stays the least space between two items.
    if (field === 'justify') {
        const spread = String(value).startsWith('space-');
        return { primaryAlign: spread ? 'start' : value, gapAuto: spread, gapKeep: spread, gapMode: spread ? String(value).slice('space-'.length) : 'between' };
    }
    // A column of a Row: a whole row of 24, and no offset, order, push or pull, are no key on the node.
    // A span of 0 hides the column (antd), so it is kept.
    if (field === 'colSpan') return { colSpan: value == null ? undefined : value === 0 ? 0 : colSpanPatch(value) };
    if (field === 'colFlex') return { colFlex: value || undefined };
    if (ROW_BREAKPOINT_FIELDS.includes(field)) return { [field]: value && value !== 'inherit' ? value : undefined };
    // A breakpoint left empty says nothing; an offset of 0 there takes the smaller one's offset away.
    if (BREAKPOINT_FIELDS.includes(field)) return { [field]: value === '' ? undefined : value ?? undefined };
    if (COLUMN_MOVES.includes(field)) return { [field]: value || undefined };
    if (field === 'height') return value == null ? { layoutSizingV: 'hug' } : { h: value, layoutSizingV: 'fixed' };
    if (field === 'heightSizing') return { layoutSizingV: value };
    // A width that gives way to hug comes back when the layer is fixed again (a Menu collapsed and opened keeps its 240).
    if (field === 'widthSizing' && value === 'hug' && node?.layoutSizingH === 'fixed') return { layoutSizingH: 'hug', fixedW: node.w };
    if (field === 'widthSizing' && value === 'fixed' && node?.layoutSizingH === 'hug' && node.fixedW !== undefined) return { layoutSizingH: 'fixed', w: node.fixedW, fixedW: undefined };
    // A width the holder fills stays filled on a component's own root (a Menu across a header): `fixed` only answers a hug there.
    if (field === 'widthSizing' && value === 'fixed' && node?.layoutSizingH === 'fill' && node.behavior?.group === undefined && node.behavior?.part === undefined) return {};
    if (field === 'widthSizing') return { layoutSizingH: value };
    if (field === 'gap') return { gap: value == null ? 0 : value };
    // A row count is at least one (the canvas never holds none).
    if (field === 'maxLines') return { maxLines: value == null ? 1 : value };
    if (field === 'opacity') return { opacity: value ?? 1 };
    // Baseline is a flag of its own on the node (the canvas lines the text up only in a row); the alignment under it is the start.
    if (field === 'counterAlign' && value === 'baseline') return { counterAlign: 'start', alignBaseline: true };
    if (field === 'counterAlign' && node?.alignBaseline) return { counterAlign: value, alignBaseline: false };
    return { [field]: value };
}

/**
 * The data attributes and custom properties the props that write layout, gap and width put on the root of Play and of the export, so the stylesheet's rules
 * (fieldRules in the codegen) draw them: a layout is `data-<prop>`, a gap or a width `--<template>-<prop>` in px (none for no width).
 * @param {import('../templates/schema.js').TemplateSchema} template
 * @param {Record<string, unknown>} props the resolved props
 * @returns {{ attrs: Record<string, string>, vars: Record<string, string> }}
 */
export function fieldStyleOf(template, props, assets = {}) {
    /** @type {Record<string, string>} */
    const attrs = {}, vars = {}, style = {};
    for (const writer of nodeWritersOf(template)) {
        const { prop, field } = writer;
        if (field === 'layout' || field === 'layoutReverse' || field === 'justify') attrs[`data-${prop}`] = String(props[prop]);
        else if (field === 'primaryAlign') attrs[`data-${prop}-align`] = alignValueOf(writer, props[prop], props);
        else if (field === 'counterAlign') attrs[`data-${prop}-cross`] = alignValueOf(writer, props[prop], props);
        else if (field === 'textAlign') attrs[`data-${prop}-text`] = alignValueOf(writer, props[prop], props);
        // A text style the stylesheet draws from a data attribute on the root (italic, an underline or a strike line), and a line clamp from its count.
        else if (field === 'fontStyle' || writer.flag !== undefined) { if (props[prop] === true) attrs[`data-${kebabOf(prop)}`] = ''; }
        else if (field === 'textTruncate') { if (props[prop] === true) attrs[`data-${kebabOf(prop)}`] = ''; }
        else if (field === 'layoutWrap' || field === 'wrapReverse') { if (props[prop] === true) attrs[`data-${kebabOf(prop)}`] = ''; }
        else if (field === 'colSpan' || COLUMN_MOVES.includes(field)) vars[`--${kebabOf(field)}`] = String(props[prop] ?? (field === 'colSpan' ? GRID_COLUMNS : 0));
        // `initial` when a breakpoint says nothing, so the rule falls back and a nested Row takes nothing from the outer one.
        else if (field.startsWith('colFlex')) {
            // A flex also lifts the span's max width.
            const css = colFlexCss(props[prop]), at = field.slice('colFlex'.length).toLowerCase(), end = at ? `-${at}` : '';
            Object.assign(vars, { [`--col-flex${end}`]: css ?? 'initial', [`--col-max${end}`]: css ? 'none' : 'initial' });
        }
        else if (ROW_BREAKPOINT_FIELDS.includes(field)) { if (props[prop] != null && props[prop] !== 'inherit') attrs[`data-${kebabOf(prop)}`] = String(props[prop]); }
        else if (BREAKPOINT_FIELDS.includes(field)) vars[`--${kebabOf(field)}`] = String(props[prop] ?? 'initial');
        else if (field === 'fillColor') { const c = parseColor(props[prop]); if (c) { attrs[`data-${kebabOf(prop)}`] = ''; vars[`--${template.id}-${kebabOf(prop)}`] = colorHex(c); } }
        else if (field === 'maxLines') { if (props[prop] != null) vars[`--${template.id}-${kebabOf(prop)}`] = String(props[prop]); }
        else if (field === 'widthSizing' && writer.key !== 'root') { if (props[prop] === true) attrs[`data-${kebabOf(prop)}`] = ''; }
        else if (rootSizingByMap(writer)) { if (template.props[prop].type === 'boolean') { if (props[prop] === true) attrs[`data-${kebabOf(prop)}`] = ''; } else attrs[`data-${prop}`] = String(props[prop]); }
        else if ((field === 'gap' || field === 'width' || field === 'height') && props[prop] != null) {
            const value = writer.values ? mappedValue(writer.values, props[prop], props) : props[prop];
            if (value != null) vars[fieldVarOf(template, writer)] = `${value}px`;
        }
        // A picture is a data attribute that clears the colour under it, and the asset's source as the root's own background image: not a custom property, which Chrome drops
        // above about 2 MB (a picture is a data URL of any size here). The export carries a short URL as a custom property the stylesheet reads.
        // The picture of the root is the root's background; a picture on another layer is that layer's own (Play draws it from the layer's fill, the export from its rule).
        else if (field === 'imageFill' && writer.key === 'root' && props[prop] != null && assets[String(props[prop])]) { attrs[`data-${prop}`] = ''; style.backgroundImage = `url("${assets[String(props[prop])]}")`; }
    }
    // A span of 0 hides the column in the windows where it holds (codegen columnRules).
    const spans = nodeWritersOf(template).filter(w => w.field.startsWith('colSpan'));
    if (spans.length) {
        const col = Object.fromEntries(spans.map(w => [w.field, props[w.prop]]));
        for (const [name, min] of BREAKPOINTS) if (colAt(col, min).colSpan === 0) attrs[`data-hide-${name.toLowerCase()}`] = '';
    }
    const multiline = multilineStyleOf(template, props);
    return { attrs: { ...attrs, ...multiline.attrs }, vars: { ...vars, ...multiline.vars }, style };
}

/**
 * The prop writers whose fields the export draws with data attributes and custom properties, as { prop, key, field }.
 * @param {import('../templates/schema.js').TemplateSchema} template
 */
export function fieldWritersOf(template) {
    // A nested layer's Fixed sizing is a data attribute too (its width is the layer's own `width` writer); a root's sizing is the instance's own.
    return nodeWritersOf(template).filter(({ field, key }) => ['layout', 'layoutReverse', 'layoutWrap', 'wrapReverse', 'colSpan', ...COLUMN_MOVES, ...BREAKPOINT_FIELDS, ...ROW_BREAKPOINT_FIELDS, 'colFlex', 'justify', 'gap', 'width', 'height', 'primaryAlign', 'counterAlign', 'textAlign', 'imageFill', 'fillColor', 'fontStyle', 'textDecoration', 'textTruncate', 'maxLines'].includes(field) || (field === 'widthSizing' && key !== 'root'));
}
/**
 * The custom property a gap, width or height writer carries: `--<template>-<prop>`, and `-height` after it for a height (one prop may write a width and a height),
 * unless the prop is itself named height.
 * @param {{ id: string }} template
 * @param {{ prop: string, field: string }} writer
 */
export function fieldVarOf(template, writer) {
    return `--${template.id}-${writer.prop}${writer.field === 'height' && writer.prop !== 'height' ? '-height' : ''}`;
}
/** A root whose sizing a prop maps (a Menu that hugs while collapsed): the stylesheet says it too, so the export follows. */
const rootSizingByMap = writer => writer.field === 'widthSizing' && writer.key === 'root' && writer.values !== undefined && Object.values(writer.values).includes('hug');
export function rootSizingWritersOf(template) {
    return nodeWritersOf(template).filter(rootSizingByMap);
}

/**
 * The alignment a primaryAlign writer gives for a prop's value: the writer's own value map (an enum), else a boolean's true and false map
 * (a Switch's handle: on is the end).
 * @param {{ values?: Record<string, any> }} writer
 * @param {unknown} raw the prop's value
 * @param {Record<string, unknown>} [props] the resolved props, for an option whose value follows another prop
 * @returns {string}
 */
export function alignValueOf(writer, raw, props = {}) {
    return writer.values ? mappedValue(writer.values, raw, props) : NODE_FIELDS.frame[writer.field ?? 'primaryAlign'].values[String(raw === true)];
}

/**
 * The value an option maps to. An option may follow another prop instead: `{ prop, values }` (Space's Align "auto" is centred in a row, at the start in a column).
 * @param {Record<string, any>} values
 * @param {unknown} raw
 * @param {Record<string, unknown>} props
 */
export function mappedValue(values, raw, props) {
    const value = values[String(raw)];
    return value !== null && typeof value === 'object' ? value.values[String(props[value.prop])] : value;
}

/**
 * The alignments a primaryAlign writer can give: the distinct values of its map, or start and end for a boolean.
 * @param {{ values?: Record<string, string> }} writer
 * @returns {string[]}
 */
export function alignValuesOf(writer) {
    return [...new Set(Object.values(writer.values ?? NODE_FIELDS.frame[writer.field ?? 'primaryAlign'].values).flatMap(v => typeof v === 'object' ? Object.values(v.values) : v))];
}
