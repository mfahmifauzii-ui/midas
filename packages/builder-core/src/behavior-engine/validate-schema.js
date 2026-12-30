import { GLYPHS } from './glyphs.js';
import { NODE_FIELDS, STATE_ATTRIBUTE, displayProblems, enumAttrOf, stateAttributesOf, targetKindOf } from './display.js';

const LITERAL_TYPES = ['boolean', 'string', 'number', 'enum', 'iconComponent', 'image', 'rules'];

/** @param {unknown} v */
export const isPlainObject = v => v !== null && typeof v === 'object' && !Array.isArray(v);
/** @param {unknown} v */
const isName = v => typeof v === 'string' && v.trim() !== '';

/**
 * Problems in one prop definition, as messages.
 * @param {string} name
 * @param {any} def
 * @param {Record<string, any>} props
 */
function propProblems(name, def, props) {
    const out = [];
    if (!isPlainObject(def)) return [`prop "${name}" must be an object`];
    if (def.source === 'variable') {
        if (!isName(def.collection)) out.push(`prop "${name}" is variable but names no collection`);
        if (def.modes !== undefined && (!Array.isArray(def.modes) || def.modes.length === 0 || !def.modes.every(isName))) out.push(`prop "${name}" modes must be a non-empty list of mode names`);
        for (const [mode, rule] of Object.entries(def.styles ?? {})) {
            if (!['solid', 'dashed', 'dotted'].includes(rule?.borderStyle)) out.push(`prop "${name}" style for mode "${mode}" has no border style (solid, dashed or dotted)`);
        }
    } else if (def.source === 'literal') {
        if (!LITERAL_TYPES.includes(def.type)) out.push(`prop "${name}" has unknown type "${def.type}"`);
        if (def.type === 'enum') {
            if (!Array.isArray(def.options) || def.options.length === 0) out.push(`prop "${name}" is an enum with no options`);
            else if (!def.options.includes(def.default)) out.push(`prop "${name}" has default "${def.default}" that is not in its options`);
        }
        if (def.type === 'rules' && !(Array.isArray(def.default) && def.default.length === 0)) out.push(`prop "${name}" is rules but its default is not an empty list`);
        if (def.type === 'boolean' && typeof def.default !== 'boolean') out.push(`prop "${name}" is boolean but its default is not`);
        if (def.exclusiveWith !== undefined && (def.type !== 'boolean' || !isPlainObject(props[def.exclusiveWith]) || props[def.exclusiveWith].type !== 'boolean' || props[def.exclusiveWith].source !== 'literal')) out.push(`prop "${name}" exclusiveWith must name a boolean literal prop`);
        if (def.fillEmpty !== undefined && (def.type !== 'boolean' || !isPlainObject(def.fillEmpty) || !isPlainObject(props[def.fillEmpty.prop]) || props[def.fillEmpty.prop].source !== 'literal' || props[def.fillEmpty.prop].type !== 'string' || typeof def.fillEmpty.text !== 'string')) out.push(`prop "${name}" fillEmpty must name a literal string prop and its fallback text`);
        if (def.type === 'string' && typeof def.default !== 'string') out.push(`prop "${name}" is string but its default is not`);
        if (def.decimal !== undefined && (typeof def.decimal !== 'boolean' || def.type !== 'number')) out.push(`prop "${name}" decimal must be a boolean on a number prop`);
        if (def.type === 'number' && def.decimal === true) { if (!(def.default === null || Number.isFinite(def.default))) out.push(`prop "${name}" is a decimal number but its default is not a number or null`); }
        else if (def.type === 'number' && !(def.default === null || (Number.isInteger(def.default) && def.default >= 0))) out.push(`prop "${name}" is a number but its default is not a whole number, 0 or more, or null`);
        if (def.derived !== undefined) {
            const d = def.derived;
            const readable = n => props[n]?.source === 'literal' && (props[n].type === 'number' || props[n].type === 'string');
            if (def.type === 'number' && isPlainObject(d) && d.map !== undefined) {
                const m = d.map;
                if (!isPlainObject(m) || !['enum', 'boolean'].includes(props[m.prop]?.type) || !isPlainObject(m.values) || !(props[m.prop].type === 'boolean' ? ['true', 'false'] : props[m.prop].options).every(o => Number.isInteger(m.values[o]))) out.push(`prop "${name}" derived map must name an enum or boolean prop and give a whole number for each of its options (true and false for a boolean)`);
            }
            // The pages a count of items fills at a size each (a Pagination's page count from total and pageSize).
            else if (def.type === 'number' && isPlainObject(d) && d.pages !== undefined) {
                const p = d.pages;
                if (!isPlainObject(p) || props[p.total]?.type !== 'number' || props[p.size]?.type !== 'number') out.push(`prop "${name}" derived pages must name a number prop for its total and one for its size`);
            }
            else if (def.type === 'boolean' && isPlainObject(d) && d.when !== undefined) out.push(...conditionProblems(d.when, props, `prop "${name}" derived when`));
            // The limit is a number prop, or a literal number (a count that holds at zero).
            else if (def.type !== 'boolean' || !isPlainObject(d) || !readable(d.value) || !(typeof d.limit === 'number' || props[d.limit]?.type === 'number') || !['gte', 'lte', 'gt', 'lt'].includes(d.cmp)) out.push(`prop "${name}" derived must be { when } or { value, limit, cmp: gte | lte } on a boolean prop (the second over a text or number prop and a number prop or a literal number)`);
        }
        if (def.dataAttr !== undefined && (def.dataAttr !== true || def.source !== 'literal' || def.type === 'boolean')) out.push(`prop "${name}" dataAttr must be true on a text or number prop`);
        if (def.defaultMode !== undefined && !(Array.isArray(def.modes) && def.modes.includes(def.defaultMode))) out.push(`prop "${name}" defaultMode "${def.defaultMode}" is not one of its modes`);
        if (def.atMost !== undefined && (def.type !== 'number' || props[def.atMost]?.type !== 'number')) out.push(`prop "${name}" atMost must name a number prop`);
    } else {
        out.push(`prop "${name}" has unknown source "${def.source}"`);
    }
    if (def.requires !== undefined) {
        if (!Array.isArray(def.requires)) out.push(`prop "${name}" requires must be a list of dimensions`);
        else for (const dim of def.requires) {
            const target = isPlainObject(props[dim]) && props[dim];
            if (!target || target.source !== 'variable') out.push(`prop "${name}" requires "${dim}", which is not a variable prop`);
        }
    }
    if (def.visibleIf !== undefined) out.push(...conditionProblems(def.visibleIf, props, `prop "${name}" visibleIf`));
    // Props the panel folds under one heading (a Col's breakpoint).
    if (def.group !== undefined && !(typeof def.group === 'string' && def.group && typeof def.label === 'string')) out.push(`prop "${name}" group must be a name, on a prop with a label`);
    if (def.control !== undefined) {
        const count = def.source === 'variable' ? def.modes?.length : def.options?.length;
        if (def.control !== 'segmented') out.push(`prop "${name}" control "${def.control}" is not segmented`);
        else if (def.source === 'literal' && def.type !== 'enum') out.push(`prop "${name}" control "segmented" needs an enum prop`);
        else if (!(count >= 2 && count <= 3)) out.push(`prop "${name}" control "segmented" takes 2 to 3 options`);
    }
    // A remembered prop keeps its value while a switch hides it, so it only means something on a prop that a visibleIf hides.
    if (def.remembered !== undefined) {
        if (typeof def.remembered !== 'boolean') out.push(`prop "${name}" remembered must be a boolean`);
        else if (def.remembered && def.visibleIf === undefined) out.push(`prop "${name}" is remembered but has no visibleIf: only a prop a switch hides is remembered`);
    }
    return out;
}

/**
 * Problems in a condition (a `shownWhen` on an anatomy slot): `all` is a non-empty list of conditions; a test names a literal prop
 * that exists, with `is` on a boolean or enum prop, or `empty` (a boolean) on a string prop.
 * @param {any} cond
 * @param {Record<string, any>} props
 * @param {string} where names the condition in the messages
 * @returns {string[]}
 */
function conditionProblems(cond, props, where) {
    if (!isPlainObject(cond)) return [`${where} must be an object`];
    if ('all' in cond) {
        if (!Array.isArray(cond.all) || cond.all.length === 0) return [`${where} "all" must be a non-empty list of conditions`];
        return cond.all.flatMap(c => conditionProblems(c, props, where));
    }
    if ('any' in cond) {
        if (!Array.isArray(cond.any) || cond.any.length === 0) return [`${where} "any" must be a non-empty list of conditions`];
        return cond.any.flatMap(c => conditionProblems(c, props, where));
    }
    const target = isPlainObject(props[cond.prop]) ? props[cond.prop] : null;
    if (!target) return [`${where} refers to unknown prop "${cond.prop}"`];
    if (target.source !== 'literal') return [`${where} tests "${cond.prop}", which is not a literal prop`];
    if ('is' in cond) return ['boolean', 'enum'].includes(target.type) ? [] : [`${where} tests "${cond.prop}" with "is", which needs a boolean or enum prop`];
    if ('empty' in cond) return typeof cond.empty === 'boolean' && ['string', 'number'].includes(target.type) ? [] : [`${where} tests "${cond.prop}" with "empty", which needs a string or number prop and a boolean`];
    return [`${where} has neither "is" nor "empty"`];
}

/**
 * The tests of a glyph's condition: one `{ prop, is: boolean }` or an `all` of them. Null when it is anything else (the stylesheet shows a glyph by attributes, so it can
 * only follow on/off states).
 * @param {any} cond
 * @returns {{ prop: string, is: boolean }[] | null}
 */
export function glyphTests(cond) {
    const list = isPlainObject(cond) && Array.isArray(cond.all) ? cond.all : [cond];
    return list.every(t => isPlainObject(t) && typeof t.prop === 'string' && (typeof t.is === 'boolean' || typeof t.is === 'string') && Object.keys(t).length === 2) ? list : null;
}

/**
 * Problems in the `shownWhen` of the anatomy slots: only a text, control, glyph or frame-container slot has one, and its condition must hold on the template's props.
 * @param {any} schema
 * @param {Record<string, any>} props
 * @returns {string[]}
 */
function shownWhenProblems(schema, props) {
    const out = [];
    for (const slot of Array.isArray(schema.anatomy) ? schema.anatomy : []) {
        if (!isPlainObject(slot) || slot.shownWhen === undefined) continue;
        if (slot.kind !== 'text' && slot.kind !== 'control' && slot.kind !== 'glyph' && slot.kind !== 'frame' && slot.kind !== 'line') out.push(`anatomy slot "${slot.id}" has shownWhen but is not a text, control, glyph, frame or line slot`);
        out.push(...conditionProblems(slot.shownWhen, props, `anatomy slot "${slot.id}" shownWhen`));
    }
    return out;
}

/**
 * The variable prop a token group draws from: `fromSize` -> the variable prop named `size` (case-insensitive), or null.
 * @param {string} group
 * @param {Record<string, any>} props
 * @returns {string | null}
 */
export function dimensionOfGroup(group, props) {
    const want = group.slice(4).toLowerCase();
    const hit = Object.entries(props || {}).find(([name, def]) => name.toLowerCase() === want && def?.source === 'variable');
    return hit ? hit[0] : null;
}

/**
 * Problems in a template schema, as messages. An empty list means the schema is valid. Pure: nothing is changed.
 * @param {import('../templates/schema.js').TemplateSchema} schema
 * @param {{ templateIds?: Set<string> }} [context] the ids of the templates the schema lives among: a slot's `accepts` must name one of them.
 *   Without it (a schema checked on its own) the ids are not checked.
 * @returns {string[]}
 */
/**
 * The problems of a template's `notice` (a box Play and the export float at an edge of the screen and close after a while): the placement is a literal enum prop or one
 * fixed placement, the duration a number prop, the pause on hover a boolean prop, and the progress bar a frame of the anatomy.
 * @param {any} schema
 */
function noticeProblems(schema) {
    const n = schema.notice;
    if (n === undefined) return [];
    if (!isPlainObject(n)) return ['notice must be an object'];
    const out = [], props = isPlainObject(schema.props) ? schema.props : {};
    const placement = props[n.placement];
    if (!(placement ? placement.type === 'enum' && placement.options.every(o => NOTICE_PLACEMENTS.includes(o)) : NOTICE_PLACEMENTS.includes(n.placement))) out.push(`notice placement must be one of ${NOTICE_PLACEMENTS.join(', ')}, or an enum prop of them`);
    if (props[n.duration]?.type !== 'number') out.push('notice duration must name a number prop (seconds, 0 keeps it)');
    if (!['message', 'notification'].includes(n.layer)) out.push('notice layer must be message or notification (its Z-index variable)');
    if (n.content !== undefined && props[n.content]?.type !== 'string') out.push('notice content must name a string prop (the text the type methods take)');
    if (n.pauseOnHover !== undefined && props[n.pauseOnHover]?.type !== 'boolean') out.push('notice pauseOnHover must name a boolean prop');
    const tokens = Object.values(isPlainObject(schema.tokens) ? schema.tokens : {}).flat();
    for (const key of ['gap', 'inset']) if (!tokens.includes(n[key])) out.push(`notice ${key} must name a length token (the stack's ${key === 'gap' ? 'space between notices' : 'distance from the edge'})`);
    if (n.stack !== undefined && !(isPlainObject(n.stack) && Number.isInteger(n.stack.threshold) && n.stack.threshold > 0 && tokens.includes(n.stack.peek))) out.push('notice stack must say its threshold (a whole number above 0) and its peek (a length token)');
    if (n.progress !== undefined && !(schema.anatomy ?? []).some(a => a.id === n.progress && a.kind === 'frame')) out.push('notice progress must name a frame of the anatomy');
    return out;
}

/** Where a notice may stand: antd's notification placements. */
export const NOTICE_PLACEMENTS = ['topLeft', 'topRight', 'bottomLeft', 'bottomRight', 'top', 'bottom'];

export function validateTemplateSchema(schema, { templateIds, schemas } = {}) {
    if (!isPlainObject(schema)) return ['schema must be an object'];
    const out = [];
    if (!isName(schema.id)) out.push('schema has no id');
    if (!isName(schema.name)) out.push('schema has no name');

    out.push(...noticeProblems(schema));
    const anatomy = Array.isArray(schema.anatomy) ? schema.anatomy : [];
    if (!Array.isArray(schema.anatomy)) out.push('anatomy must be a list');
    const seen = new Set();
    for (const slot of anatomy) {
        if (!isPlainObject(slot) || !isName(slot.id)) { out.push('anatomy slot has no id'); continue; }
        if (seen.has(slot.id)) out.push(`duplicate anatomy slot "${slot.id}"`);
        seen.add(slot.id);
        if (!['text', 'control', 'icon', 'frame', 'glyph', 'line'].includes(slot.kind)) out.push(`anatomy slot "${slot.id}" has unknown kind "${slot.kind}"`);
        if (slot.kind === 'frame') {
            // A frame may stack its layers (layout none): they overlap, each at the frame's corner (a Spin's ring holder); a grid frame lays them on equal columns (Content).
            if (slot.layout !== 'horizontal' && slot.layout !== 'vertical' && slot.layout !== 'grid' && slot.layout !== 'none') out.push(`frame slot "${slot.id}" layout must be horizontal, vertical, grid or none`);
            if (slot.optional) out.push(`frame slot "${slot.id}" cannot be optional`);
            if (slot.edge !== undefined && (slot.edge !== 'right' || slot.parent !== undefined)) out.push(`frame slot "${slot.id}" edge must be right, on a container of the box itself`);
            if (slot.centred !== undefined && (slot.centred !== true || slot.edge !== 'right')) out.push(`frame slot "${slot.id}" centred goes with edge right`);
            if (slot.strokeSides !== undefined && !['left', 'top', 'right', 'bottom'].includes(slot.strokeSides)) out.push(`frame slot "${slot.id}" strokeSides must be left, top, right or bottom`);
            if (slot.managed && slot.shownWhen === undefined) out.push(`frame slot "${slot.id}" is managed but unconditional: a managed container names when it shows`);
            // A container that holds nothing is a drawn box when the display maps it (a Switch's handle).
            // A box of the anatomy is a container of the slot that names it (its instances sit there).
            const holdsContent = (Array.isArray(schema.slots) ? schema.slots : []).some(c => isPlainObject(c) && (c.parent === slot.id || [c.box].flat().includes(slot.id)));
            // A container holds slots or parts (a Spin's ring holder turns its arcs, which are parts).
            const holdsPart = (Array.isArray(schema.parts) ? schema.parts : []).some(p => isPlainObject(p) && p.parent === slot.id);
            if (!anatomy.some(c => isPlainObject(c) && c.parent === slot.id) && !holdsPart && !holdsContent && !drawnBox(schema, slot.id)) out.push(`frame slot "${slot.id}" holds no slot`);
        }
        if (slot.parent !== undefined) {
            const holder = anatomy.find(c => isPlainObject(c) && c.id === slot.parent);
            if (!holder || holder.kind !== 'frame') out.push(`anatomy slot "${slot.id}" has the parent "${slot.parent}", which is not a frame slot`);
            // Containers nest two levels (a panel's message row holds its text column), never deeper.
            else if (slot.kind === 'frame' && anatomy.find(c => isPlainObject(c) && c.id === holder.parent)?.parent !== undefined) out.push(`frame slot "${slot.id}" sits too deep: containers nest two levels`);
        }
        if (slot.managed && !['icon', 'text', 'control', 'glyph', 'frame', 'line'].includes(slot.kind)) out.push(`anatomy slot "${slot.id}" is managed but not an icon, text, control, glyph, frame or line slot`);
        // A line is a vector line node of the instance (a divider rule), along one axis: managed and optional, a layer of the root.
        if (slot.kind === 'line') {
            if (slot.axis !== 'horizontal' && slot.axis !== 'vertical') out.push(`line slot "${slot.id}" axis must be horizontal or vertical`);
            if (slot.managed !== true || slot.optional !== true) out.push(`line slot "${slot.id}" must be managed and optional`);
            if (slot.parent !== undefined) out.push(`line slot "${slot.id}" is a layer of the root: it has no parent`);
        }
        // A frame on the root's corner while a boolean holds (a Badge over its children).
        if (slot.onCorner !== undefined && (slot.kind !== 'frame' || slot.parent !== undefined || !(schema.props?.[slot.onCorner]?.type === 'boolean' && schema.persistentStates?.[slot.onCorner]?.marker === true))) out.push(`slot "${slot.id}" onCorner must be a frame of the root, named by a boolean prop with a marker state`);
        // A glyph is a built-in outline drawn in a box: managed, shown by a state the root says as an attribute (so Play and the export need no layer).
        if (slot.kind === 'glyph') {
            if (!Object.hasOwn(GLYPHS, slot.glyph)) out.push(`glyph slot "${slot.id}" names the glyph "${slot.glyph}", which is not a built-in glyph`);
            if (slot.managed !== true || slot.optional !== true) out.push(`glyph slot "${slot.id}" must be managed and optional`);
            if (slot.hoverFill !== undefined && !Object.values(isPlainObject(schema.tokens) ? schema.tokens : {}).flat().includes(slot.hoverFill)) out.push(`glyph slot "${slot.id}" hoverFill "${slot.hoverFill}" is not a token`);
            if (slot.inset !== undefined && !Object.values(isPlainObject(schema.tokens) ? schema.tokens : {}).flat().includes(slot.inset)) out.push(`glyph slot "${slot.id}" inset "${slot.inset}" is not a token`);
            if (slot.corner !== undefined && (slot.corner !== 'bottom-right' || slot.parent !== undefined)) out.push(`glyph slot "${slot.id}" corner must be bottom-right, on a glyph that is a layer of the box itself`);
            const tests = glyphTests(slot.shownWhen);
            const attrs = stateAttributesOf(schema);
            const state = tests !== null && tests.every(t => isPlainObject(schema.props) && (typeof t.is === 'boolean'
                ? schema.props[t.prop]?.type === 'boolean' && attrs.some(a => a.prop === t.prop)
                : schema.props[t.prop]?.type === 'enum' && schema.props[t.prop].options.includes(t.is) && enumAttrOf(schema, t.prop) !== undefined));
            if (!state) out.push(`glyph slot "${slot.id}" needs a shownWhen of { prop, is } tests (or an all of them): a boolean prop that a state with an attribute follows, or an enum option of a prop the root says as an attribute`);
        }
        // A managed text or control layer is made and removed from the props: the schema says when its instance layer is wanted.
        if (slot.managed && slot.kind !== 'icon' && slot.shownWhen === undefined) out.push(`managed ${slot.kind} slot "${slot.id}" needs a shownWhen`);
        // An always visible icon slot is on every instance: it has no switch, so it is the one managed slot that is not optional.
        if (slot.alwaysVisible !== undefined && typeof slot.alwaysVisible !== 'boolean') out.push(`anatomy slot "${slot.id}" alwaysVisible must be true or false`);
        if (slot.alwaysVisible === true) {
            if (!(slot.kind === 'icon' && slot.managed)) out.push(`anatomy slot "${slot.id}" alwaysVisible needs a managed icon slot`);
            if (slot.optional) out.push(`alwaysVisible slot "${slot.id}" cannot be optional`);
        }
        else if (slot.managed && !slot.optional && slot.kind !== 'frame') out.push(`managed anatomy slot "${slot.id}" must be optional`);
    }
    const text = anatomy.filter(s => isPlainObject(s) && (s.kind === 'text' || s.kind === 'control') && (!s.optional || s.id === schema.primarySlot));
    const shown = anatomy.filter(s => isPlainObject(s) && s.alwaysVisible === true && s.kind === 'icon' && s.managed);
    const drawn = anatomy.some(s => isPlainObject(s) && s.kind === 'frame' && drawnBox(schema, s.id));
    if (text.length === 0 && shown.length === 0 && !drawn && !(Array.isArray(schema.slots) && schema.slots.length > 0)) out.push('anatomy needs a required text or control slot, an always visible icon slot, a drawn box or a content slot');

    const props = isPlainObject(schema.props) ? schema.props : null;
    if (!props) out.push('props must be an object');
    else for (const [name, def] of Object.entries(props)) out.push(...propProblems(name, def, props));

    const tokens = schema.tokens;
    if (!isPlainObject(tokens)) out.push('tokens must be an object');
    else {
        for (const [group, names] of Object.entries(tokens)) {
            if (!group.startsWith('from') || !Array.isArray(names)) { out.push(`tokens group "${group}" must be from<Dimension> with a list of names`); continue; }
            if (!dimensionOfGroup(group, props || {})) out.push(`tokens group "${group}" has no variable prop "${group.slice(4)}"`);
        }
    }

    const allTokens = isPlainObject(tokens) ? Object.values(tokens).flat() : [];
    out.push(...stateProblems(schema, allTokens, props || {}));
    out.push(...displayProblems(schema));
    out.push(...tokenKindProblems(schema, allTokens));
    out.push(...tokenRoleProblems(schema, allTokens));
    out.push(...elementProblems(schema));
    if (schema.rootLayout !== undefined && !['horizontal', 'vertical'].includes(schema.rootLayout)) out.push(`rootLayout "${schema.rootLayout}" must be horizontal or vertical`);
    if (schema.rootPrimaryAlign !== undefined && !['start', 'center', 'end'].includes(schema.rootPrimaryAlign)) out.push(`rootPrimaryAlign "${schema.rootPrimaryAlign}" must be start, center or end`);
    if (schema.rootStrokeSides !== undefined && !['left', 'top', 'right', 'bottom'].includes(schema.rootStrokeSides)) out.push('rootStrokeSides must be left, top, right or bottom');
    if (schema.rootReverseZ !== undefined && typeof schema.rootReverseZ !== 'boolean') out.push('rootReverseZ must be true (first on top) or false (last on top)');
    if (schema.rootWidth !== undefined && !(typeof schema.rootWidth === 'number' && Number.isFinite(schema.rootWidth) && schema.rootWidth > 0)) out.push('rootWidth must be a positive number of px');
    if (schema.rootAlign !== undefined && !['start', 'center', 'end'].includes(schema.rootAlign)) out.push(`rootAlign "${schema.rootAlign}" must be start, center or end`);
    if (schema.isControl !== undefined && typeof schema.isControl !== 'boolean') out.push('isControl must be true or false');
    out.push(...sampleProblems(schema));
    out.push(...iconProblems(schema, allTokens));
    out.push(...partTokenProblems(schema, allTokens));
    out.push(...partParentProblems(schema));
    out.push(...slotProblems(schema, templateIds, schemas));
    out.push(...controlProblems(schema));
    out.push(...primarySlotProblems(schema));
    out.push(...shownWhenProblems(schema, props || {}));
    out.push(...focusTargetProblems(schema));
    out.push(...interactionProblems(schema));
    out.push(...motionProblems(schema, allTokens));
    out.push(...shareProblems(schema));
    // A calendar's header controls (antd Calendar's year and month Selects and its mode switch) name content slots of the template that sit in a box.
    for (const key of ['yearSelect', 'monthSelect', 'modeSwitch']) {
        const id = schema.calendar?.[key];
        if (id !== undefined && !(schema.slots ?? []).some(slot => slot.id === id && slot.parent !== undefined)) out.push(`calendar ${key} must name a content slot in a box, not "${id}"`);
    }
    // dateField: the text a picker writes its date in; presets: a click on a `[data-date-preset]` in its popup picks that date (antd presets).
    if (schema.dateField !== undefined && !(schema.anatomy?.some(a => a.id === schema.dateField.text) && [undefined, true].includes(schema.dateField.presets) && (schema.dateField.presets === undefined || (schema.popups ?? []).length > 0))) out.push('dateField must name a text of the anatomy; presets is true, on a template with a popup');
    out.push(...toggleProblems(schema, templateIds), ...linkProblems(schema), ...(schema.joint?.when === undefined || STATE_ATTRIBUTE.test(String(schema.statePseudo?.[schema.joint.when] ?? '')) ? [] : ['joint when must name a persistent state with an attribute']), ...stickyProblems(schema), ...filterProblems(schema), ...controlledPressProblems(schema), ...(schema.loading === undefined || (schema.props?.[schema.loading.src]?.type === 'image' && schema.props?.[schema.loading.fallback]?.type === 'string' && schema.props?.[schema.loading.placeholder]?.type === 'boolean' && schema.tokenKinds?.[schema.loading.placeholderBg] === 'color') ? [] : ['loading must name an image src, a text fallback, a boolean placeholder and a colour token']), ...(schema.preview === undefined || (schema.props?.[schema.preview?.when]?.type === 'boolean' && schema.props?.src?.type === 'image' && ['mask', 'fg', 'iconSize', 'gap'].every(k => schema.tokenKinds?.[schema.preview[k]] !== undefined)) ? [] : ['preview when must name a boolean prop, on a template with an image src']), ...pinProblems(schema), ...pageJumpProblems(schema), ...rangeProblems(schema), ...percentTextProblems(schema), ...colorTextProblems(schema), ...numberTextProblems(schema));
    out.push(...pressProblems(schema));
    out.push(...popupProblems(schema, templateIds), ...composeProblems(schema));
    out.push(...ratioProblems(schema), ...sliderProblems(schema));
    // A line of blocks (Progress steps) names its count and value props, its box, and its colour and length tokens.
    if (schema.segments !== undefined) {
        const g = schema.segments, kinds = isPlainObject(schema.tokenKinds) ? schema.tokenKinds : {};
        if (!isPlainObject(g) || !['count', 'value'].every(k => schema.props?.[g[k]]?.type === 'number') || !(schema.anatomy ?? []).some(a => a?.id === g.box && a.kind === 'frame') || !['on', 'off'].every(k => kinds[g[k]] === 'color') || !['width', 'height'].every(k => kinds[g[k]] === 'length')) out.push('segments must name number props count and value, a frame box, and its colour and length tokens');
    }
    // A corner mark's offset names two number props, on a template with a corner mark.
    if (schema.cornerOffset !== undefined && (!isPlainObject(schema.cornerOffset) || !['x', 'y'].every(a => schema.props?.[schema.cornerOffset[a]]?.type === 'number') || !(schema.anatomy ?? []).some(a => a?.onCorner !== undefined))) out.push('cornerOffset must name number props x and y, on a template with an onCorner frame');
    out.push(...revealProblems(schema));
    out.push(...nodeProblems(schema));
    out.push(...outlineProblems(schema));
    if (!Array.isArray(schema.events)) out.push('events must be a list');
    else for (const ev of schema.events) if (!isPlainObject(ev) || !isName(ev.name) || typeof ev.exposeAsTrigger !== 'boolean') out.push('event needs a name and exposeAsTrigger');

    return out;
}

/**
 * Problems in the token roles: every key is a token, every value a role or a per-mode role map. A value with
 * a slash is a reference to another token variable of the same template (`<group>/<token>`).
 * @param {string[]} allTokens
 */
function tokenRoleProblems(schema, allTokens) {
    const roles = schema.tokenRoles;
    if (roles === undefined) return [];
    if (!isPlainObject(roles)) return ['tokenRoles must be an object'];
    const out = [];
    const refOf = v => (typeof v === 'string' && v.startsWith('./')) ? v : null;
    for (const [token, entry] of Object.entries(roles)) {
        if (!allTokens.includes(token)) { out.push(`tokenRoles names "${token}", which is not a token`); continue; }
        const values = typeof entry === 'string' ? [entry] : isPlainObject(entry) ? Object.values(entry) : null;
        if (!values || !values.every(isName)) { out.push(`tokenRoles["${token}"] must be a role or a map of mode to role`); continue; }
        for (const value of values) {
            const ref = refOf(value);
            if (!ref) continue;
            const name = ref.slice(2);
            if (!allTokens.includes(name)) out.push(`tokenRoles["${token}"] refers to "${ref}", which is not a token variable of this template`);
        }
    }
    return out;
}

/**
 * Problems in the state declarations: persistent states (a boolean prop and the tokens it replaces) and preview-only states
 * (colour tokens only, replaced by tokens of the template).
 * @param {any} schema
 * @param {string[]} allTokens
 * @param {Record<string, any>} props
 * @returns {string[]}
 */
function stateProblems(schema, allTokens, props) {
    const out = [];
    const persistent = isPlainObject(schema.persistentStates) ? schema.persistentStates : null;
    const preview = isPlainObject(schema.previewStates) ? schema.previewStates : null;
    if (!persistent) out.push('persistentStates must be an object');
    if (!preview) out.push('previewStates must be an object');
    // A cursor rule names a boolean prop that is an attribute state of the root (`when`, or `unless` for while it is off), or has neither: then it always holds.
    for (const entry of Array.isArray(schema.cursor) ? schema.cursor : []) {
        if (entry?.when === undefined && entry?.unless === undefined) {
            if (!isName(entry?.value)) out.push('cursor rule needs a cursor value');
            continue;
        }
        const prop = entry.unless ?? entry.when;
        // `when` may also name the disabled state or a prop that blocks the click.
        if (entry.unless === undefined && isName(entry.value) && (prop === schema.element?.disabledState || schema.element?.blockClickProps?.includes(prop))) continue;
        const owner = Object.entries(persistent || {}).find(([, def]) => isPlainObject(def) && def.prop === prop);
        if (!owner || !STATE_ATTRIBUTE.test(String(schema.statePseudo?.[owner[0]] ?? '')) || !isName(entry.value)) out.push(`cursor rule "${prop}" needs an attribute state of that prop and a cursor value`);
    }
    // A state's own previews (a ghost Button's hover) name preview states of the template and map tokens to tokens, on a state the root says as an attribute.
    for (const [name, def] of Object.entries(persistent || {})) {
        if (!isPlainObject(def) || def.previews === undefined) continue;
        const tokens = Object.values(isPlainObject(schema.tokens) ? schema.tokens : {}).flat();
        if (!STATE_ATTRIBUTE.test(String(schema.statePseudo?.[name] ?? '')) || !isPlainObject(def.previews) || Object.entries(def.previews).some(([ps, map]) => !Object.hasOwn(preview || {}, ps) || !isPlainObject(map) || Object.entries(map).some(([b, t]) => !tokens.includes(b) || !tokens.includes(t)))) out.push(`persistent state "${name}" previews must map preview states to tokens, on an attribute state`);
    }
    // A gated preview state names a state of the template and a boolean prop that is an attribute state of the root.
    for (const [state, gate] of Object.entries(isPlainObject(schema.previewRequires) ? schema.previewRequires : {})) {
        if (!preview || !Object.hasOwn(preview, state)) out.push(`previewRequires names "${state}", which is not a preview state`);
        else if (!Object.values(persistent || {}).some(def => isPlainObject(def) && def.prop === gate && STATE_ATTRIBUTE.test(String(schema.statePseudo?.[Object.keys(persistent).find(k => persistent[k] === def)] ?? '')))) out.push(`preview state "${state}" needs prop "${gate}", which must be an attribute state of the root`);
    }
    for (const [state, def] of Object.entries(persistent || {})) {
        if (!isPlainObject(def)) { out.push(`persistent state "${state}" must be an object`); continue; }
        const prop = props[def.prop];
        if (!prop || prop.source !== 'literal' || prop.type !== 'boolean') out.push(`persistent state "${state}" needs a boolean prop, not "${def.prop}"`);
        if (!isPlainObject(def.tokens)) { out.push(`persistent state "${state}" must name its tokens`); continue; }
        // A hiding state hides the root in Play and the export: only an attribute state can, so a pseudo-class never hides on hover.
        if (def.hide === true && !STATE_ATTRIBUTE.test(String(schema.statePseudo?.[state] ?? ''))) out.push(`persistent state "${state}" hides the root, so it must be an attribute state (statePseudo [data-…])`);
        if (def.as !== undefined) {
            const target = isPlainObject(persistent) ? persistent[def.as] : undefined;
            if (!isPlainObject(target)) out.push(`persistent state "${state}" is an alias of "${def.as}", which is not a persistent state`);
            else if (target.as !== undefined) out.push(`persistent state "${state}" is an alias of "${def.as}", which is itself an alias`);
            // An inert alias (read only) draws its own tokens instead of the target's; any other alias takes none of its own.
            if (Object.keys(def.tokens).length && def.inert !== true) out.push(`persistent state "${state}" is an alias and takes no tokens of its own`);
        }
        for (const [base, stateToken] of Object.entries(def.tokens)) {
            if (!allTokens.includes(base)) out.push(`persistent state "${state}" overrides "${base}", which is not a token`);
            if (!allTokens.includes(/** @type {string} */ (stateToken))) out.push(`persistent state "${state}" maps "${base}" to "${stateToken}", which is not a token`);
        }
    }
    for (const [state, overrides] of Object.entries(preview || {})) {
        if (state in (persistent || {})) out.push(`state "${state}" is declared as both persistent and preview-only`);
        if (!isPlainObject(overrides)) { out.push(`preview state "${state}" must be an object`); continue; }
        for (const [base, stateToken] of Object.entries(overrides)) {
            if (!['color', 'effect', 'dropShadow'].includes(schema.tokenKinds?.[base])) out.push(`preview state "${state}" changes "${base}", but preview states change colours and shadows only (a token of kind color or effect)`);
            if (!allTokens.includes(/** @type {string} */ (stateToken))) out.push(`preview state "${state}" maps "${base}" to "${stateToken}", which is not a token`);
        }
    }
    return out;
}

/**
 * Problems in the kind of each token: every token of the template has a kind the resolver knows.
 * @param {any} schema
 * @param {string[]} allTokens
 * @returns {string[]}
 */
function tokenKindProblems(schema, allTokens) {
    const kinds = isPlainObject(schema.tokenKinds) ? schema.tokenKinds : {};
    return allTokens.filter(t => !['length', 'ratio', 'color', 'typography', 'effect', 'dropShadow', 'duration', 'easing'].includes(kinds[t])).map(t => `token "${t}" has no kind (length, ratio, color, typography, effect, duration or easing)`);
}

/**
 * Problems in the element a component is written as: its tag, its attributes, the persistent state that disables it, and the props
 * that stop onClick (boolean literal props).
 * @param {any} schema
 * @returns {string[]}
 */
function elementProblems(schema) {
    const el = schema.element;
    if (!isPlainObject(el)) return ['schema has no element'];
    const out = [];
    if (!isName(el.tag)) out.push('element has no tag');
    if (!isPlainObject(el.attrs)) out.push('element attrs must be an object');
    // A template may declare no disabled state (a non-interactive one); a name it does declare must be a persistent state.
    if (el.disabledState !== undefined && (!isPlainObject(schema.persistentStates) || !(el.disabledState in schema.persistentStates))) out.push(`element disabledState "${el.disabledState}" is not a persistent state`);
    if (el.dimmedBy !== undefined && (!Array.isArray(el.dimmedBy) || el.dimmedBy.some(name => !schema.statePseudo?.[name]))) out.push('element dimmedBy must list states that have a statePseudo');
    if (!Array.isArray(el.blockClickProps)) out.push('element blockClickProps must be a list');
    else for (const prop of el.blockClickProps) {
        const def = isPlainObject(schema.props) ? schema.props[prop] : undefined;
        if (!def || def.source !== 'literal' || def.type !== 'boolean') out.push(`element blockClickProps names "${prop}", which is not a boolean prop`);
    }
    const props = isPlainObject(schema.props) ? schema.props : {};
    // The tag may follow a variable prop's mode (a Title's level: h1 to h5): every mode names its tag, matched by the mode's name.
    if (el.tagBy !== undefined) {
        const def = isPlainObject(el.tagBy) ? props[el.tagBy.prop] : undefined;
        if (!def || def.source !== 'variable') out.push('element tagBy must name a variable prop');
        else if (!isPlainObject(el.tagBy.tags)) out.push('element tagBy needs the tag of each mode');
        else for (const mode of def.modes ?? []) if (!isName(el.tagBy.tags[mode])) out.push(`element tagBy has no tag for the mode "${mode}"`);
    }
    // A link: the element's href is a text prop (Play and the export write it, the canvas has none).
    if (el.hrefProp !== undefined && !(props[el.hrefProp]?.source === 'literal' && props[el.hrefProp]?.type === 'string')) out.push(`element hrefProp "${el.hrefProp}" is not a text prop`);
    // The href is written only while the boolean prop hrefUnless is off (a Breadcrumb's current item is not a link).
    if (el.targetProp !== undefined && !(el.hrefProp !== undefined && props[el.targetProp]?.source === 'literal' && props[el.targetProp]?.type === 'enum')) out.push(`element targetProp "${el.targetProp}" needs an hrefProp and an enum prop`);
    if (el.hrefUnless !== undefined && !(el.hrefProp !== undefined && props[el.hrefUnless]?.source === 'literal' && props[el.hrefUnless]?.type === 'boolean')) out.push(`element hrefUnless "${el.hrefUnless}" needs an hrefProp and a boolean prop`);
    return out;
}

/**
 * Problems in the managed icon slots: each def names a boolean show prop and an icon component prop, and either a placement enum
 * (each value maps to a managed anatomy slot) or a fixed managed slot. Each def names the colour and size tokens of its slot.
 * @param {any} schema
 * @param {string[]} allTokens
 * @returns {string[]}
 */
function iconProblems(schema, allTokens) {
    const icons = schema.icons ?? [];
    if (!Array.isArray(icons)) return ['icons must be a list'];
    const props = isPlainObject(schema.props) ? schema.props : {};
    const managed = (Array.isArray(schema.anatomy) ? schema.anatomy : []).filter(s => isPlainObject(s) && s.managed && s.kind === 'icon').map(s => s.id);
    const out = [];
    // A managed slot is drawn from its definition: one that no definition names would never show.
    const named = new Set(icons.flatMap(icon => isPlainObject(icon) ? [icon.slot, ...(isPlainObject(props[icon.placement]?.slots) ? Object.values(props[icon.placement].slots).flat() : [])] : []));
    for (const id of managed) if (!named.has(id)) out.push(`managed anatomy slot "${id}" has no icon def`);
    icons.forEach((icon, i) => {
        const tag = `icon def ${i}`;
        if (!isPlainObject(icon)) { out.push(`${tag} must be an object`); return; }
        const showName = typeof icon.show === 'string' ? icon.show : isPlainObject(icon.show) ? icon.show.prop : icon.show;
        const show = props[showName], component = props[icon.component];
        const always = (Array.isArray(schema.anatomy) ? schema.anatomy : []).some(s => isPlainObject(s) && s.id === icon.slot && s.alwaysVisible === true);
        if (always) { if (icon.show !== undefined) out.push(`${tag} shows an alwaysVisible slot, so it has no show switch`); }
        else if (!show || show.source !== 'literal' || show.type !== 'boolean') out.push(`${tag} show "${showName}" is not a boolean prop`);
        else if (isPlainObject(icon.show) && typeof icon.show.is !== 'boolean') out.push(`${tag} show "is" must be true or false`);
        if (!component || component.source !== 'literal' || component.type !== 'iconComponent') out.push(`${tag} component "${icon.component}" is not an icon prop`);
        if (icon.hideWhenEmpty !== undefined && (props[icon.hideWhenEmpty]?.source !== 'literal' || props[icon.hideWhenEmpty]?.type !== 'string')) out.push(`${tag} hideWhenEmpty "${icon.hideWhenEmpty}" is not a string prop`);
        // A swap icon follows a local interaction state instead of a canvas layer: it renders from its component where the toggle's press sits,
        // and its slot needs no managed anatomy slot (one with anatomy still gets its layer, hidden by the state).
        if (icon.swap !== undefined) {
            if (!isPlainObject(icon.swap) || typeof icon.swap.by !== 'string' || typeof icon.swap.is !== 'boolean') out.push(`${tag} swap must be { by, is } with a press toggleState and true or false`);
            else {
                const press = (Array.isArray(schema.press) ? schema.press : []).find(p => isPlainObject(p) && p.toggleState === icon.swap.by);
                const holder = (Array.isArray(schema.anatomy) ? schema.anatomy : []).find(s => isPlainObject(s) && s.id === press?.slot);
                if (!press) out.push(`${tag} swap by "${icon.swap.by}" names no press toggleState`);
                else if (holder?.kind !== 'frame') out.push(`${tag} swap by "${icon.swap.by}" sits on "${press.slot}", which is not a frame slot to draw the icon in`);
            }
            if (icon.placement !== undefined) out.push(`${tag} swap names a placement: a swap icon is prop-only or layered, never placed`);
        }
        if (icon.placement !== undefined) {
            const placement = props[icon.placement];
            if (!placement || placement.source !== 'literal' || placement.type !== 'enum') out.push(`${tag} placement "${icon.placement}" is not an enum prop`);
            else {
                if (!isPlainObject(placement.slots)) out.push(`${tag} placement "${icon.placement}" has no slots`);
                else for (const option of placement.options) {
                    for (const slot of [placement.slots[option] ?? []].flat()) {
                        if (!managed.includes(slot)) out.push(`${tag} placement "${option}" maps to "${slot}", which is not a managed anatomy slot`);
                    }
                }
            }
            if (icon.slot !== undefined && !managed.includes(icon.slot) && icon.swap === undefined) out.push(`${tag} slot "${icon.slot}" is not a managed anatomy slot`);
        } else {
            if (!isName(icon.slot)) out.push(`${tag} needs a slot or a placement`);
            else if (!managed.includes(icon.slot) && icon.swap === undefined) out.push(`${tag} slot "${icon.slot}" is not a managed anatomy slot`);
        }
        for (const role of ['colour', 'disabledColour', 'size']) {
            if (!allTokens.includes(icon.tokens?.[role])) out.push(`${tag} ${role} token "${icon.tokens?.[role]}" is not a token`);
        }
        // The hover colour is optional; a slot that has one is a fixed slot that carries the hover rule.
        if (icon.tokens?.hoverColour !== undefined) {
            if (!allTokens.includes(icon.tokens.hoverColour)) out.push(`${tag} hoverColour token "${icon.tokens.hoverColour}" is not a token`);
            if (!isName(icon.slot)) out.push(`${tag} has a hover colour but names no slot`);
        }
    });
    return out;
}

/** Words a prop name cannot be: the generated component destructures its props, so a slot id is a JavaScript identifier. */
const RESERVED_WORDS = new Set(['await', 'break', 'case', 'catch', 'class', 'const', 'continue', 'debugger', 'default', 'delete', 'do', 'else', 'enum', 'export', 'extends', 'false', 'finally', 'for', 'function', 'if', 'implements', 'import', 'in', 'instanceof', 'interface', 'let', 'new', 'null', 'package', 'private', 'protected', 'public', 'return', 'static', 'super', 'switch', 'this', 'throw', 'true', 'try', 'typeof', 'var', 'void', 'while', 'with', 'yield']);
/** The props every generated component has besides its own: `children` is the single slot's, the rest pass through to the root. */
const GENERATED_PROPS = ['children', 'className', 'style', 'ref', 'key'];
/** The fields of a content slot definition. They are the names and settings of Figma's slot property, so the generator can write them into it. */
const SLOT_FIELDS = ['expandTrigger', 'tree', 'choices', 'id', 'name', 'description', 'min', 'max', 'accepts', 'onlyAccepts', 'showEmpty', 'required', 'fillCounter', 'fillCross', 'align', 'layout', 'fill', 'shownWhen', 'parent', 'seed', 'holds', 'box', 'separator', 'start', 'between', 'overflow', 'current', 'selected', 'propagate', 'columns', 'count', 'window', 'mirror', 'seedOnCreate', 'statusBy', 'stripeBy', 'highlightBy', 'numberBy', 'charBy', 'fillBy', 'halfBy', 'listBy', 'numbered', 'multiple', 'emptyProp', 'emptyFlag', 'suggest', 'cascade', 'sortBy', 'upload', 'compose', 'rowSpans', 'checks', 'single', 'chipsOf', 'maxTagCount', 'maxTagTextLength', 'group', 'selectedWithin', 'countBy', 'showBy', 'lastBy', 'firstBy', 'maxBy', 'many', 'changeOnSelect', 'conduct', 'checkedBy', 'leading', 'parentBy', 'groupedBy', 'themeBy', 'spanBy', 'dragBy', 'prop'];

/**
 * Problems in the content slots a template declares (`slots`): a frame of the component that instances fill with their own layers. A slot's id
 * is its prop name in the generated code, so it is a lower camel case identifier that no prop, anatomy slot or part of the template already
 * uses (an icon slot is a different thing and keeps its own id space). Not the icon slots (`icons`).
 * @param {any} schema
 * @param {Set<string>} [templateIds] the templates a slot may accept, when they are known
 * @returns {string[]}
 */
/**
 * The problems of a slot's `checks` (the item prop its export's `value` turns on): a boolean prop of the item template.
 * @param {any} slot @param {Map<string, any> | undefined} schemas @param {string} tag
 */
function checksProblems(slot, schemas, tag) {
    if (slot.checks === undefined) return [];
    const child = schemas?.get(slot.accepts?.[0]);
    return typeof slot.checks !== 'string' || (child && child.props?.[slot.checks]?.type !== 'boolean') ? [`${tag} checks must name a boolean prop of the item template`] : [];
}

/**
 * The problems of a slot's `propagate` map (owner prop -> item prop): each key is a prop of this template and each value a prop of the item template,
 * the two with the same type. A value is checked only when the item template's schema is known (`schemas`).
 */
function propagateProblems(slot, props, schemas, tag) {
    const map = slot.propagate;
    if (map === undefined) return [];
    if (!isPlainObject(map)) return [`${tag} propagate must be an object`];
    const child = schemas?.get(slot.seed?.[0]?.template ?? slot.accepts?.[0]);
    const out = [];
    for (const [key, target] of Object.entries(map)) {
        // { prop, value }: a constant every item takes, whatever the owner's props (a picker's Calendar is embedded: no card of its own in the popup); `only` as below.
        if (isPlainObject(target) && target.value !== undefined) {
            if (target.only !== undefined && !(Array.isArray(target.only) && target.only.every(id => (slot.accepts ?? []).includes(id)))) out.push(`${tag} propagate "${key}" only must list templates the slot accepts`);
            const known = (slot.accepts ?? []).filter(id => target.only === undefined || target.only.includes(id)).map(id => schemas?.get(id)).filter(Boolean);
            if (known.some(schema => schema.props?.[target.prop] === undefined || typeof target.value !== (schema.props[target.prop].type === 'boolean' ? 'boolean' : 'string'))) out.push(`${tag} propagate "${key}" sets "${target.prop}" to a value a template it writes does not take`);
            continue;
        }
        // An entry reads the owner prop it is keyed by, or the one it names (`from`: one owner prop may set several item props, a Menu's mode its sub menus' placement).
        const ownerProp = isPlainObject(target) && target.from !== undefined ? target.from : key;
        if (!props?.[ownerProp]) { out.push(`${tag} propagates "${ownerProp}", which is not a prop of this template`); continue; }
        // A variable mode or an enum option may set a boolean: { prop, is } is true while the owner's mode or option is `is` (the Tabs' Type card sets the tabs' card).
        // { prop, map }: the owner's enum option or mode (by name) picks the mode (by name) of a variable prop, or the option of an enum, of the items (a FormItem's status sets
        // its control's Status; a SubMenu's level its items' level).
        if (isPlainObject(target) && target.map !== undefined) {
            const owner = props[ownerProp];
            // A boolean owner maps its two values (a Menu's inlineCollapsed): to an enum's options, or to the item's boolean.
            const choices = owner.source === 'variable' ? owner.modes : owner.type === 'enum' ? owner.options : owner.type === 'boolean' ? ['true', 'false'] : null;
            const valueOk = v => typeof v === 'string' || (owner.type === 'boolean' && typeof v === 'boolean');
            if (!(choices && isPlainObject(target.map) && choices.every(o => valueOk(target.map[o])))) out.push(`${tag} propagate "${ownerProp}" map must give a value for every option or mode of it`);
            // instead: { when, map }: another map while a boolean of the owner holds, with a value for every option or mode as well.
            else if (target.instead !== undefined && !(isPlainObject(target.instead) && props[target.instead.when]?.type === 'boolean' && isPlainObject(target.instead.map) && choices.every(o => valueOk(target.instead.map[o])))) out.push(`${tag} propagate "${ownerProp}" instead must name a boolean prop of this template and give a value for every option or mode of it`);
            else {
                // `only` names the accepted templates the entry writes; the others are left alone.
                if (target.only !== undefined && !(Array.isArray(target.only) && target.only.every(id => (slot.accepts ?? []).includes(id)))) out.push(`${tag} propagate "${ownerProp}" only must list templates the slot accepts`);
                const known = (slot.accepts ?? []).filter(id => target.only === undefined || target.only.includes(id)).map(id => [id, schemas?.get(id)]).filter(([, s]) => s);
                for (const [id, schema] of known) {
                    const item = schema.props?.[target.prop];
                    const maps = [target.map, ...(target.instead ? [target.instead.map] : [])];
                    if (item && !maps.every(map => item.source === 'variable' ? Object.values(map).every(m => item.modes.includes(m)) : item.type === 'boolean' ? Object.values(map).every(m => typeof m === 'boolean') : item.type === 'enum' && Object.values(map).every(m => item.options.includes(m)))) out.push(`${tag} propagate "${ownerProp}" sets "${target.prop}" of "${id}" to a value it does not have`);
                }
                if (known.length && !known.some(([, schema]) => schema.props?.[target.prop])) out.push(`${tag} propagate "${ownerProp}" names "${target.prop}", which no template the slot takes has`);
            }
            continue;
        }
        if (isPlainObject(target)) {
            const owner = props[ownerProp];
            const modeOk = owner.source === 'variable' ? Array.isArray(owner.modes) && owner.modes.includes(target.is) : owner.type === 'enum' && Array.isArray(owner.options) && owner.options.includes(target.is);
            if (!modeOk) out.push(`${tag} propagate "${ownerProp}" names "${target.is}", which is not a mode or option of it`);
            else if (child && child.props?.[target.prop]?.type !== 'boolean') out.push(`${tag} propagate "${ownerProp}" must set a boolean prop of the item template`);
            continue;
        }
        const itemProp = target;
        if (child && !child.props?.[itemProp]) out.push(`${tag} propagate names "${itemProp}", which is not a prop of the item template`);
        else if (child && child.props[itemProp].type !== props[ownerProp].type) out.push(`${tag} propagate pairs "${ownerProp}" with "${itemProp}", which have different types`);
    }
    return out;
}

/**
 * The problems of a separator's `follow` map: each key is a variable prop of the separator template and each value a variable prop of this template, and
 * the two name the same Size modes (matched by name). A key is checked only when the separator's schema is known (`schemas`).
 */
function separatorFollowProblems(slot, props, schemas, tag) {
    const follow = slot.separator.follow;
    if (follow === undefined) return [];
    if (!isPlainObject(follow)) return [`${tag} separator follow must be an object`];
    const modeNames = modes => (modes ?? []).map(m => String(typeof m === 'string' ? m : m?.name ?? '').trim().toLowerCase()).sort().join(',');
    const child = schemas?.get(slot.separator.template);
    const out = [];
    for (const [childProp, ownerProp] of Object.entries(follow)) {
        const owner = props?.[ownerProp];
        if (owner?.source !== 'variable') { out.push(`${tag} separator follows "${ownerProp}", which is not a variable prop of this template`); continue; }
        if (!child) continue;
        const mine = child.props?.[childProp];
        if (mine?.source !== 'variable') out.push(`${tag} separator follow names "${childProp}", which is not a variable prop of "${slot.separator.template}"`);
        else if (modeNames(mine.modes) !== modeNames(owner.modes)) out.push(`${tag} separator follow pairs "${childProp}" with "${ownerProp}", which have different modes`);
    }
    return out;
}

function slotProblems(schema, templateIds, schemas) {
    if (schema.slots === undefined) return [];
    if (!Array.isArray(schema.slots)) return ['slots must be a list'];
    const out = [];
    const props = isPlainObject(schema.props) ? schema.props : {};
    const allTokens = isPlainObject(schema.tokens) ? Object.values(schema.tokens).flat() : [];
    const anatomy = new Set((Array.isArray(schema.anatomy) ? schema.anatomy : []).filter(isPlainObject).map(s => s.id));
    const parts = new Set((Array.isArray(schema.parts) ? schema.parts : []).filter(isPlainObject).map(p => p.id));
    const ids = new Set(), names = new Map();
    schema.slots.forEach((slot, i) => {
        if (!isPlainObject(slot)) { out.push(`slot ${i} must be an object`); return; }
        const has = isName(slot.id);
        const tag = has ? `slot "${slot.id}"` : `slot ${i}`;
        if (!has) out.push(`${tag} has no id`);
        else {
            if (!/^[a-z][A-Za-z0-9]*$/.test(slot.id) || RESERVED_WORDS.has(slot.id)) out.push(`slot id "${slot.id}" must be a lower camel case identifier`);
            if (ids.has(slot.id)) out.push(`duplicate slot "${slot.id}"`);
            ids.add(slot.id);
            if (GENERATED_PROPS.includes(slot.id)) out.push(`${tag} is named like a prop of the generated component`);
            else if (Object.hasOwn(props, slot.id)) out.push(`${tag} is named like a prop of the template`);
            else if (anatomy.has(slot.id)) out.push(`${tag} is named like an anatomy slot: an icon slot is not a content slot`);
            else if (parts.has(slot.id)) out.push(`${tag} is named like a part of the template`);
        }
        if (!isName(slot.name)) out.push(`${tag} has no name`);
        if (slot.parent !== undefined) {
            const holder = (Array.isArray(schema.anatomy) ? schema.anatomy : []).find(s => isPlainObject(s) && s.id === slot.parent);
            if (!holder || holder.kind !== 'frame') out.push(`${tag} parent "${slot.parent}" is not an anatomy frame slot`);
        }
        else if (names.has(slot.name)) out.push(`${tag} has the name "${slot.name}", which slot "${names.get(slot.name)}" already has`);
        else names.set(slot.name, has ? slot.id : `${i}`);
        if (slot.description !== undefined && typeof slot.description !== 'string') out.push(`${tag} description must be text`);
        const minOk = slot.min === undefined || (Number.isInteger(slot.min) && slot.min >= 0);
        const maxOk = slot.max === undefined || (Number.isInteger(slot.max) && slot.max >= 1);
        if (!minOk) out.push(`${tag} min must be a whole number, 0 or more`);
        if (!maxOk) out.push(`${tag} max must be a whole number, 1 or more`);
        if (minOk && maxOk && slot.min !== undefined && slot.max !== undefined && slot.min > slot.max) out.push(`${tag} min ${slot.min} is above its max ${slot.max}`);
        if (slot.layout !== 'horizontal' && slot.layout !== 'vertical') out.push(`${tag} layout must be horizontal or vertical`);
        const acceptsOk = slot.accepts === undefined || (Array.isArray(slot.accepts) && slot.accepts.every(isName));
        if (!acceptsOk) out.push(`${tag} accepts must be a list of template ids`);
        else {
            for (const id of new Set((slot.accepts ?? []).filter((/** @type {string} */ a, /** @type {number} */ k, /** @type {string[]} */ all) => all.indexOf(a) !== k))) out.push(`${tag} accepts names "${id}" twice`);
            if (templateIds) for (const id of new Set(slot.accepts ?? [])) if (!templateIds.has(id)) out.push(`${tag} accepts "${id}", which is not a registered template`);
        }
        if (slot.onlyAccepts !== undefined && typeof slot.onlyAccepts !== 'boolean') out.push(`${tag} onlyAccepts must be a boolean`);
        else if (slot.onlyAccepts === true && !(acceptsOk && slot.accepts?.length)) out.push(`${tag} onlyAccepts needs accepts: it restricts to the templates accepts names`);
        // A tree of options (the export's treeData): the item's Level prop (a variable) and its boolean that says it has children.
        if (slot.tree !== undefined) {
            const item = schemas?.get?.(slot.accepts?.[0]);
            if (!isPlainObject(slot.tree) || typeof slot.tree.level !== 'string' || typeof slot.tree.parent !== 'string' || (item && !(item.props?.[slot.tree.level]?.source === 'variable' && item.props?.[slot.tree.parent]?.type === 'boolean'))) out.push(`${tag} tree must name the item's Level variable and its has-children boolean`);
        }
        for (const flag of ['showEmpty', 'required', 'fillCounter', 'fillCross', 'fill']) {
            if (slot[flag] !== undefined && typeof slot[flag] !== 'boolean') out.push(`${tag} ${flag} must be a boolean`);
        }
        if (slot.align !== undefined && slot.align !== 'center') out.push(`${tag} align must be center`);
        // A slot the props show while they hold (a layer only then): its condition is a test over the template's props.
        if (slot.shownWhen !== undefined) out.push(...conditionProblems(slot.shownWhen, props, `${tag} shownWhen`));
        // What the slot holds: only instances, or anything. A slot that is a container of the anatomy (`box`) is that frame itself, with no layer between.
        if (slot.holds !== undefined && !['instance', 'content', 'image'].includes(slot.holds)) out.push(`${tag} holds must be instance, content or image`);
        // An image slot is a container of the anatomy drawn as a picture: the image prop writes its fill.
        if (slot.holds === 'image' && slot.box === undefined) out.push(`${tag} holds an image, so it is a box of the anatomy`);
        // A separator: a Divider-like template the box puts between two of its instances, named by a boolean prop that switches it on.
        if (slot.separator !== undefined) {
            const sep = slot.separator;
            if (!isPlainObject(sep) || !isName(sep.template) || !isName(sep.prop)) out.push(`${tag} separator must name a template and a prop`);
            else if (templateIds && !templateIds.has(sep.template)) out.push(`${tag} separator names "${sep.template}", which is not a registered template`);
            else if (!(props[sep.prop]?.source === 'literal' && props[sep.prop]?.type === 'boolean')) out.push(`${tag} separator names "${sep.prop}", which is not a boolean prop`);
            else if (slot.box === undefined) out.push(`${tag} separator needs a box: the Dividers sit between its instances`);
            if (sep.orient !== undefined && !(props[sep.orient]?.type === 'enum' && props[sep.orient].options?.join() === 'horizontal,vertical')) out.push(`${tag} separator orient names "${sep.orient}", which is not a horizontal | vertical prop`);
            out.push(...separatorFollowProblems(slot, props, schemas, tag));
        }
        if (slot.themeBy !== undefined && !(props?.[slot.themeBy]?.type === 'enum' && ['light', 'dark'].every(o => props[slot.themeBy].options.includes(o)))) out.push(`${tag} themeBy must name a light | dark enum prop`);
        out.push(...propagateProblems(slot, props, schemas, tag), ...checksProblems(slot, schemas, tag));
        // The items a box starts with: a whole number of seeds (a seed is one item, so the box makes `start` of them).
        if (slot.start !== undefined && !(Number.isInteger(slot.start) && slot.start >= (slot.chipsOf === undefined ? 1 : 0))) out.push(`${tag} start must be a whole number, 1 or more`);
        // Between the items: the separator layer (a text, or the icon a prop picks, by the kind prop); the box's gap layers are made by the studio's sync.
        if (slot.between !== undefined) {
            const b = slot.between;
            // With a kind the separator is a text or an icon (Breadcrumb); without one it is a text that shows while it is not empty.
            const text = !isPlainObject(b) || !isName(b.layer) || !isName(b.text);
            if (text) out.push(`${tag} between must name a layer and a text prop`);
            else {
                if (!(props[b.text]?.source === 'literal' && props[b.text]?.type === 'string')) out.push(`${tag} between names "${b.text}", which is not a text prop`);
                if (!(Array.isArray(schema.anatomy) && schema.anatomy.some(s => isPlainObject(s) && s.id === b.layer && s.kind === 'text'))) out.push(`${tag} between names layer "${b.layer}", which is not an anatomy text`);
                if (b.kind !== undefined) {
                    if (!(props[b.kind]?.source === 'literal' && props[b.kind]?.type === 'enum' && props[b.kind].options?.includes('text') && props[b.kind].options?.includes('icon'))) out.push(`${tag} between names "${b.kind}", which is not an enum of text and icon`);
                    if (!isName(b.icon) || props[b.icon]?.type !== 'iconComponent') out.push(`${tag} between names "${b.icon}", which is not an icon prop`);
                    if (!isName(b.size) || schema.tokenKinds?.[b.size] !== 'length') out.push(`${tag} between names size token "${b.size}", which is not a length token`);
                }
            }
            if (slot.box === undefined) out.push(`${tag} between needs a box: the separators sit between its instances`);
        }
        // Truncation over the box: a boolean prop hides the items between the first and the last, behind an ellipsis layer (an anatomy text).
        if (slot.current !== undefined && !isName(slot.current)) out.push(`${tag} current must name a boolean prop of its items`);
        // Count: the box holds as many items as a number prop says (a box only, no Plus). window: the box shows a window of those pages (see box-window.js):
        // its items take the page's labels, and the page is the number prop named.
        if (slot.count !== undefined && (slot.box === undefined || schema.props?.[slot.count]?.type !== 'number' || schema.props?.[slot.count]?.source !== 'literal')) out.push(`${tag} count must name a number prop, and needs a box`);
        // Status by index: the items' status prop follows a number prop of the owner (a stepper's current step), see box-status.js.
        // groupedBy: the items' boolean that is on after a heading (an option in an option group, indented as antd's grouped option).
        if (slot.groupedBy !== undefined && !(isPlainObject(slot.groupedBy) && isName(slot.groupedBy.prop) && isName(slot.groupedBy.heading) && slot.box !== undefined)) out.push(`${tag} groupedBy must name the items' boolean prop and their heading prop, on a box slot`);
        // parentBy: the items' boolean that is on while the item after it sits deeper (a level the items carry): a Cascader option with children shows its arrow.
        if (slot.parentBy !== undefined && !(isPlainObject(slot.parentBy) && isName(slot.parentBy.prop) && isName(slot.parentBy.level) && slot.box !== undefined)) out.push(`${tag} parentBy must name the items' boolean prop and their level prop, on a box slot`);
        // lastBy: the items' boolean that is on for the last item only (a Timeline's last item has no tail).
        if (slot.lastBy !== undefined && !(isPlainObject(slot.lastBy) && isName(slot.lastBy.prop) && slot.box !== undefined && (slot.lastBy.unless === undefined || schema.props?.[slot.lastBy.unless]?.type === 'boolean'))) out.push(`${tag} lastBy must name the items' boolean prop (and, optionally, the owner's boolean that keeps every tail), on a box slot`);
        if (slot.stripeBy !== undefined) {
            const sb = slot.stripeBy;
            if (!isPlainObject(sb) || !isName(sb.prop) || !isName(sb.when)) out.push(`${tag} stripeBy must name the item's boolean prop and the owner's switch`);
            else if (schema.props?.[sb.when]?.type !== 'boolean' || schema.props?.[sb.when]?.source !== 'literal') out.push(`${tag} stripeBy switch "${sb.when}" is not a boolean prop of the owner`);
            if (slot.box === undefined) out.push(`${tag} stripeBy needs a box: the stripe follows the items' place`);
        }
        // selectedWithin: the owner's boolean prop says whether an item held in the slot, at any depth, has its selection prop on (a SubMenu's title).
        if (slot.selectedWithin !== undefined) {
            const sw = slot.selectedWithin;
            if (!isPlainObject(sw) || !isName(sw.item) || schema.props?.[sw.prop]?.type !== 'boolean' || schema.props?.[sw.prop]?.source !== 'literal') out.push(`${tag} selectedWithin must name a boolean prop of the owner and the items' selection prop`);
        }
        // countBy: the box holds as many items as another box slot of the template (a Tabs' panes, one per tab); showBy: an item shows while the item at its
        // place in that slot has its boolean prop on (the active tab's pane).
        const boxSlot = id => (schema.slots ?? []).find(s => s.id === id && s.box !== undefined);
        if (slot.countBy !== undefined && (slot.box === undefined || slot.count !== undefined || !boxSlot(slot.countBy) || slot.countBy === slot.id)) out.push(`${tag} countBy must name another box slot of the template, on a box slot with no count`);
        if (slot.showBy !== undefined) {
            const sb = slot.showBy, other = isPlainObject(sb) ? boxSlot(sb.slot) : undefined;
            const item = other && schemas?.get(other.seed?.[0]?.template ?? other.accepts?.[0]);
            if (!isPlainObject(sb) || slot.box === undefined || !other || sb.slot === slot.id || !isName(sb.prop) || (item && item.props?.[sb.prop]?.type !== 'boolean')) out.push(`${tag} showBy must name another box slot of the template and a boolean prop of its items, on a box slot`);
        }
        // maxBy: the box shows its first `prop` items (0 shows all) and a managed frame of the template says how many more there are, in its text (antd's Avatar.Group max).
        if (slot.maxBy !== undefined) {
            const mb = slot.maxBy, frame = id => (schema.anatomy ?? []).find(a => a?.id === id);
            if (!isPlainObject(mb) || slot.box === undefined || schema.props?.[mb.prop]?.type !== 'number' || frame(mb.box)?.kind !== 'frame' || frame(mb.box)?.managed !== true || frame(mb.text)?.kind !== 'text' || frame(mb.text)?.parent !== mb.box) out.push(`${tag} maxBy must name a number prop, a managed frame of the template and a text inside it, on a box slot`);
            const p = isPlainObject(mb) ? mb.popover : undefined, kinds = isPlainObject(schema.tokenKinds) ? schema.tokenKinds : {};
            if (p !== undefined && (!isPlainObject(p) || schema.props?.[p.when]?.type !== 'boolean' || !isName(p.panel) || kinds[p.bg] !== 'color' || kinds[p.shadow] !== 'effect' || !['padding', 'radius', 'gap'].every(k => kinds[p[k]] === 'length'))) out.push(`${tag} maxBy popover must name a boolean prop, its panel and its colour, shadow and length tokens`);
        }
        if (slot.highlightBy !== undefined) {
            const hb = slot.highlightBy;
            if (!isPlainObject(hb) || !isName(hb.prop) || schema.props?.[hb.count]?.type !== 'number' || schema.props?.[hb.count]?.source !== 'literal') out.push(`${tag} highlightBy must name the item's boolean prop and a number prop of the owner as count`);
            if (slot.box === undefined) out.push(`${tag} highlightBy needs a box: the highlight follows the items' place`);
        }
        if (slot.numberBy !== undefined) {
            const nb = slot.numberBy;
            if (!isPlainObject(nb) || !isName(nb.prop) || schema.props?.[nb.when]?.type !== 'boolean' || schema.props?.[nb.when]?.source !== 'literal') out.push(`${tag} numberBy must name the item's text prop and a boolean prop of the owner as when`);
            if (slot.box === undefined) out.push(`${tag} numberBy needs a box: the number follows the items' place`);
            if (nb?.start !== undefined && schema.props?.[nb.start]?.type !== 'number') out.push(`${tag} numberBy start must name a number prop of the owner`);
        }
        // sortBy: the items are kept in order of a score text prop, highest first, while a boolean prop of the owner holds (a Leaderboard's entries).
        if (slot.sortBy !== undefined) {
            const sb = slot.sortBy;
            if (!isPlainObject(sb) || !isName(sb.prop) || schema.props?.[sb.when]?.type !== 'boolean' || schema.props?.[sb.when]?.source !== 'literal') out.push(`${tag} sortBy must name the item's score text prop and a boolean prop of the owner as when`);
            if (slot.box === undefined) out.push(`${tag} sortBy needs a box: the order is the items' place`);
        }
        if (slot.charBy !== undefined) {
            const cb = slot.charBy;
            const stringProp = p => schema.props?.[p]?.type === 'string' && schema.props?.[p]?.source === 'literal';
            if (!isPlainObject(cb) || !isName(cb.prop) || !stringProp(cb.value) || (cb.mask !== undefined && !(schema.props?.[cb.mask]?.type === 'boolean' && schema.props?.[cb.mask]?.source === 'literal'))) out.push(`${tag} charBy must name the item's text prop, a text prop of the owner as value and, optionally, a boolean prop as mask`);
            if (slot.box === undefined) out.push(`${tag} charBy needs a box: the character follows the items' place`);
        }
        if (slot.rowSpans !== undefined) {
            const by = slot.rowSpans;
            if (!isPlainObject(by) || schema.props?.[by.column]?.type !== 'number' || !isName(by.span) || slot.box === undefined) out.push(`${tag} rowSpans needs a box, a number prop of the owner as column and the item's span prop`);
        }
        if (slot.statusBy !== undefined) {
            const sb = slot.statusBy;
            if (!isPlainObject(sb) || schema.props?.[sb.current]?.type !== 'number' || schema.props?.[sb.current]?.source !== 'literal') out.push(`${tag} statusBy must name a number prop of the owner as current`);
            else if (sb.status !== undefined && schema.props?.[sb.status]?.type !== 'enum') out.push(`${tag} statusBy status must name an enum prop of the owner`);
            // pick: while this boolean prop holds, a click on an item makes it the current one (Play) and the export reports its place (antd's onChange).
            else if (sb.pick !== undefined && schema.props?.[sb.pick]?.type !== 'boolean') out.push(`${tag} statusBy pick must name a boolean prop of the owner`);
            if (slot.box === undefined) out.push(`${tag} statusBy needs a box: the status follows the items' place`);
            else if (isPlainObject(sb) && !isName(sb.prop)) out.push(`${tag} statusBy must name the item's status prop`);
        }
        // Numbered: the items of a count box are labelled 00, 01, ... by their place (a time column), in the label and value props.
        if (slot.numbered !== undefined && (slot.count === undefined || !isPlainObject(slot.numbered) || !Number.isInteger(slot.numbered.pad))) out.push(`${tag} numbered must give a whole pad and needs a count box`);
        if (slot.numbered?.step !== undefined && schema.props?.[slot.numbered.step]?.type !== 'number') out.push(`${tag} numbered step must name a number prop`);
        // numbered zero: while a boolean prop holds, the place 0 is labelled with this text (antd's 12-hour clock starts at 12).
        if (slot.numbered?.zero !== undefined && !(isPlainObject(slot.numbered.zero) && schema.props?.[slot.numbered.zero.when]?.type === 'boolean' && typeof slot.numbered.zero.label === 'string')) out.push(`${tag} numbered zero must give a boolean prop as when and a label`);
        // Fill by value: the first `value` items of the box have a boolean prop on (a rating's stars), see box-status.js.
        // upload: a box of file cards Play adds to from picked or dropped files (upload.js); the area takes them.
        if (slot.upload !== undefined) {
            const u = slot.upload;
            if (slot.box === undefined) out.push(`${tag} upload needs a box`);
            else if (!isPlainObject(u) || ![u.area].flat().every(area => Array.isArray(schema.anatomy) && schema.anatomy.some(s => isPlainObject(s) && s.id === area && s.kind === 'frame')) || schema.props?.[u.multiple]?.type !== 'boolean' || schema.props?.[u.accept]?.type !== 'string' || (u.maxCount !== undefined && schema.props?.[u.maxCount]?.type !== 'number') || (u.directory !== undefined && schema.props?.[u.directory]?.type !== 'boolean')) out.push(`${tag} upload must name anatomy frames as area, a boolean prop (multiple), a text prop (accept) and, optionally, a number prop (maxCount) and a boolean prop (directory)`);
        }
        if (slot.fillBy !== undefined) {
            const fb = slot.fillBy;
            if (!isPlainObject(fb) || schema.props?.[fb.value]?.type !== 'number' || schema.props?.[fb.value]?.source !== 'literal' || !isName(fb.prop)) out.push(`${tag} fillBy must name a number prop of the owner as value and the item's boolean prop`);
            else if (fb.readOnly !== undefined && props[fb.readOnly]?.type !== 'boolean') out.push(`${tag} fillBy readOnly must name a boolean prop`);
            else if (fb.clear !== undefined && props[fb.clear]?.type !== 'boolean') out.push(`${tag} fillBy clear must name a boolean prop`);
            // keyboard: while this boolean prop holds, the box takes the focus and the arrows move the value (count, a number prop, is its top).
            else if (fb.keyboard !== undefined && !(props[fb.keyboard]?.type === 'boolean' && props[fb.count]?.type === 'number')) out.push(`${tag} fillBy keyboard must name a boolean prop, with a number prop as count`);
            if (slot.box === undefined) out.push(`${tag} fillBy needs a box: the fill follows the items' place`);
        }
        if (slot.firstBy !== undefined && (!isPlainObject(slot.firstBy) || !isName(slot.firstBy.prop) || slot.box === undefined)) out.push(`${tag} firstBy must name the item's boolean prop, and needs a box`);
        if (slot.halfBy !== undefined) {
            const hb = slot.halfBy;
            if (!isPlainObject(hb) || schema.props?.[hb.value]?.type !== 'number' || props[hb.when]?.type !== 'boolean' || !isName(hb.prop)) out.push(`${tag} halfBy must name a number prop of the owner as value, a boolean prop as when and the item's boolean prop`);
            if (slot.box === undefined) out.push(`${tag} halfBy needs a box: the half follows the items' place`);
        }
        if (slot.listBy !== undefined) {
            const lb = slot.listBy;
            if (!isPlainObject(lb) || props[lb.value]?.type !== 'string' || !isName(lb.prop)) out.push(`${tag} listBy must name a text prop of the owner as value and the item's text prop`);
            if (slot.box === undefined) out.push(`${tag} listBy needs a box: an entry follows the items' place`);
        }
        // Mirror: the owner's text shows the label of the selected item (a Select's trigger); it needs the selection and an anatomy text to write.
        if (slot.mirror !== undefined && (!isName(slot.mirror) || slot.selected === undefined || !(Array.isArray(schema.anatomy) && schema.anatomy.some(s => isPlainObject(s) && s.id === slot.mirror && s.kind === 'text')))) out.push(`${tag} mirror must name an anatomy text of the template, and needs selected`);
        // many: the box's items select several while a boolean prop holds (a Tree's multiple), with no mirror.
        if (slot.many !== undefined && !(slot.box !== undefined && schema.props?.[slot.many]?.type === 'boolean')) out.push(`${tag} many must name a boolean prop, on a box slot`);
        // conduct: the checkboxes of a flat tree's rows follow each other (antd's checkStrictly off): a row's checkbox checks the rows under it, and a row is checked while all its children are, mixed while some are; `unless` (a boolean prop) turns it off.
        // `show` (an enum prop of parent | child) is antd's showCheckedStrategy: what a cascading box's trigger lists.
        if (slot.conduct !== undefined && !(slot.box !== undefined && isPlainObject(slot.conduct) && schema.props?.[slot.conduct.unless]?.type === 'boolean' && (slot.conduct.show === undefined || ['parent', 'child'].every(o => schema.props?.[slot.conduct.show]?.options?.includes(o))))) out.push(`${tag} conduct must name a boolean prop as unless, and an enum of parent and child as show, on a box slot`);
        // leading: the templates a box keeps first, in its accepts (a picker's presets before its calendar).
        if (slot.leading !== undefined && !(slot.box !== undefined && Array.isArray(slot.leading) && slot.leading.every(id => (slot.accepts ?? []).includes(id)))) out.push(`${tag} leading must list templates the box accepts, on a box slot`);
        // checkedBy: a chip shows while its item's checkbox (a content slot of the item) is checked, not while the item is chosen.
        if (slot.checkedBy !== undefined && !(slot.chipsOf !== undefined && isName(slot.checkedBy))) out.push(`${tag} checkedBy must name the item's checkbox slot, on a chips slot`);
        // multiple: any number of the box's items are selected (while `when`, a boolean prop, holds); the mirror joins their labels, or says `empty` (or emptyProp) while none is.
        if (slot.multiple !== undefined && (!isPlainObject(slot.multiple) || typeof slot.multiple.separator !== 'string' || !(typeof slot.multiple.empty === 'string' || slot.emptyProp !== undefined) || (slot.multiple.when !== undefined && schema.props?.[slot.multiple.when]?.type !== 'boolean') || slot.mirror === undefined)) out.push(`${tag} multiple must give a separator and an empty text (or emptyProp), a boolean prop as when, and needs a mirror`);
        for (const field of ['maxTagCount', 'maxTagTextLength']) if (slot[field] !== undefined && !(slot.chipsOf !== undefined && schema.props?.[slot[field]]?.type === 'number')) out.push(`${tag} ${field} must name a number prop, on a chips slot`);
        // group: the item's boolean prop that makes it the heading of the items after it.
        if (slot.group !== undefined && !(slot.box !== undefined && slot.selected !== undefined && typeof slot.group === 'string')) out.push(`${tag} group must name the item's heading prop, on a box slot with selected`);
        // chipsOf: a box of chips, one for each item of the named slot, shown while it is chosen (a Select in mode multiple).
        if (slot.chipsOf !== undefined && !(slot.box !== undefined && slot.seed?.length && schema.slots.some(s => isPlainObject(s) && s.id === slot.chipsOf && s.multiple !== undefined && s.box !== undefined))) out.push(`${tag} chipsOf must name a box slot with multiple, and needs a box and a seed`);
        // emptyProp: the text prop the mirror shows while nothing is selected (a placeholder); emptyFlag: the boolean prop that is set then.
        for (const [key, type] of [['emptyProp', 'string'], ['emptyFlag', 'boolean']]) if (slot[key] !== undefined && (slot.mirror === undefined || schema.props?.[slot[key]]?.type !== type)) out.push(`${tag} ${key} must name a ${type} prop, and needs a mirror`);
        // cascade: the box's items carry a level (`data-level`) and Play shows their children by the chosen path (cascade.js); it needs a mirror that joins the path.
        // changeOnSelect: a boolean prop; while it is off a cascading list writes its path only once a choice with no children is made (antd's).
        if (slot.changeOnSelect !== undefined && !(slot.cascade === true && schema.props?.[slot.changeOnSelect]?.type === 'boolean')) out.push(`${tag} changeOnSelect must name a boolean prop, on a cascading slot`);
        if (slot.cascade !== undefined && (slot.cascade !== true || slot.multiple === undefined || slot.box === undefined)) out.push(`${tag} cascade must be true, and needs a box and multiple`);
        if (slot.window !== undefined && (slot.count === undefined || slot.current === undefined || !isPlainObject(slot.window) || schema.props?.[slot.window.page]?.type !== 'number')) out.push(`${tag} window must name a number prop as its page, with count and current`);
        // The options a slot's nested choice list holds (a Pagination's page sizes): read from a text prop, each label a format of the number, the chosen one a number prop.
        if (slot.choices !== undefined) {
            const c = slot.choices;
            if (!isPlainObject(c) || props[c.from]?.type !== 'string' || typeof c.format !== 'string' || !c.format.includes('{n}') || props[c.selected]?.type !== 'number' || (c.items !== undefined && props[c.items]?.type !== 'number')) out.push(`${tag} choices must name a text prop, a format with {n}, a number prop chosen and, if any, a number prop of the items`);
        }
        if (slot.overflow !== undefined) {
            const o = slot.overflow;
            if (!isPlainObject(o) || !isName(o.prop) || !isName(o.layer) || typeof o.text !== 'string') out.push(`${tag} overflow must name a prop, a layer and a text`);
            else {
                if (!(props[o.prop]?.source === 'literal' && props[o.prop]?.type === 'boolean')) out.push(`${tag} overflow names "${o.prop}", which is not a boolean prop`);
                if (!(Array.isArray(schema.anatomy) && schema.anatomy.some(s => isPlainObject(s) && s.id === o.layer && s.kind === 'text'))) out.push(`${tag} overflow names layer "${o.layer}", which is not an anatomy text`);
            }
            if (slot.box === undefined) out.push(`${tag} overflow needs a box: the ellipsis sits among its items`);
        }
        if (slot.box !== undefined) {
            for (const id of [slot.box].flat()) {
                const box = (Array.isArray(schema.anatomy) ? schema.anatomy : []).find(s => isPlainObject(s) && s.id === id);
                if (!box || box.kind !== 'frame') out.push(`${tag} box "${id}" is not an anatomy frame slot`);
            }
            if (slot.parent !== undefined) out.push(`${tag} is a box of the anatomy and has no parent`);
            if (slot.holds === 'instance' && !(slot.onlyAccepts === true && slot.accepts?.length)) out.push(`${tag} is a box and holds instances: it needs accepts and onlyAccepts`);
            if (slot.holds === 'image' && !Object.values(schema.props ?? {}).some(p => p?.type === 'image' && [p.node, ...(p.nodes ?? [])].some(w => [slot.box].flat().includes(w?.key) && w.field === 'imageFill'))) out.push(`${tag} holds an image, but no image prop draws a picture on "${[slot.box].flat().join('", "')}"`);
        }
        // The default content a slot starts with when its layer is made: component instances of other templates (filled in where they exist).
        if (slot.seed !== undefined) {
            if (!Array.isArray(slot.seed)) out.push(`${tag} seed must be a list`);
            else slot.seed.forEach((entry, i) => {
                // A placeholder shape (a logo's rectangle): its size, corners and fill are tokens of the owner.
                if (isPlainObject(entry) && entry.shape !== undefined) {
                    if (entry.shape !== 'rect') out.push(`${tag} seed ${i + 1} shape must be rect`);
                    // Without a height it fills its holder both ways (Empty's picture).
                    for (const field of ['h', 'fill', 'radius']) if (!(field === 'h' && entry.h === undefined) && !allTokens.includes(entry[field])) out.push(`${tag} seed ${i + 1} ${field} must name a token of the template`);
                    for (const field of Object.keys(entry)) if (!['shape', 'name', 'h', 'fill', 'radius'].includes(field)) out.push(`${tag} seed ${i + 1} has no field "${field}"`);
                    return;
                }
                if (!isPlainObject(entry) || !isName(entry.template)) { out.push(`${tag} seed ${i + 1} must name a template`); return; }
                for (const field of ['props', 'modes', 'follow']) if (entry[field] !== undefined && !isPlainObject(entry[field])) out.push(`${tag} seed ${i + 1} ${field} must be an object`);
                if (entry.icon !== undefined && !isName(entry.icon)) out.push(`${tag} seed ${i + 1} icon must be an icon role`);
                // Its width may be a length token of the owner (a Pagination's size changer).
                if (entry.width !== undefined && !(allTokens.includes(entry.width) && schema.tokenKinds?.[entry.width] === 'length')) out.push(`${tag} seed ${i + 1} width must name a length token of the template`);
                // Or it fills its holder along the row (a Search's Input).
                if (entry.fill !== undefined && entry.fill !== true) out.push(`${tag} seed ${i + 1} fill must be true`);
                for (const field of Object.keys(entry)) if (!['template', 'props', 'modes', 'follow', 'icon', 'width', 'fill'].includes(field)) out.push(`${tag} seed ${i + 1} has no field "${field}"`);
            });
        }
        for (const field of Object.keys(slot)) if (!SLOT_FIELDS.includes(field)) out.push(`${tag} has no field "${field}"`);
    });
    return out;
}

/**
 * Problems in the icon tokens of a part: a part that holds `tokens` (the colour, the disabled colour and the size of an icon-like part, the
 * spinner) is a frame part and names tokens of the template, as an icon def does.
 * @param {any} schema
 * @param {string[]} allTokens
 * @returns {string[]}
 */
/**
 * Problems in a part's parent: a part inside a container names an anatomy frame slot of the template.
 * @param {any} schema
 * @returns {string[]}
 */
function partParentProblems(schema) {
    const out = [];
    const frames = new Set((Array.isArray(schema.anatomy) ? schema.anatomy : []).filter(s => isPlainObject(s) && s.kind === 'frame').map(s => s.id));
    for (const part of Array.isArray(schema.parts) ? schema.parts : []) {
        if (!isPlainObject(part) || part.parent === undefined) continue;
        if (!frames.has(part.parent)) out.push(`part "${part.id}" parent "${part.parent}" is not an anatomy frame slot`);
        if (part.side !== undefined) out.push(`part "${part.id}" has both a parent and a side: it cannot sit on a side inside a container`);
    }
    return out;
}
function partTokenProblems(schema, allTokens) {
    const out = [];
    // An arc whose sweep a number prop gives (a step's percent ring): the share of the circle, 0 to 100.
    for (const part of Array.isArray(schema.parts) ? schema.parts : []) if (isPlainObject(part) && part.arc?.sweepBy !== undefined && !(schema.props?.[part.arc.sweepBy]?.type === 'number' && schema.props[part.arc.sweepBy].source === 'literal')) out.push(`part "${part.id}" arc sweepBy must name a number prop`);
    for (const part of Array.isArray(schema.parts) ? schema.parts : []) if (isPlainObject(part) && part.arc?.capBy !== undefined && !(schema.props?.[part.arc.capBy]?.type === 'enum')) out.push(`part "${part.id}" arc capBy must name an enum prop (round, butt, square)`);
    for (const part of Array.isArray(schema.parts) ? schema.parts : []) if (isPlainObject(part) && part.arc?.gapBy !== undefined && !(isPlainObject(part.arc.gapBy) && schema.props?.[part.arc.gapBy.degree]?.type === 'number' && schema.props?.[part.arc.gapBy.position]?.type === 'enum')) out.push(`part "${part.id}" arc gapBy must name a number prop (degree) and an enum prop (position)`);
    for (const part of Array.isArray(schema.parts) ? schema.parts : []) if (isPlainObject(part) && part.arc?.span !== undefined && !(part.arc.sweepBy !== undefined && typeof part.arc.span === 'number' && part.arc.span > 0 && part.arc.span <= 100)) out.push(`part "${part.id}" arc span must be a share of the circle (0 to 100), on an arc with sweepBy`);
    for (const part of Array.isArray(schema.parts) ? schema.parts : []) {
        if (!isPlainObject(part) || part.tokens === undefined) continue;
        if (part.kind !== 'frame') { out.push(`part "${part.id}" has icon tokens but is not a frame part`); continue; }
        for (const role of ['colour', 'disabledColour', 'size']) {
            if (!allTokens.includes(part.tokens?.[role])) out.push(`part "${part.id}" ${role} token "${part.tokens?.[role]}" is not a token`);
        }
    }
    return out;
}

/**
 * Problems in the control: it names a text anatomy slot and the string props that fill its value and placeholder.
 * @param {any} schema
 * @returns {string[]}
 */
/**
 * The primary text part: one anatomy slot that is a text or control slot. A template with a required text or control slot declares it;
 * a template with none declares none. A declaration given twice (a list) is refused.
 * @param {any} schema
 */
/** Whether a container of the anatomy is a drawn box: the display maps it, so it draws itself (fill, radius, size) and needs no content. */
function drawnBox(schema, id) {
    return isPlainObject(schema.display) && isPlainObject(schema.display[id]) && Object.keys(schema.display[id]).length > 0;
}

/** `sampleProps` (the props a generated master and its demo instance start with) are literal props of the right type. */
function sampleProblems(schema) {
    const sample = schema.sampleProps;
    if (sample === undefined) return [];
    if (!isPlainObject(sample)) return ['sampleProps must be an object of prop values'];
    const props = isPlainObject(schema.props) ? schema.props : {};
    return Object.entries(sample).flatMap(([name, value]) => {
        const def = props[name];
        if (!isPlainObject(def) || def.source !== 'literal') return [`sampleProps "${name}" names no literal prop`];
        const ok = def.type === 'string' ? typeof value === 'string'
            : def.type === 'boolean' ? typeof value === 'boolean'
            : def.type === 'number' ? typeof value === 'number' && Number.isFinite(value)
            : def.type === 'enum' ? Array.isArray(def.options) && def.options.includes(value)
            : false;
        return ok ? [] : [`sampleProps "${name}" must be a ${def.type} value`];
    });
}

function primarySlotProblems(schema) {
    const declared = schema.primarySlot;
    const anatomy = Array.isArray(schema.anatomy) ? schema.anatomy.filter(isPlainObject) : [];
    // A layer the box makes between its items (a separator) is no text of a fresh instance.
    const made = new Set((Array.isArray(schema.slots) ? schema.slots : []).flatMap(s => [s?.between?.layer, s?.overflow?.layer]));
    const hasText = anatomy.some(s => !made.has(s.id) && (s.kind === 'text' || s.kind === 'control') && (!s.optional || s.managed));
    if (Array.isArray(declared)) return declared.length > 1 ? ['primarySlot is declared more than once'] : ['primarySlot must name one anatomy slot'];
    if (declared === undefined) return hasText ? ['primarySlot is missing: name the text part a fresh instance shows'] : [];
    if (typeof declared !== 'string') return ['primarySlot must name one anatomy slot'];
    const slot = anatomy.find(s => s.id === declared);
    if (!slot) return [`primarySlot "${declared}" names no anatomy slot`];
    if (slot.kind !== 'text' && slot.kind !== 'control') return [`primarySlot "${declared}" is not a text part`];
    return [];
}

function controlProblems(schema) {
    const control = schema.control;
    if (control === undefined) return [];
    if (!isPlainObject(control)) return ['control must be an object'];
    const out = [];
    const text = (Array.isArray(schema.anatomy) ? schema.anatomy : []).filter(s => isPlainObject(s) && (s.kind === 'text' || s.kind === 'control')).map(s => s.id);
    if (!text.includes(control.slot)) out.push(`control slot "${control.slot}" is not a text or control anatomy slot`);
    const props = isPlainObject(schema.props) ? schema.props : {};
    const value = props[control.value];
    if (!value || value.source !== 'literal' || value.type !== 'string') out.push(`control value "${control.value}" is not a string prop`);
    if (control.placeholder !== undefined) {
        const placeholder = props[control.placeholder];
        if (!placeholder || placeholder.source !== 'literal' || placeholder.type !== 'string') out.push(`control placeholder "${control.placeholder}" is not a string prop`);
    }
    for (const [field, kind] of [['maxlength', 'number'], ['minlength', 'number'], ['readonly', 'boolean'], ['count', 'boolean']]) {
        if (control[field] === undefined) continue;
        const def = props[control[field]];
        if (!def || def.source !== 'literal' || def.type !== kind) out.push(`control ${field} "${control[field]}" is not a ${kind} prop`);
    }
    if (control.multiline !== undefined) {
        const ml = control.multiline;
        const kinds = { rows: 'number', autoSize: 'boolean', minRows: 'number', maxRows: 'number', resize: 'enum' };
        if (!isPlainObject(ml)) out.push('control multiline must be an object');
        else for (const [field, kind] of Object.entries(kinds)) {
            const def = props[ml[field]];
            if (!def || def.source !== 'literal' || def.type !== kind) out.push(`control multiline ${field} "${ml[field]}" is not a ${kind} prop`);
        }
    }
    if (control.number !== undefined) {
        if (!isPlainObject(control.number)) out.push('control number must be an object');
        else for (const field of ['min', 'max', 'step', 'precision']) {
            const def = props[control.number[field]];
            if (!def || def.source !== 'literal' || def.type !== 'number') out.push(`control number ${field} "${control.number[field]}" is not a number prop`);
        }
    }
    for (const [field, cond] of [['maskWhen', control.maskWhen], ['multiline when', control.multiline?.when]]) if (cond !== undefined) out.push(...conditionProblems(cond, props, `control ${field}`));
    const toggleStates = (Array.isArray(schema.press) ? schema.press : []).filter(p => isPlainObject(p) && p.toggleState).map(p => p.toggleState);
    if (control.maskUnless !== undefined && !(props[control.maskUnless]?.source === 'literal' && props[control.maskUnless]?.type === 'boolean') && !toggleStates.includes(control.maskUnless)) out.push(`control maskUnless "${control.maskUnless}" is neither a boolean prop nor a press toggleState`);
    for (const flag of ['hideWhenEmpty', 'hidePlaceholderWhenFilled']) {
        if (control[flag] !== undefined && typeof control[flag] !== 'boolean') out.push(`control ${flag} must be a boolean`);
    }
    // The value wins over the placeholder: the placeholder prop writes a part of the template, which the value then hides.
    if (control.hidePlaceholderWhenFilled === true) {
        if (control.placeholder === undefined) out.push('control hidePlaceholderWhenFilled needs a placeholder prop');
        else {
            const key = props[control.placeholder]?.node?.key;
            const parts = (Array.isArray(schema.parts) ? schema.parts : []).filter(p => isPlainObject(p) && p.canvas !== false).map(p => p.id);
            if (!parts.includes(key)) out.push(`control hidePlaceholderWhenFilled names the placeholder layer "${key}", which is not a part of the template`);
        }
    }
    return out;
}

/**
 * Problems in the press actions: each entry names a glyph slot of the template and one action: `toggle` (a boolean prop that a state with an attribute follows),
 * `toggleState` (a local interaction state the press flips on the root, with no prop), `step` (1 or -1, which needs a control with `number` limits) or
 * `dismiss`.
 * @param {any} schema
 * @returns {string[]}
 */
/**
 * Problems in a slider's Play and export fields (`slider`): the scale's number props, the four parts of each rail (lead, first thumb, fill, thumb) as frames, the rails, the
 * standing boolean with its own rail and parts, and the marks (a text prop and the frames their labels are placed in, with a typography and a colour token).
 * @returns {string[]}
 */
function sliderProblems(schema) {
    const sl = schema.slider;
    if (sl === undefined) return [];
    if (!isPlainObject(sl)) return ['slider must be an object'];
    const props = isPlainObject(schema.props) ? schema.props : {}, anatomy = Array.isArray(schema.anatomy) ? schema.anatomy : [];
    const frame = id => anatomy.some(x => isPlainObject(x) && x.id === id && x.kind === 'frame');
    const kinds = isPlainObject(schema.tokenKinds) ? schema.tokenKinds : {};
    const out = [];
    for (const key of ['min', 'max', 'step', 'value', 'start']) if (props[sl[key]]?.type !== 'number') out.push(`slider ${key} must name a number prop`);
    if (props[sl.range]?.type !== 'boolean') out.push('slider range must name a boolean prop');
    const parts = list => Array.isArray(list) && list.length === 4 && list.every(frame);
    if (!parts(sl.parts)) out.push('slider parts must be four frames of the anatomy: lead, first thumb, fill, thumb');
    if (sl.rail !== undefined && !frame(sl.rail)) out.push('slider rail must name a frame of the anatomy');
    if (sl.vertical !== undefined && (props[sl.vertical]?.type !== 'boolean' || !frame(sl.railV) || !parts(sl.partsV))) out.push('slider vertical must name a boolean prop, with a standing rail (railV) and its four parts (partsV)');
    if (sl.reverse !== undefined && !(props[sl.reverse]?.type === 'boolean' && STATE_ATTRIBUTE.test(String(schema.statePseudo?.[Object.keys(schema.persistentStates ?? {}).find(k => schema.persistentStates[k]?.prop === sl.reverse)] ?? '')))) out.push('slider reverse must name a boolean prop with an attribute state');
    if (sl.tip !== undefined) {
        const t = sl.tip;
        if (!isPlainObject(t) || props[t.when]?.type !== 'boolean' || props[t.format]?.type !== 'string' || props[t.placement]?.type !== 'enum' || !['bg', 'fg'].every(k => kinds[t[k]] === 'color') || !['paddingX', 'paddingY', 'radius', 'gap'].every(k => kinds[t[k]] === 'length') || kinds[t.typography] !== 'typography') out.push('slider tip must name a boolean prop and its colour, length and typography tokens');
    }
    if (sl.marks !== undefined) {
        const m = sl.marks;
        if (!isPlainObject(m) || props[m.prop]?.type !== 'string' || !frame(m.box) || (sl.vertical !== undefined && !frame(m.boxV)) || kinds[m.typography] !== 'typography' || kinds[m.fg] !== 'color' || props[m.included]?.type !== 'boolean' || !isPlainObject(m.dot) || kinds[m.dot.size] !== 'length' || kinds[m.dot.width] !== 'length' || !['bg', 'border', 'borderActive'].every(k => kinds[m.dot[k]] === 'color')) out.push('slider marks must name a text prop, the frames the labels sit in, a typography and a colour token, the included prop and the dot tokens');
    }
    return out;
}

/**
 * Problems in the ratio (ratio.js): the number props that give the scale, a thumb layer whose size is the room a thumb takes, a boolean that doubles the thumbs, and the frame layers whose
 * width is a share of the rail. Each layer names the prop it runs to and, optionally, the prop it runs from while a boolean holds.
 * @returns {string[]}
 */
function ratioProblems(schema) {
    if (schema.ratio === undefined) return [];
    const r = schema.ratio, props = isPlainObject(schema.props) ? schema.props : {}, anatomy = Array.isArray(schema.anatomy) ? schema.anatomy : [];
    if (!isPlainObject(r)) return ['ratio must be an object'];
    const out = [];
    const num = name => props[name]?.source === 'literal' && props[name]?.type === 'number';
    const frame = id => anatomy.some(x => isPlainObject(x) && x.id === id && x.kind === 'frame');
    // A bound is a number prop, or a fixed number (a Progress's 0 to 100).
    for (const key of ['min', 'max']) if (!(num(r[key]) || (typeof r[key] === 'number' && Number.isFinite(r[key])))) out.push(`ratio ${key} must name a number prop or be a number`);
    if (r.rail !== undefined && !frame(r.rail)) out.push('ratio rail must name a frame of the anatomy');
    if (r.thumb !== undefined && !frame(r.thumb)) out.push('ratio thumb must name a frame of the anatomy');
    if (r.double !== undefined && !(props[r.double]?.source === 'literal' && props[r.double]?.type === 'boolean')) out.push('ratio double must name a boolean prop');
    // The vertical way (a vertical Slider): its own rail and thumb, and layers that take a share of that rail's height, while a boolean prop holds.
    if (r.vertical !== undefined) {
        const v = r.vertical;
        if (!isPlainObject(v) || !(props[v.when]?.type === 'boolean') || !frame(v.rail) || (v.thumb !== undefined && !frame(v.thumb)) || !Array.isArray(v.layers) || !v.layers.length) out.push('ratio vertical must name a boolean prop, a rail frame, a thumb frame and its layers');
        else for (const l of v.layers) if (!isPlainObject(l) || !frame(l.layer) || !num(l.to) || (l.from !== undefined && (!num(l.from) || !(props[l.fromIf]?.type === 'boolean')))) out.push(`ratio vertical layer "${l?.layer}" must be a frame of the anatomy that runs to a number prop`);
    }
    if (!Array.isArray(r.layers) || !r.layers.length) out.push('ratio layers must be a list');
    else for (const l of r.layers) {
        if (!isPlainObject(l) || !frame(l.layer) || !num(l.to)) out.push(`ratio layer "${l?.layer}" must be a frame of the anatomy that runs to a number prop`);
        else if (l.from !== undefined && (!num(l.from) || !(props[l.fromIf]?.type === 'boolean'))) out.push(`ratio layer "${l.layer}" from must be a number prop with a boolean fromIf`);
    }
    return out;
}

/**
 * Problems in the popups: each names a box slot of the template, and the toggleState press that flips the local state which shows the box (a root attribute).
 * @returns {string[]}
 */
/** Problems in the composed slots (`compose`, compose.js): props of the composed component written from this template's props, and the modes by one of them. */
function composeProblems(schema) {
    const out = [];
    for (const slot of (Array.isArray(schema.slots) ? schema.slots : []).filter(s => isPlainObject(s) && s.compose !== undefined)) {
        const { compose } = slot, own = prop => schema.props?.[prop] !== undefined;
        if (slot.accepts?.length !== 1) out.push(`slot "${slot.id}" composes a component, so it accepts exactly one template`);
        if (!['confirm', 'cancel'].includes(compose.press)) out.push(`slot "${slot.id}" compose press must be confirm or cancel`);
        if (!Object.values(compose.props ?? {}).every(own)) out.push(`slot "${slot.id}" compose props must name props of this template`);
        if (compose.modes !== undefined && !(own(compose.modes.prop) && schema.props[compose.modes.prop].options?.every(o => compose.modes.map?.[o]))) out.push(`slot "${slot.id}" compose modes must map every option of one of this template's enum props`);
    }
    return out;
}

function popupProblems(schema, templateIds) {
    if (schema.popups === undefined) return [];
    if (!Array.isArray(schema.popups)) return ['popups must be a list'];
    const out = [];
    const states = (Array.isArray(schema.press) ? schema.press : []).filter(p => isPlainObject(p) && p.toggleState !== undefined).map(p => p.toggleState);
    for (const popup of schema.popups) {
        if (!isPlainObject(popup) || !(Array.isArray(schema.slots) ? schema.slots : []).some(s => isPlainObject(s) && s.id === popup.slot && s.box !== undefined)) { out.push(`popup "${popup?.slot}" is not a box slot`); continue; }
        if (popup.openOn !== undefined && !['hover', 'input'].includes(popup.openOn)) out.push(`popup on "${popup.slot}" openOn must be "hover" or "input"`);
        // A hover popup opens by pointer or focus on its root, so it needs no press; any other popup is opened by a toggleState press.
        else if (popup.openOn === undefined && !states.includes(popup.state)) out.push(`popup on "${popup.slot}" needs a toggleState press for "${popup.state}"`);
        if (popup.placement !== undefined && (schema.props?.[popup.placement]?.type !== 'enum' || !schema.props[popup.placement].options.includes('auto'))) out.push(`popup on "${popup.slot}" placement must be an enum prop with an "auto" option`);
        if (popup.columns !== undefined && !(Number.isInteger(popup.columns) && popup.columns >= 2)) out.push(`popup on "${popup.slot}" columns must be a whole number, 2 or more`);
        // column: the tokens of each column (least width and height, the line between two, its width), and the box's own padding is the column's.
        if (popup.column !== undefined && !(popup.columns !== undefined && isPlainObject(popup.column) && schema.tokenKinds?.[popup.column.width] === 'length' && schema.tokenKinds?.[popup.column.height] === 'length' && schema.tokenKinds?.[popup.column.line] === 'color' && schema.tokenKinds?.[popup.column.lineWidth] === 'length' && schema.display?.[(schema.slots ?? []).find(s => s.id === popup.slot)?.box]?.paddingX !== undefined)) out.push(`popup on "${popup.slot}" column needs columns, length tokens width, height and lineWidth, a colour token line, and a padded box`);
        if (popup.cover !== undefined && (popup.cover !== true || popup.flow !== undefined || popup.placement !== undefined)) out.push(`popup on "${popup.slot}" cover must be true, and cannot also be a flow or placed popup`);
        if (popup.flow !== undefined && (popup.flow !== true || popup.openOn !== undefined || popup.placement !== undefined)) out.push(`popup on "${popup.slot}" flow must be true, and cannot also be a hover or placed popup`);
        // A popup in place while a state holds, placed by its placement otherwise (a SubMenu: inline it folds in place, vertical and horizontal it floats).
        if (popup.flowWhen !== undefined && !(popup.flow === undefined && popup.placement !== undefined && schema.props?.[popup.flowWhen]?.type === 'boolean' && Object.values(schema.persistentStates ?? {}).some(st => st.prop === popup.flowWhen) && Object.entries(schema.persistentStates ?? {}).some(([name, st]) => st.prop === popup.flowWhen && schema.statePseudo?.[name]?.startsWith('[data-')))) out.push(`popup on "${popup.slot}" flowWhen must name a boolean prop with an attribute state, on a placed popup`);
        if (popup.arrow !== undefined && (popup.placement === undefined || schema.tokenKinds?.[popup.arrow] !== 'length')) out.push(`popup on "${popup.slot}" arrow must name a length token and the popup must be placed`);
        if (popup.gap !== undefined && (popup.placement !== undefined || schema.tokenKinds?.[popup.gap] !== 'length')) out.push(`popup on "${popup.slot}" gap must name a length token and the popup must not be placed`);
        // A turned icon is an icon slot of the anatomy, or `{ template, slot }`: the icon of a nested template (a Table Row's expand cell).
        const turnable = t => typeof t === 'string' ? (Array.isArray(schema.anatomy) ? schema.anatomy : []).some(s => isPlainObject(s) && s.id === t && s.kind === 'icon') : isPlainObject(t) && typeof t.template === 'string' && typeof t.slot === 'string' && (!templateIds || templateIds.has(t.template));
        if (popup.turn !== undefined && !(Array.isArray(popup.turn) && popup.turn.every(turnable))) out.push(`popup on "${popup.slot}" turn must list icon slots of the anatomy, or { template, slot } of a nested template`);
        if (popup.turnDegrees !== undefined && !(popup.turn !== undefined && [90, 180].includes(popup.turnDegrees))) out.push(`popup on "${popup.slot}" turnDegrees must be 90 or 180, with a turn`);
        if (popup.layer !== undefined && !['dropdown', 'popover', 'tooltip'].includes(popup.layer)) out.push(`popup on "${popup.slot}" layer must be dropdown, popover or tooltip`);
        // A searchable list: `search` names the switch, `notFound` the line shown when nothing matches.
        if (popup.search !== undefined && !(schema.props?.[popup.search]?.type === 'boolean' && schema.props?.[popup.notFound]?.type === 'string')) out.push(`popup on "${popup.slot}" search must name a boolean prop, with a text prop as notFound`);
        if (popup.tags !== undefined && !(popup.search !== undefined && schema.props?.[popup.tags]?.type === 'boolean')) out.push(`popup on "${popup.slot}" tags must name a boolean prop, on a searchable popup`);
        for (const field of ['maxCount', 'heightProp']) if (popup[field] !== undefined && schema.props?.[popup[field]]?.type !== 'number') out.push(`popup on "${popup.slot}" ${field} must name a number prop`);
        if (popup.separators !== undefined && !(popup.tags !== undefined && schema.props?.[popup.separators]?.type === 'string')) out.push(`popup on "${popup.slot}" separators must name a text prop, on a popup that takes tags`);
        if (popup.closeOnPick !== undefined && typeof popup.closeOnPick !== 'boolean') out.push(`popup on "${popup.slot}" closeOnPick must be true or false`);
        if (popup.matchTrigger !== undefined && typeof popup.matchTrigger !== 'boolean') out.push(`popup on "${popup.slot}" matchTrigger must be true or false`);
        if (popup.ownWidth !== undefined && !(popup.ownWidth === true && popup.matchTrigger !== true)) out.push(`popup on "${popup.slot}" ownWidth must be true, on a popup that does not match its trigger`);
        // A list popup's side by a prop (`align`: an enum of top-/bottom- and -left/-right) and its width switch (`matchProp`).
        if (popup.align !== undefined && !(popup.placement === undefined && schema.props?.[popup.align]?.type === 'enum' && schema.props[popup.align].options.every(o => /^(top|bottom)-(left|right)$/.test(o)))) out.push(`popup on "${popup.slot}" align must name an enum prop of sides, on a popup with no placement`);
        if (popup.matchProp !== undefined && !(popup.matchTrigger === true && schema.props?.[popup.matchProp]?.type === 'boolean')) out.push(`popup on "${popup.slot}" matchProp must name a boolean prop, on a popup that matches its trigger`);
        // The seconds the pointer waits before it opens or closes the popup.
        if (popup.delays !== undefined && !(popup.triggerBy !== undefined && ['enter', 'leave'].every(k => schema.props?.[popup.delays?.[k]]?.type === 'number'))) out.push(`popup on "${popup.slot}" delays must name number props enter and leave, on a popup with triggerBy`);
        if (popup.controlled !== undefined && typeof popup.controlled !== 'boolean') out.push(`popup on "${popup.slot}" controlled must be true or false`);
        if (popup.centerIf !== undefined && (popup.arrow === undefined || schema.props?.[popup.centerIf]?.type !== 'boolean')) out.push(`popup on "${popup.slot}" centerIf must name a boolean prop, on a popup with an arrow`);
        if (popup.triggerBy !== undefined && !(schema.props?.[popup.triggerBy]?.type === 'enum' && schema.props[popup.triggerBy].options.every(o => ['click', 'hover', 'focus', 'contextMenu'].includes(o)))) out.push(`popup on "${popup.slot}" triggerBy must name an enum prop of click, hover, focus or contextMenu`);
        if (popup.arrowIf !== undefined && (popup.arrow === undefined || schema.props?.[popup.arrowIf]?.type !== 'boolean')) out.push(`popup on "${popup.slot}" arrowIf must name a boolean prop, on a popup with an arrow`);
    }
    return out;
}

function pressProblems(schema) {
    if (schema.press === undefined) return [];
    if (!Array.isArray(schema.press)) return ['press must be a list'];
    const props = isPlainObject(schema.props) ? schema.props : {};
    const attrs = stateAttributesOf(schema);
    const out = [];
    for (const entry of schema.press) {
        const slot = (Array.isArray(schema.anatomy) ? schema.anatomy : []).find(s => isPlainObject(s) && isPlainObject(entry) && s.id === entry.slot);
        if (!isPlainObject(entry) || !['glyph', 'frame'].includes(slot?.kind)) { out.push(`press names "${entry?.slot}", which is not a glyph or frame slot`); continue; }
        const tokens = Object.values(isPlainObject(schema.tokens) ? schema.tokens : {}).flat();
        for (const field of ['hoverFill', 'activeFill']) if (entry[field] !== undefined && !tokens.includes(entry[field])) out.push(`press ${field} "${entry[field]}" on "${entry.slot}" is not a token`);
        if (entry.glyph !== undefined && !(Array.isArray(schema.anatomy) && schema.anatomy.some(s => isPlainObject(s) && s.id === entry.glyph && s.parent === entry.slot))) out.push(`press glyph "${entry.glyph}" is not a slot inside "${entry.slot}"`);
        if (entry.blockedBy !== undefined && !stateAttributesOf(schema).some(a => a.prop === entry.blockedBy)) out.push(`press blockedBy "${entry.blockedBy}" is not a state with an attribute`);
        const actions = ['toggle', 'toggleState', 'step', 'resize', 'dismiss', 'copy', 'sort', 'calendar', 'clear', 'pageStep', 'report'].filter(k => entry[k] !== undefined);
        // report: the click tells the host (onPreview, onDownload); a preview names the frame whose picture Play shows and the tokens of the preview's look.
        if (entry.report !== undefined && !['onPreview', 'onDownload'].includes(entry.report)) out.push(`press report "${entry.report}" on "${entry.slot}" must be onPreview or onDownload`);
        if (entry.preview !== undefined && !(entry.report === 'onPreview' && isPlainObject(entry.preview) && (Array.isArray(schema.anatomy) ? schema.anatomy : []).some(s => isPlainObject(s) && s.id === entry.preview.frame && s.kind === 'frame') && ['mask', 'fg', 'iconSize', 'gap'].every(k => tokens.includes(entry.preview[k])))) out.push(`press preview on "${entry.slot}" must name a frame and the mask, fg, iconSize and gap tokens, on an onPreview press`);
        if (entry.calendar !== undefined && (!['prev', 'next', 'superPrev', 'superNext', 'view', 'today'].includes(entry.calendar) || !schema.calendar)) out.push(`press calendar "${entry.calendar}" on "${entry.slot}" must be prev, next or view, on a template with a calendar`);
        if (entry.pageStep !== undefined && (!['first', 'prev', 'next', 'last'].includes(entry.pageStep) || !(schema.slots ?? []).some(sl => sl.window))) out.push(`press pageStep "${entry.pageStep}" on "${entry.slot}" must be first, prev, next or last, on a template with a windowed slot`);
        // A press with no action is a hover (or active) fill only: the rule draws it, and a click does nothing.
        const hoverOnly = actions.length === 0 && (entry.hoverFill !== undefined || entry.activeFill !== undefined);
        if (actions.length > 1 || (actions.length === 0 && !hoverOnly)) { out.push(`press on "${entry.slot}" needs exactly one of toggle, toggleState, step, resize, dismiss or copy, or a hover or active fill`); continue; }
        // copy: the text slot whose text the click puts on the clipboard (it is a text prop of the template).
        if (entry.copy !== undefined && !((Array.isArray(schema.anatomy) ? schema.anatomy : []).some(s => isPlainObject(s) && s.id === entry.copy && s.kind === 'text') && props[entry.copy]?.source === 'literal' && props[entry.copy]?.type === 'string')) out.push(`press copy "${entry.copy}" on "${entry.slot}" is not a text slot with a text prop`);
        // sort: the icon slots inside the press's box that light for ascending and for descending.
        if (entry.sort !== undefined && !(isPlainObject(entry.sort) && ['asc', 'desc'].every(k => (Array.isArray(schema.anatomy) ? schema.anatomy : []).some(s => isPlainObject(s) && s.id === entry.sort[k] && s.kind === 'icon' && s.parent === entry.slot)))) out.push(`press sort on "${entry.slot}" needs asc and desc icon slots inside it`);
        // expand: the toggleState `expanded` also lifts the line clamp of the text a prop clamps (maxLines).
        if (entry.expand !== undefined && !(entry.expand === true && entry.toggleState === 'expanded' && Object.values(props).some(p => isPlainObject(p) && (isPlainObject(p.node) && p.node.field === 'maxLines')))) out.push(`press expand on "${entry.slot}" needs toggleState "expanded" and a prop that writes maxLines`);
        if (entry.toggleState !== undefined && !/^[A-Za-z][A-Za-z0-9]*$/.test(entry.toggleState)) out.push(`press toggleState "${entry.toggleState}" on "${entry.slot}" is not a name a local state can be written as`);
        // initial: the boolean prop that says the local state starts on; exclusive: the boolean prop that makes turning it on turn it off on the root's siblings (Play only).
        for (const key of ['initial', 'exclusive']) if (entry[key] !== undefined && !(entry.toggleState !== undefined && props[entry[key]]?.source === 'literal' && props[entry[key]]?.type === 'boolean')) out.push(`press ${key} "${entry[key]}" on "${entry.slot}" needs a toggleState press and a boolean prop`);
        if (entry.resize !== undefined && !(entry.resize === true && schema.control?.multiline)) out.push(`press resize on "${entry.slot}" needs a multiline control`);
        if (entry.toggle !== undefined && !(props[entry.toggle]?.source === 'literal' && props[entry.toggle]?.type === 'boolean' && attrs.some(a => a.prop === entry.toggle))) out.push(`press toggle "${entry.toggle}" on "${entry.slot}" is not a boolean prop that a state with an attribute follows`);
        if (entry.step !== undefined) {
            if (entry.step !== 1 && entry.step !== -1) out.push(`press step on "${entry.slot}" must be 1 or -1`);
            if (!isPlainObject(schema.control?.number)) out.push(`press step on "${entry.slot}" needs a control with number limits`);
        }
    }
    return out;
}

/**
 * Problems in `reveal`: the container of the anatomy that Play and the export show only while the control is hovered or has focus (antd's handler column), and the
 * time it takes. The canvas always draws it.
 * @param {any} schema
 * @returns {string[]}
 */
function revealProblems(schema) {
    if (schema.reveal === undefined) return [];
    if (!isPlainObject(schema.reveal)) return ['reveal must be an object'];
    const slot = (Array.isArray(schema.anatomy) ? schema.anatomy : []).find(s => isPlainObject(s) && s.id === schema.reveal.slot);
    const out = [];
    if (slot?.kind !== 'frame') out.push(`reveal names "${schema.reveal.slot}", which is not a frame slot`);
    if (typeof schema.reveal.duration !== 'string' || !/^[0-9.]+m?s$/.test(schema.reveal.duration)) out.push('reveal duration must be a time such as 0.2s');
    if (typeof schema.reveal.easing !== 'string' || !/^(ease|ease-in|ease-out|ease-in-out|linear|cubic-bezier\([^)]*\))$/.test(schema.reveal.easing)) out.push('reveal easing must be a CSS easing such as ease');
    if (typeof schema.reveal.slide !== 'string' || !/^[0-9.]+(%|px)$/.test(schema.reveal.slide)) out.push('reveal slide must be the distance the column leaves from, such as 100%');
    return out;
}

/**
 * Problems in a sticky box (a box that stays at the top of a scrolling root while a prop holds): it names a frame of the anatomy and a boolean prop that a persistent state with an
 * attribute follows.
 * @param {any} schema
 * @returns {string[]}
 */
/**
 * Problems in the pinned columns of a table: a row's `pin` names a frame of its anatomy and edges (a boolean prop with an attribute, the first or last child, the left or right
 * edge); a table's `scrollX` names the boolean props and the frames of its anatomy whose children are as wide as their content.
 * @param {any} schema
 */
function pinProblems(schema) {
    const out = [], props = isPlainObject(schema.props) ? schema.props : {};
    const frame = id => Array.isArray(schema.anatomy) && schema.anatomy.some(a => a.id === id && a.kind === 'frame');
    const flag = p => props[p]?.source === 'literal' && props[p]?.type === 'boolean' && stateAttributesOf(schema).some(a => a.prop === p);
    if (schema.pin !== undefined) {
        if (!isPlainObject(schema.pin) || !frame(schema.pin.box) || !Array.isArray(schema.pin.edges)) out.push('pin must name a frame of the anatomy and a list of edges');
        else for (const e of schema.pin.edges) if (!isPlainObject(e) || !flag(e.when) || !['first', 'last'].includes(e.child) || !['left', 'right'].includes(e.edge)) out.push(`pin edge needs a boolean prop that a state with an attribute follows, first or last, and left or right`);
    }
    if (schema.fixedColumns !== undefined && (!isPlainObject(schema.fixedColumns) || !frame(schema.fixedColumns.box) || !flag(schema.fixedColumns.when))) out.push('fixedColumns must name a frame of the anatomy and a boolean prop that a state with an attribute follows');
    if (schema.scrollX !== undefined) {
        const s = schema.scrollX;
        if (s.always !== undefined && !flag(s.always)) out.push('scrollX always must name a boolean prop that a state with an attribute follows');
        if (!isPlainObject(s) || !Array.isArray(s.when) || !Array.isArray(s.boxes) || !s.when.every(flag) || !s.boxes.every(frame)) out.push('scrollX must name boolean props that a state with an attribute follows and frames of the anatomy');
    }
    return out;
}

/**
 * Problems in the info texts of a Progress (`text.percent`, antd's format): a text prop for the format and a number prop for the percent.
 * @param {any} schema
 * @returns {string[]}
 */
function percentTextProblems(schema) {
    const props = isPlainObject(schema.props) ? schema.props : {};
    return (Array.isArray(schema.anatomy) ? schema.anatomy : []).filter(a => a?.text?.percent !== undefined).flatMap(a => {
        const p = a.text.percent;
        if (!isPlainObject(p)) return [`anatomy slot "${a.id}" text percent must be an object`];
        return [
            ...(props[p.format]?.type === 'string' ? [] : [`anatomy slot "${a.id}" text percent format "${p.format}" is not a text prop`]),
            ...(props[p.value]?.type === 'number' ? [] : [`anatomy slot "${a.id}" text percent value "${p.value}" is not a number prop`]),
        ];
    });
}

/**
 * Problems in the colour texts of a ColorPicker (`text.color`): a text prop for the colour and a prop for its format.
 * @param {any} schema
 * @returns {string[]}
 */
function colorTextProblems(schema) {
    const props = isPlainObject(schema.props) ? schema.props : {};
    return (Array.isArray(schema.anatomy) ? schema.anatomy : []).filter(a => a?.text?.color !== undefined).flatMap(a => [
        ...(props[a.text.color?.value]?.type === 'string' ? [] : [`anatomy slot "${a.id}" text color value "${a.text.color?.value}" is not a text prop`]),
        ...(props[a.text.color?.format]?.type === 'enum' ? [] : [`anatomy slot "${a.id}" text color format "${a.text.color?.format}" is not an enum prop`]),
    ]);
}

/**
 * Problems in the texts of the items a page shows (`text.range`, antd's showTotal): a text prop for the format and number props for the total, the page size and the page.
 * @param {any} schema
 * @returns {string[]}
 */
function rangeProblems(schema) {
    const props = isPlainObject(schema.props) ? schema.props : {};
    return (Array.isArray(schema.anatomy) ? schema.anatomy : []).filter(a => a?.text?.range !== undefined).flatMap(a => {
        const r = a.text.range;
        if (!isPlainObject(r)) return [`anatomy slot "${a.id}" text range must be an object`];
        const out = [];
        if (props[r.format]?.type !== 'string') out.push(`anatomy slot "${a.id}" text range format "${r.format}" is not a text prop`);
        for (const key of ['total', 'size', 'page']) if (props[r[key]]?.type !== 'number') out.push(`anatomy slot "${a.id}" text range ${key} "${r[key]}" is not a number prop`);
        return out;
    });
}

/**
 * Problems in a number text (`text.number`, antd's Statistic): a text prop for the value and the two separators, a number prop for the precision.
 * @param {any} schema
 * @returns {string[]}
 */
function numberTextProblems(schema) {
    const props = isPlainObject(schema.props) ? schema.props : {};
    return (Array.isArray(schema.anatomy) ? schema.anatomy : []).filter(a => a?.text?.number !== undefined).flatMap(a => {
        const n = a.text.number;
        if (!isPlainObject(n)) return [`anatomy slot "${a.id}" text number must be an object`];
        const out = [];
        for (const key of ['value', 'group', 'decimal']) if (props[n[key]]?.type !== 'string') out.push(`anatomy slot "${a.id}" text number ${key} "${n[key]}" is not a text prop`);
        // A timer (antd's Statistic.Timer): an enum prop with the countdown and countup options, and the text prop of its format.
        if (n.timer !== undefined && !(props[n.timer]?.type === 'enum' && ['countdown', 'countup'].every(o => props[n.timer].options.includes(o)) && props[n.format]?.type === 'string')) out.push(`anatomy slot "${a.id}" text number timer must name an enum prop with countdown and countup, and format a text prop`);
        if (props[n.precision]?.type !== 'number') out.push(`anatomy slot "${a.id}" text number precision "${n.precision}" is not a number prop`);
        return out;
    });
}

/**
 * Problems in the fields that take a typed page (`pageJump`): each names a frame of the anatomy and a text slot whose look the typed text takes, and the template has a windowed box (the
 * page list the typed page moves).
 * @param {any} schema
 * @returns {string[]}
 */
function pageJumpProblems(schema) {
    if (schema.pageJump === undefined) return [];
    if (!Array.isArray(schema.pageJump)) return ['pageJump must be a list'];
    const anatomy = Array.isArray(schema.anatomy) ? schema.anatomy : [];
    const out = [];
    if (!(schema.slots ?? []).some(s => s.window !== undefined)) out.push('pageJump needs a windowed box (a slot with window)');
    for (const jump of schema.pageJump) {
        if (!isPlainObject(jump)) { out.push('a pageJump entry must be an object'); continue; }
        if (!anatomy.some(a => a.id === jump.box && a.kind === 'frame')) out.push(`pageJump box "${jump.box}" is not a frame of the anatomy`);
        if (!anatomy.some(a => a.id === jump.text && a.kind === 'text')) out.push(`pageJump text "${jump.text}" is not a text slot of the anatomy`);
        if (jump.mirror !== undefined && typeof jump.mirror !== 'boolean') out.push('pageJump mirror must be a boolean');
        if (jump.focus !== undefined && schema.tokenKinds?.[jump.focus] !== 'color') out.push(`pageJump focus "${jump.focus}" is not a colour token of the template`);
        if (jump.focus !== undefined && schema.display?.[jump.box]?.strokeWidth === undefined) out.push(`pageJump box "${jump.box}" needs a stroke width for its focus border`);
    }
    return out;
}

/** A controlled press (the export takes its state as a prop and reports it) is a toggleState press. */
function controlledPressProblems(schema) {
    return (Array.isArray(schema.press) ? schema.press : []).filter(p => isPlainObject(p) && p.controlled !== undefined && (p.controlled !== true || p.toggleState === undefined)).map(p => `press on "${p.slot}" controlled must be true, on a toggleState press`);
}

/** A column filter: a boolean prop with the filter's icon slot, the slots of its filters and of its OK and Reset, and a colour token for a filtered column. */
function filterProblems(schema) {
    const f = schema.filter;
    if (f === undefined) return [];
    if (!isPlainObject(f)) return ['filter must be an object'];
    const out = [], slotIds = (schema.slots ?? []).map(s => s.id);
    if (!(schema.props?.[f.when]?.source === 'literal' && schema.props[f.when].type === 'boolean')) out.push(`filter when "${f.when}" is not a boolean prop`);
    if (!(schema.anatomy ?? []).some(a => a.id === f.icon && a.kind === 'icon')) out.push(`filter icon "${f.icon}" is not an icon slot of the anatomy`);
    for (const key of ['options', 'apply', 'reset']) if (!slotIds.includes(f[key])) out.push(`filter ${key} "${f[key]}" is not a slot`);
    if (!(schema.popups ?? []).some(p => p.slot === f.panel)) out.push(`filter panel "${f.panel}" is not a popup`);
    if (schema.tokenKinds?.[f.active] !== 'color') out.push(`filter active "${f.active}" is not a colour token`);
    return out;
}

function stickyProblems(schema) {
    if (schema.sticky === undefined) return [];
    if (!isPlainObject(schema.sticky)) return ['sticky must be an object'];
    const props = isPlainObject(schema.props) ? schema.props : {};
    const out = [];
    if (!(Array.isArray(schema.anatomy) && schema.anatomy.some(a => a.id === schema.sticky.box && a.kind === 'frame'))) out.push(`sticky box "${schema.sticky.box}" is not a frame of the anatomy`);
    if (!(props[schema.sticky.when]?.source === 'literal' && props[schema.sticky.when]?.type === 'boolean' && stateAttributesOf(schema).some(a => a.prop === schema.sticky.when))) out.push(`sticky when "${schema.sticky.when}" is not a boolean prop that a state with an attribute follows`);
    return out;
}

/**
 * Problems in a link (a host whose state a toggle in one of its cells follows): its prop is a boolean prop that a persistent state with an attribute follows, and `within` names
 * the prop of the cell that holds the toggle.
 * @param {any} schema
 * @returns {string[]}
 */
/**
 * Problems in a share (a goal card): two text props whose numbers give the share, the text prop that shows it, the slot of the Progress that takes it and its number prop, and a boolean owner prop that turns it on.
 * @param {any} schema
 * @returns {string[]}
 */
function shareProblems(schema) {
    if (schema.share === undefined) return [];
    const sh = schema.share, props = isPlainObject(schema.props) ? schema.props : {};
    if (!isPlainObject(sh)) return ['share must be an object'];
    const out = [];
    for (const key of ['from', 'of', 'text']) if (!(props[sh[key]]?.source === 'literal' && props[sh[key]]?.type === 'string')) out.push(`share ${key} "${sh[key]}" is not a text prop`);
    if (props[sh.when]?.type !== 'boolean' || props[sh.when]?.source !== 'literal') out.push(`share when "${sh.when}" is not a boolean prop`);
    if (!(Array.isArray(schema.slots) && schema.slots.some(sl => isPlainObject(sl) && sl.id === sh.slot))) out.push(`share slot "${sh.slot}" is not a slot of the template`);
    if (!isName(sh.prop)) out.push('share prop must name the number prop of the item in the slot');
    return out;
}

function linkProblems(schema) {
    if (schema.link === undefined) return [];
    if (!isPlainObject(schema.link)) return ['link must be an object'];
    const props = isPlainObject(schema.props) ? schema.props : {};
    const out = [];
    if (!(props[schema.link.prop]?.source === 'literal' && props[schema.link.prop]?.type === 'boolean' && stateAttributesOf(schema).some(a => a.prop === schema.link.prop))) out.push(`link prop "${schema.link.prop}" is not a boolean prop that a state with an attribute follows`);
    if (!isName(schema.link.within)) out.push('link within must name the prop of the cell that holds the toggle');
    if (schema.link.when !== undefined && props[schema.link.when]?.type !== 'boolean') out.push(`link when "${schema.link.when}" is not a boolean prop`);
    return out;
}

/**
 * Problems in a click toggle: its prop (and the state it clears) is a boolean literal prop that a persistent state with an attribute follows, so Play can write it
 * on the root; `once` is a boolean.
 * @param {any} schema
 * @returns {string[]}
 */
function toggleProblems(schema, templateIds) {
    if (schema.toggle === undefined) return [];
    if (!isPlainObject(schema.toggle)) return ['toggle must be an object'];
    const props = isPlainObject(schema.props) ? schema.props : {};
    const attrs = stateAttributesOf(schema);
    const out = [];
    // A slide names the anatomy frame whose bar glides between the items (a Tabs' ink bar).
    if (schema.toggle.slide !== undefined && !(typeof schema.toggle.slide === 'string' && schema.anatomy.some(a => a.id === schema.toggle.slide && a.kind === 'frame'))) out.push(`toggle slide "${schema.toggle.slide}" is not a frame of the anatomy`);
    if (schema.toggle.glideFill !== undefined && schema.toggle.glideFill !== true) out.push('toggle glideFill must be true');
    for (const key of ['prop', 'clears', 'unless']) {
        const name = schema.toggle[key];
        if ((key === 'clears' || key === 'unless') && name === undefined) continue;
        if (!(props[name]?.source === 'literal' && props[name]?.type === 'boolean' && attrs.some(a => a.prop === name))) out.push(`toggle ${key} "${name}" is not a boolean prop that a state with an attribute follows`);
    }
    // antd's Switch reports the value; a Checkbox and a Radio an event whose target says it.
    if (schema.toggle.change !== undefined && schema.toggle.change !== 'value') out.push('toggle change must be value');
    if (schema.toggle.once !== undefined && typeof schema.toggle.once !== 'boolean') out.push('toggle once must be true or false');
    if (schema.toggle.exclusive !== undefined && typeof schema.toggle.exclusive !== 'boolean') out.push('toggle exclusive must be true or false');
    if (schema.toggle.aria !== undefined && !['checked', 'selected'].includes(schema.toggle.aria)) out.push('toggle aria must be checked or selected');
    const withins = schema.toggle.within === undefined ? [] : [schema.toggle.within].flat();
    if (schema.toggle.within !== undefined && (schema.toggle.exclusive !== true || !withins.length || withins.some(w => typeof w !== 'string' || (templateIds && !templateIds.has(w))))) out.push('toggle within must name registered templates, on an exclusive toggle (the rivals are inside the nearest instance of one)');
    return out;
}

/**
 * Problems in the focus target: only `wrapper`, and only with a control whose state the root reflects.
 * @param {any} schema
 * @returns {string[]}
 */
/**
 * Problems in the interaction behaviour: `focus` is "outline" or "halo", `wave` a boolean. A halo switches the ring
 * on :focus as well as focus-visible (mouse focus shows it); an outline switches on focus-visible only (a mouse click
 * shows no persistent ring), so no :focus state of an outline template may switch outline-color.
 * @param {any} schema
 * @returns {string[]}
 */
function interactionProblems(schema) {
    if (schema.interaction === undefined) return [];
    if (!isPlainObject(schema.interaction)) return ['interaction must be an object'];
    const out = [];
    const { focus, wave } = schema.interaction;
    if (focus !== 'outline' && focus !== 'halo') out.push(`interaction focus "${focus}" must be "outline" or "halo"`);
    if (typeof wave !== 'boolean') out.push('interaction wave must be a boolean');
    const focusRing = Object.keys(schema.previewStates ?? {}).filter(s => schema.statePseudo?.[s] === ':focus' && Object.hasOwn(schema.previewStates[s] ?? {}, 'outline-color'));
    if (focus === 'halo' && !focusRing.length) out.push('halo focus must switch outline-color on :focus');
    if (focus === 'outline' && focusRing.length) out.push('outline focus must not switch outline-color on :focus');
    return out;
}

/**
 * Problems in the focus target: only `wrapper`, and only with a control whose state the root reflects.
 * @param {any} schema
 * @returns {string[]}
 */
function focusTargetProblems(schema) {
    if (schema.focusTarget === undefined) return [];
    if (schema.focusTarget !== 'wrapper') return [`focusTarget "${schema.focusTarget}" must be "wrapper"`];
    if (!isPlainObject(schema.control)) return ['focusTarget needs a control'];
    return [];
}

/**
 * Problems in the focus outline: a width and an offset, in px, 0 or more.
 * @param {any} schema
 * @returns {string[]}
 */
function outlineProblems(schema) {
    const o = schema.outline;
    if (o === undefined) return [];
    if (!isPlainObject(o)) return ['outline must be an object (offset)'];
    // The width is the outline-width token now, not a static number; only the extra gap stays on the schema.
    // A stale width is refused loudly, never silently ignored (old templates fail to open until it is removed).
    if ('width' in o) return ['outline.width is no longer read: remove it and bind the outline-width token instead.'];
    return ['offset'].filter(k => typeof o[k] !== 'number' || o[k] < 0).map(k => `outline ${k} must be a number of px, 0 or more`);
}

/**
 * Problems in the motion behaviour: colour transitions, glyph draw-in appearances, the sliding
 * handle and the press grow. Durations and easings are schema data (they have no variable type),
 * keys name the display mapping, states name persistent states the root says as an attribute.
 * @param {any} schema
 * @param {string[]} allTokens
 * @returns {string[]}
 */
const CSS_TIME = /^(\d+(\.\d+)?m?s|var\(--motion-duration-(fast|base|slow)\))$/;
const CSS_EASE = /^(linear|ease|ease-in|ease-out|ease-in-out|step-start|step-end|steps\([^)]*\)|cubic-bezier\([^)]*\)|var\(--motion-easing-(out|in-out|linear)\))$/;
const CSS_PROP = /^[a-z-]+$/;
const CSS_LENGTH = /^\d+(\.\d+)?px$/;
function motionProblems(schema, allTokens) {
    const motion = schema.motion;
    if (motion === undefined) return [];
    if (!isPlainObject(motion)) return ['motion must be an object'];
    const out = [];
    const keys = ['root', ...Object.keys(schema.display ?? {})];
    const attributed = new Set(stateAttributesOf(schema).map(a => a.state));
    const time = (what, value) => { if (typeof value !== 'string' || !CSS_TIME.test(value)) out.push(`motion ${what} must be a CSS duration (0.3s)`); };
    const ease = (what, value) => { if (typeof value !== 'string' || !CSS_EASE.test(value)) out.push(`motion ${what} must be a CSS easing (ease-in-out or cubic-bezier(...))`); };
    // A motion `by` a prop: an enum the root says as a data attribute, each option it names with CSS declarations of its own.
    const byProblems = (what, by, key) => {
        if (by === undefined) return;
        const def = schema.props?.[by?.prop];
        if (!isPlainObject(by) || def?.source !== 'literal' || def.type !== 'enum' || def.dataAttr !== true) { out.push(`motion ${what} by must name a literal enum prop with dataAttr`); return; }
        if (!isPlainObject(by[key]) || !Object.entries(by[key]).every(([option, d]) => def.options.includes(option) && isPlainObject(d) && Object.keys(d).length && Object.entries(d).every(([p, v]) => CSS_PROP.test(p) && typeof v === 'string' && v !== ''))) out.push(`motion ${what} by ${key} must map options of "${by.prop}" to CSS declarations`);
    };
    if (motion.hover !== undefined) {
        const h = motion.hover;
        if (!isPlainObject(h) || !(typeof h.scale === 'number' && h.scale > 0) || typeof h.off !== 'string') out.push('motion hover must be { scale, off, duration, timing }');
        else { time('hover duration', h.duration); ease('hover timing', h.timing); }
    }
    for (const t of motion.transitions ?? []) {
        const where = `motion transition "${t?.key ?? '?'}"`;
        if (!isPlainObject(t)) { out.push('motion transitions must be objects'); continue; }
        if (!keys.includes(t.key)) out.push(`${where} names "${t.key}", which is not root or a display key`);
        if (!Array.isArray(t.props) || !t.props.length || !t.props.every(p => typeof p === 'string' && CSS_PROP.test(p))) out.push(`${where} props must be a non-empty list of CSS properties`);
        time(`${where} duration`, t.duration);
        ease(`${where} timing`, t.timing);
        if (t.delay !== undefined) time(`${where} delay`, t.delay);
    }
    if (motion.enter !== undefined) {
        const e = motion.enter;
        if (!isPlainObject(e)) out.push('motion enter must be an object');
        else {
            if (!isPlainObject(e.from) || !Object.keys(e.from).length || !Object.entries(e.from).every(([p, v]) => CSS_PROP.test(p) && typeof v === 'string' && v !== '')) out.push('motion enter from must be CSS declarations');
            time('enter duration', e.duration);
            ease('enter timing', e.timing);
            byProblems('enter', e.by, 'from');
        }
    }
    if (motion.exit !== undefined && isPlainObject(motion.exit)) byProblems('exit', motion.exit.by, 'to');
    for (const a of motion.appearances ?? []) {
        const where = `motion appearance "${a?.key ?? '?'}"`;
        if (!isPlainObject(a)) { out.push('motion appearances must be objects'); continue; }
        if (!keys.includes(a.key)) out.push(`${where} names "${a.key}", which is not root or a display key`);
        if (!Array.isArray(a.states) || !a.states.length || !a.states.every(s => attributed.has(s))) out.push(`${where} states must name persistent states the root says as an attribute`);
        if (!isPlainObject(a.from) || !Object.keys(a.from).length || !Object.entries(a.from).every(([p, v]) => CSS_PROP.test(p) && typeof v === 'string' && v !== '')) out.push(`${where} from must be CSS declarations`);
        time(`${where} duration`, a.duration);
        ease(`${where} timing`, a.timing);
        if (a.delay !== undefined) time(`${where} delay`, a.delay);
    }
    if (motion.press !== undefined) {
        const p = motion.press, where = 'motion press';
        if (!isPlainObject(p)) out.push(`${where} must be an object`);
        else {
            if (!keys.includes(p.key)) out.push(`${where} names "${p.key}", which is not root or a display key`);
            if (!allTokens.includes(p.token)) out.push(`${where} token "${p.token}" is not a token`);
            if (typeof p.prop !== 'string' || !CSS_PROP.test(p.prop)) out.push(`${where} prop must be a CSS property`);
            if (typeof p.growRatio !== 'number' || !(p.growRatio > 0)) out.push(`${where} growRatio must be a number above 0`);
        }
    }
    return out;
}

/**
 * Problems in the node a literal prop writes: the node must be root or an anatomy slot, the field must be one that node kind takes,
 * and the prop type must match the field (see NODE_FIELDS in display.js). Also every persistent and preview state has a pseudo-class.
 * @param {any} schema
 * @returns {string[]}
 */
function nodeProblems(schema) {
    const out = [];
    for (const [name, def] of Object.entries(isPlainObject(schema.props) ? schema.props : {})) {
        if (!isPlainObject(def)) continue;
        for (const node of [def.node, ...(Array.isArray(def.nodes) ? def.nodes : [])].filter(Boolean)) {
            const kind = targetKindOf(schema, node.key);
            if (!kind) { out.push(`prop "${name}" writes "${node.key}", which is not root or an anatomy slot`); continue; }
            const field = NODE_FIELDS[kind]?.[node.field];
            if (!field) { out.push(`prop "${name}" writes "${node.field}", which a ${kind} does not take`); continue; }
            // A width whose following map names no value for some options spans its container there (the export); the followed prop must be said on the root.
            if (node.fillWhenNone !== undefined && !(node.fillWhenNone === true && node.field === 'width' && Object.values(node.values ?? {}).every(v => v === null || typeof v !== 'object' || (schema.props?.[v.prop]?.dataAttr === true && schema.props[v.prop].type === 'enum')))) out.push(`prop "${name}" fillWhenNone needs a width whose value map follows an enum prop with dataAttr`);
            // An enum prop with a value map writes the mapped value of each option, which the field must take.
            if (node.values !== undefined) {
                for (const option of def.options ?? []) {
                    if (node.values[option] === undefined) out.push(`prop "${name}" maps no value for "${option}" to "${node.field}"`);
                    else if (field.kind === 'enum' && !field.options.includes(node.values[option])) out.push(`prop "${name}" maps "${option}" to "${node.values[option]}", which "${node.field}" does not take`);
                }
                continue;
            }
            // A field made of flags (the text decoration) takes boolean props that each name the flag they add; no other field takes a flag.
            if (field.flags !== undefined && !field.flags.includes(node.flag)) { out.push(`prop "${name}" writes "${node.field}", so its node must name a flag of ${field.flags.join(' or ')}`); continue; }
            if (field.flags === undefined && node.flag !== undefined) { out.push(`prop "${name}" names a flag, which "${node.field}" does not take`); continue; }
            // A number may write a text: the text is its numeral (a Pagination's page and page count in the simple field).
            if (def.type !== field.kind && !(def.type === 'number' && field.kind === 'string') && !(def.type === 'string' && field.kind === 'color')) out.push(`prop "${name}" is ${def.type} but writes "${node.field}", which takes ${field.kind}`);
            else if (field.kind === 'enum') for (const option of def.options ?? []) if (!field.options.includes(option)) out.push(`prop "${name}" offers "${option}", which "${node.field}" does not take`);
        }
    }
    const states = [...Object.keys(isPlainObject(schema.persistentStates) ? schema.persistentStates : {}), ...Object.keys(isPlainObject(schema.previewStates) ? schema.previewStates : {})];
    const pseudo = isPlainObject(schema.statePseudo) ? schema.statePseudo : {};
    const aliases = new Set(Object.entries(isPlainObject(schema.persistentStates) ? schema.persistentStates : {}).filter(([, d]) => isPlainObject(d) && d.as !== undefined).map(([name]) => name));
    // A persistent state may be an attribute of the root (`[data-checked]`): the export writes it from the prop; a preview state is a pseudo-class.
    const persistent = isPlainObject(schema.persistentStates) ? schema.persistentStates : {};
    // A local state a toggleState press flips (Select's open) is an attribute of the root, like a persistent one.
    const local = new Set((Array.isArray(schema.press) ? schema.press : []).map(p => p?.toggleState).filter(Boolean));
    for (const state of states) {
        const attribute = (Object.hasOwn(persistent, state) || local.has(state)) && STATE_ATTRIBUTE.test(String(pseudo[state] ?? ''));
        const ok = String(pseudo[state] ?? '').startsWith(':') || attribute;
        if (!aliases.has(state) && !ok) out.push(`state "${state}" has no pseudo-class in statePseudo`);
    }
    return out;
}
