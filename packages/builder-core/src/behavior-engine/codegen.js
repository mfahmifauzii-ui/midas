// Code generator (stage 8). Pure: a template, its master's binding, the document's variables and a component name in; a React
// component (JSX) and its stylesheet out. Both come from the schema and the same resolver the preview uses, so the same inputs
// give the same text. If any token is unresolved for any mode, nothing is written: the result has no files and lists the reasons.
import { previewOf } from './preview.js';
import { modeNamed } from './compose.js';
import { PREVIEW_ACTIONS, PREVIEW_NAV, PREVIEW_REST, PREVIEW_ZOOM } from '../prototype/image-preview.js';
import { getFills, gradientCss, imageAdjustFilter, imageFillLayout, imageRotationOf, isGradientFill, patternLayout, topFillOf, videoObjectFit, videoObjectPosition } from '../geometry/fills.js';
import { TEMPLATES, variableProps } from './registry.js';
import { calendarExportOf, calendarExportJsx } from './calendar-export.js';
export { gradientLayerOf, patternLayerOf } from './export-fill.js';
import { dimensionOfGroup } from './validate-schema.js';
import { chartBodyLines, chartEntriesJsx, chartMarksJsx, chartModuleLines, chartRules } from '../charts/chart-export.js';
import { emptySlotFloor, slotHolderLayout } from './content-slots.js';
import { resolveProps } from './instance-props.js';
import { conditionHolds, popupBoxOf, popupPlacementOf, NODE_FIELDS, NODE_PROPERTIES, LOADING_OPACITY, dismissKeyOf, elementTagOf, textDecorationOf, textPropOfKey, alignValuesOf, enumAttrOf, canvasPartsOf, fieldVarOf, fieldWritersOf, rootSizingWritersOf, localAttrOf, maskUnlessOf, placeholderPartOf, stateAttributesOf, targetKindOf, toggleStatesOf } from './display.js';
import { pathCommands, svgPathD } from '../geometry/shapes.js';
import { boxesOf, controlOf, iconDefsOf, placementsOfDef, slotDefsOf, swapDefsOf } from './anatomy.js';
import { cssVarOf, splitColor, THEME_COLLECTION, tokenValueOf, indexItems, semanticRootCss } from './tokens.js';
import { glyphFillRuleAttr, glyphPathD } from './glyphs.js';
import { ICON_SET } from './icon-set.js';
import { EXPORT_SOURCES } from './export-sources.js';
import { glyphTests } from './validate-schema.js';
import { stateSwaps } from './state-bindings.js';
import { ratioSpecsOf } from './ratio.js';
import { PLACED_LINES, placedOf } from './placed-export.js';
import { itemPartOf, keyedImports, keyedLines, keyedModuleLines, keyedOf, keyedPropLines, keyedProps, keyedRenames, keyedTypeLines } from './keyed-export.js';
import { countedAttrs, countedHeld, countedImports, countedItemLines, countedModuleLines, countedOf, countedPropLines, countedProps, countedStateLines } from './counted-export.js';
import { pickerExportOf, pickerImports, pickerItemLines, pickerModuleLines, pickerPropLines, pickerProps, pickerStateLines } from './picker-export.js';
import { tableExportOf, tableImports, tableItemLines, tableModuleLines, tablePaginationType, tablePropLines, tableProps, tableRenamed, tableStateLines, tableTypeLines } from './table-export.js';
import { treeExportOf, treeImports, treeItemLines, treeModuleLines, treePropLines, treeProps, treeRenamed, treeStateLines, treeTypeLines } from './tree-export.js';
import { FORM_CONTEXT_FILE, formFieldCss, formExports, formImports, formJsx, formPropLines, formProps, formReport, formStateLines } from './form-export.js';
import { codeParamsOf, codePropLinesOf, codePropNamesOf, codePropRules, codePropsJsx } from './code-props-export.js';
import { suggestExportJsx, suggestExportOf, suggestRules } from './suggest-export.js';
import { uploadExportJsx, uploadExportOf } from './upload-export.js';
import { modalApiJsx, modalJsx, modalPropLines, modalProps, modalRules } from './modal-export.js';

/** The CSS justify-content of an alignment: start and end are the flex ends, centre is centre. */
const justifyOf = side => (side === 'center' ? 'center' : `flex-${side}`);

/** The JSX value of a primaryAlign writer's data attribute: a boolean prop picks end or start; an enum prop looks its option up in its value map. */
function alignExprOf(writer) {
    if (!writer.values) {
        const { true: on, false: off } = NODE_FIELDS.frame[writer.field].values;
        return `${writer.prop} ? "${on}" : "${off}"`;
    }
    const literal = map => Object.entries(map).map(([option, value]) => `"${option}": "${value}"`).join(', ');
    const entries = Object.entries(writer.values).map(([option, value]) => typeof value === 'object' ? `"${option}": {${literal(value.values)}}[String(${value.prop})]` : `"${option}": "${value}"`).join(', ');
    return `{${entries}}[String(${writer.prop})]`;
}

/** A camelCase name as kebab-case (the custom properties and data attributes a prop is written as). */
const kebabCase = name => name.replace(/[A-Z]/g, c => `-${c.toLowerCase()}`);
import { BREAKPOINTS, BREAKPOINT_FIELDS, GRID_COLUMNS, ROW_ALIGN, ROW_BREAKPOINT_FIELDS } from '../geometry/grid.js';
import { rootLayoutOf, labelLayoutOf, flexOf, flowSizing, fillShareCount, rootClassWidth } from './layout.js';
import { labelEntryOf } from './layers.js';
import { managedContainerLayer, managedTextLayer, orbitCentre } from './template-master.js';
import { modeOfStyleKey } from './variant-style.js';
import { boxLayerIdsOf } from './box-between.js';

// Motion (P0, docs/prioritas-p0-p3.md §3.2): the global Motion Duration and Motion Easing variables, written once per stylesheet
// that reads them as :root custom properties (motionRootCss). The click wave keeps its own antd timing: it is not a P0 variable.
const MOTION_VARIABLES = [
    ['Motion Duration', 'duration-fast'], ['Motion Duration', 'duration-base'], ['Motion Duration', 'duration-slow'],
    ['Motion Easing', 'easing-out'], ['Motion Easing', 'easing-in-out'], ['Motion Easing', 'easing-linear'],
];
/** The z-index layers of the Z-index collection (docs/prioritas-p0-p3.md §3.1), read as :root custom properties (zRootCss) by the rules that stack above the page. */
const Z_VARIABLES = ['z-dropdown', 'z-popover', 'z-drawer', 'z-modal', 'z-tooltip', 'z-message', 'z-notification'];
const FOCUS_TRANSITION = 'outline-color var(--motion-duration-base) var(--motion-easing-out), outline-offset var(--motion-duration-base) var(--motion-easing-out)';
// Wave spread lands at 20% of the 2s opacity leg (0.4s), motionEaseOutCirc; the colour comes from the wave-color token.
const WAVE_KEYFRAMES = 'midas-wave';
const WAVE_ANIMATION = 'midas-wave 2s cubic-bezier(0.08, 0.82, 0.17, 1)';
export const WAVE_SPREAD = '6px';
const WAVE_START_OPACITY = 0.2;
/** The custom property the wave ring reads its colour from: set on each template's ring, read by the one shared keyframes. */
const WAVE_COLOR_VAR = '--midas-wave-color';
// A part declared `spin` turns about its centre; the arc it draws is what shows the turn.
export const SPIN_KEYFRAMES = 'midas-spin';
export const SPIN_ANIMATION = `${SPIN_KEYFRAMES} 1s linear infinite`;
/** A spin with its own duration and easing: `spin: { seconds, easing? }` on an anatomy frame or a part (antd's holder turns in 1.2 seconds, linear; SpinThatShit's dot ring eases in and out); `spin: true` is the default turn. */
export const spinAnimation = spin => (typeof spin === 'object' ? `${SPIN_KEYFRAMES} ${spin.seconds}s ${spin.easing ?? 'linear'} infinite` : SPIN_ANIMATION);
/** A dot of a spinner pulses its opacity (antd's dot-pulse, scale fixed at 0.75): the keyframes are in the stylesheet of a template with such a part; each dot starts `delayMs` after the first. */
export const PULSE_KEYFRAMES = 'midas-pulse';
/** A ring of a spinner scales up and fades out (antd-free: the SpinThatShit ring), `delayMs` after the first. Keyframes in the stylesheet of a template with such a part. */
export const SCALE_KEYFRAMES = 'midas-scale';
export const scaleAnimation = delayMs => `${SCALE_KEYFRAMES} 1s ease-out ${delayMs}ms infinite`;
export const pulseAnimation = delayMs => `${PULSE_KEYFRAMES} 1s linear ${delayMs}ms infinite alternate`;
/** A part that loops its own properties (SpinThatShit loaders 08 and 12): `loop: { seconds, easing?, delayMs?, alternate?, frames: [{ at, props }] }`, `at` a percentage, `props` CSS declarations. Keyframes are in the stylesheet, named by template and part. */
export const loopKeyframes = (templateId, partId) => `midas-loop-${templateId}-${partId}`;
export const loopAnimation = (templateId, partId, loop) => `${loopKeyframes(templateId, partId)} ${loop.seconds}s ${loop.easing ?? 'linear'} ${loop.delayMs ?? 0}ms infinite${loop.alternate ? ' alternate' : ''}`;

/** The DOM handler each schema event is written to. */
const DOM_EVENT = { onClick: 'onClick', onHover: 'onMouseEnter', onFocus: 'onFocus', onBlur: 'onBlur' };

/** The elements that have a `disabled` attribute. */
const DISABLEABLE = new Set(['button', 'input', 'select', 'textarea', 'fieldset', 'optgroup', 'option']);

/**
 * The CSS pseudo-class a state is written as. A root with no `disabled` attribute says it disabled with aria-disabled, so its disabled state selects on that.
 * @param {any} template
 * @param {string} state
 */
const pseudoOf = (template, state) => (state === template.element.disabledState && !DISABLEABLE.has(template.element.tag) ? '[aria-disabled="true"]' : template.statePseudo[state]);

/** The disabled pseudo-class of a template, or '' when it declares no disabled state (a non-interactive one). */
const disabledPseudoOf = template => (template.element.disabledState === undefined ? '' : pseudoOf(template, template.element.disabledState));

/** The pseudo-classes of the inert states (read only): a state that blocks the interaction without the disabled attribute. */
const inertPseudosOf = template => Object.entries(template.persistentStates).filter(([, def]) => def.inert === true).map(([state]) => template.statePseudo[state]);

/** `:not(<disabled>)` for the interaction rules, inert states included, or '' when the template has no disabled state. */
const notDisabledOf = template => (disabledPseudoOf(template) ? [`:not(${disabledPseudoOf(template)})`, ...inertPseudosOf(template).map(p => `:not(${p})`)].join('') : '');

/** The disabled attribute's value: the disabled prop alone. An inert state (read only) is not the disabled attribute; it is its own selector. */
const disabledAttrOf = template => {
    const off = template.element.disabledState;
    return off === undefined || !template.persistentStates[off] ? '' : template.persistentStates[off].prop;
};

/** The props that turn the disabled state on (its own prop and each alias of it), joined for a condition; '' when the template has no disabled state. */
const disabledPropsOf = template => {
    const off = template.element.disabledState;
    if (off === undefined || !template.persistentStates[off]) return '';
    const own = template.persistentStates[off].prop;
    return Object.values(template.persistentStates).filter(def => def.prop === own || def.as === off).map(def => def.prop).join(' || ');
};

/** The DOM handler type each schema event is typed with in a .tsx (the element type fills the generic). */
const EVENT_TYPE = { onClick: 'MouseEventHandler', onHover: 'MouseEventHandler', onFocus: 'FocusEventHandler', onBlur: 'FocusEventHandler' };

/** The React attribute type and the element type of a template's root tag: a few tags by name, any other as the DOM's own element type for that tag. */
const ELEMENT_TYPES = { button: ['ButtonHTMLAttributes', 'HTMLButtonElement'], input: ['InputHTMLAttributes', 'HTMLInputElement'], div: ['HTMLAttributes', 'HTMLDivElement'], span: ['HTMLAttributes', 'HTMLSpanElement'] };

/**
 * The content slots of a template as the props they become in the generated component: one slot is `children`, several keep their schema id.
 * @param {import('../templates/schema.js').TemplateSchema} template
 * @returns {{ prop: string, slot: any }[]}
 */
/** The boolean prop whose separator the export takes as any node, between the content it is given (antd Space's separator). */
/** A box that puts a text between its items (an Input OTP's cells): the export takes a node there, or a function of the place. */
const textBetweenOf = template => (template.slots ?? []).find(s => s.between !== undefined && s.between.kind === undefined)?.between.text;
const nodeSeparatorOf = template => (template.slots ?? []).find(s => s.separator?.orient !== undefined)?.separator.prop;
const slotPropsOf = template => (template.slots ?? []).filter(slot => !slot.compose && slot.chipsOf === undefined).map((slot, _, all) => ({ prop: slot.prop ?? (all.length === 1 ? 'children' : slot.id), slot }));
/** The slots the template fills with another component of its own (a Popconfirm's Buttons), which the export imports and draws. */
const composedSlotsOf = template => (template.slots ?? []).filter(slot => slot.compose);
const setterOf = state => `set${state[0].toUpperCase()}${state.slice(1)}`;
/** A box whose items get separators between them (a Breadcrumb's) is a list: its container is an `ol` and each item an `li`. */
const betweenBoxOf = template => slotPropsOf(template).some(p => p.slot.between?.kind !== undefined);

/**
 * The JSX of one content slot: its element (class <template>-<slot>) around the prop's content. A slot the props show while they hold is drawn exactly while its
 * condition holds; the rest draw while filled, or always with showEmpty.
 * @param {any} template
 * @param {string} prop
 * @param {any} slot
 * @returns {string}
 */
function contentSlotJsx(template, prop, slot) {
    const provides = providesStatus(template);
    const also = provides?.map && slot.propagate?.[provides.from]?.also;
    const feedback = also ? `<FormFeedbackContext.Provider value={${also.when} ? (${JSON.stringify(also.map)} as const)[${provides.from}] : undefined}>{${prop}}</FormFeedbackContext.Provider>` : `{${prop}}`;
    const provided = provides?.slot === slot ? `<FormStatusContext.Provider value={${Object.entries(provides.map).filter(([, to]) => to !== 'default').map(([from]) => `${provides.from} === "${from}"`).join(' || ')} ? ${provides.from} : undefined}>${feedback}</FormStatusContext.Provider>` : `{${prop}}`;
    const validates = validatesOf(template) && provides?.slot === slot;
    const content = validates ? `<FormValueContext.Provider value={report}>${provided}</FormValueContext.Provider>` : provided;
    // The OK and Reset of a column filter tell the host and close the panel.
    const filterAction = template.filter && { [template.filter.apply]: 'onFilterConfirm', [template.filter.reset]: 'onFilterReset' }[slot.id];
    const close = filterAction ? `${setterOf(template.popups.find(p => p.slot === template.filter.panel).state)}(false)` : '';
    const events = validates ? ' ref={controlRef} onChange={typedValue} onBlur={leave}' : filterAction ? ` onClick={() => { ${filterAction}?.(); ${close}; }}` : '';
    const element = `<div className="${template.id}-${slot.id}"${events}>${content}</div>`;
    const guard = `filled(${prop})`;
    if (slot.shownWhen !== undefined) return `{(${shownJsx(slot.shownWhen)}) && ${element}}`;
    return slot.showEmpty === true ? element : `{${guard} && ${element}}`;
}

/**
 * The image props of a template, each of which gets a `<prop>Fit` prop in the export: an instance says how its own picture sits (fill, fit or tile); one that says nothing keeps what
 * the main component's fill holds. The export is code, so an instance's own fit is a prop, as its source is.
 * @param {any} template
 * @returns {string[]}
 */
function imageTileBases(template, master, childrenOf) {
    return fieldWritersOf(template).filter(w => w.field === 'imageFill').map(w => {
        const layer = w.key === 'root' ? master : childrenOf(master.id).find(c => c.behavior?.group === w.key || c.behavior?.slot === w.key);
        const f = layer?.fills?.find(x => x.type === 'image');
        return { prop: w.prop, iw: f?.iw, ih: f?.ih, scale: f?.scale || 1 };
    });
}

/** The video element of a video prop: Figma's Autoplay, Loop and Sound (autoplay and loop default on, sound off); muted and playsInline are the HTML translation that lets autoplay work. */
function videoJsx(prop) {
    return `<video src={${prop}Video} autoPlay={${prop}Autoplay ?? true} loop={${prop}Loop ?? true} muted={!${prop}Sound} playsInline />`;
}

function imageFitPropsOf(template) {
    return [...new Set(fieldWritersOf(template).filter(w => w.field === 'imageFill').map(w => w.prop))];
}

/**
 * The surface layers that take a whole-fill override: the root and every anatomy frame. Each gets a `<key>Fill` prop holding a complete CSS background
 * (a gradient, a pattern tile shorthand, an image url or a solid); an instance that says nothing keeps the main component's fill.
 * @param {any} template
 * @returns {string[]}
 */
/** A per-instance gradient override: stops, positions, alpha and the handle transform, as the canvas holds them. */
const GRADIENT_STRUCT = `{ type?: 'linear' | 'radial' | 'angular' | 'diamond'; angle?: number; stops?: { pos: number; color: string; alpha?: number }[]; handles?: { a?: { x: number; y: number }; b?: { x: number; y: number }; c?: { x: number; y: number } } }`;
/** A per-instance pattern override: the runtime tile source with its tile type, scale, spacing, alignment and natural size. */
const PATTERN_STRUCT = `{ source?: string; tileType?: 'RECTANGULAR' | 'HORIZONTAL_HEXAGONAL' | 'VERTICAL_HEXAGONAL'; scale?: number; spacingX?: number; spacingY?: number; align?: string; iw?: number; ih?: number }`;

/**
 * The standalone serializers the component carries, their params annotated (strict), with the struct types and the alignment lookup through a string record.
 * @returns {string[]}
 */
function fillHelpers() {
    const gradient = EXPORT_SOURCES.gradientLayerOf
        .replace('function gradientLayerOf(g) {', 'function gradientLayerOf(g: GradientFill | undefined): string | undefined {')
        .replace('(c, a) =>', '(c: string, a: number | undefined) =>');
    const pattern = EXPORT_SOURCES.patternLayerOf
        .replace('function patternLayerOf(p) {', 'function patternLayerOf(p: PatternFill | undefined): string | undefined {')
        .replace('(x, y) =>', '(x: number, y: number) =>')
        .replace("= { 'top-left'", "= ({ 'top-left'")
        .replace("}[p.align || ''] || '0 0';", "} as Record<string, string>)[p.align || ''] || '0 0';");
    return [`type GradientFill = ${GRADIENT_STRUCT};`, '', gradient, '', `type PatternFill = ${PATTERN_STRUCT};`, '', pattern, ''];
}
function fillSurfaceKeys(template) {
    return ['root', ...template.anatomy.filter(s => s.kind === 'frame').map(s => s.id)];
}

/** The mode each variable prop takes when the host says none: the master's own, else the template's default, else the first (the stylesheet keys its values on a mode). */
function defaultModesOf(template, binding, variables, master) {
    return Object.fromEntries(variableProps(template).flatMap(([prop, def]) => {
        const id = binding.variables?.[prop];
        const collection = (variables.collections ?? []).find(c => c.id === id);
        const mode = collection?.modes.find(m => m.id === master.varModes?.[id]) ?? (def.defaultMode === undefined ? undefined : modeNamed(collection, def.defaultMode)) ?? collection?.modes[0];
        return mode ? [[prop, mode.id]] : [];
    }));
}

/**
 * A slot laid out by rows (`rowSpans`, a Descriptions): the export takes its items as data and draws each with the item component, which `bindingOf` gives.
 */
function rowItemsOf(template, binding, variables, bindingOf, problems) {
    const collectionOf = id => variables.collections.find(c => c.id === id);
    return (template.slots ?? []).filter(slot => slot.rowSpans).flatMap(slot => {
        const child = TEMPLATES.get(slot.accepts[0]);
        const own = bindingOf?.(child.id);
        if (!own) { problems.push({ slot: slot.id, reason: 'no-composed-binding', template: child.id }); return []; }
        const sizes = Object.fromEntries((collectionOf(binding.variables?.size)?.modes ?? []).map(m => [m.id, modeNamed(collectionOf(own.variables?.size), m.name)?.id]));
        return [{ slot, name: componentNameOf(child), sizes }];
    });
}

/** The items of a rows slot: their Col spans from the rows rule, each drawn as the item component with the host's layout, colon, border and Size. */
function rowItemsLines(template, { slot, name }) {
    const columns = Object.keys(template.props).filter(p => p.startsWith(slot.rowSpans.column));
    return [
        `  const rowItems = items?.length ? (() => {`,
        `    const spans = items.map(item => (typeof item.span === 'object'`,
        `      ? { span: '1', ...Object.fromEntries(Object.entries(item.span).map(([at, span]) => ['span' + at[0].toUpperCase() + at.slice(1), String(span)])) }`,
        `      : { span: String(item.span ?? 1) }));`,
        `    const shares = descriptionsRuntime().descriptionColSpans(spans, { ${columns.map(p => `${p === slot.rowSpans.column ? p : p}`).join(', ')} });`,
        `    return items.map((item, i) => {`,
        `      const vars = Object.fromEntries(Object.entries(shares[i]).filter(([, share]) => share !== undefined).map(([field, share]) => [field === 'colSpan' ? '--col-span' : '--col-span-' + field.slice(7).toLowerCase(), share]));`,
        `      return <${name} key={item.key ?? i} label={item.label as string} content={item.children as string} ${Object.keys(slot.propagate).map(p => `${slot.propagate[p]}={${p}}`).join(' ')} size={ITEM_SIZES[size ?? ""]} style={vars as CSSProperties} />;`,
        `    });`,
        `  })() : undefined;`,
    ];
}

/**
 * A slot whose selection the trigger mirrors (a Select's options): the export takes them as data, holds the chosen value (controlled or not) and draws each with the item component.
 */
function choiceOf(template, binding, variables, bindingOf) {
    // A slot whose selection the export holds: a mirrored one (a Select) or a checked list (a Checkbox Group).
    const slot = (template.slots ?? []).find(s => (s.mirror !== undefined && s.cascade !== true) || s.checks !== undefined);
    if (!slot) return null;
    const child = TEMPLATES.get(slot.accepts[0]);
    // Without the item's binding (no option master to read) the export takes the options as children only.
    const own = bindingOf?.(child.id);
    if (!own) return null;
    const collectionOf = id => variables.collections.find(c => c.id === id);
    const sizes = Object.fromEntries((collectionOf(binding.variables?.size)?.modes ?? []).map(m => [m.id, modeNamed(collectionOf(own.variables?.size), m.name)?.id]));
    // A slot whose many is a mode (`multiple.when`) takes one value or a list, decided when the component runs.
    // A tree of options (`tree`: a TreeSelect's nodes) gives each node the mode of its depth in the item's Level collection, in order.
    const levels = slot.tree ? (collectionOf(own.variables?.[slot.tree.level])?.modes ?? []).map(m => m.id) : null;
    // What the owner passes on to its items (a Radio Group's optionType to its radios' button): the entries that read a literal prop of the owner and write a prop the item has.
    const passed = Object.entries(slot.propagate ?? {}).flatMap(([key, spec]) => {
        const from = typeof spec === 'string' ? key : spec.from ?? key, to = typeof spec === 'string' ? spec : spec.prop;
        if (template.props[from]?.source !== 'literal' || !child.props[to] || to === 'disabled' || (typeof spec !== 'string' && (spec.map !== undefined || spec.value !== undefined))) return [];
        return [` ${to}={${typeof spec === 'string' ? from : `${from} === ${JSON.stringify(spec.is)}`}}`];
    }).join('');
    // The owner's Disabled reaches its items too.
    const heldOff = slot.propagate?.disabled === 'disabled' && template.props.disabled ? 'disabled' : null;
    return { slot, name: componentNameOf(child), chips: chipsOf(template, slot, binding, variables, bindingOf), sizes, levels, many: slot.multiple?.when, multiple: slot.multiple !== undefined || (slot.checks !== undefined && slot.single !== true), passed, heldOff };
}

/**
 * A cascading list the export draws from data (antd's Cascader options): the option component and its sizes, the checkbox a multiple list puts in each option, the chips, and the
 * popup it opens in. Null without the option's binding: then the host gives the options as children and owns the value (shownValueOf).
 */
function cascadeOf(template, binding, variables, bindingOf) {
    const slot = (template.slots ?? []).find(s => s.cascade === true);
    const child = slot && TEMPLATES.get(slot.accepts[0]);
    const own = child && bindingOf?.(child.id);
    if (!own) return null;
    const collectionOf = id => variables.collections.find(c => c.id === id);
    const sizesOf = b => Object.fromEntries((collectionOf(binding.variables?.size)?.modes ?? []).map(m => [m.id, modeNamed(collectionOf(b.variables?.size), m.name)?.id]));
    const checkedBy = (template.slots ?? []).find(s => s.chipsOf === slot.id)?.checkedBy;
    const checkTemplate = checkedBy && TEMPLATES.get((child.slots ?? []).find(s => s.id === checkedBy)?.accepts[0]);
    const checkBinding = checkTemplate && bindingOf(checkTemplate.id);
    return {
        slot, name: componentNameOf(child), sizes: sizesOf(own),
        check: checkBinding ? { name: componentNameOf(checkTemplate), sizes: sizesOf(checkBinding), prop: Object.entries(slot.propagate ?? {}).find(([, to]) => child.props[to]?.type === 'boolean')?.[1] } : null,
        chips: chipsOf(template, slot, binding, variables, bindingOf), popup: (template.popups ?? []).find(p => p.slot === slot.id),
    };
}

/**
 * A control whose chosen value the export only draws (a picker's text, a Cascader's path): the slot that shows it, and the value's type. The host owns the value.
 * A Cascader the export draws from data (`cascade`) holds its value itself.
 */
function shownValueOf(template, drawn = null) {
    if (drawn) return null;
    if (template.dateField) return { text: template.dateField.text, type: 'string', show: fallback => `value || ${fallback}` };
    const cascade = (template.slots ?? []).find(s => s.cascade === true);
    if (!cascade) return null;
    return { text: cascade.mirror, type: 'string[]', show: fallback => `value?.length ? value.join(${JSON.stringify(cascade.multiple.separator)}) : ${fallback}` };
}

/** What a control that holds its value tells its FormItem: the value it holds or draws, each time it changes. */
function reportLinesOf(template, choice, code) {
    if (template.reportsValue !== true) return [];
    const range = template.slider;
    const [value, deps] = choice ? ['current', 'current'] : code ? ["chars.join('')", 'chars'] : template.toggle ? [template.toggle.prop, template.toggle.prop]
        : range ? [`${range.range} ? [${range.start}, ${range.value}] : ${range.value}`, `${range.range}, ${range.start}, ${range.value}`] : ['value', 'value'];
    return ['  const report = useContext(FormValueContext);', `  useEffect(() => { report?.(${value}); }, [${deps}]);`];
}

/** The toggle that holds its `checked` in the export (antd's Checkbox, Radio, Switch, CheckableTag); an item a parent selects (`selected`, `active`) holds none. */
const heldToggleOf = template => (template.toggle?.prop === 'checked' ? template.toggle : null);

/**
 * A slider's value, held until the host gives it (antd's value, defaultValue, onChange, onChangeComplete): a number, or the two ends of a range. A press or a drag on the rail
 * sets it from the pointer, and the keys step it, by the same arithmetic as Play (slider-play.js).
 */
function sliderStateLines(template, params) {
    const sl = template.slider, at = name => params.findIndex(x => x === name || x.startsWith(`${name} = `));
    const initialOf = name => params[at(name)].slice(params[at(name)].indexOf(' = ') + 3);
    const first = initialOf(sl.start), last = initialOf(sl.value);
    params[at(sl.start)] = `${sl.start}: startProp = ${first}`;
    params[at(sl.value)] = `${sl.value}: valueProp`;
    params.push('defaultValue', 'onChange', 'onChangeComplete');
    const marks = sl.marks ? `, marks: parseMarks(${sl.marks.prop}).map(m => m.value)` : '';
    const cls = id => `'.${template.id}-${id}'`;
    const side = (up, across) => (sl.vertical ? `${sl.vertical} ? ${up} : ${across}` : across);
    const along = `${sl.reverse} ? r.right - x : x - r.left`;
    return [
        `  const [held, setHeld] = useState<number | number[]>(defaultValue ?? (${sl.range} ? [startProp, ${last}] : ${last}));`,
        `  const current = valueProp ?? held;`,
        `  const ${sl.value} = Array.isArray(current) ? current[current.length - 1] : current;`,
        `  const ${sl.start} = Array.isArray(current) ? current[0] : startProp;`,
        '  const drag = useRef<{ second: boolean; last: number | number[] } | null>(null);',
        '  const [dragging, setDragging] = useState(false);',
        `  const now = (): number | number[] => drag.current?.last ?? (${sl.range} ? [${sl.start}, ${sl.value}] : ${sl.value});`,
        `  const scale = () => ({ min: ${sl.min}, max: ${sl.max}, step: ${sl.step}${marks} });`,
        '  const put = (second: boolean, to: number) => {',
        '    const was = now();',
        '    const next = !Array.isArray(was) ? to : second ? [was[0], Math.max(to, was[0])] : [Math.min(to, was[1]), was[1]];',
        '    if (String(next) === String(was)) return was;',
        '    if (drag.current) drag.current.last = next;',
        '    setHeld(next);',
        '    onChange?.(next);',
        '    return next;',
        '  };',
        '  const pointAt = (root: HTMLElement, x: number, y: number, second?: boolean) => {',
        `    const rail = root.querySelector(${side(cls(sl.railV), cls(sl.rail))}) ?? root;`,
        `    const thumb = root.querySelector(${side(cls(sl.partsV?.[3]), cls(sl.parts[3]))})?.getBoundingClientRect();`,
        '    const r = rail.getBoundingClientRect();',
        `    const from = ${side(`(${sl.reverse} ? y - r.top : r.bottom - y)`, `(${along})`)};`,
        `    const spec = { x: from, left: 0, width: ${side('r.height', 'r.width')}, thumb: thumb ? ${side('thumb.height', 'thumb.width')} : 0, range: ${sl.range}, ...scale() };`,
        '    const low = sliderValueAt({ ...spec, second: false }), high = sliderValueAt({ ...spec, second: true });',
        `    const two = second ?? (${sl.range} && Math.abs(high - ${sl.value}) <= Math.abs(low - ${sl.start}));`,
        `    return { second: two, to: ${sl.range} && two ? high : low };`,
        '  };',
        '  const release = () => { if (!drag.current) return; const { last } = drag.current; drag.current = null; setDragging(false); onChangeComplete?.(last); };',
    ];
}

/** The root's presses and keys of a slider in the export (sliderStateLines). */
function sliderAttrs(template) {
    const sl = template.slider;
    if (!sl) return [];
    const off = template.props.disabled ? 'disabled' : 'false';
    return [
        `tabIndex={${off} ? undefined : 0}`,
        'data-slider-dragging={dragging || undefined}',
        `onPointerDown={(e) => { if (${off}) return; e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); e.currentTarget.focus(); const p = pointAt(e.currentTarget, e.clientX, e.clientY); drag.current = { second: p.second, last: now() }; setDragging(true); put(p.second, p.to); }}`,
        'onPointerMove={(e) => { if (!drag.current) return; const p = pointAt(e.currentTarget, e.clientX, e.clientY, drag.current.second); put(p.second, p.to); }}',
        'onPointerUp={release}',
        'onPointerCancel={release}',
        `onKeyDown={(e) => { if (${off}) return; const first = ${sl.range} && e.shiftKey; const to = sliderKeyNext(e.key, first ? ${sl.start} : ${sl.value}, scale()); if (to === undefined) return; e.preventDefault(); const next = put(!first, to); onChangeComplete?.(next); }}`,
    ];
}

const NUMBER_PROPS = ['formatter', 'parser', 'decimalSeparator', 'changeOnWheel', 'changeOnBlur'];

/**
 * A typed field's value, held by the component until the host gives it (antd's value and defaultValue): the lines that hold it, taken before anything reads the value.
 * A number field commits and steps within its limits, and reports the number.
 */
function heldValueLines(template, params) {
    if (template.slider) return sliderStateLines(template, params);
    const toggle = heldToggleOf(template);
    if (toggle) {
        const at = params.findIndex(x => x === toggle.prop || x.startsWith(`${toggle.prop} = `));
        const initial = params[at].includes(' = ') ? params[at].slice(params[at].indexOf(' = ') + 3) : 'false';
        const name = `${toggle.prop[0].toUpperCase()}${toggle.prop.slice(1)}`;
        params[at] = `${toggle.prop}: ${toggle.prop}Prop`;
        params.push(`default${name}`, 'onChange');
        const report = toggle.change === 'value' ? 'onChange?.(next, e);' : 'onChange?.({ target: { checked: next }, nativeEvent: e.nativeEvent, stopPropagation: () => e.stopPropagation(), preventDefault: () => e.preventDefault() });';
        return [
            `  const [inner${name}, setInner${name}] = useState<boolean>(default${name} ?? ${initial});`,
            `  const ${toggle.prop} = ${toggle.prop}Prop ?? inner${name};`,
            `  const flip = (e: MouseEvent<${ELEMENT_TYPES[template.element.tag]?.[1] ?? `HTMLElementTagNameMap['${template.element.tag}']`}>) => {`,
            ...(template.props.disabled ? ['    if (disabled) return;'] : []),
            // A Radio is only chosen by a click, never put back.
            ...(toggle.once ? [`    if (${toggle.prop}) return;`] : []),
            `    const next = !${toggle.prop};`,
            `    setInner${name}(next);`,
            `    ${report}`,
            '  };',
        ];
    }
    const control = controlOf(template);
    if (!control) return [];
    const at = params.findIndex(x => x === control.value || x.startsWith(`${control.value} = `));
    const initial = params[at].includes(' = ') ? params[at].slice(params[at].indexOf(' = ') + 3) : '""';
    params[at] = `${control.value}: valueProp`;
    params.push('defaultValue', 'onChange', ...(control.number ? NUMBER_PROPS : []));
    const lines = [`  const [innerValue, setInnerValue] = useState<string>(defaultValue ?? ${initial});`, `  const ${control.value} = valueProp ?? innerValue;`];
    if (!control.number) return lines;
    const { min, max, step, precision } = control.number;
    return [...lines,
        '  const [draft, setDraft] = useState<string | null>(null);',
        `  const limits = { min: ${min} ?? null, max: ${max} ?? null, precision: ${precision} ?? null };`,
        `  const hold = (next: string) => { if (next === ${control.value}) return; setInnerValue(next); onChange?.(next === "" ? null : Number(next)); };`,
        `  const stepBy = (by: number) => { setDraft(null); hold(commitNumber(String((Number(${control.value}) || 0) + by * Number(${step})), ${control.value}, limits)); };`,
        // antd's formatter and decimalSeparator change what is shown, parser and the separator what is read back.
        `  const shown = String(${control.value} ?? "") === "" ? "" : formatter ? formatter(String(${control.value})) : decimalSeparator ? String(${control.value}).replace(".", decimalSeparator) : ${control.value};`,
        '  const commit = () => { if (draft === null) return; const next = commitNumber(parser ? parser(draft) : decimalSeparator ? draft.replace(decimalSeparator, ".") : draft, ' + control.value + ', limits); setDraft(null); hold(next); onCommit?.(next); };',
        '  const stepRef = useRef(stepBy);',
        '  stepRef.current = stepBy;',
        '  const wheelOn = (field: HTMLInputElement) => { const wheel = (e: WheelEvent) => { e.preventDefault(); stepRef.current(e.deltaY < 0 ? 1 : -1); }; field.addEventListener("wheel", wheel, { passive: false }); field.addEventListener("blur", () => field.removeEventListener("wheel", wheel), { once: true }); };',
    ];
}

/** The popup of a choice's own options box, when its trigger can be searched. */
function searchedPopupOf(template, choice) {
    return (template.popups ?? []).find(p => p.search !== undefined && p.slot === choice.slot.id);
}

/** Whether an option stays under what is typed: its label holds it, or the host's `filterOption` says (false keeps every option). */
function holdsLine(name) {
    return `  const holds = (o: ${name}Item) => typeof filterOption === 'function' ? filterOption(typed, o) : filterOption === false || String(o.label).toLowerCase().includes(typed.toLowerCase());`;
}

/** The search field's change in a tags list with separators: each piece before one is chosen at once, the last stays typed. */
function separatorChange({ tags, separators, maxCount }, { many, slot }) {
    const grouped = slot.group !== undefined;
    const list = grouped ? 'flat' : 'options', heading = grouped ? '!o.heading && ' : '';
    const cap = maxCount === undefined ? '' : ` if (${maxCount} > 0) next.splice(${maxCount});`;
    return `(e) => { const text = e.target.value; if (!(${many} && ${tags} && [...${separators}].some(c => text.includes(c)))) { setQuery(text); return; } const parts = [...text].reduce((a, c) => (${separators}.includes(c) ? [...a, ''] : [...a.slice(0, -1), a[a.length - 1] + c]), ['']); setQuery(parts.pop() ?? ''); const next = [...((current ?? []) as string[])]; for (const part of parts.map(p => p.trim()).filter(Boolean)) { const found = ${list}?.find(o => ${heading}String(o.label).toLowerCase() === part.toLowerCase())?.value ?? part; if (!next.includes(found)) next.push(found); }${cap} choose(next); }`;
}

/** The chips the export draws for a slot's chosen options (a Select in mode multiple): the chip component, its colour and its sizes. */
function chipsOf(template, slot, binding, variables, bindingOf) {
    const chips = (template.slots ?? []).find(s => s.chipsOf === slot.id);
    const child = chips && TEMPLATES.get(chips.accepts[0]);
    const own = child && bindingOf?.(child.id);
    if (!own) return undefined;
    const collectionOf = id => variables.collections.find(c => c.id === id);
    const modes = Object.fromEntries(Object.entries(chips.seed[0].modes ?? {}).map(([prop, mode]) => [prop, modeNamed(collectionOf(own.variables?.[prop]), mode)?.id]));
    const sizes = Object.fromEntries((collectionOf(binding.variables?.size)?.modes ?? []).map(m => [m.id, modeNamed(collectionOf(own.variables?.size), m.name)?.id]));
    return { box: chips.box, name: componentNameOf(child), modes, sizes, count: chips.maxTagCount, length: chips.maxTagTextLength };
}

/** A box of cells that each show one character of the root's value (an Input OTP), with the cell's mode ids by the root's; null without the cell's master. */
function codeOf(template, binding, variables, bindingOf) {
    const slot = (template.slots ?? []).find(s => s.charBy !== undefined);
    const child = slot && TEMPLATES.get(slot.accepts[0]);
    const own = child && bindingOf?.(child.id);
    if (!own) return null;
    const collectionOf = id => variables.collections.find(c => c.id === id);
    const modes = Object.fromEntries(Object.keys(slot.seed[0].follow).map(prop => [prop, Object.fromEntries((collectionOf(binding.variables?.[slot.seed[0].follow[prop]])?.modes ?? []).map(m => [m.id, modeNamed(collectionOf(own.variables?.[prop]), m.name)?.id]))]));
    return { slot, name: componentNameOf(child), modes };
}

/** The characters the export holds, the keys and the paste that change them, and the cells drawn from them (otp.js does the same in Play). */
function codeLines(template, { slot, name, modes }) {
    const { value, mask } = slot.charBy;
    const length = slot.count;
    const follow = Object.entries(slot.seed[0].follow).map(([prop, from]) => ` ${prop}={CELL_MODES.${prop}[${from} ?? ""]}`).join('');
    const off = slot.propagate?.disabled === undefined ? 'false' : Object.keys(slot.propagate)[0];
    return [
        `  const [chars, setChars] = useState(() => Array.from(${value}));`,
        `  useEffect(() => { setChars(Array.from(${value})); }, [${value}]);`,
        `  const [active, setActive] = useState(-1);`,
        `  const places = () => Array.from({ length: ${length} }, (_, n) => chars[n] ?? '');`,
        `  const focusCell = (from: HTMLElement, at: number) => from.closest('[role="group"]')?.querySelectorAll<HTMLInputElement>('[data-otp-field]')[Math.max(0, Math.min(${length} - 1, at))]?.focus();`,
        `  const write = (next: string[]) => { const text = formatter ? formatter(next.join('')) : next.join(''); setChars(formatter ? Array.from(text) : next); onChange?.(text); };`,
        `  const fill = (from: HTMLElement, i: number, typed: string[]) => { const next = places(); typed.slice(0, ${length} - i).forEach((c, n) => { next[i + n] = c; }); write(next); focusCell(from, i + typed.length); };`,
        '  const cellKey = (i: number) => (e: ReactKeyboardEvent<HTMLInputElement>) => {',
        `    if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); focusCell(e.currentTarget, i + (e.key === "ArrowLeft" ? -1 : 1)); return; }`,
        `    if (${off} || e.key !== "Backspace") return;`,
        `    e.preventDefault(); const next = places(); const at = next[i] ? i : Math.max(0, i - 1); next[at] = ''; write(next); focusCell(e.currentTarget, at);`,
        '  };',
        '  const cellType = (i: number) => (e: ReactChangeEvent<HTMLInputElement>) => {',
        `    let typed = Array.from(e.target.value.replace(/\\s/g, ''));`,
        '    // A character typed beside the one already there replaces it; more than that is a filled-in code.',
        '    if (typed.length === 2 && typed[0] === chars[i]) typed = [typed[1]];',
        `    if (!${off} && typed.length) fill(e.target, i, typed);`,
        '  };',
        '  const cellPaste = (i: number) => (e: ReactClipboardEvent<HTMLInputElement>) => {',
        '    e.preventDefault();',
        `    const pasted = Array.from(e.clipboardData.getData('text').replace(/\\s/g, ''));`,
        `    if (!${off} && pasted.length) fill(e.currentTarget, i, pasted);`,
        '  };',
        `  const cells = places().map((_, i) => (`,
        `    <span key={i} className="${template.id}-cell">`,
        `      <${name} aria-hidden char={chars[i] ? (${mask} ? "\\u2022" : chars[i]) : ""}${follow} disabled={${off}} data-active={active === i || undefined} />`,
        `      <input className="${template.id}-field" data-otp-field="" type={${mask} ? "password" : "text"} inputMode="text" autoComplete={i === 0 ? "one-time-code" : "off"} aria-label={\`Character \${i + 1}\`} value={chars[i] ?? ""} disabled={${off}} onFocus={(e) => { setActive(i); e.target.select(); }} onBlur={() => setActive(-1)} onChange={cellType(i)} onKeyDown={cellKey(i)} onPaste={cellPaste(i)} />`,
        `    </span>`,
        `  ));`,
    ];
}

/** The field lies over its cell: the cell draws the box and the character, the field takes the keys and shows the caret. */
const codeCss = template => `\n.${template.id}-cell {\n  position: relative;\n  display: inline-flex;\n}\n\n.${template.id}-field {\n  position: absolute;\n  inset: 0;\n  width: 100%;\n  padding: 0;\n  border: 0;\n  outline: none;\n  background: transparent;\n  color: transparent;\n  caret-color: var(${cssVarOf(template.id, 'fg')});\n  text-align: center;\n  font: inherit;\n}\n`;

/** The statuses a FormItem hands down to the control in it: every slot that sets its item's Status says which. */
const providesStatus = template => (template.slots ?? []).flatMap(slot => Object.entries(slot.propagate ?? {}).filter(([, spec]) => spec.prop === 'status' && spec.map).map(([from, spec]) => ({ slot, from, map: spec.map })))[0] ?? null;

/** The mode ids a form control takes for its FormItem's statuses, or null for a component that is no form control. */
function formStatusOf(template, binding, variables) {
    if (template.formControl !== true) return null;
    const collection = variables.collections.find(c => c.id === binding.variables?.status);
    return Object.fromEntries(['error', 'warning'].map(name => [name, modeNamed(collection, name)?.id]).filter(([, id]) => id !== undefined));
}

/** The props the export takes in antd's own shape (a list of rules, a list of triggers), not as instance data. */
const RULE_PROPS = ['rules', 'validateTrigger'];

/** Whether the export runs rules for this template: it asks to, and has the status and the message to show them in. */
const validatesOf = template => template.validation === true && template.props.validateStatus !== undefined && template.props.help !== undefined;

/** Whether a FormItem hands its controls a feedback icon. */
const providesFeedback = template => (template.slots ?? []).some(slot => Object.values(slot.propagate ?? {}).some(spec => spec.also !== undefined));

/** The file the FormItem and its controls share. */
const FORM_STATUS_FILE = "import { createContext } from 'react';\n\n/** The validate status of the FormItem a control sits in. */\nexport const FormStatusContext = createContext<'error' | 'warning' | undefined>(undefined);\n\n/** The status icon the FormItem asks its control to show (antd hasFeedback). */\nexport const FormFeedbackContext = createContext<'none' | 'success' | 'warning' | 'error' | 'validating' | undefined>(undefined);\n\n/** A control that holds its value in state (a Select, a Checkbox) tells its FormItem here. */\nexport const FormValueContext = createContext<((value: unknown) => void) | null>(null);\n";

/** The popup of a choice that shows its value (a Select's): the export tells the host about single picks and lets it order and draw the options. */
const listPopupOf = (template, choice) => (choice?.slot.mirror === undefined ? undefined : (template.popups ?? []).find(p => p.slot === choice.slot.id));

/** A Select's own list takes antd's fieldNames and labelInValue (a TreeSelect has treeData instead). */
const renamesOf = (template, choice) => listPopupOf(template, choice) !== undefined && !choice.levels;

/** The props of a choice list the export adds beside value and onChange, each with its type (and, for one with a default, the parameter). */
function choiceExtrasOf(template, choice, name) {
    if (listPopupOf(template, choice) === undefined) return [];
    const item = `${name}Item`, searched = searchedPopupOf(template, choice) !== undefined;
    return [
        ...(renamesOf(template, choice) ? [['labelInValue', 'boolean'], ['fieldNames', '{ value?: string; label?: string; options?: string }'], ['labelRender', '(option: { value: string; label: ReactNode }) => ReactNode'], ['optionLabelProp', 'string']] : []),
        ['onSelect', `(value: string, option: ${item}) => void`],
        ['onDeselect', `(value: string) => void`],
        ['filterSort', `(a: ${item}, b: ${item}) => number`],
        ['optionRender', `(option: ${item}) => ReactNode`],
        ...(choice.chips ? [['tagRender', '(tag: { value: string; label: ReactNode; closable: boolean; onClose: () => void }) => ReactNode']] : []),
        ...(searched ? [['autoClearSearchValue', 'boolean', 'autoClearSearchValue = true']] : []),
    ];
}

/** A FormItem's rules (antd Form.Item `rules`): data, checked in order, the first broken one gives the status and the message. */
export const FORM_RULES_FILE = `export type FormRule = { required?: boolean; min?: number; max?: number; pattern?: string | RegExp; type?: 'number'; warningOnly?: boolean; message: string; validator?: (value: unknown) => boolean };
/** A rule that reads other fields (antd's function form). */
export type FormRuleOf = FormRule | ((form: { getFieldValue: (name: string) => unknown }) => FormRule);
export type FormCheck = { status: 'error' | 'warning'; message: string };

const empty = (value: unknown) => value === undefined || value === null || value === '' || value === false || (Array.isArray(value) && value.length === 0);

export function brokenRule(rules: FormRuleOf[] | undefined, value: unknown, getFieldValue: (name: string) => unknown = () => undefined): FormCheck | null {
  for (const entry of rules ?? []) {
    const rule = typeof entry === 'function' ? entry({ getFieldValue }) : entry;
    // A value that is not required passes every other rule while empty.
    if (empty(value)) {
      if (!rule.required) continue;
    } else {
      const size = rule.type === 'number' || typeof value === 'number' ? Number(value) : Array.isArray(value) ? value.length : String(value).length;
      const tooSmall = rule.min !== undefined && size < rule.min, tooBig = rule.max !== undefined && size > rule.max;
      const unmatched = rule.pattern !== undefined && !new RegExp(rule.pattern).test(String(value));
      const refused = rule.validator !== undefined && !rule.validator(value);
      if (!tooSmall && !tooBig && !unmatched && !refused) continue;
    }
    return { status: rule.warningOnly ? 'warning' : 'error', message: rule.message };
  }
  return null;
}
`;

/** The state a FormItem keeps to run its rules: on the control's change (or blur), and when the form around it is submitted. */
function validationLines() {
    return [
        '  const [checked, setChecked] = useState<{ status: FormCheck["status"] | "success"; message: string } | null>(null);',
        '  const held = useRef<unknown>(undefined);',
        '  const started = useRef(false);',
        '  const controlRef = useRef<HTMLDivElement | null>(null);',
        '  const getFieldValue = (name: string) => form?.get(name);',
        '  const check = (value: unknown) => { const broken = brokenRule(rules, value, getFieldValue); setChecked(broken ?? { status: "success", message: "" }); return broken; };',
        '  // The first value a control reports is the one it starts with: nothing is checked before a change.',
        '  const report = (value: unknown) => { const first = !started.current; started.current = true; held.current = value; if (!first && validateTrigger.includes("change")) check(value); };',
        '  const typedValue = (e: { target: EventTarget }) => { const t = e.target as HTMLInputElement; if (t.matches("[data-otp-field], [data-popup-query]")) return; held.current = t.type === "checkbox" ? t.checked : t.value; if (validateTrigger.includes("change")) check(held.current); };',
        '  const leave = (e: { currentTarget: HTMLElement; relatedTarget: EventTarget | null }) => { if (validateTrigger.includes("blur") && !e.currentTarget.contains(e.relatedTarget as Node | null)) check(held.current ?? e.currentTarget.querySelector<HTMLInputElement>("input, textarea")?.value); };',
        '  useEffect(() => {',
        '    const element = controlRef.current?.closest("form");',
        '    if (!element || !rules?.length) return;',
        '    const onSubmit = (e: Event) => { const value = held.current ?? controlRef.current?.querySelector<HTMLInputElement>("input, textarea")?.value; if (check(value)?.status === "error") e.preventDefault(); };',
        '    element.addEventListener("submit", onSubmit);',
        '    return () => element.removeEventListener("submit", onSubmit);',
        '  });',
        '  // A field checked already is checked again when one it depends on changes (antd).',
        '  useEffect(() => (dependencies?.length ? form?.subscribe((changed) => { if (dependencies.includes(changed) && checked !== null) check(held.current); }) : undefined));',
        '  // What the props say comes first; else what the rules found.',
        '  const validateStatus = statusGiven !== "none" ? statusGiven : checked?.status ?? "none";',
        '  const help = helpGiven !== "" ? helpGiven : checked?.message ?? "";',
    ];
}

/**
 * A Cascader drawn from data: the value (a path, or a list of paths while many), the open path, what is typed, the checks of a multiple list, and the options of every open
 * column (or the paths a search found, in one column), each an option component with its checkbox. `cascadeRuntime` (cascade-data.js) is the data's rules.
 */
function cascadeLines(template, { slot, name, check, popup }, exportName) {
    const many = slot.conduct ? `!${slot.conduct.unless}` : 'false';
    const strategy = slot.conduct?.show ?? '"parent"';
    const close = popup ? `set${popup.state[0].toUpperCase()}${popup.state.slice(1)}(false)` : '';
    const open = popup?.state ?? 'false';
    const searched = popup?.search !== undefined;
    const change = slot.changeOnSelect ?? 'false';
    // An option with children shows antd's expand arrow (the slot's parentBy prop); a found path in a search is a leaf.
    const item = (key, level, label, active, disabled, click, path, found = false, expand = 'false') => `<${name} key={${key}} level={${level}} label={${label}} active={${active}} disabled={${disabled}}${slot.parentBy ? ` ${slot.parentBy.prop}={${expand}}` : ''}${check?.prop ? ` ${check.prop}={many}` : ''} size={ITEM_SIZES[size ?? ""]}${found ? ' data-cascade-found=""' : ''}${!found && slot.expandTrigger && expand !== 'false' ? ` onMouseEnter={${slot.expandTrigger} === "hover" && !(${disabled}) && ${expand} ? () => setPath(${path}) : undefined}` : ''} onClick={() => { ${click} }}>{many ? checkOf(${path}) : null}</${name}>`;
    return [
        '  const C = cascadeRuntime();',
        `  const options = (fieldNames ? (function rename(list: any[] | undefined): any[] | undefined { const { value: v = 'value', label: l = 'label', children: c = 'children' } = fieldNames; return list?.map(o => ({ ...o, value: o[v], label: o[l], children: rename(o[c]) })); })(optionsProp as any[] | undefined) : optionsProp) as ${exportName}OptionType[] | undefined;`,
        `  const many = ${many};`,
        `  const [innerValue, setInnerValue] = useState<string[] | string[][]>(defaultValue ?? []);`,
        '  const current = value !== undefined ? value : innerValue;',
        '  const choose = (next: string[] | string[][]) => { setInnerValue(next); onChange?.(next); };',
        // The open path: the chosen one when the list opens (a single Cascader), else what the clicks opened.
        '  const [path, setPath] = useState<string[]>([]);',
        `  useEffect(() => { if (${open}) setPath(many ? [] : (current as string[])); }, [${open}]);`,
        ...(searched ? ["  const [query, setQuery] = useState('');", `  useEffect(() => { if (!${open}) setQuery(''); }, [${open}]);`, `  const typed = ${popup.search} ? query.trim() : '';`] : ["  const typed = '';"]),
        // A multiple list's checks: the leaves its value says, a click on a checkbox turning a node's leaves on or off.
        '  const checked = many ? C.leafSet(options ?? [], current as string[][]) : new Set<string>();',
        `  const toggleCheck = (p: string[]) => choose(C.valueOf(options ?? [], C.toggle(options ?? [], p, checked), ${strategy}));`,
        `  const checkOf = (p: string[]) => { const state = C.stateOf(options ?? [], p, checked); return <${check?.name ?? 'span'}${check ? ` hasLabel={false} checked={state === "on"} indeterminate={state === "mixed"} size={CHECK_SIZES[size ?? ""]}` : ''} onClick={(e: { stopPropagation(): void }) => { e.stopPropagation(); toggleCheck(p); }} />; };`,
        // A choice opens its children; a leaf (or any choice with changeOnSelect) is the value of a single list and closes it.
        `  const pick = (d: number, o: ${exportName}OptionType) => { if (o.disabled) return; const p = [...path.slice(0, d), o.value]; setPath(p); if (many) return; if (!C.hasKids(o)) { if (o.isLeaf === false) { loadData?.(p); return; } choose(p); ${close}; } else if (${change}) choose(p); };`,
        `  const pickFound = (p: string[]) => { if (many) { toggleCheck(p); return; } choose(p); setPath(p);${searched ? " setQuery('');" : ''} ${close}; };`,
        '  const chosenPaths = (many ? current : (current as string[]).length ? [current] : []) as string[][];',
        '  const blank = chosenPaths.length === 0;',
        `  const shown = blank ? ${slot.emptyProp ?? JSON.stringify(slot.multiple?.empty ?? '')} : displayRender && !many ? displayRender(C.labelsOf(options ?? [], chosenPaths[0])) : chosenPaths.map(p => C.labelsOf(options ?? [], p).join(${JSON.stringify(slot.multiple?.separator ?? ' / ')})).join(", ");`,
        '  const found = typed ? C.search(options ?? [], typed) : null;',
        // antd's menus: a column per level of the open path, each scrolling on its own; a search's matches are one column.
        '  const items = options === undefined ? undefined : found',
        `    ? <div className="${template.id}-column" data-list-column="1">{found.length === 0 ? <${name} level={1} label={${popup?.notFound ?? '""'}} disabled data-cascade-found="" size={ITEM_SIZES[size ?? ""]} /> : found.map((r: { path: string[]; labels: string[]; disabled: boolean }) => ${item('C.keyOf(r.path)', '1', "r.labels.join(' / ')", 'C.keyOf(r.path) === C.keyOf(path)', 'r.disabled', 'pickFound(r.path);', 'r.path', true)})}</div>`,
        `    : C.columns(options, path).map((list: ${exportName}OptionType[], d: number) => <div key={d} className="${template.id}-column" data-list-column={d + 1}>{list.map((o: ${exportName}OptionType) => ${item('C.keyOf([...path.slice(0, d), o.value])', 'd + 1', 'o.label as string', 'path[d] === o.value', '!!o.disabled', 'pick(d, o);', '[...path.slice(0, d), o.value]', false, 'C.hasKids(o) || o.isLeaf === false')})}</div>);`,
    ];
}

/** The chosen value and the options drawn from it. */
function choiceLines(template, { slot, name, multiple, many, chips, levels, passed = '', heldOff = null }) {
    const empty = slot.emptyProp ?? JSON.stringify(slot.multiple?.empty ?? '');
    const popup = (template.popups ?? []).find(p => p.slot === slot.id);
    const set = popup ? `set${popup.state[0].toUpperCase()}${popup.state.slice(1)}(false)` : '';
    // Which of the two shapes a line takes: fixed by the slot, or by the mode while the component runs.
    const either = (list, one) => (many !== undefined ? `${many} ? ${list} : ${one}` : multiple ? list : one);
    const type = either("string[]", "string | null");
    const list = many === undefined ? '(current as string[])' : '((current ?? []) as string[])';
    const disabled = template.props.disabled ? 'disabled || ' : '';
    const enabled = template.props.disabled ? '!disabled && ' : '';
    const told = listPopupOf(template, { slot }) === undefined ? '' : ` if (${list}.includes(o.value)) onDeselect?.(o.value); else onSelect?.(o.value, o);`;
    const toggle = told ? `{ choose(${list}.includes(o.value) ? ${list}.filter(v => v !== o.value) : [...${list}, o.value]);${told} }` : `choose(${list}.includes(o.value) ? ${list}.filter(v => v !== o.value) : [...${list}, o.value]);`;
    const pick = `choose(o.value);${told ? ' onSelect?.(o.value, o);' : ''}${set ? ` ${set};` : ''}`;
    const on = either(`${list}.includes(o.value)`, 'o.value === current');
    const rich = listPopupOf(template, { slot }) !== undefined;
    const searched = rich && searchedPopupOf(template, { slot }) !== undefined;
    const clearTyped = popup?.tags === undefined ? '' : ` if (${popup.tags}) setQuery('');`;
    const capped = popup?.maxCount === undefined || many === undefined ? '' : `!(full && !${list}.includes(o.value)) && `;
    // A heading takes no click.
    const clickOf = body => (grouped ? `if (!o.heading) { ${body} }` : body);
    const click = many !== undefined ? `if (${enabled}${capped}!o.disabled) { if (${many}) ${toggle} else { ${pick} }${searched ? ` if (${many} && autoClearSearchValue) setQuery('');` : clearTyped} }`
        : multiple ? `if (${enabled}!o.disabled) ${toggle}`
            : `if (${heldOff ? `!${heldOff} && ` : ''}!o.disabled) { ${pick} }`;
    const valueType = many !== undefined ? 'string | string[] | null' : multiple ? 'string[]' : 'string | null';
    // Grouped options are drawn flat: a heading, then the group's own.
    const grouped = slot.group !== undefined;
    const given = grouped ? 'flat' : rich ? 'sorted' : 'options';
    const listed = rich ? 'sorted' : 'options';
    const notHeading = grouped ? ' && !o.heading' : '';
    // The list a searchable choice draws from holds its tags too.
    const source = popup?.search === undefined ? `(${given} ?? [])` : '(all ?? [])';
    const chosen = either(`${source}.filter(o => ${list}.includes(o.value)${notHeading})`, `${source}.filter(o => o.value === current${notHeading})`);
    return [
        // treeData, when given, is the flat list of nodes in order, each with its depth and whether it has children.
        // The open nodes: the host's (treeExpandedKeys), else the ones opened here, else every node with children (as the canvas draws the tree). A node that says it is no leaf
        // and has no children yet asks the host for them when it opens (antd's loadData).
        ...(levels ? (() => {
            const item = `${componentNameOf(template)}TreeItem`;
            return [
                '  const [expandedLocal, setExpandedLocal] = useState<string[] | null>(null);',
                `  const expanded = treeExpandedKeys ?? expandedLocal ?? (function parents(list: ${item}[]): string[] { return list.flatMap(n => n.children?.length ? [n.value, ...parents(n.children)] : []); })(treeData ?? []);`,
                `  const expand = (n: ${item}, open: boolean) => { const next = open ? [...expanded, n.value] : expanded.filter(k => k !== n.value); setExpandedLocal(next); onTreeExpand?.(next); if (open && n.isLeaf === false && !n.children?.length) void loadData?.(n); };`,
                `  const options: ${componentNameOf(template)}Item[] | undefined = treeData ? (function walk(list: ${item}[], depth: number): ${componentNameOf(template)}Item[] { return list.flatMap(n => [{ value: n.value, label: n.title, disabled: n.disabled, depth, hasKids: !!n.children?.length || n.isLeaf === false, node: n }, ...(expanded.includes(n.value) ? walk(n.children ?? [], depth + 1) : [])]); })(treeData, 0) : optionsProp;`,
            ];
        })() : []),
        // fieldNames names the keys the host's options use; labelInValue gives and takes { value, label }.
        ...(renamesOf(template, { slot, levels }) ? [
            `  const options = (fieldNames ? (function rename(list: any[] | undefined): any[] | undefined { const { value: v = 'value', label: l = 'label', options: g = 'options' } = fieldNames; return list?.map(o => ({ ...o, value: o[v], label: o[l], options: rename(o[g]) })); })(optionsProp as any[] | undefined) : optionsProp) as ${componentNameOf(template)}Item[] | undefined;`,
            `  const bare = (v: any): any => Array.isArray(v) ? v.map(bare) : v && typeof v === 'object' ? v.value : v;`,
            `  const value = bare(valueProp) as ${valueType} | undefined;`,
            `  const defaultValue = bare(defaultProp) as ${valueType} | undefined;`,
            `  const labeled = (v: string): { value: string; label: ReactNode } => ({ value: v, label: (options?.flatMap((o: any) => o.options ?? [o]) as any[] | undefined)?.find(o => o.value === v)?.label ?? v });`,
        ] : []),
        `  const [innerValue, setInnerValue] = useState<${valueType}>(defaultValue ?? ${multiple && many === undefined ? '[]' : 'null'});`,
        `  const current = value !== undefined ? value : innerValue;`,
        `  const choose = (next: ${valueType}) => { setInnerValue(next); onChange?.(${renamesOf(template, { slot, levels }) ? 'labelInValue && next !== null ? (Array.isArray(next) ? next.map(labeled) : labeled(next)) : ' : ''}next${many !== undefined ? '' : ` as ${type}`}); };`,
        // filterSort orders the options, and each group's own; a group keeps its place.
        ...(rich ? [grouped
            ? '  const sorted = filterSort && options ? options.map(o => (o.options ? { ...o, options: [...o.options].sort(filterSort) } : o)).sort((a, b) => (a.options || b.options ? 0 : filterSort(a, b))) : options;'
            : '  const sorted = filterSort && options ? [...options].sort(filterSort) : options;'] : []),
        ...(grouped ? [`  const flat = ${rich ? 'sorted' : 'options'}?.flatMap(o => o.options ? [{ value: String(o.label), label: o.label, disabled: false, heading: true, grouped: false, members: o.options }, ...o.options.map(m => ({ ...m, heading: false, grouped: true, members: undefined }))] : [{ ...o, heading: false, grouped: false, members: undefined }]);`] : []),
        // A searchable list draws the options that hold what is typed, else the "not found" line.
        ...(popup?.search === undefined ? [] : [
            `  const [query, setQuery] = useState('');`,
            `  useEffect(() => { if (!${popup.state}) setQuery(''); }, [${popup.state}]);`,
            `  const typed = query.trim();`,
            ...(popup.tags === undefined ? [`  const all = ${given};`] : [
                // A tag is an option: the typed text, and every chosen value no option holds.
                `  const own = ${popup.tags} ? ((current ?? []) as string[]).filter(v => !${given}?.some(o => o.value === v)).map(v => ({ value: v, label: v as ReactNode, disabled: false${grouped ? ', heading: false, grouped: false, members: undefined' : ''} })) : [];`,
                `  const offered = ${popup.tags} && typed !== "" && ![...(${given} ?? []), ...own].some(o => o.value === typed) ? [{ value: typed, label: typed as ReactNode, disabled: false${grouped ? ', heading: false, grouped: false, members: undefined' : ''} }] : [];`,
                `  const all = ${popup.tags} ? [...offered, ...(${given} ?? []), ...own] : ${given};`,
            ]),
            grouped
                ? `${holdsLine(componentNameOf(template))}\n  const found = all?.filter(o => !${popup.search} || (o.heading ? o.members?.some(holds) : holds(o)));`
                : `${holdsLine(componentNameOf(template))}\n  const found = all?.filter(o => !${popup.search} || holds(o));`,
        ]),
        // Only a mirrored choice shows its labels.
        ...(slot.mirror === undefined ? [] : [
            `  const chosen = ${chosen};`,
        ...(chips ? [
            '  const [closes, setCloses] = useState(0);',
            // The count of closes keys the chips, so one the host keeps chosen is drawn again.
            `  const drop = (v: string) => { setCloses(n => n + 1); choose(((current ?? []) as string[]).filter(x => x !== v));${rich ? ' onDeselect?.(v);' : ''} };`,
        ] : []),
            `  const blank = chosen.length === 0;`,
            // antd's optionLabelProp names the option's key shown once chosen, labelRender draws it.
            ...(renamesOf(template, { slot, levels }) ? [`  const labelOf = (o: ${componentNameOf(template)}Item): ReactNode => (optionLabelProp ? (o as any)[optionLabelProp] : o.label);`] : []),
            `  const shown = blank ? ${empty} : chosen.map((o, i) => <Fragment key={o.value}>{i > 0 && ${JSON.stringify(slot.multiple?.separator ?? '')}}${renamesOf(template, { slot, levels }) ? '{labelRender ? labelRender({ value: o.value, label: labelOf(o) }) : labelOf(o)}' : '{o.label}'}</Fragment>);`,
        ]),
        ...(popup?.maxCount === undefined || many === undefined ? [] : [`  const full = ${many} && ${popup.maxCount} > 0 && ${list}.length >= ${popup.maxCount};`]),
        popup?.search === undefined ? `  const items = ${given}?.map(o => (` : `  const items = found?.length === 0 ? <${name} label={${popup.notFound}} disabled size={ITEM_SIZES[size ?? ""]} /> : found?.map(o => (`,
        `    <${name} key={o.value}${levels ? ` ${slot.tree.level}={o.depth === undefined ? undefined : ITEM_LEVELS[Math.min(o.depth, ITEM_LEVELS.length - 1)]} ${slot.tree.parent}={!!o.hasKids} collapsed={o.node ? !expanded.includes(o.value) : undefined} onCollapsedChange={o.node ? (c: boolean) => expand(o.node!, !c) : undefined}` : ''} label={${rich ? 'optionRender && !("heading" in o && o.heading) ? (optionRender(o) as string) : ' : ''}o.label as string} ${slot.checks ?? slot.selected}={${grouped ? `!o.heading && (${on})` : on}}${grouped ? ` ${slot.group}={o.heading}${slot.groupedBy ? ` ${slot.groupedBy.prop}={o.grouped}` : ''}` : ''} disabled={${multiple && many === undefined ? disabled : many !== undefined ? disabled : heldOff ? `${heldOff} || ` : ''}${popup?.maxCount === undefined || many === undefined ? '' : `(full && !${list}.includes(o.value)) || `}o.disabled}${passed} size={ITEM_SIZES[size ?? ""]} onClick={() => { ${clickOf(click)} }} />`,
        `  ));`,
    ];
}

/** The root's handlers of a search field (antd's onSearch): Enter in its input, or a press on its button, with the input's text. */
function searchHandlers(template) {
    const idle = template.props.loading ? '!loading && ' : '';
    return [
        `onKeyDown={(e) => { rest.onKeyDown?.(e); const target = e.target as HTMLElement; if (${idle}e.key === "Enter" && target.tagName === "INPUT") ${template.search}?.((target as HTMLInputElement).value); }}`,
        `onClick={(e) => { rest.onClick?.(e); if (${idle}(e.target as HTMLElement).closest("button")) ${template.search}?.(e.currentTarget.querySelector("input")?.value ?? ""); }}`,
    ];
}

/** A boolean the export holds back (antd Spin's delay): it turns on only after the prop's milliseconds, and off at once. */
function delayExportJsx(jsx, { prop, holds }) {
    const set = `set${holds[0].toUpperCase()}${holds.slice(1)}`;
    const lines = [
        `  const [${holds}, ${set}] = useState(${prop} ? false : ${holds}Prop);`,
        '  useEffect(() => {',
        `    if (!${holds}Prop || !${prop}) { ${set}(${holds}Prop); return undefined; }`,
        `    const timer = setTimeout(() => ${set}(true), ${prop});`,
        '    return () => clearTimeout(timer);',
        `  }, [${holds}Prop, ${prop}]);`,
    ];
    return jsx
        .replace(/^import \{ ([^}]*) \} from 'react';/m, (_, names) => `import { ${[...new Set([...names.split(', '), 'useState', 'useEffect'])].join(', ')} } from 'react';`)
        .replace(new RegExp(`(forwardRef<[^\\n]*?\\(\\{[^\\n]*?)(, |\\{ )${holds} = `), `$1$2${holds}: ${holds}Prop = `)
        .replace(/^( {2}const blocked = [^\n]*\n)/m, `$1${lines.join('\n')}\n`);
}

/**
 * How each composed slot draws its component: the component's name, the mode ids of its variable props per mode of the host's prop (`sizes`, `looks`).
 * `bindingOf(templateId)` gives the composed template's binding, whose modes are found by name.
 */
function composedOf(template, binding, variables, bindingOf, problems) {
    const collectionOf = id => variables.collections.find(c => c.id === id);
    const out = [];
    for (const slot of composedSlotsOf(template)) {
        const child = TEMPLATES.get(slot.accepts[0]);
        const own = bindingOf?.(child.id);
        if (!own) { problems.push({ slot: slot.id, reason: 'no-composed-binding', template: child.id }); continue; }
        const modeId = (prop, name) => modeNamed(collectionOf(own.variables?.[prop]), name)?.id;
        const sizes = Object.fromEntries((collectionOf(binding.variables?.size)?.modes ?? []).map(m => [m.id, modeId('size', m.name)]));
        const map = slot.compose.modes;
        const looks = map && Object.fromEntries(Object.entries(map.map).map(([value, modes]) => [value, Object.fromEntries(Object.entries(modes).map(([prop, name]) => [prop, modeId(prop, name)]))]));
        out.push({ slot, name: componentNameOf(child), sizes, looks, fixed: map ? null : Object.fromEntries(Object.entries(slot.seed[0].modes).map(([prop, name]) => [prop, modeId(prop, name)])) });
    }
    return out;
}

/** The JSX of one composed component: its Variant and Color, the host's Size, the text props and what the host's press does. */
function composedJsx(template, { slot, name, looks, fixed }) {
    const { compose } = slot;
    const own = `${compose.press === 'cancel' ? 'cancel' : 'ok'}ButtonProps`;
    const attrs = [
        looks ? `{...${slot.id.toUpperCase()}_LOOKS[${compose.modes.prop}]}` : Object.entries(fixed).map(([prop, id]) => `${prop}="${id}"`).join(' '),
        `size={${slot.id.toUpperCase()}_SIZES[size ?? ""]}`,
        ...Object.entries(compose.props).filter(([childProp]) => !(childProp === 'loading' && compose.press === 'confirm')).map(([childProp, hostProp]) => `${childProp}={${hostProp}}`),
        // OK spins while onConfirm is pending, and while the host says so (a Dialog's confirmLoading).
        ...(compose.press === 'confirm' ? [`loading={${compose.props.loading ? `${compose.props.loading} || ` : ''}confirming}`] : []),
        `{...${own}}`,
        `onClick={(e) => { ${own}?.onClick?.(e); ${compose.press}(); }}`,
    ];
    const element = `<div className="${template.id}-${slot.id}"><${name} ${attrs.join(' ')} /></div>`;
    return slot.shownWhen ? `{(${shownJsx(slot.shownWhen)}) && ${element}}` : element;
}

/** The tables and handlers a template's composed components read. */
function composedConstLines(composed) {
    return composed.flatMap(({ slot, sizes, looks }) => [
        `const ${slot.id.toUpperCase()}_SIZES: Record<string, string | undefined> = ${JSON.stringify(sizes)};`,
        ...(looks ? [`const ${slot.id.toUpperCase()}_LOOKS = ${JSON.stringify(looks)} as const;`] : []),
    ]);
}

/** The root handlers of a popup whose way of opening is a prop (`triggerBy`), as popup.js opens it in Play; `click` is the trigger's own press. */
function triggerByAttrs(template) {
    return (template.popups ?? []).filter(p => p.triggerBy !== undefined).flatMap(popup => {
        const set = setterOf(popup.state), by = popup.triggerBy;
        const off = (template.press ?? []).find(p => p.toggleState === popup.state)?.disabledBy;
        // Only the ways the prop offers (a strict check refuses a comparison with an option the type lacks).
        const kinds = template.props[by].options;
        const when = kind => kinds.includes(kind) ? `${by} === '${kind}'${off ? ` && !${off}` : ''}${popup.flowWhen ? ` && !${popup.flowWhen}` : ''}` : 'false';
        const either = (a, b) => [when(a), when(b)].filter(w => w !== 'false').join(' || ') || 'false';
        // The pointer's own delays (`popupAfter`); the focus acts at once and drops what the pointer was waiting for.
        const later = (kind, on) => popup.delays ? `popupAfter(${kind === 'hover' ? popup.delays[on ? 'enter' : 'leave'] : 0}, () => ${set}(${on}))` : `${set}(${on})`;
        return [
            `data-popup-trigger={${by}}`,
            ...(when('hover') === 'false' ? [] : [`onMouseEnter={${when('hover')} ? () => ${later('hover', true)} : undefined}`,
            `onMouseLeave={${when('hover')} ? () => ${later('hover', false)} : undefined}`]),
            ...(either('hover', 'focus') === 'false' ? [] : [`onFocus={${either('hover', 'focus')} ? () => ${later('focus', true)} : undefined}`,
            `onBlur={${either('hover', 'focus')} ? (e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) ${later('focus', false)}; } : undefined}`]),
            ...(when('contextMenu') === 'false' ? [] : [`onContextMenu={${when('contextMenu')} ? (e) => { e.preventDefault(); ${set}(true); } : undefined}`]),
        ];
    });
}

/** The popups a host may drive (`popup.controlled`): the export takes their state as a prop and reports each change. */
const controlledPopups = template => (template.popups ?? []).filter(p => p.controlled);
/** A searchable choice's popup may start open (antd's defaultOpen). */
const startsOpenOf = template => (template.popups ?? []).some(p => p.search !== undefined && p.state === 'open');
/** The toggleState presses a host may hold in its own state (`controlled`: a Tree Node's fold, which its TreeSelect keeps): a prop and an on-change callback. */
const controlledPresses = template => (template.press ?? []).filter(p => p.toggleState !== undefined && p.controlled === true);

/** The Cancel and OK presses of a confirm panel: Cancel closes; OK closes once `onConfirm` is done, loading while its promise is pending (a rejection keeps it open). */
function composedPressLines(template) {
    // A confirm panel closes its popup; a template with no popup (a Dialog) takes itself out, as its dismiss press does.
    const close = template.popups?.length ? `${setterOf(template.popups[0].state)}(false)` : 'setDismissed(true); onClose?.()';
    return [
        '  const [confirming, setConfirming] = useState(false);',
        `  const cancel = () => { onCancel?.(); ${close}; };`,
        '  const confirm = async () => {',
        '    setConfirming(true);',
        `    try { await onConfirm?.(); ${close}; } catch { /* the panel stays open */ } finally { setConfirming(false); }`,
        '  };',
    ];
}

/** The TypeScript type of a schema prop: a variable prop is the mode id string, a literal its type, an enum its union, an icon a ReactNode. */
const typeOfProp = def => def.source === 'variable' ? 'string' : def.type === 'enum' ? def.options.map(o => JSON.stringify(o).replace(/"/g, "'")).join(' | ')
    : def.type === 'number' ? (def.default === null ? 'number | null' : 'number') : def.type === 'iconComponent' ? 'ReactNode' : def.type === 'image' ? 'string' : def.type;

/** The props type and the imports of a slotted component (the conventions of play-from-tsx.md 2.1). */
/** The React hooks an export calls: a local state (a dismiss press, a toggle state) and a key listener (a dismiss key). Order as the import lists them. */
/** A popup that listens for keys and moves focus through its options (not a hover, not a flow popup). */
const popupKeys = p => !p.openOn && !p.flow;
/** A popup whose box the export measures or listens around: it needs the root's ref (a hover popup only when it is placed). */
const popupRef = p => !p.flow && (!p.openOn || p.placement !== undefined);

function reactHooksOf(template) {
    const hooks = [];
    if ((template.press ?? []).some(p => p.dismiss || p.toggleState) || toggleStatesOf(template).length || dismissKeyOf(template)) hooks.push('useState');
    if ((template.press ?? []).some(p => p.afterClose)) hooks.push('useEffect');
    if (dismissKeyOf(template) || (template.popups ?? []).some(p => !p.flow && p.openOn !== 'input')) hooks.push('useEffect');
    if ((template.popups ?? []).some(popupRef)) hooks.push('useRef');
    if ((template.popups ?? []).some(p => p.delays)) hooks.push('useRef', 'useEffect');
    // An image preview keeps whether it is open, its zoom and turn, and listens for Escape.
    if (template.preview || template.loading) hooks.push('useState', 'useEffect');
    // A timer ticks in state.
    if (timerOf(template)) hooks.push('useState', 'useEffect');
    // A notice's hook keeps the notices on screen and their timers.
    if (template.notice) hooks.push('useState', 'useRef');
    return hooks;
}

/**
 * The popups of a template in the export: a ref on the root, and per popup a listener that closes it on a pointer-down outside the root, on Escape, and on a
 * pick (a click in the box, when closeOnPick), and moves the focus through the box's children with the arrows and picks with Enter. The same rules as popup.js in
 * Play, read from the schema. Listeners exist only while the popup's state is on.
 */
// A Col says in which window ranges its span is 0 (display.js fieldStyleOf, as an expression).
function hideAttrsOf(template) {
    const spans = new Map(fieldWritersOf(template).filter(w => w.field.startsWith('colSpan')).map(w => [w.field, w.prop]));
    if (!spans.size) return [];
    const chain = [spans.get('colSpan')];
    return BREAKPOINTS.map(([name]) => {
        chain.unshift(spans.get(`colSpan${name}`));
        return `data-hide-${name.toLowerCase()}={(${chain.join(' ?? ')}) === 0 ? '' : undefined}`;
    });
}

// colFlexCss (geometry/grid.js) as the export's own function: the flex it is given at run time, `initial` for none.
function colFlexLines(template) {
    if (!fieldWritersOf(template).some(w => w.field === 'colFlex')) return [];
    return [String.raw`  const colFlex = (flex?: string) => {
    const text = (flex ?? '').trim();
    const all = /^(\d+(?:\.\d+)?) (\d+(?:\.\d+)?) (auto|0|\d+(?:\.\d+)?(?:px|%))$/.exec(text);
    const [grow, shrink, length] = all ? all.slice(1) : text === 'auto' ? ['1', '1', 'auto'] : text === 'none' ? ['0', '0', 'auto'] : /^\d+(\.\d+)?$/.test(text) ? [text, text, 'auto'] : /^\d+(\.\d+)?(px|%)$/.test(text) ? ['0', '0', text] : [];
    if (length === undefined) return 'initial';
    const basis = length === 'auto' ? 'auto' : length.endsWith('%') ? '__PCT__' : '__PX__';
    return grow + ' ' + shrink + ' ' + basis;
  };`.replace("'__PCT__'", "'calc((100% + var(--col-gutter)) * ' + parseFloat(length) / 100 + ' - var(--col-gutter))'").replace("'__PX__'", "'calc(' + parseFloat(length) + 'px - var(--col-gutter))'")];
}

/**
 * The lines that place an open popup box in the export, as popup.js does in Play: `auto` takes the side with room (the box's `data-popup-side`, which the stylesheet reads), and
 * every placement is shifted back into the window by the CSS `translate` (it does not meet the `transform` that centres the box).
 */
function placeLines(template, popup) {
    const box = popupBoxSelector(template, popup);
    return [
        `    const placed = root?.querySelector("${box}") as HTMLElement | null;`,
        '    if (placed) {',
        '      if (root?.getAttribute("data-popup-placement") === "auto") { const rr = root.getBoundingClientRect(); const below = window.innerHeight - rr.bottom; placed.setAttribute("data-popup-side", below >= placed.getBoundingClientRect().height || below >= rr.top ? "below" : "above"); }',
        '      placed.style.translate = "";',
        '      const r = placed.getBoundingClientRect();',
        '      const dx = r.left < 0 ? -r.left : r.right > window.innerWidth ? window.innerWidth - r.right : 0;',
        '      const dy = r.top < 0 ? -r.top : r.bottom > window.innerHeight ? window.innerHeight - r.bottom : 0;',
        '      if (dx || dy) placed.style.translate = dx + "px " + dy + "px";',
        '    }',
    ];
}

function popupLinesOf(template) {
    const popups = template.popups ?? [];
    if (!popups.length) return [];
    const lines = popups.some(popupRef) ? ['  const rootRef = useRef<HTMLElement | null>(null);'] : [];
    // The pointer's wait before a popup opens or closes: one pending change, the newest in place of it.
    if (popups.some(p => p.delays)) lines.push(
        '  const popupTimer = useRef<ReturnType<typeof setTimeout>>(undefined);',
        '  useEffect(() => () => clearTimeout(popupTimer.current), []);',
        '  const popupAfter = (seconds: number | null | undefined, run: () => void) => {',
        '    clearTimeout(popupTimer.current);',
        '    if (!(Number(seconds) > 0)) return run();',
        '    popupTimer.current = setTimeout(run, Number(seconds) * 1000);',
        '  };',
    );
    for (const popup of popups) {
        if (popup.flow || popup.openOn === 'input') continue;
        const state = popup.state;
        const setter = `set${state[0].toUpperCase()}${state.slice(1)}`;
        // A hover popup (a Tooltip's bubble) is shown by the root's pointer and focus handlers; only Escape closes it here.
        if (popup.openOn) {
            lines.push('  useEffect(() => {', `    if (!${state}) return;`, ...(popup.placement !== undefined ? ['    const root = rootRef.current;', ...placeLines(template, popup)] : []), `    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") ${setter}(false); };`, '    document.addEventListener("keydown", onKey);', '    return () => document.removeEventListener("keydown", onKey);', `  }, [${state}]);`);
            continue;
        }
        const box = popupBoxSelector(template, popup);
        // A placed popup is a panel of content (a Popover's), not a list of options: nothing in it leaves the tab order.
        const list = popup.placement === undefined;
        // Grouped options: a heading takes no focus and no pick.
        const headings = (template.slots ?? []).some(x => x.box === popup.slot && x.group !== undefined || x.id === popup.slot && x.group !== undefined);
        const headless = headings ? '.filter(c => !c.hasAttribute("data-heading"))' : '';
        // A choice that may hold many keeps its list open after a pick.
        const manyWhen = (template.slots ?? []).find(x => x.id === popup.slot)?.multiple?.when;
        // The trigger that opens the box: focus returns to it when the box closes by a key or a pick.
        const trigger = `.${template.id}-${(template.press ?? []).find(p => p.toggleState === state).slot}`;
        lines.push(
            '  useEffect(() => {',
            `    if (!${state}) return;`,
            '    const root = rootRef.current;',
            `    const boxEl = () => root?.querySelector("${box}");`,
            ...(popup.placement !== undefined ? placeLines(template, popup) : []),
            ...(popup.heightProp === undefined ? [] : [`    const listEl = boxEl() as HTMLElement | null;`, `    if (listEl) { listEl.style.maxHeight = ${popup.heightProp} ? \`\${${popup.heightProp}}px\` : ''; listEl.style.overflowY = 'auto'; }`]),
            ...(list ? [
                // Options take focus by script, not in the tab order; opening moves the focus to the selected (else the first enabled) option.
            `    const options = [...(boxEl()?.children ?? [])]${headless} as HTMLElement[];`,
            '    for (const c of options) c.setAttribute("tabindex", "-1");',
            // A searchable list leaves the focus in its field.
            `    ${popup.search === undefined ? '' : `if (!${popup.search}) `}(options.find(c => c.getAttribute("aria-selected") === "true") ?? options.find(c => !c.hasAttribute("aria-disabled")))?.focus();`,
            `    const onDown = (e: PointerEvent) => { if (!root?.contains(e.target as Node)) ${setter}(false); };`,
            '    const onKey = (e: KeyboardEvent) => {',
            `      if (e.key === "Escape") { ${setter}(false); root?.querySelector<HTMLElement>("${trigger}")?.focus(); return; }`,
            `      const list = [...(boxEl()?.children ?? [])]${headless} as HTMLElement[];`,
            '      const at = list.indexOf(document.activeElement as HTMLElement);',
            ...(popup.search === undefined ? [] : [
                '      for (const c of list) c.setAttribute("tabindex", "-1");',
                '      if (e.target instanceof HTMLInputElement) { if (e.key === "Home" || e.key === "End") return; if (e.key === "Enter") { e.preventDefault(); list.find(c => !c.hasAttribute("aria-disabled"))?.click(); return; } }',
            ]),
            '      if (["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) { e.preventDefault(); const to = nextOption(at, e.key, list.map(c => !c.hasAttribute("aria-disabled"))); if (to >= 0) list[to].focus(); return; }',
            `      if (e.key === "Enter" && at >= 0 && !list[at].hasAttribute("aria-disabled")) { e.preventDefault(); list[at].click(); }`,
            '    };',
            ] : [
                `    const onDown = (e: PointerEvent) => { if (!root?.contains(e.target as Node)) ${setter}(false); };`,
                '    const onKey = (e: KeyboardEvent) => {',
                `      if (e.key === "Escape") { ${setter}(false); root?.querySelector<HTMLElement>("${trigger}")?.focus(); }`,
                '    };',
            ]),
            // A preset of a picker (antd presets) hands its date to the host and closes the popup.
            `    const onPick = (e: Event) => { ${template.dateField?.presets ? `const preset = (e.target as Element).closest("[data-date-preset]"); if (preset && !preset.closest('[aria-disabled="true"]')) { onChange?.(datePresetRuntime().presetText(preset.getAttribute("data-date-preset"), new Date())); ${setter}(false); return; } ` : ''}if (${popup.closeOnPick === true}${manyWhen === undefined ? '' : ` && !${manyWhen}`} && !(e.target as Element).closest('[aria-disabled="true"]${headings ? ', [data-heading]' : ''}')) { ${setter}(false); root?.querySelector<HTMLElement>("${trigger}")?.focus(); } };`,
            '    document.addEventListener("pointerdown", onDown);',
            '    document.addEventListener("keydown", onKey);',
            '    boxEl()?.addEventListener("click", onPick);',
            '    return () => {',
            '      document.removeEventListener("pointerdown", onDown);',
            '      document.removeEventListener("keydown", onKey);',
            '      boxEl()?.removeEventListener("click", onPick);',
            '    };',
            `  }, [${state}]);`,
        );
    }
    return lines;
}

/** The fill box that takes the keys (a Rate with antd's keyboard), or undefined. */
const fillKeysOf = template => (template.slots ?? []).find(s => s.fillBy?.keyboard !== undefined);
/** Its keys: the arrows give the host the value a star (a half with halves) up or down, from none to the count, while the box takes the keys and is not read only. */
function fillKeysJsx({ fillBy, halfBy }) {
    const on = `${fillBy.keyboard}${fillBy.readOnly ? ` && !${fillBy.readOnly}` : ''}`;
    const step = halfBy ? `(${halfBy.when} ? 0.5 : 1)` : '1';
    return ` tabIndex={${on} ? 0 : undefined} onKeyDown={(e) => { if (!(${on})) return; const by = ({ ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 } as Record<string, number>)[e.key]; if (by === undefined) return; e.preventDefault(); onChange?.(Math.min(Number(${fillBy.count}) || 0, Math.max(0, (Number(${fillBy.value}) || 0) + by * ${step}))); }}`;
}

/** The box slot whose items a click picks the current one of (a clickable Steps, antd's onChange), or undefined. */
const statusPickOf = template => (template.slots ?? []).find(s => s.statusBy?.pick !== undefined);
/** The click on such a box: while the pick prop holds, the host gets the place of the item clicked. */
/** The clear icon of a control (the Input's): a managed icon hidden while the value is empty. */
const clearIconOf = template => controlOf(template) && (template.icons ?? []).some(def => def.hideWhenEmpty !== undefined);
const statusPickJsx = slot => ` onClick={(e) => { if (${slot.statusBy.pick} !== true) return; const at = Array.from(e.currentTarget.children).findIndex(c => c.contains(e.target as Node)); if (at >= 0) onChange?.(at); }}`;

/** The upload a template's file list declares (Upload), or undefined. */
const uploadOf = template => (template.slots ?? []).find(s => s.upload !== undefined)?.upload;
/** The boxes a click or a drop gives files to: one, or the one of each form (an Upload's Button box or its drop area). */
const uploadAreasOf = upload => [upload?.area ?? []].flat();

/** The handlers of an upload's drop area: the host gets the files (onFiles), by the rule of Play's upload.js. */
function uploadLines({ multiple, accept, maxCount, directory }, disabled) {
    const off = disabled ?? 'false';
    // antd's maxCount keeps the last files picked; a directory takes every file in it.
    const cap = maxCount === undefined ? '' : `.slice(${maxCount} > 0 ? -${maxCount} : 0)`;
    const many = directory === undefined ? multiple : `(${multiple} || ${directory})`;
    return [
        '  const takeFiles = (list: Iterable<File>) => {',
        `    const files = Array.from(list).filter(f => accepts(f, ${accept})).slice(0, ${many} ? undefined : 1)${cap};`,
        `    if (!(${off}) && files.length > 0) onFiles?.(files);`,
        '  };',
        '  const pickFiles = () => {',
        `    if (${off}) return;`,
        `    const input = Object.assign(document.createElement('input'), { type: 'file', multiple: ${many}, accept: ${accept} });`,
        // antd's directory: the dialog picks a folder.
        ...(directory === undefined ? [] : [`    input.webkitdirectory = ${directory};`]),
        '    input.onchange = () => takeFiles(input.files ?? []);',
        '    input.click();',
        '  };',
    ];
}

/** The attributes of the drop area: a button for the pointer and the keyboard, and a drop target. */
function uploadAreaJsx(disabled) {
    const off = disabled ?? 'false';
    return ` role="button" tabIndex={${off} ? -1 : 0} style={{ cursor: ${off} ? undefined : 'pointer' }} onClick={pickFiles} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pickFiles(); } }} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); takeFiles(e.dataTransfer.files); }}`;
}

function propsTypeOf(template, name, elementType, attrType, themed = false, callbacks = [], composed = [], rows = [], choice = null, code = null, formStatus = null, cascade = null, keyed = null, counted = null, picker = null, table = null, tree = null) {
    const toggleChange = heldToggleOf(template) && heldToggleOf(template).change !== 'value';
    const lines = [];
    for (const [prop, def] of Object.entries(template.props)) if (def.derived === undefined && !def.internal && !(table && prop === "expandable") && prop !== template.slider?.value && prop !== (counted ? countedHeld(counted) : null) && !(validatesOf(template) && RULE_PROPS.includes(prop))) lines.push(`  ${prop}?: ${prop === textBetweenOf(template) ? 'ReactNode | ((index: number) => ReactNode)' : prop === nodeSeparatorOf(template) ? 'ReactNode' : typeOfProp(def)};`);
    if (themed) lines.push('  theme?: string;');
    for (const event of template.events) lines.push(`  ${event.name}?: ${EVENT_TYPE[event.name]}<${elementType}>;`);
    for (const { prop, slot } of slotPropsOf(template)) lines.push(`  ${prop}?: ${rows.some(r => r.slot === slot) ? `${name}Item[]` : keyed && prop === 'items' && slot.id === keyed.def.slot ? `${name}Entry[] | ReactNode` : table && slot.id === table.data.pagination ? tablePaginationType : 'ReactNode'};`);
    if (keyed) lines.push(...keyedPropLines(keyed, name));
    if (counted) lines.push(...countedPropLines(counted));
    if (table) lines.push(...tablePropLines(name));
    if (tree) lines.push(...treePropLines(name));
    lines.push(...formPropLines(template), ...modalPropLines(template), ...codePropLinesOf(template));
    if (choice) {
        const value = choice.many !== undefined ? 'string | string[] | null' : choice.multiple ? 'string[]' : 'string | null';
        // antd's treeData: the nodes as a tree ({ title, value, children }), drawn as the flat list of nodes, each at its depth.
        if (choice.levels) lines.push(`  treeData?: ${name}TreeItem[];`, '  treeExpandedKeys?: string[];', '  onTreeExpand?: (keys: string[]) => void;', `  loadData?: (node: ${name}TreeItem) => Promise<unknown> | void;`);
        const renames = renamesOf(template, choice), labeled = renames ? ' | { value: string; label?: ReactNode } | { value: string; label?: ReactNode }[]' : '';
        lines.push(`  options?: ${name}Item[]${renames ? ' | Record<string, unknown>[]' : ''};`, `  value?: ${value}${labeled};`, `  defaultValue?: ${value}${labeled};`, `  onChange?: (value: ${renames ? 'any' : value}) => void;`);
        for (const [prop, type] of choiceExtrasOf(template, choice, name)) lines.push(`  ${prop}?: ${type};`);
        if (searchedPopupOf(template, choice)) lines.push(`  filterOption?: boolean | ((input: string, option: ${name}Item) => boolean);`, '  onSearch?: (value: string) => void;');
    }
    // antd's Cascader options: a tree of { value, label, children }; the value is a path, or a list of paths while many.
    if (cascade) lines.push(`  options?: ${name}OptionType[] | Record<string, unknown>[];`, '  fieldNames?: { value?: string; label?: string; children?: string };', "  /** An option that is no leaf and has no children yet asks for them (antd loadData), by its path. */", '  loadData?: (path: string[]) => void;', '  value?: string[] | string[][];', '  defaultValue?: string[] | string[][];', '  onChange?: (value: string[] | string[][]) => void;', "  /** The trigger's text of the chosen path (antd displayRender), while one is chosen. */", '  displayRender?: (labels: string[]) => ReactNode;');
    // The calendar's arrows and title report their action to the host.
    if ((template.press ?? []).some(p => p.calendar !== undefined)) lines.push("  onCalendar?: (action: 'prev' | 'next' | 'superPrev' | 'superNext' | 'view' | 'today') => void;");
    if ((template.press ?? []).some(p => p.clear)) lines.push('  onClear?: () => void;');
    // antd's Input: Enter in the field, and a press on the clear icon.
    if (controlOf(template)) lines.push('  onPressEnter?: KeyboardEventHandler<HTMLInputElement | HTMLTextAreaElement>;');
    if (template.slider) lines.push('  value?: number | number[];', '  defaultValue?: number | number[];', '  onChange?: (value: number | number[]) => void;', '  onChangeComplete?: (value: number | number[]) => void;');
    const toggled = heldToggleOf(template);
    if (toggled) lines.push(`  default${toggled.prop[0].toUpperCase()}${toggled.prop.slice(1)}?: boolean;`, toggled.change === 'value' ? `  onChange?: (${toggled.prop}: boolean, e: MouseEvent<${elementType}>) => void;` : '  onChange?: (e: ToggleChange) => void;');
    // antd's uncontrolled field: the component holds what is typed until the host gives the value.
    if (controlOf(template)?.number) lines.push('  formatter?: (value: string) => string;', '  parser?: (text: string) => string;', '  decimalSeparator?: string;', '  changeOnWheel?: boolean;', '  changeOnBlur?: boolean;');
    if (controlOf(template)) lines.push('  defaultValue?: string;', controlOf(template).number ? '  onChange?: (value: number | null) => void;' : '  onChange?: (e: ReactChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void;');
    if (clearIconOf(template)) lines.push('  onClear?: () => void;');
    if (uploadOf(template)) lines.push('  onFiles?: (files: File[]) => void;');
    if (template.search) lines.push(`  ${template.search}?: (value: string) => void;`);
    if (statusPickOf(template)) lines.push('  onChange?: (current: number) => void;');
    if (timerOf(template)) lines.push('  formatter?: (value: string) => ReactNode;', '  onChange?: (value: number) => void;', '  onFinish?: () => void;');
    if (fillKeysOf(template)) lines.push('  onChange?: (value: number) => void;');
    if (code) lines.push('  onChange?: (value: string) => void;', '  formatter?: (value: string) => string;');
    if (validatesOf(template)) lines.push('  rules?: FormRuleOf[];', "  validateTrigger?: ('change' | 'blur')[];");
    for (const press of controlledPresses(template)) lines.push(`  ${press.toggleState}?: boolean;`, `  on${press.toggleState[0].toUpperCase()}${press.toggleState.slice(1)}Change?: (${press.toggleState}: boolean) => void;`);
    if (startsOpenOf(template)) lines.push('  defaultOpen?: boolean;');
    for (const popup of controlledPopups(template)) lines.push(`  ${popup.state}?: boolean;`, `  on${popup.state[0].toUpperCase()}${popup.state.slice(1)}Change?: (${popup.state}: boolean) => void;`, `  onPopupClick?: MouseEventHandler<HTMLElement>;`);
    // A column filter (antd's filterDropdown confirm and clearFilters): the host keeps the chosen values (its Checkbox Group's onChange), filters its rows and says Filtered.
    if (template.filter) lines.push('  filtered?: boolean;', '  onFilterConfirm?: () => void;', '  onFilterReset?: () => void;');
    if (composed.length) lines.push('  onConfirm?: () => void | Promise<unknown>;', '  onCancel?: () => void;', '  okButtonProps?: ButtonProps;', '  cancelButtonProps?: ButtonProps;');
    for (const callback of callbacks) lines.push(`  ${callback}?: ${callbackType(callback)};`);
    for (const prop of imageFitPropsOf(template)) lines.push(`  ${prop}Fit?: 'fill' | 'fit' | 'crop' | 'tile';`);
    for (const prop of imageFitPropsOf(template)) lines.push(`  ${prop}Scale?: number;`);
    for (const prop of imageFitPropsOf(template)) lines.push(`  ${prop}Rotate?: number;`);
    for (const prop of imageFitPropsOf(template)) lines.push(`  ${prop}Filter?: string;`);
    for (const prop of imageFitPropsOf(template)) lines.push(`  ${prop}Crop?: { x?: number; y?: number; zoom?: number };`);
    for (const key of fillSurfaceKeys(template)) lines.push(`  ${key}Fill?: string;`);
    for (const prop of imageFitPropsOf(template)) lines.push(`  ${prop}Video?: string;`, `  ${prop}Autoplay?: boolean;`, `  ${prop}Loop?: boolean;`, `  ${prop}Sound?: boolean;`);
    for (const key of fillSurfaceKeys(template)) lines.push(`  ${key}Gradient?: ${GRADIENT_STRUCT};`);
    for (const key of fillSurfaceKeys(template)) lines.push(`  ${key}Pattern?: ${PATTERN_STRUCT};`);
    // antd's code-only layout props: the element to draw, and the root's own flex in its parent.
    if (template.element.codeProps) lines.push('  component?: ElementType;', "  flex?: CSSProperties['flex'];");
    // antd's href, target and block (export only): with an href the element is a link, and block fills its holder.
    if (template.element.link) lines.push('  href?: string;', '  target?: string;', '  block?: boolean;');
    // A placeholder around content (antd Skeleton's loading): off, the content is drawn in its place.
    if (template.element.wraps) lines.push('  loading?: boolean;', '  children?: ReactNode;');
    if (shownValueOf(template, cascade)) lines.push(`  value?: ${shownValueOf(template, cascade).type};`);
    if (template.dateField?.presets) lines.push('  /** A preset of the popup was picked: the date it says (antd presets), `start – end` for a range. */', '  onChange?: (value: string) => void;');
    lines.push('  className?: string;', '  style?: CSSProperties;');
    if (picker) lines.push(...pickerPropLines(picker, lines));
    const own = [...Object.keys(template.props), ...codePropNamesOf(template), ...(startsOpenOf(template) ? ['defaultOpen'] : []), ...(controlOf(template)?.number ? NUMBER_PROPS : []), ...(code ? ['onChange', 'formatter'] : []), ...(statusPickOf(template) ? ['onChange'] : []), ...(template.dateField?.presets ? ['onChange'] : []), ...(timerOf(template) ? ['formatter', 'onChange', 'onFinish'] : []), ...(fillKeysOf(template) ? ['onChange'] : []), ...(validatesOf(template) ? ['rules', 'validateTrigger'] : []), ...(shownValueOf(template, cascade) ? ['value'] : []), ...(cascade ? ['options', 'value', 'defaultValue', 'onChange', 'displayRender'] : []), ...(choice ? choiceExtrasOf(template, choice, name).map(([prop]) => prop) : []), ...callbacks, ...imageFitPropsOf(template).flatMap(prop => [`${prop}Fit`, `${prop}Scale`, `${prop}Rotate`, `${prop}Filter`, `${prop}Video`, `${prop}Autoplay`, `${prop}Loop`, `${prop}Sound`, `${prop}Crop`]), ...fillSurfaceKeys(template).flatMap(key => [`${key}Fill`, `${key}Gradient`, `${key}Pattern`]), ...(controlOf(template) ? ['onPressEnter', 'defaultValue', 'onChange'] : []), ...(heldToggleOf(template) ? [`default${heldToggleOf(template).prop[0].toUpperCase()}${heldToggleOf(template).prop.slice(1)}`, 'onChange'] : []), ...(clearIconOf(template) ? ['onClear'] : []), ...(template.slider ? ['defaultValue', 'onChange', 'onChangeComplete'] : []), ...(keyed ? keyedProps(keyed) : []), ...(counted ? countedProps(counted) : []), ...(picker ? pickerProps(picker) : []), ...(table ? tableProps() : []), ...(tree ? treeProps() : []), ...formProps(template), ...modalProps(template), ...(template.search ? [template.search] : []), ...template.events.map(e => e.name), ...slotPropsOf(template).map(s => s.prop), ...controlledPopups(template).flatMap(p => [p.state, `on${p.state[0].toUpperCase()}${p.state.slice(1)}Change`, 'onPopupClick']), ...controlledPresses(template).flatMap(p => [p.toggleState, `on${p.toggleState[0].toUpperCase()}${p.toggleState.slice(1)}Change`]), ...(composed.length ? ['onConfirm', 'onCancel', 'okButtonProps', 'cancelButtonProps'] : []), ...(template.filter ? ['filtered', 'onFilterConfirm', 'onFilterReset'] : []), ...(choice ? ['options', 'value', 'defaultValue', 'onChange'] : []), ...(choice?.levels ? ['treeData', 'treeExpandedKeys', 'onTreeExpand', 'loadData'] : []), ...(template.element.wraps ? ['loading'] : []), 'children', 'className', 'style'];
    const omitted = [...new Set(own)].map(key => `'${key}'`).join(' | ');
    const used = ['CSSProperties', 'ReactNode', ...(heldToggleOf(template) ? ['MouseEvent'] : []), ...(template.element.codeProps ? ['ElementType'] : []), attrType, ...(controlledPopups(template).length ? ['MouseEventHandler'] : []), ...new Set(template.events.map(e => EVENT_TYPE[e.name])), ...(controlOf(template) ? ['KeyboardEventHandler'] : [])];
    return [
        `import { ${[...new Set([...(nodeSeparatorOf(template) === undefined ? [] : ['Children', 'Fragment']), ...(maxedOf(template) ? ['Children'] : []), ...(placedOf(template, slotPropsOf(template).filter(p => boxesOf(p.slot).length), TEMPLATES).size ? ['Children', 'cloneElement', 'isValidElement'] : []), ...(choice ? [...(choice.slot.mirror === undefined ? [] : ['Fragment']), 'useState'] : []), ...(cascade ? ['useState', 'useEffect'] : []), ...(code ? ['useState', 'useEffect'] : []), 'forwardRef', ...(formStatus !== null || template.reportsValue === true ? ['useContext'] : []), ...(template.form ? ['useState', 'useEffect', 'useRef'] : []), ...(validatesOf(template) ? ['useState', 'useEffect', 'useRef'] : []), ...(controlOf(template) || heldToggleOf(template) ? ['useState'] : []), ...(controlOf(template)?.number ? ['useRef'] : []), ...(template.slider ? ['useState', 'useRef'] : []), ...(keyed ? [...(keyed.def.static ? [] : ['useState']), 'isValidElement'] : []), ...(counted ? ['useState'] : []), ...(picker ? ['useState'] : []), ...(table ? ['useState', 'isValidElement'] : []), ...(tree ? ['useState'] : []), ...(template.form ? ['useRef'] : []), ...(template.formField ? ['useContext', 'cloneElement', 'isValidElement'] : []), ...(template.reportsValue === true ? ['useEffect'] : []), ...reactHooksOf(template)])].join(', ')} } from 'react';`,
        `import type { ${[...new Set([...used, ...(template.formField ? ['ReactElement'] : []), ...(code ? ['ChangeEvent as ReactChangeEvent', 'ClipboardEvent as ReactClipboardEvent', 'KeyboardEvent as ReactKeyboardEvent'] : controlOf(template) && !controlOf(template).number ? ['ChangeEvent as ReactChangeEvent'] : [])])].sort().join(', ')} } from 'react';`,
        ...[...new Set(composed.map(c => c.name))].map(child => `import { ${child}, type ${child}Props } from './${child}';`),
        ...rows.map(r => `import { ${r.name} } from './${r.name}';`),
        ...(keyed ? keyedImports(keyed) : []),
        ...(counted ? countedImports(counted) : []),
        ...(picker ? pickerImports(picker) : []),
        ...(table ? tableImports(table) : []),
        ...(tree ? treeImports(tree) : []),
        ...formImports(template),
        ...formExports(template),
        ...(rows.length ? ["import { descriptionsRuntime } from './descriptionsRuntime';"] : []),
        `import './${name}.css';`,
        '',
        ...(keyed ? keyedTypeLines(keyed, name) : []),
        ...rows.flatMap(r => [
            `const ITEM_SIZES: Record<string, string | undefined> = ${JSON.stringify(r.sizes)};`,
            `export type ${name}Item = { key?: string | number; label?: ReactNode; children?: ReactNode; span?: number | 'filled' | Partial<Record<'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'xxl' | 'xxxl', number | 'filled'>> };`,
            '',
        ]),
        ...composedConstLines(composed),
        ...(composed.length ? [''] : []),
        ...(formStatus !== null || providesStatus(template) || template.reportsValue === true ? [`import { ${[...(formStatus !== null || providesStatus(template) ? ['FormStatusContext'] : []), ...((formStatus !== null && template.props.feedback) || providesFeedback(template) ? ['FormFeedbackContext'] : []), ...(validatesOf(template) || template.reportsValue === true ? ['FormValueContext'] : [])].join(', ')} } from './formStatus';`] : []),
        ...(validatesOf(template) ? ["import { brokenRule, type FormCheck, type FormRuleOf } from './formRules';"] : []),
        ...(formStatus !== null ? [`const FORM_STATUS: Record<string, string> = ${JSON.stringify(formStatus)};`, ''] : []),
        ...(code ? [`import { ${code.name} } from './${code.name}';`, `const CELL_MODES: Record<string, Record<string, string | undefined>> = ${JSON.stringify(code.modes)};`, ''] : []),
        ...(cascade ? [
            `import { ${cascade.name} } from './${cascade.name}';`,
            ...(cascade.check ? [`import { ${cascade.check.name} } from './${cascade.check.name}';`, `const CHECK_SIZES: Record<string, string | undefined> = ${JSON.stringify(cascade.check.sizes)};`] : []),
            ...(cascade.chips ? [`import { ${cascade.chips.name} } from './${cascade.chips.name}';`, `const CHIP_SIZES: Record<string, string | undefined> = ${JSON.stringify(cascade.chips.sizes)};`] : []),
            "import { cascadeRuntime } from './cascadeRuntime';",
            `const ITEM_SIZES: Record<string, string | undefined> = ${JSON.stringify(cascade.sizes)};`,
            `export type ${name}OptionType = { value: string; label: ReactNode; disabled?: boolean; isLeaf?: boolean; children?: ${name}OptionType[] };`, ''] : []),
        ...(template.anatomy.some(x => x.text?.color !== undefined) ? ["import { colorRuntime } from './colorRuntime';", ''] : []),
        ...(template.dateField?.presets ? ["import { datePresetRuntime } from './datePresetRuntime';", ''] : []),
        ...(choice ? [`import { ${choice.name} } from './${choice.name}';`, ...(choice.chips ? [`import { ${choice.chips.name} } from './${choice.chips.name}';`, `const CHIP_SIZES: Record<string, string | undefined> = ${JSON.stringify(choice.chips.sizes)};`] : []), `const ITEM_SIZES: Record<string, string | undefined> = ${JSON.stringify(choice.sizes)};`, `export type ${name}Item = { value: string; label: ReactNode; disabled?: boolean${choice.slot.group === undefined ? '' : `; options?: ${name}Item[]`}${choice.levels ? `; depth?: number; hasKids?: boolean; node?: ${name}TreeItem` : ''} };`,
            ...(choice.levels ? [`export type ${name}TreeItem = { value: string; title: ReactNode; disabled?: boolean; isLeaf?: boolean; children?: ${name}TreeItem[] };`, `const ITEM_LEVELS: string[] = ${JSON.stringify(choice.levels)};`] : []), ''] : []),
        // antd's CheckboxChangeEvent: the target says the new value.
        ...(toggleChange ? ['type ToggleChange = { target: { checked: boolean }; nativeEvent: Event; stopPropagation: () => void; preventDefault: () => void };', ''] : []),
        `export type ${name}Props = Omit<${attrType}<${elementType}>, ${omitted}> & {`,
        ...lines,
        '};',
        '',
    ];
}

/** What the host is told by a press or a commit: the next value of a switch, a step's direction, a copied or committed text, or only that it closed. */
const callbackType = name => name === 'onClose' || name === 'afterClose' || name === 'onPreview' || name === 'onDownload' ? '() => void' : name === 'onCopy' || name === 'onCommit' ? '(text: string) => void' : name === 'onStep' ? "(step: number | 'first' | 'prev' | 'next' | 'last') => void" : '(value: boolean) => void';

/**
 * The component source for a template. Problems found on the way are pushed onto `problems`.
 * @param {import('../templates/schema.js').TemplateSchema} template
 * @param {string} name
 * @param {any[]} problems
 */
/**
 * The width an arc part exports at: the master's part layer when it names one, else the template default.
 * @param {any} master
 * @param {(id: string) => any[]} childrenOf
 * @returns {(part: any) => number}
 */
function partWidthOf(master, childrenOf) {
    return part => {
        const nodeWidth = childrenOf(master.id).find(c => c.behavior?.part === part.id)?.strokeWidth;
        return typeof nodeWidth === 'number' ? nodeWidth : part.arc.width;
    };
}

/**
 * The placeholder a control input exports: the prop plainly when no placeholder part exists, else while the value is empty
 * (and never while read-only: a read-only input shows its value, not the placeholder). Reads the control extras only.
 */
function placeholderCondition(template, control) {
    if (placeholderPartOf(template) === undefined) return control.placeholder;
    return `String(${control.value} ?? "") === ""${control.readonly ? ` && ${control.readonly} !== true` : ''} ? ${control.placeholder} : undefined`;
}

/** The name of the callback a press toggle reports to: `on<Prop>Change`. */
const toggleCallback = prop => `on${prop[0].toUpperCase()}${prop.slice(1)}Change`;

/** The click handler of a pressable glyph in the export: a toggle reports the next value, a step its direction; nothing while the control is disabled. */
function pressHandlerJsx(template, slot) {
    const entry = (template.press ?? []).find(p => p.slot === slot.id);
    if (!entry) return '';
    const disabled = disabledPropsOf(template);
    const byPopup = (template.popups ?? []).find(p => p.state === entry.toggleState && p.triggerBy !== undefined);
    // A popup that opens in place (flowWhen) takes the click whatever its trigger.
    const triggerBy = byPopup && (byPopup.flowWhen ? `(${byPopup.triggerBy} !== 'click' && !${byPopup.flowWhen})` : byPopup.triggerBy);
    if (entry.copy !== undefined) return ` onClick={() => { ${disabled ? `if (!(${disabled})) { ` : '{ '}navigator.clipboard?.writeText(String(${entry.copy} ?? "")); onCopy?.(${entry.copy}); } }}`;
    // A press inside a toggle (a Tree Node's chevron in its row) acts on its own, as in Play: it takes the click as it comes down (capture) and stops it there, so neither the
    // row nor a list's own listener (a TreeSelect's pick, which closes it) sees it.
    const own = template.toggle ? 'e.stopPropagation(); ' : '';
    if (entry.toggleState !== undefined) return ` ${own ? 'onClickCapture' : 'onClick'}={(${own ? 'e' : ''}) => { ${own}${disabled || entry.disabledBy || triggerBy ? `if (!(${[disabled, entry.disabledBy, triggerBy && (triggerBy.startsWith('(') ? triggerBy : `${triggerBy} !== 'click'`)].filter(Boolean).join(' || ')})) ` : ''}set${entry.toggleState[0].toUpperCase()}${entry.toggleState.slice(1)}(!${entry.toggleState}); }}`;
    if (entry.dismiss) return ` onClick={() => { ${disabled ? `if (!(${disabled})) { setDismissed(true); onClose?.(); }` : 'setDismissed(true); onClose?.();'} }}`;
    // A press that tells the host (an upload's preview and download): the host opens or fetches the file.
    if (entry.report !== undefined) return ` onClick={() => { ${disabled ? `if (!(${disabled})) ` : ''}${entry.report}?.(); }}`;
    // A sort is Play only: the export has no sort state, so the glyph takes no handler (shortcut: export sort, when a sort state is wanted in code).
    if (entry.sort) return '';
    // The calendar's arrows and title report their action: the export draws the date its props say, so the host moves it (onCalendar('prev' | 'next' | 'superPrev' | 'superNext' | 'view' | 'today')).
    // A clear empties the picker's value: the export reports it to the host (onClear), which owns the value.
    if (entry.clear) return ` onClick={() => { onClear?.(); }}`;
    if (entry.calendar !== undefined) return ` onClick={() => { onCalendar?.("${entry.calendar}"); }}`;
    if (entry.resize) return ` onPointerDown={(e) => { ${disabled ? `if (${disabled}) return; ` : ''}const drag = startResizeDrag(e.currentTarget.closest("[data-field-box]")!, e.clientY, (el: Element) => getComputedStyle(el)); if (!drag) return; e.preventDefault(); const move = (m: PointerEvent) => drag.move(m.clientY); const up = () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); }; window.addEventListener("pointermove", move); window.addEventListener("pointerup", up); }}`;
    return entry.toggle !== undefined ? ` onClick={() => { ${disabled ? `if (!(${disabled})) ` : ''}${toggleCallback(entry.toggle)}?.(!${entry.toggle}); }}` : ` onClick={() => { ${disabled ? `if (!(${disabled})) ` : ''}${entry.step !== undefined && controlOf(template)?.number ? `stepBy(${entry.step}); ` : ''}onStep?.(${entry.pageStep !== undefined ? JSON.stringify(entry.pageStep) : entry.step}); }}`;
}

/**
 * The stack a notice's hook draws (`use<Name>`): fixed at its placement over the page, the newest nearest the edge's middle. Each notice keeps its own distance from the
 * edge and from the one before (the stack tokens are the notice's own custom properties, so they are margins of the notice); its progress bar shrinks over the
 * duration and stops while the pointer holds a notice that pauses (as prototype/notice.js in Play).
 */
function noticeRules(template) {
    if (!template.notice) return [];
    const id = template.id, gap = `var(${cssVarOf(id, template.notice.gap)})`, inset = `var(${cssVarOf(id, template.notice.inset)})`, stack = `.${id}-stack`;
    const rules = [
        `${stack} {\n  position: fixed;\n  z-index: var(--z-${template.notice.layer});\n  display: flex;\n  flex-direction: column;\n  pointer-events: none;\n}\n`,
        `${stack} > .${id} {\n  pointer-events: auto;\n}\n`,
        `${stack}[data-stack^="top"] {\n  top: 0;\n}\n`,
        `${stack}[data-stack^="top"] > .${id} {\n  margin-top: ${gap};\n}\n`,
        `${stack}[data-stack^="top"] > .${id}:first-child {\n  margin-top: ${inset};\n}\n`,
        `${stack}[data-stack^="bottom"] {\n  bottom: 0;\n  flex-direction: column-reverse;\n}\n`,
        `${stack}[data-stack^="bottom"] > .${id} {\n  margin-bottom: ${gap};\n}\n`,
        `${stack}[data-stack^="bottom"] > .${id}:first-child {\n  margin-bottom: ${inset};\n}\n`,
        `${stack}[data-stack$="Left"] {\n  left: 0;\n  align-items: flex-start;\n}\n`,
        `${stack}[data-stack$="Left"] > .${id} {\n  margin-left: ${inset};\n}\n`,
        `${stack}[data-stack$="Right"] {\n  right: 0;\n  align-items: flex-end;\n}\n`,
        `${stack}[data-stack$="Right"] > .${id} {\n  margin-right: ${inset};\n}\n`,
        `${stack}:is([data-stack="top"], [data-stack="bottom"]) {\n  left: 50%;\n  transform: translateX(-50%);\n  align-items: center;\n}\n`,
    ];
    // antd's stack: past the threshold the notices pile in one cell, the newest in front and two behind it each a peek further from the edge, until the pointer spreads them.
    if (template.notice.stack) {
        const pile = `${stack}[data-collapsed]:not(:hover)`, peek = `var(${cssVarOf(id, template.notice.stack.peek)})`;
        rules.push(
            `${pile} {\n  display: grid;\n}\n`,
            `${pile} > .${id} {\n  grid-area: 1 / 1;\n  transition: translate 0.3s, opacity 0.3s;\n}\n`,
            `${pile}[data-stack^="top"] > .${id} {\n  margin-top: ${inset};\n}\n`,
            `${pile}[data-stack^="bottom"] > .${id} {\n  margin-bottom: ${inset};\n}\n`,
            `${pile}[data-stack$="Left"] {\n  justify-items: start;\n}\n`,
            `${pile}[data-stack$="Right"] {\n  justify-items: end;\n}\n`,
            `${pile}:is([data-stack="top"], [data-stack="bottom"]) {\n  justify-items: center;\n}\n`,
            ...[1, 2, 3].map(k => `${pile} > .${id}:nth-child(${k}) {\n  z-index: ${4 - k};\n}\n`),
            ...[2, 3].flatMap(k => [`${pile}[data-stack^="top"] > .${id}:nth-child(${k}) {\n  translate: 0 calc(${k - 1} * ${peek});\n}\n`, `${pile}[data-stack^="bottom"] > .${id}:nth-child(${k}) {\n  translate: 0 calc(${1 - k} * ${peek});\n}\n`]),
            `${pile} > .${id}:nth-child(n+4) {\n  opacity: 0;\n  pointer-events: none;\n}\n`,
        );
    }
    if (template.notice.progress) {
        const bar = `.${id}-${template.notice.progress}`;
        rules.push(`@keyframes ${id}-progress {\n  from { transform: scaleX(1); }\n  to { transform: scaleX(0); }\n}\n`, `${bar} {\n  transform-origin: left;\n  animation: ${id}-progress var(--${id}-notice-duration) linear forwards;\n}\n`, `.${id}[data-notice-pause]:hover ${bar} {\n  animation-play-state: paused;\n}\n`);
    }
    return rules;
}

/**
 * A notice's hook, as antd's `notification.useNotification()` and `message.useMessage()`: `[api, contextHolder]`, the holder drawn once in the page. `open` takes the
 * component's props (with a `key`, and `onClose`); one method per type of the template's `type` prop (none is `open` itself); `destroy` takes one away by key, or all. A
 * notice with a content prop (`notice.content`, Message's text) takes `(content, duration?, onClose?)` in its type methods, as antd's message does. Each leaves after its
 * duration; one that pauses on hover waits while the pointer holds it.
 */
function noticeApiLines(template, name) {
    const n = template.notice;
    if (!n) return [];
    const types = (template.props.type?.options ?? []).filter(t => t !== 'none');
    const placementType = template.props[n.placement] ? `${name}Props['${n.placement}']` : 'never';
    const fallback = template.props[n.placement] ? `${n.placement} ?? ${JSON.stringify(template.props[n.placement].default)}` : JSON.stringify(n.placement);
    const content = n.content;
    // A notice with a close reports it (onClose); one with none only leaves by its clock.
    const closes = (template.press ?? []).some(p => p.dismiss);
    const placed = template.props[n.placement] !== undefined;
    const typeMethod = t => content
        ? `    ${t}: (${content}: string, ${n.duration}?: number, onClose?: () => void) => open({ type: ${JSON.stringify(t)}, ${content}, ${n.duration}, onClose }),`
        : `    ${t}: (args: ${name}Args) => open({ ...args, type: ${JSON.stringify(t)} }),`;
    return [
        '',
        `export type ${name}Args = Omit<${name}Props, 'onClose'> & { key?: string; onClose?: () => void };`,
        `export type ${name}Api = { open: (args: ${name}Args) => string; ${types.map(t => `${t}: ${content ? `(${content}: string, ${n.duration}?: number, onClose?: () => void) => string` : `(args: ${name}Args) => string`}`).join('; ')}; destroy: (key?: string) => void };`,
        '',
        ...(n.stack ? [`/** antd's stack: past \`threshold\` notices at a placement they pile up until the pointer spreads them; \`false\` keeps them apart. */`, `export type ${name}Config = { stack?: boolean | { threshold?: number } };`, ''] : []),
        n.stack ? `export function use${name}(config: ${name}Config = {}): [${name}Api, ReactNode] {` : `export function use${name}(): [${name}Api, ReactNode] {`,
        ...(n.stack ? [`  const threshold = config.stack === false ? Infinity : (typeof config.stack === 'object' ? config.stack.threshold : undefined) ?? ${n.stack.threshold};`] : []),
        `  const [items, setItems] = useState<(${name}Args & { key: string })[]>([]);`,
        '  const clocks = useRef(new Map<string, { timer?: ReturnType<typeof setTimeout>; left: number; since: number }>());',
        '  const count = useRef(0);',
        '  const destroy = (key?: string) => {',
        '    for (const [k, c] of clocks.current) if (key === undefined || k === key) { clearTimeout(c.timer); clocks.current.delete(k); }',
        '    setItems(list => (key === undefined ? [] : list.filter(i => i.key !== key)));',
        '  };',
        '  const close = (item: { key: string; onClose?: () => void }) => { destroy(item.key); item.onClose?.(); };',
        '  const arm = (item: { key: string; onClose?: () => void }) => {',
        '    const c = clocks.current.get(item.key);',
        '    if (!c) return;',
        '    c.since = Date.now();',
        '    c.timer = setTimeout(() => close(item), c.left);',
        '  };',
        `  const open = (args: ${name}Args) => {`,
        '    const key = args.key ?? `notice-${(count.current += 1)}`;',
        '    destroy(key);',
        '    const item = { ...args, key };',
        '    setItems(list => [item, ...list]);',
        `    const seconds = args.${n.duration} ?? ${JSON.stringify(template.props[n.duration].default)};`,
        '    if (seconds > 0) { clocks.current.set(key, { left: seconds * 1000, since: Date.now() }); arm(item); }',
        '    return key;',
        '  };',
        `  const api: ${name}Api = {`,
        '    open,',
        ...types.map(typeMethod),
        '    destroy,',
        '  };',
        '  // The pointer holds a notice that pauses: its clock stops while it is over it.',
        '  const hold = (key: string) => { const c = clocks.current.get(key); if (c) { clearTimeout(c.timer); c.left -= Date.now() - c.since; } };',
        placed ? `  const places = [...new Set(items.map(({ ${n.placement} }) => ${fallback}))];` : `  const places = items.length ? [${JSON.stringify(n.placement)}] : [];`,
        '  const holder = (',
        '    <>',
        '      {places.map(place => (',
        n.stack ? `        <div key={place} className="${template.id}-stack" data-stack={place} data-collapsed={items.filter(i => (${placed ? `i.${fallback}` : JSON.stringify(n.placement)}) === place).length > threshold || undefined}>` : `        <div key={place} className="${template.id}-stack" data-stack={place}>`,
        `          {${placed ? `items.filter(i => (i.${fallback}) === place)` : 'items'}.map(({ key, onClose, ...props }) => (`,
        `            <${name} key={key} {...props}${closes ? ' onClose={() => close({ key, onClose })}' : ''}${n.pauseOnHover ? ` onMouseEnter={() => props.${n.pauseOnHover} !== false && hold(key)} onMouseLeave={() => props.${n.pauseOnHover} !== false && arm({ key, onClose })}` : ''} />`,
        '          ))}',
        '        </div>',
        '      ))}',
        '    </>',
        '  );',
        '  return [api, holder];',
        '}',
    ];
}

/** The SVG of a role's glyph in the icon set (24 units, in currentColor), or null when the set has none. */
function roleGlyphSvg(role) {
    const entry = ICON_SET.find(e => e.role === role);
    if (!entry) return null;
    const d = svgPathD(pathCommands({ type: 'path', closed: entry.closed, points: entry.points, contours: entry.contours, w: 24, h: 24, pathW: 24, pathH: 24 }), v => +v.toFixed(3));
    // As a block: an inline svg sits on the text baseline, below the centre of its box.
    return `<svg viewBox="0 0 24 24" width="100%" height="100%" display="block" aria-hidden="true"><path d="${d}" fill="currentColor"${entry.fillRule === 'evenodd' ? ' fillRule="evenodd"' : ''} /></svg>`;
}

/**
 * What an icon slot draws while its prop holds no icon: the glyph of the role its definition names (a type's glyph follows the type), as the canvas starts it with the file's
 * icon of that role. A definition with no role draws nothing of its own (the host passes the icon).
 * @returns {string} the JSX after the prop (` ?? ...`), or nothing
 */
function roleGlyphFallback(def) {
    if (def.role === undefined) return '';
    if (typeof def.role === 'string') { const svg = roleGlyphSvg(def.role); return svg ? ` ?? ${svg}` : ''; }
    const cases = Object.entries(def.role.map).map(([value, role]) => [value, roleGlyphSvg(role)]).filter(([, svg]) => svg);
    return cases.length ? ` ?? (${cases.map(([value, svg]) => `${value === 'true' || value === 'false' ? `String(${def.role.prop})` : def.role.prop} === ${JSON.stringify(value)} ? ${svg} : `).join('')}null)` : '';
}

/** `Input.Password`: a sub-component is the component with some props fixed, as antd names them. */
function subcomponentLines(template, name) {
    const subs = template.subcomponents ?? [];
    if (!subs.length) return [];
    return ['', `export const ${name} = Object.assign(${name}Base, {`, ...subs.map(sub => `  ${sub.name}: (props: ${name}Props) => <${name}Base {...props} ${Object.entries(sub.props).map(([key, value]) => `${key}=${JSON.stringify(value)}`).join(' ')} />,`), '});'];
}

/** The JSX of an overflow text: the limit and a plus above it, else the count (overflowLabel, as an expression of the props). */
/** The text of the items a page shows (antd's showTotal), as rangeLabel writes it on the canvas. */
function rangeJsx({ format, total, size, page }) {
    const n = `Math.max(0, Number(${total}) || 0)`, per = `Math.max(1, Number(${size}) || 1)`, at = `Math.min(Math.max(1, Number(${page}) || 1), Math.max(1, Math.ceil(${n} / ${per})))`;
    return `{String(${format} ?? "").replaceAll("{total}", String(${n})).replaceAll("{start}", String(${n} === 0 ? 0 : (${at} - 1) * ${per} + 1)).replaceAll("{end}", String(Math.min(${n}, ${at} * ${per})))}`;
}

/** The box slot that shows only its first items and says how many more there are (`maxBy`, antd's Avatar.Group max), with its prop in the component. */
const maxedOf = template => {
    const found = slotPropsOf(template).find(p => p.slot.maxBy !== undefined);
    return found ? { prop: found.prop, max: found.slot.maxBy.prop, box: found.slot.maxBy.box, text: found.slot.maxBy.text, popover: found.slot.maxBy.popover } : undefined;
};

/** The count past the shown items, as the studio writes it on the canvas: "+N". */
const moreJsx = m => `{\`+\${Children.count(${m.prop}) - Number(${m.max})}\`}`;
/** The items a maxed box shows: the first `max` of its children (all with none set); nothing given draws the starting layers. */
const maxedChildrenJsx = m => `(${m.prop} !== undefined && Number(${m.max}) > 0 ? Children.toArray(${m.prop}).slice(0, Number(${m.max})) : ${m.prop})`;

/** The info of a Progress (antd's format): the canvas's own percentLabel, embedded in the export. */
const percentJsx = ({ value, format }) => `{percentLabel(${format}, ${value})}`;

/** The template's Progress-style info text (`text.percent`), if any: the export then embeds percentLabel. */
const percentTextOf = template => template.anatomy.some(a => a.text?.percent !== undefined);

/**
 * The path of a ring part whose sweep, start or ends props give (a Progress ring): the canvas's own arc, embedded in the export (ringSectorPath, gapArc).
 * @param {any} part
 */
function ringJsx(part) {
    const a = part.arc, gap = a.gapBy ? `gapArc(${a.gapBy.degree}, ${a.gapBy.position})` : null;
    const start = gap ? `${gap}.start` : a.start, span = gap ? `${gap}.span` : (a.span ?? (a.sweepBy === undefined ? a.sweep : 100));
    return `ringSectorPath(${a.size}, ${start}, ${a.ratio}, ${a.sweepBy ?? 100}, ${span}, ${a.capBy ? a.capBy : '"butt"'})`;
}

/** The number text of a template that is a timer while a prop says so (antd's Statistic.Timer), or undefined. */
const timerOf = template => template.anatomy.find(a => a.text?.number?.timer !== undefined)?.text.number;

/** The timer's state: the time passed since the value or the way last changed, ticked while it counts; the host hears every tick and, at zero, a countdown's end. */
function timerLines({ value, timer }) {
    return [
        '  const [timerPassed, setTimerPassed] = useState(0);',
        '  useEffect(() => {',
        `    setTimerPassed(0);`,
        `    if (${timer} !== "countdown" && ${timer} !== "countup") return;`,
        `    const from = Date.now(), start = (Number(${value}) || 0) * 1000;`,
        '    const id = setInterval(() => {',
        '      const passed = Date.now() - from;',
        '      setTimerPassed(passed);',
        `      const left = ${timer} === "countdown" ? Math.max(0, start - passed) : start + passed;`,
        '      onChange?.(left);',
        `      if (${timer} === "countdown" && left === 0) { clearInterval(id); onFinish?.(); }`,
        '    }, 1000 / 30);',
        '    return () => clearInterval(id);',
        `  }, [${timer}, ${value}]);`,
    ];
}

/** The value of a number text (antd's Statistic), as numberLabel writes it on the canvas; a timer counts from it, and a formatter draws it instead. */
function numberJsx(number) {
    const { value, timer, format } = number;
    const plain = numberTextJsx(number);
    if (timer === undefined) return plain;
    const ms = `(${timer} === "countdown" ? Math.max(0, (Number(${value}) || 0) * 1000 - timerPassed) : (Number(${value}) || 0) * 1000 + timerPassed)`;
    return `{${timer} === "countdown" || ${timer} === "countup" ? durationLabel(${ms}, ${format}) : formatter ? formatter(${value}) : <>${plain}</>}`;
}

function numberTextJsx({ value, precision, group, decimal }) {
    return `{(() => { const text = String(${value} ?? "").trim(); const m = /^(-?)(\\d+)(?:\\.(\\d+))?$/.exec(text); if (!m) return text; const p = ${precision} == null || Number(${precision}) < 0 ? undefined : Math.floor(Number(${precision})); let int = m[2], dec = m[3] ?? ""; if (p !== undefined) { const r = Number(\`\${m[2]}.\${m[3] || "0"}\`).toFixed(p).split("."); int = r[0]; dec = r[1] ?? ""; } return \`\${m[1]}\${int.replace(/\\B(?=(\\d{3})+(?!\\d))/g, String(${group} ?? ""))}\${dec ? String(${decimal} ?? ".") + dec : ""}\`; })()}`;
}

function overflowJsx({ value, limit }) {
    return `{Number(${value}) > Number(${limit}) ? \`\${${limit}}+\` : (${value} ?? "")}`;
}

/** The counter of a slot that sits in a container: a span of its class showing the value's length (and the limit), while its condition holds. */
function counterJsx(template, slot) {
    const { value, max } = slot.text.counter;
    const limit = max ? '{' + max + ' != null ? ` / ${' + max + '}` : ""}' : '';
    return '{(' + shownJsx(slot.shownWhen) + ') && <span className="' + template.id + '-' + slot.id + '">{' + value + '.length}' + limit + '</span>}';
}

/** The element of a glyph slot: a span of the slot's class holding the definition's outline as an SVG, in currentColor. */
export const glyphJsx = (template, slot) => `<span className="${template.id}-${slot.id}"${pressHandlerJsx(template, slot)}><svg viewBox="0 0 24 24" width="100%" height="100%" aria-hidden="true"><path d="${glyphPathD(slot.glyph)}" fill="currentColor"${glyphFillRuleAttr(slot.glyph)} /></svg></span>`;

function componentSource(template, name, problems, partWidthOf = part => part.arc.width, tagMap = null, tileBases = [], themed = false, chartSizes = null, composed = [], defaultModes = {}, rows = [], choice = null, code = null, formStatus = null, cascade = null, keyed = null, counted = null, picker = null, table = null, tree = null) {
    const params = Object.entries(template.props).filter(([prop, def]) => def.derived === undefined && !def.internal && !(validatesOf(template) && RULE_PROPS.includes(prop))).map(([prop, def]) => (def.source === 'variable' ? (defaultModes[prop] === undefined ? prop : `${prop} = ${JSON.stringify(defaultModes[prop])}`) : prop === nodeSeparatorOf(template) ? prop : `${prop} = ${JSON.stringify(def.default)}`));
    if (choice) params.push(...(renamesOf(template, choice) ? ['options: optionsProp', 'value: valueProp', 'defaultValue: defaultProp'] : [choice.levels ? 'options: optionsProp' : 'options', 'value', 'defaultValue']), 'onChange');
    if (choice?.levels) params.push('treeData', 'treeExpandedKeys', 'onTreeExpand', 'loadData');
    if (code) params.push('onChange', 'formatter');
    // A themed export takes the mode of the theme collection (Light | Dark) as `theme`, the id of the mode, and writes it on the root for the stylesheet's `[data-theme]` rules.
    if (themed) params.push('theme');
    if (validatesOf(template)) {
        const rename = (name, to) => { const at = params.findIndex(x => x === name || x.startsWith(`${name} = `)); params[at] = params[at].replace(name, `${name}: ${to}`); };
        rename('validateStatus', 'statusGiven');
        rename('help', 'helpGiven');
        params.push('rules', 'validateTrigger = ["change"]');
    }
    const ruleLines = validatesOf(template) ? formReport(template, validationLines()) : [];
    const reportLines = reportLinesOf(template, choice, code);
    if (shownValueOf(template, cascade)) params.push('value');
    if (template.dateField?.presets) params.push('onChange');
    if (cascade) params.push('options: optionsProp', 'value', 'defaultValue', 'onChange', 'displayRender', 'fieldNames', 'loadData');
    if (keyed) {
        params.push(...keyedProps(keyed));
    }
    const heldLines = [...heldValueLines(template, params), ...(keyed ? keyedLines(keyed, name) : []), ...(counted ? countedStateLines(counted, params) : []), ...(picker ? pickerStateLines(picker, params) : []), ...(table ? tableStateLines(table, params, name) : []), ...(tree ? treeStateLines(tree, params) : []), ...formStateLines(template, params)];
    params.push(...modalProps(template), ...codeParamsOf(template));
    // A form control's status: its own when given, else its FormItem's.
    const statusAt = formStatus === null ? -1 : params.findIndex(x => x === 'status' || x.startsWith('status = '));
    if (statusAt >= 0) params[statusAt] = 'status: statusProp';
    const statusLines = statusAt < 0 ? [] : [`  const status = statusProp ?? FORM_STATUS[useContext(FormStatusContext) ?? ""] ?? ${JSON.stringify(defaultModes.status ?? '')};`];
    const feedbackAt = formStatus === null ? -1 : params.findIndex(x => x === 'feedback' || x.startsWith('feedback = '));
    if (feedbackAt >= 0) {
        params[feedbackAt] = 'feedback: feedbackProp';
        statusLines.push(`  const feedback = feedbackProp ?? useContext(FormFeedbackContext) ?? "none";`);
    }
    for (const prop of imageFitPropsOf(template)) params.push(`${prop}Fit`, `${prop}Scale`, `${prop}Rotate`, `${prop}Filter`, `${prop}Video`, `${prop}Autoplay`, `${prop}Loop`, `${prop}Sound`, `${prop}Crop`);
    for (const key of fillSurfaceKeys(template)) params.push(`${key}Fill`, `${key}Gradient`, `${key}Pattern`);
    for (const event of template.events) {
        if (!DOM_EVENT[event.name]) problems.push({ event: event.name, reason: 'no-dom-event' });
        params.push(event.name);
    }
    // A pressable glyph reports its press: a toggle the next value of its prop, a step its direction.
    const before = params.length;
    if (controlOf(template)?.number) params.push('onCommit');
    for (const entry of (template.press ?? []).filter(p => !p.resize && p.toggleState === undefined && p.calendar === undefined && !p.clear)) { const name = entry.toggle !== undefined ? toggleCallback(entry.toggle) : entry.dismiss ? 'onClose' : entry.copy !== undefined ? 'onCopy' : entry.report !== undefined ? entry.report : 'onStep'; if (!params.includes(name)) params.push(name); }
    // antd's closable.afterClose: told once the closed element is gone.
    if ((template.press ?? []).some(p => p.afterClose)) params.push('afterClose');
    const callbacks = params.slice(before);
    if ((template.press ?? []).some(p => p.calendar !== undefined)) params.push('onCalendar');
    if ((template.press ?? []).some(p => p.clear)) params.push('onClear');
    if (controlOf(template)) params.push('onPressEnter');
    if (clearIconOf(template)) params.push('onClear');
    if (uploadOf(template)) params.push('onFiles');
    if (statusPickOf(template)) params.push('onChange');
    if (timerOf(template)) params.push('formatter', 'onChange', 'onFinish');
    if (fillKeysOf(template) && !params.includes('onChange')) params.push('onChange');
    if (template.search) params.push(template.search);
    if (choice && searchedPopupOf(template, choice)) params.push('filterOption', 'onSearch');
    if (choice) params.push(...choiceExtrasOf(template, choice, componentNameOf(template)).map(([prop, , param]) => param ?? prop));
    for (const press of controlledPresses(template)) params.push(`${press.toggleState}: ${press.toggleState}Prop`, `on${press.toggleState[0].toUpperCase()}${press.toggleState.slice(1)}Change`);
    if (startsOpenOf(template)) params.push('defaultOpen');
    for (const popup of controlledPopups(template)) params.push(`${popup.state}: ${popup.state}Prop`, `on${popup.state[0].toUpperCase()}${popup.state.slice(1)}Change`, 'onPopupClick');
    if (composed.length) params.push('onConfirm', 'onCancel', 'okButtonProps', 'cancelButtonProps');
    if (template.filter) params.push('filtered', 'onFilterConfirm', 'onFilterReset');
    if (dismissKeyOf(template) && !params.includes('onClose')) { params.push('onClose'); callbacks.push('onClose'); }
    // A derived boolean (the value has reached a limit) is read from the others in the component, never passed in.
    // A `when` rule holds as its condition does; a limit rule reads its value against the limit.
    const flagged = (choice ?? cascade)?.slot.emptyFlag;
    const derivedLines = [...Object.keys(template.props).filter(p => template.props[p].internal && p !== flagged).map(p => `  const ${p} = false;`), // A derived value read from the choice's own flag is for the stylesheet alone (hideWhen): the component computes that flag later.
        ...Object.entries(template.props).filter(([, def]) => def.derived !== undefined && !(flagged !== undefined && JSON.stringify(def.derived).includes(`"${flagged}"`))).map(([prop, { derived }]) => derived.when !== undefined ? `  const ${prop} = ${shownJsx(derived.when)};` : derived.map !== undefined ? `  const ${prop} = (${JSON.stringify(derived.map.values)} as Record<string, number>)[String(${derived.map.prop})];` : derived.pages !== undefined ? `  const ${prop} = Math.max(1, Math.ceil(Number(${derived.pages.total}) / Math.max(1, Number(${derived.pages.size}) || 1)) || 1);` : `  const ${prop} = ${derived.limit} != null && Number(${derived.value}) ${{ gte: '>=', lte: '<=', gt: '>', lt: '<' }[derived.cmp]} ${derived.limit} && String(${derived.value} ?? "") !== "";`)];
    // A control that is a textarea for one kind and an input for the others is one element chosen by the props.
    // A dismiss press keeps the element in local state: it is drawn until the click, then not at all (the export has no exit motion).
    const dismisses = (template.press ?? []).some(p => p.dismiss) || dismissKeyOf(template) !== null;
    const dismissLines = dismisses ? ['  const [dismissed, setDismissed] = useState(false);'] : [];
    // The early return follows every hook: a hook after it would break the rules of hooks.
    const dismissExitLines = dismisses ? ['  if (dismissed) return null;'] : [];
    const afterLines = (template.press ?? []).some(p => p.afterClose) ? ['  useEffect(() => { if (dismissed) afterClose?.(); }, [dismissed]);'] : [];
    // A dismiss key holds a listener while the element is shown: the key takes it out and calls onClose, as its press does.
    const keyLines = dismissKeyOf(template) ? [`  useEffect(() => {`, `    const onKey = (e: KeyboardEvent) => { if (e.key === '${dismissKeyOf(template).key}' && ${dismissKeyOf(template).prop} && !dismissed) { setDismissed(true); onClose?.(); } };`, `    document.addEventListener('keydown', onKey);`, `    return () => document.removeEventListener('keydown', onKey);`, `  }, [dismissed, ${dismissKeyOf(template).prop}, onClose]);`] : [];
    // A toggleState press keeps its interaction state local too: false until the click, flipped by it, with no prop and no callback.
    const toggleStates = toggleStatesOf(template);
    const controlled = new Set([...controlledPopups(template).map(p => p.state), ...controlledPresses(template).map(p => p.toggleState)]);
    const stateLines = toggleStates.flatMap(s => {
        const initial = s === 'open' && startsOpenOf(template) ? 'defaultOpen ?? false' : (template.press ?? []).find(p => p.toggleState === s)?.initial ?? 'false';
        if (!controlled.has(s)) return [`  const [${s}, ${setterOf(s)}] = useState(${initial});`];
        return [
            `  const [${s}Local, ${setterOf(s)}Local] = useState(${initial});`,
            `  const ${s} = ${s}Prop ?? ${s}Local;`,
            `  const ${setterOf(s)} = (next: boolean) => { ${setterOf(s)}Local(next); on${s[0].toUpperCase()}${s.slice(1)}Change?.(next); };`,
        ];
    });
    const confirmLines = composed.length ? composedPressLines(template) : [];
    const previewLines = template.preview ? [
        '  const [previewOpen, setPreviewOpen] = useState(false);',
        // In an Image Group the preview holds the group's pictures (each Image root says its own in data-preview-src) and steps through them.
        '  const [previewSources, setPreviewSources] = useState<string[]>([]);',
        '  const [previewIndex, setPreviewIndex] = useState(0);',
        '  const previewGo = (by: number) => { setPreviewIndex(i => Math.min(previewSources.length - 1, Math.max(0, i + by))); setPreviewAt(PREVIEW_REST); };',
        `  const PREVIEW_REST = ${PREVIEW_REST_JS};`,
        '  const [previewAt, setPreviewAt] = useState(PREVIEW_REST);',
        '  useEffect(() => {',
        '    if (!previewOpen) { setPreviewAt(PREVIEW_REST); return; }',
        '    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setPreviewOpen(false); if (e.key === "ArrowLeft") previewGo(-1); if (e.key === "ArrowRight") previewGo(1); };',
        '    document.addEventListener("keydown", onKey);',
        '    return () => document.removeEventListener("keydown", onKey);',
        '  }, [previewOpen, previewSources.length]);',
    ] : [];
    const load = template.loading;
    const loadingLines = load ? [
        "  const [imageState, setImageState] = useState<'loading' | 'loaded' | 'failed'>('loading');",
        '  useEffect(() => {',
        `    if (!${load.src}) return;`,
        "    setImageState('loading');",
        '    const probe = new window.Image();',
        "    probe.onload = () => setImageState('loaded');",
        "    probe.onerror = () => setImageState('failed');",
        `    probe.src = ${load.src};`,
        '    return () => { probe.onload = null; probe.onerror = null; };',
        `  }, [${load.src}]);`,
        `  const imageShown = imageState === 'failed' && ${load.fallback} ? ${load.fallback} : ${load.src};`,
    ] : [];
    const localLines = [...(timerOf(template) ? timerLines(timerOf(template)) : []), ...loadingLines, ...previewLines, ...rows.flatMap(r => rowItemsLines(template, r)), ...stateLines, ...(choice ? choiceLines(template, choice) : []), ...(cascade ? cascadeLines(template, cascade, name) : []), ...(code ? codeLines(template, code) : []), ...confirmLines, ...popupLinesOf(template), ...colFlexLines(template), ...(counted ? countedItemLines(template, counted) : []), ...(picker ? pickerItemLines(template, picker) : []), ...(table ? tableItemLines(template, table, name) : []), ...(tree ? treeItemLines(template, tree, name) : [])];
    const bases = tileBases;
    const controlLines = controlOf(template)?.multiline?.when ? [`  const Control = ${shownJsx(controlOf(template).multiline.when)} ? "textarea" : "input";`] : [];
    // The props that write a gap or a width reach the stylesheet as custom properties on the root (a width of none is not set); a layout is a data attribute.
    const varPairs = fieldWritersOf(template).filter(w => w.field === 'gap' || w.field === 'width' || w.field === 'height').map(w => {
        // An option whose value follows another prop (a Drawer's width, by its placement) looks that prop up; an option that names none sets nothing.
        const follows = Object.values(w.values ?? {}).filter(v => v !== null && typeof v === 'object');
        if (follows.length) {
            const others = [...new Set(follows.map(v => v.prop))];
            return `'${fieldVarOf(template, w)}': ((v: any) => { const n = v !== null && typeof v === 'object' ? v.values[({ ${others.join(', ')} } as Record<string, unknown>)[v.prop] as string] : v; return n == null ? undefined : \`\${n}px\`; })((${JSON.stringify(w.values)} as Record<string, unknown>)[${w.prop}])`;
        }
        const none = template.props[w.prop].default === null ? `${w.prop} == null ? undefined : ` : '';
        // An enum prop writes the value its map gives the chosen option (a FormItem's layout is its width), never the option itself.
        // A map may name no value for an option (null: the field is the node's there, a horizontal Slider's height): no custom property then. A boolean is read by its name.
        if (w.values && Object.values(w.values).some(v => v === null)) return `'${fieldVarOf(template, w)}': ((n: number | null | undefined) => n == null ? undefined : \`\${n}px\`)((${JSON.stringify(w.values)} as Record<string, number | null>)[String(${w.prop})])`;
        const value = w.values ? `(${JSON.stringify(w.values)} as Record<string, number>)[${w.prop}]` : w.prop;
        return `'${fieldVarOf(template, w)}': ${none}\`\${${value}}px\``;
    });
    // A column's numbers reach the Row's stylesheet (columnRules) on the Col's root.
    for (const w of fieldWritersOf(template).filter(w => w.field.startsWith('col'))) {
        if (w.field.startsWith('colFlex')) {
            const end = w.field.slice('colFlex'.length).toLowerCase(), css = `colFlex(${w.prop})`;
            varPairs.push(`'--col-flex${end && `-${end}`}': ${css}`, `'--col-max${end && `-${end}`}': ${css} === 'initial' ? 'initial' : 'none'`);
            continue;
        }
        const unset = BREAKPOINT_FIELDS.includes(w.field) ? "'initial'" : w.field === 'colSpan' ? GRID_COLUMNS : 0;
        varPairs.push(`'--${kebabCase(w.field)}': ${w.prop} ?? ${unset}`);
    }
    // A colour prop reaches the stylesheet as a custom property, held by a data attribute (fieldRules).
    for (const w of fieldWritersOf(template).filter(w => w.field === 'fillColor')) varPairs.push(`'--${template.id}-${kebabCase(w.prop)}': ${w.prop} || undefined`);
    // A picture reaches the stylesheet as a url() custom property (the export takes the source as a string), and a data attribute says it shows.
    // A picture that is loaded first (`loading`) shows the fallback once it fails.
    const shownOf = prop => (template.loading?.src === prop ? 'imageShown' : prop);
    for (const prop of imageFitPropsOf(template)) varPairs.push("'--" + template.id + '-' + prop + "': " + shownOf(prop) + ' ? `url("${' + shownOf(prop) + '}")` : undefined');
    for (const prop of imageFitPropsOf(template)) {
        const base = bases.find(x => x.prop === prop), at = `(${prop}Scale || 1)`;
        const size = base?.iw == null ? `\`\${Math.round(${at} * 10000) / 100}%\``: `\`\${Math.round(${base.iw} * ${at})}px \${Math.round(${base.ih} * ${at})}px\``;
        varPairs.push(`'--${template.id}-${prop}-size': ${prop}Scale != null ? ${size} : undefined`);
    }
    for (const prop of imageFitPropsOf(template)) varPairs.push("'--" + template.id + '-' + prop + "-rotate': " + prop + "Rotate != null ? `${" + prop + "Rotate}deg` : undefined");
    for (const prop of imageFitPropsOf(template)) varPairs.push("'--" + template.id + '-' + prop + "-filter': " + prop + "Filter ?? undefined");
    for (const prop of imageFitPropsOf(template)) varPairs.push("'--" + template.id + '-' + prop + "-croppos': " + prop + "Crop ? `${Math.round(Math.max(0, Math.min(1, " + prop + "Crop.x ?? 0.5)) * 10000) / 100}% ${Math.round(Math.max(0, Math.min(1, " + prop + "Crop.y ?? 0.5)) * 10000) / 100}%` : undefined");
    for (const prop of imageFitPropsOf(template)) varPairs.push("'--" + template.id + '-' + prop + "-cropsize': " + prop + "Crop ? (((" + prop + "Crop.zoom || 1) === 1) ? 'cover' : `${Math.round((" + prop + "Crop.zoom || 1) * 10000) / 100}%`) : undefined");
    for (const key of fillSurfaceKeys(template)) varPairs.push(`'--${template.id}-${key}Fill': ${key}Fill ?? undefined`);
    // The share each ratio layer covers of the rail (ratio.js): the stylesheet takes it of the rail's width less the thumbs.
    // A number prop that may be empty (a Progress's success percent) is read as a number.
    const num = v => (typeof v === 'number' ? String(v) : template.props[v]?.default === null ? `Number(${v} ?? 0)` : v);
    for (const l of ratioSpecsOf(template.ratio).flatMap(spec => spec.layers)) varPairs.push(`'--${template.id}-ratio-${l.layer}': String(ratioShare(${l.fromIf !== undefined ? `${l.fromIf} ? ${num(l.from)} : ${num(template.ratio.min)}` : num(template.ratio.min)}, ${num(l.to)}, ${num(template.ratio.min)}, ${num(template.ratio.max)}))`);
    for (const key of fillSurfaceKeys(template)) varPairs.push(`'--${template.id}-${key}-gradient': ${key}Gradient ? gradientLayerOf(${key}Gradient) : undefined`);
    for (const key of fillSurfaceKeys(template)) varPairs.push(`'--${template.id}-${key}-pattern': ${key}Pattern ? patternLayerOf(${key}Pattern) : undefined`);
    // A multiline control's rows reach the stylesheet as custom properties (the height is rows x line height + padding, see multilineRules).
    const ml = controlOf(template)?.multiline;
    if (ml) {
        varPairs.push(`'--${template.id}-${kebabCase(ml.rows)}': ${ml.rows}`);
        for (const key of [ml.minRows, ml.maxRows]) varPairs.push(`'--${template.id}-${kebabCase(key)}': ${ml.autoSize} && ${key} != null ? ${key} : undefined`);
    }
    // A notice's duration reaches its progress bar's animation as seconds.
    if (template.notice) varPairs.push(`'--${template.id}-notice-duration': \`\${${template.notice.duration}}s\``);
    // A corner mark's offset (antd's Badge offset) reaches its translate as px.
    if (template.cornerOffset) for (const axis of ['x', 'y']) varPairs.push(`'--${template.id}-offset-${axis}': \`\${Number(${template.cornerOffset[axis]}) || 0}px\``);
    // A line clamp reaches the stylesheet as its count (no count is no clamp).
    for (const w of fieldWritersOf(template).filter(w => w.field === 'maxLines')) varPairs.push(`'--${template.id}-${kebabCase(w.prop)}': ${w.prop} ?? undefined`);
    const varsExpr = varPairs.length ?`{ ${varPairs.join(', ')} }` : null;
    // Whatever turns the disabled state on: its own prop, and the prop of each state that is an alias of it (the Input's Read only).
    const disabledProp = disabledPropsOf(template);
    const disabledAttr = disabledAttrOf(template);
    const children = [];
    const placedBoxes = placedOf(template, slotPropsOf(template).filter(p => boxesOf(p.slot).length), TEMPLATES);
    // The canvas frame parts (the spinner) are drawn as the canvas places them: before the first text layer. An arc is an SVG path
    // of the same geometry the canvas and Play draw, shown while its condition holds (at rest: the turn is Play's).
    const framePartJsx = (part, extra = '') => {
        // A part's condition is written as the template states it: a plain prop, or an all or any of them.
        const cond = shownJsx(part.shownWhen);
        const when = `{${part.shownWhen.all || part.shownWhen.any ? `(${cond})` : cond}${extra ? ` && ${extra}` : ''} && `;
        // A plain frame part (a dot) is a box the stylesheet draws from its display mapping: fill, radius and size.
        if (!part.arc) return `${when}<div className="${template.id}-${part.id}" />}`;
        const { size, start, sweep } = part.arc;
        // An arc whose sweep a prop gives (a percent ring) is a filled ring sector drawn from the prop, as the canvas draws its arc.
        if (part.arc.sweepBy !== undefined || part.arc.capBy !== undefined || part.arc.gapBy !== undefined) return `${when}(<svg className="${template.id}-${part.id}" ${template.display?.[part.id]?.size ? `style={{ width: "var(${cssVarOf(template.id, template.display[part.id].size)})", height: "var(${cssVarOf(template.id, template.display[part.id].size)})" }}` : `width={${size}} height={${size}}`} viewBox="0 0 ${size} ${size}" aria-hidden="true"><path d={${ringJsx(part)}} fill="currentColor" stroke="none" /></svg>)}`;
    // A user stroke width is the node's own: Play and the export draw it, so a width set by hand on the part layer wins over the template default.
    const width = partWidthOf(part);
        const node = { type: 'ellipse', w: size - width, h: size - width, arcStart: start, arcSweep: sweep, arcRatio: part.arc.ratio };
        const d = svgPathD(pathCommands(node), value => +value.toFixed(3));
        // The box is the part's icon size token (its display mapping), so the arc follows the Size; the stroke keeps its own width.
        const sizeToken = template.display?.[part.id]?.size;
        const box = sizeToken ? `style={{ width: "var(${cssVarOf(template.id, sizeToken)})", height: "var(${cssVarOf(template.id, sizeToken)})" }}` : `width={${size}} height={${size}}`;
        // A fill arc (no stroke width) is the sector itself, filled in the CSS colour; a stroked one is the outline of its sector.
        const paint = width === 0 ? 'fill="currentColor" stroke="none"' : `fill="none" stroke="currentColor" strokeWidth={${width}} vectorEffect="non-scaling-stroke"`;
        return `${when}(<svg className="${template.id}-${part.id}" ${box} viewBox="0 0 ${size} ${size}" aria-hidden="true"><path transform="translate(${width / 2} ${width / 2})" d="${d}" ${paint} /></svg>)}`;
    };
    const framed = canvasPartsOf(template).filter(part => part.kind === 'frame');
    // A part with a parent draws inside its container (the Switch spinner in the handle), never at the root.
    const rooted = framed.filter(part => !part.parent);
    const parented = part => framed.filter(p => p.parent === part);
    const ctl = controlOf(template);
    // The clear and the counter follow the input, as the canvas and Play order them: a text affix after the input comes after them.
    const countSlot = template.anatomy.find(s => s.text?.counter && !s.parent);
    const controlPartsJsx = () => [
        ...(ctl?.count ? ['{' + (countSlot?.shownWhen ? `(${shownJsx(countSlot.shownWhen)})` : ctl.count) + ' && <span className="' + template.id + '-count">{' + ctl.value + '.length}' + (ctl.maxlength ? '{' + ctl.maxlength + ' != null ? ` / ${' + ctl.maxlength + '}` : ' + "''" + '}' : '') + '</span>}'] : []),
    ];
    let framePlaced = false;
    let sidedAfterPlaced = false;
    const sidedAfter = rooted.filter(part => part.side).map(part => framePartJsx(part, `${part.side} === "end"`));
    const emitSlot = (slot, out) => {
        // A layer the box makes between its items (the separator, the ellipsis) is written by the box itself (betweenJsx), not here.
        if (boxLayerIdsOf(template).includes(slot.id)) return;
        if (slot.kind === 'text' || slot.kind === 'control') {
            // The counter is written after the control it counts (controlPartsJsx), which is where the anatomy puts it.
            if (slot.text?.counter) {
                // A counter in a container (the text area's footer) is written where its container is, with its own condition.
                if (slot.parent) out.push(counterJsx(template, slot));
                return;
            }
            if (!framePlaced && !slot.parent) { out.push(...rooted.filter(part => !part.side).map(part => framePartJsx(part)), ...rooted.filter(part => part.side).map(part => framePartJsx(part, `${part.side} !== "end"`))); framePlaced = true; }
            const isControl = controlOf(template)?.slot === slot.id;
            const control = controlOf(template);
            // An overflow text derives its text from its count and limit, so it needs no prop of its own.
            if (!textPropOfKey(template, slot.id) && !template.props[slot.id] && !isControl && !slot.text?.overflow && !slot.text?.range && !slot.text?.number && !slot.text?.percent && !slot.text?.color && maxedOf(template)?.text !== slot.id && typeof slot.defaultText !== 'string') problems.push({ slot: slot.id, reason: 'no-prop' });
            // A control slot is an input holding the value prop (and the placeholder beside it), not a span.
            const label = control && control.slot === slot.id
                ? `<${control.multiline ? (control.multiline.when ? 'Control' : 'textarea') : 'input'} className="${template.id}-${slot.id}" ${control.number ? `value={draft ?? shown} onChange={(e) => setDraft(e.target.value)}` : `value={${control.value}} onChange={(e) => { setInnerValue(e.target.value); onChange?.(e); }}`}${control.placeholder ? ` placeholder={${placeholderCondition(template, control)}}` : ''}${control.readonly ? ` readOnly={${control.readonly}}` : ''}${control.maxlength ? ` maxLength={${control.maxlength} ?? undefined}` : ''}${control.minlength ? ` minLength={${control.minlength} ?? undefined}` : ''}${control.maskUnless ? ` type={${control.maskWhen ? `(${shownJsx(control.maskWhen)}) && !${control.maskUnless}` : `!${control.maskUnless}`} ? "password" : undefined}` : ''}${control.multiline ? ` rows={${control.multiline.when ? `(${shownJsx(control.multiline.when)}) ? ${control.multiline.rows} : undefined` : control.multiline.rows}}` : ''}${control.number ? ` min={${control.number.min} ?? undefined} max={${control.number.max} ?? undefined} step={${control.number.step}} onFocus={(e) => { if (changeOnWheel) wheelOn(e.currentTarget as HTMLInputElement); }} onBlur={() => { if (changeOnBlur === false) setDraft(null); else commit(); }}` : ''} disabled={${disabledAttr}} onKeyDown={(e) => { if (e.key === "Enter") ${control.number ? '{ commit(); onPressEnter?.(e as never); }' : 'onPressEnter?.(e as never);'}${control.number ? ' if (e.key === "ArrowUp" || e.key === "ArrowDown") { e.preventDefault(); stepBy(e.key === "ArrowUp" ? 1 : -1); }' : ''} }} />`
                : `<span className="${template.id}-${slot.id}">${slot.text?.overflow ? overflowJsx(slot.text.overflow) : slot.text?.range ? rangeJsx(slot.text.range) : slot.text?.percent ? percentJsx(slot.text.percent) : slot.text?.color ? `{colorRuntime().triggerText(${slot.text.color.value}, ${slot.text.color.format})}` : maxedOf(template)?.text === slot.id ? moreJsx(maxedOf(template)) : slot.text?.number ? numberJsx(slot.text.number) : (choice && slot.id === choice.slot.mirror) || (cascade && slot.id === cascade.slot.mirror) ? '{shown}' : slot.id === shownValueOf(template, cascade)?.text ? `{${shownValueOf(template, cascade).show(JSON.stringify(slot.defaultText ?? ''))}}` : typeof slot.defaultText === 'string' && !textPropOfKey(template, slot.id) ? `{${JSON.stringify(slot.defaultText)}}` : `{${textPropOfKey(template, slot.id) ?? slot.id}}`}</span>`;
            // The field a searchable list is filtered by, in the trigger while the list is open (the stylesheet hides the text it stands in for).
            const searched = choice && slot.id === choice.slot.mirror ? (template.popups ?? []).find(p => p.search !== undefined && p.slot === choice.slot.id) : undefined;
            if (cascade && slot.id === cascade.slot.mirror && cascade.popup?.search !== undefined) out.push(`{${cascade.popup.search} && ${cascade.popup.state} && <input className="${template.id}-${slot.id}" data-popup-query="" autoFocus value={query} onChange={(e) => setQuery(e.target.value)} onClick={(e) => e.stopPropagation()} />}`);
            if (searched) out.push(`{${searched.search} && ${searched.state} && <input className="${template.id}-${slot.id}" data-popup-query="" autoFocus value={query} onChange={(e) => { onSearch?.(e.target.value); ${searched.separators === undefined ? 'setQuery(e.target.value);' : `(${separatorChange(searched, choice)})(e);`} }} onClick={(e) => e.stopPropagation()}${choice.many === undefined ? '' : ` onKeyDown={(e) => { if (e.key === "Backspace" && query === "" && ${choice.many} && !(${template.props.disabled ? 'disabled' : 'false'})) { const last = chosen[chosen.length - 1]?.value; choose(((current ?? []) as string[]).filter(v => v !== last)); if (last !== undefined) onDeselect?.(last); } }}`} />}`);
            // The control is always written: the input holds the value and the placeholder whether or not the canvas has a layer for them.
            out.push(isControl ? label : slot.shownWhen ? `{(${shownJsx(slot.shownWhen)}) && ${label}}` : slot.optional ? `{${slot.id} && ${label}}` : label);
            if (!sidedAfterPlaced && !slot.parent) { out.push(...sidedAfter); sidedAfterPlaced = true; }
            if (isControl) out.push(...controlPartsJsx());
        }
        else if (slot.kind === 'frame') emitContainer(slot, out);
        else if (slot.kind === 'glyph') {
            // A glyph is drawn from its definition, always: the stylesheet shows it while its state attribute is on (see glyphRules), so Play and the export need no layer.
            out.push(glyphJsx(template, slot));
        }
        else if (slot.kind === 'line') {
            // A rule is an empty element drawn by its border (see lineDecls); it exists while its condition holds.
            out.push(`{(${shownJsx(slot.shownWhen)}) && <span className="${template.id}-${slot.id}" />}`);
        }
        else if (slot.managed) {
            const defs = slotDefsOf(template, slot.id);
            if (!defs.length) problems.push({ slot: slot.id, reason: 'unsupported-slot' });
            else for (const def of defs) {
                const tests = placementsOfDef(template, def, slot.id).map(value => `${def.placement} === "${value}"`);
                const cond = tests.length === 1 ? tests[0] : tests.length ? `(${tests.join(' || ')})` : null;
                // A slot a canvas part replaces (the start icon while the spinner shows) is not drawn while that part shows.
                const replacedBy = [
                    ...canvasPartsOf(template).filter(part => part.replaces === slot.id).map(part => `${part.shownWhen.prop} !== true`),
                    ...canvasPartsOf(template).filter(part => part.side).flatMap(part => Object.entries(template.props[part.side].slots ?? {}).filter(([, mapped]) => [mapped].flat().includes(slot.id)).map(([value]) => `!(${part.shownWhen.prop} === true && ${part.side} === "${value}")`)),
                ];
                // An always-visible icon has no condition: its span is drawn bare (`{ && <span>}` is not JSX).
                const conds = [...(typeof def.show === 'string' ? [def.show] : def.show === undefined ? [] : [shownJsx(def.show)]), ...(def.hideWhenEmpty !== undefined ? [`${def.hideWhenEmpty} !== ''`] : []), ...(cond ? [cond] : []), ...replacedBy, ...(def.swap ? [swapCondJsx(def.swap)] : [])];
                const span = `<span className="${template.id}-${slot.id}"${def.hideWhenEmpty !== undefined ? ' onClick={() => { onClear?.(); }}' : ''}${def.title ? ` title={${def.title}}` : ''}>{${def.component}${roleGlyphFallback(def)}}</span>`;
                out.push(conds.length ? `{${conds.join(' && ')} && ${span}}` : span);
            }
        }
        else problems.push({ slot: slot.id, reason: 'unsupported-slot' });
    };
    // A conditional container draws only while its condition holds, like its text does.
    // The items of a box with separators between them (a Breadcrumb's): the separator before each item but the first, and while the overflow prop holds the
    // ellipsis after the first separator with the middle items hidden. The rule is betweenPlan's (box-between.js), written here as the component's own code.
    function betweenJsx({ prop, slot }) {
        const { between, overflow } = slot;
        const span = `<span className="${template.id}-${between.layer}">{${between.text}}</span>`;
        const placed = `<span key={"sep" + i} className="${template.id}-${between.layer}">{typeof ${between.text} === "function" ? ${between.text}(i - 1) : ${between.text}}</span>`;
        // A text-only separator (Input OTP's) sits between the items as it is: no list, no truncation.
        if (between.kind === undefined) return [`{[${code && slot === code.slot ? `${prop} ?? cells` : prop}].flat().filter(c => c !== null && c !== undefined && c !== false).flatMap((item, i) => (i > 0 && ${between.text} ? [${placed}, item] : [item]))}`];
        const separator = `${between.kind} === "icon" ? ${between.icon} : ${span}`;
        return [
            '{(() => {',
            `  const list = [${prop}].flat().filter(c => c !== null && c !== undefined && c !== false);`,
            `  const n = list.length, cut = ${overflow ? `${overflow.prop} && n >= 3` : 'false'}, out: ReactNode[] = [];`,
            '  list.forEach((item, i) => {',
            `    if (i > 0 && (!cut || i === 1 || i === n - 1)) out.push(<li key={"sep" + i}>{${separator}}</li>);`,
            ...(overflow ? [`    if (cut && i === 1) out.push(<li key="ellipsis"><span className="${template.id}-${overflow.layer}">{${JSON.stringify(overflow.text)}}</span></li>);`] : []),
            '    if (!(cut && i > 0 && i < n - 1)) out.push(<li key={i}>{item}</li>);',
            '  });',
            '  return out;',
            '})()}',
        ];
    }
    // A container is one element of the template's class around the slots that name it, in anatomy order; its layout is the box frame's own (see boxRules).
    function emitContainer(slot, out) {
        // A field that takes a typed page (a Pagination's quick jumper or simple field) is an input: Enter reports the page through onStep, held within the
        // pages (the windowed box's count). The simple field shows the page, and starts again from it when the page changes.
        const jump = (template.pageJump ?? []).find(j => j.box === slot.id);
        if (jump) {
            const windowed = (template.slots ?? []).find(s => s.window !== undefined);
            const enter = `if (e.key === "Enter") { const n = Number(e.currentTarget.value); if (e.currentTarget.value.trim() !== "" && n > 0) onStep?.(Math.min(Math.round(n), Number(${windowed.count}))); ${jump.mirror ? `e.currentTarget.value = String(${windowed.window.page});` : 'e.currentTarget.value = "";'} }`;
            const value = jump.mirror ? ` key={${windowed.window.page}} defaultValue={${windowed.window.page}}` : '';
            const input = `<input className="${template.id}-${slot.id} ${template.id}-${jump.text}" inputMode="numeric" aria-label="Page" style={{ textAlign: "center" }}${value} onKeyDown={(e) => { ${enter} }} />`;
            out.push(slot.shownWhen ? `{(${shownJsx(slot.shownWhen)}) && ${input}}` : input);
            return;
        }
        const inner = [];
        for (const child of template.anatomy.filter(c => c.parent === slot.id)) emitSlot(child, inner);
        for (const part of parented(slot.id)) inner.push(framePartJsx(part));
        // A multiple Cascader's chips: each path its value lists, by the last label, closing that path.
        if (cascade?.chips && slot.id === cascade.chips.box) {
            const looks = Object.entries(cascade.chips.modes).filter(([, mode]) => mode !== undefined).map(([prop, mode]) => ` ${prop}=${JSON.stringify(mode)}`).join('');
            const off = template.props.disabled ? 'disabled' : 'false';
            inner.push('{many && chosenPaths.map(p => (', '  <span key={C.keyOf(p)} style={{ display: \'contents\' }} onClick={(e) => e.stopPropagation()}>', `    <${cascade.chips.name} label={C.labelsOf(options ?? [], p).slice(-1)[0] as string}${looks} size={CHIP_SIZES[size ?? ""]} closable={!(${off})} onClose={() => toggleCheck(p)} />`, '  </span>', '))}');
        }
        // The chips of the chosen options, each closing its own; the click stays out of the trigger.
        if (choice?.chips && slot.id === choice.chips.box) {
            const off = template.props.disabled ? 'disabled' : 'false';
            const looks = Object.entries(choice.chips.modes).filter(([, mode]) => mode !== undefined).map(([prop, mode]) => ` ${prop}=${JSON.stringify(mode)}`).join('');
            const { count, length, name } = choice.chips;
            const tag = `${looks} size={CHIP_SIZES[size ?? ""]}`;
            // Past the count the rest hide behind one chip; past the length a chip's text is cut.
            const listed = count === undefined ? 'chosen' : `(${count} > 0 ? chosen.slice(0, ${count}) : chosen)`;
            // A chip's text: the option's label, or its optionLabelProp key.
            const src = renamesOf(template, choice) ? 'labelOf(o)' : 'o.label';
            const label = length === undefined ? `${src} as string` : `${length} > 0 && typeof ${src} === "string" && (${src} as string).length > ${length} ? \`\${(${src} as string).slice(0, ${length})}...\` : ${src} as string`;
            inner.push(`{${listed}.map(o => (`, `  <span key={\`\${o.value}-\${closes}\`} style={{ display: 'contents' }} onClick={(e) => e.stopPropagation()}>`, `    {tagRender ? tagRender({ value: o.value, label: o.label, closable: !(${off}), onClose: () => drop(o.value) }) : <${name} label={${label}}${tag} closable={!(${off})} onClose={() => drop(o.value)} />}`, '  </span>', '))}');
            if (count !== undefined) inner.push(`{${count} > 0 && chosen.length > ${count} && <${name} label={\`+ \${chosen.length - ${count}} ...\`}${tag} closable={false} />}`);
        }
        // A content slot named by this container is drawn in it, after its anatomy layers (as Play draws it).
        for (const { prop, slot: content } of slotPropsOf(template).filter(p => p.slot.parent === slot.id)) inner.push(contentSlotJsx(template, prop, content));
        // A swap icon with no canvas layer is drawn from its component prop, like a managed slot's icon, gated by its show and its swap state.
        for (const def of swapDefsOf(template, slot.id)) {
            if (def.slot === undefined || template.anatomy.some(s => s.id === def.slot && s.managed)) continue;
            const conds = [...(typeof def.show === 'string' ? [def.show] : def.show === undefined ? [] : [shownJsx(def.show)]), swapCondJsx(def.swap)];
            inner.push(`{${conds.join(' && ')} && <span className="${template.id}-${def.slot}">{${def.component}${roleGlyphFallback(def)}}</span>}`);
        }
        // A container that is a content slot holds what its prop is given; with nothing given it draws its starting layers.
        for (const w of fieldWritersOf(template).filter(w => w.field === 'imageFill' && w.key === slot.id)) inner.unshift(`{${w.prop}Video && ${videoJsx(w.prop)}}`);
        // A chart's plot and legend frames hold what the chart draws from its props (charts/chart-export.js).
        if (template.chart && slot.id === template.chart.plot) inner.push(chartMarksJsx);
        // A slider's marks: each label at its point, as the studio's sync places it (half a thumb in, then its share of the room the thumb leaves).
        if (template.slider?.marks && [template.slider.marks.box, template.slider.marks.boxV].includes(slot.id)) inner.push(sliderMarksJsx(template, slot.id === template.slider.marks.boxV));
        // A thumb's value bubble (antd's Slider tooltip): the first thumb says the start, the other the value.
        const tip = template.slider?.tip, thumbs = template.slider ? [template.slider.parts, template.slider.partsV ?? []].flatMap(p => [p[1], p[3]]).filter(Boolean) : [];
        if (tip && thumbs.includes(slot.id)) inner.push(`{${tip.when} && <span className="${template.id}-tip">{tipLabel(${tip.format}, ${[template.slider.parts[1], template.slider.partsV?.[1]].includes(slot.id) ? template.slider.start : template.slider.value})}</span>}`);
        // A line of blocks (antd's Progress steps): as many as the count, the first ones the value fills on.
        if (template.segments && slot.id === template.segments.box) inner.push(`{Array.from({ length: Math.max(0, Math.floor(Number(${template.segments.count}) || 0)) }, (_, i) => <span key={i} className="${template.id}-segment" data-on={i < segmentsOn(${template.segments.count}, ${template.segments.value}) || undefined} />)}`);
        // And a dot on the rail at each mark, before the thumb (under it).
        if (template.slider?.marks && [template.slider.rail, template.slider.railV].includes(slot.id)) {
            const standing = slot.id === template.slider.railV, thumbClass = `${template.id}-${(standing ? template.slider.partsV : template.slider.parts)[3]}`;
            const at = inner.findIndex(line => line.includes(`className="${thumbClass}"`));
            inner.splice(at < 0 ? inner.length : at, 0, sliderDotsJsx(template, standing));
        }
        if (template.chart && Object.values(template.chart.legends).includes(slot.id)) inner.push(chartEntriesJsx);
        for (const c of composed.filter(c => c.slot.parent === slot.id)) inner.push(composedJsx(template, c));
        // The "+N" holds the hidden children in its popover panel (antd's max.popover), shown on hover by the stylesheet.
        const popover = maxedOf(template)?.box === slot.id ? maxedOf(template).popover : undefined;
        if (popover) inner.push(`{${popover.when} && <div className="${template.id}-${popover.panel}">{Children.toArray(${maxedOf(template).prop}).slice(Number(${maxedOf(template).max}))}</div>}`);
        const boxSlot = slotPropsOf(template).find(p => boxesOf(p.slot).includes(slot.id));
        const body = (choice && boxSlot?.slot === choice.slot) || (cascade && boxSlot?.slot === cascade.slot) ? [`{items ?? ${placedBoxes.get(boxSlot.slot.id) ?? 'children'} ?? (<>`, ...inner, '</>)}'] : rows.some(r => r.slot === boxSlot?.slot) ? [`{rowItems ?? (<>`, ...inner, '</>)}'] : boxSlot?.slot.between ? betweenJsx(boxSlot) : boxSlot ? (boxSlot.slot.separator?.orient === undefined ? [`{${boxSlot.slot.maxBy ? maxedChildrenJsx(maxedOf(template)) : placedBoxes.get(boxSlot.slot.id) ?? boxSlot.prop} ?? (<>`, ...inner, '</>)}'] : [`{separated(${boxSlot.prop}, ${boxSlot.slot.separator.prop}) ?? (<>`, ...inner, '</>)}']) : inner;
        const indented = body.map(line => line.split('\n').map(l => '  ' + l).join('\n')).join('\n');
        const tagName = boxSlot?.slot.between?.kind !== undefined ? 'ol' : 'div';
        // A container a toggleState press names is focusable, as its Play element is (groupPressAttrsOf).
        const focusable = !boxSlot && (template.press ?? []).some(p => p.slot === slot.id && p.toggleState !== undefined) ? ' tabIndex={0} onKeyDown={(e) => { if ((e.key === "Enter" || e.key === " ") && e.target === e.currentTarget) { e.preventDefault(); e.currentTarget.click(); } }}' : '';
        const popupClick = controlledPopups(template).some(p => popupBoxOf(template, p) === slot.id) ? ' onClick={onPopupClick}' : '';
        const div = `<${tagName} className="${template.id}-${slot.id}"${popupClick}${pressHandlerJsx(template, slot)}${focusable}${uploadAreasOf(uploadOf(template)).includes(slot.id) ? uploadAreaJsx(disabledAttr) : ''}${statusPickOf(template)?.box === slot.id ? statusPickJsx(statusPickOf(template)) : ''}${fillKeysOf(template)?.box === slot.id ? fillKeysJsx(fillKeysOf(template)) : ''}>\n${indented}\n</${tagName}>`;
        // The "+N" of a maxed box stands only while it hides some of what it is given.
        const maxed = maxedOf(template)?.box === slot.id ? maxedOf(template) : undefined;
        if (maxed) { out.push(`{${maxed.prop} !== undefined && Number(${maxed.max}) > 0 && Children.count(${maxed.prop}) > Number(${maxed.max}) && ${div}}`); return; }
        out.push(slot.shownWhen ? `{(${shownJsx(slot.shownWhen)}) && ${div}}` : div);
    }
    for (const slot of template.anatomy.filter(s => !s.parent)) {
        if (slot.kind !== 'frame') { emitSlot(slot, children); continue; }
        emitContainer(slot, children);
    }
    if (!framePlaced) children.push(...rooted.filter(part => !part.side).map(part => framePartJsx(part)));
    // A content slot is an element of the component, after the other layers in schema order: drawn when its prop holds something, always with showEmpty.
    for (const { prop, slot } of slotPropsOf(template).filter(p => p.slot.parent === undefined && !boxesOf(p.slot).length)) children.push(contentSlotJsx(template, prop, slot));
    for (const w of fieldWritersOf(template).filter(w => w.field === 'imageFill' && w.key === 'root')) children.unshift(`{${w.prop}Video && ${videoJsx(w.prop)}}`);
    if (template.preview) children.push(previewJsx(template));
    const { attrs: tagAttrs, blockClickProps } = template.element;
    // An element whose tag follows a mode (a Title's level) is a local `Tag` read from the mode's id; any other has its fixed tag.
    const tag = tagMap || template.element.codeProps || template.element.link ? 'Tag' : template.element.tag;
    const fixedTag = template.element.tag;
    const dims = variableProps(template).map(([prop]) => prop);
    const attrs = [
        ...Object.entries(tagAttrs).filter(([key]) => !(key === 'type' && template.element.typeProp)).map(([key, value]) => `${key === 'tabindex' ? 'tabIndex' : key}=${key === 'tabindex' ? `{${Number(value)}}` : `"${value}"`}`),
        ...(template.element.typeProp ? [`type={${template.element.typeProp}}`] : []),
        `className={['${template.id}', className].filter(Boolean).join(' ')}`,
        // A popup measures the root through its own ref, so both refs are set.
        (template.popups ?? []).some(popupRef) ? 'ref={(el: HTMLElement | null) => { rootRef.current = el; if (typeof ref === "function") ref(el as never); else if (ref) ref.current = el as never; }}' : 'ref={ref}',
        template.element.codeProps ? `style={{ ${varsExpr ? `...${varsExpr}, ` : ''}flex, ...style } as CSSProperties}` : varsExpr ? `style={{ ...${varsExpr}, ...style } as CSSProperties}` : 'style={style}',
        ...(template.element.link ? [`{...(href${disabledProp ? ` && !(${disabledProp})` : ''} ? { href, target, rel: target === "_blank" ? "noopener noreferrer" : undefined } : undefined)}`, 'data-block={block || undefined}'] : []),
        // A link has no href while it is disabled.
        ...(template.element.hrefProp ? [`href={${disabledProp ? `${disabledProp} ? undefined : ` : ''}${template.element.hrefUnless ? `${template.element.hrefUnless} ? undefined : ` : ''}${template.element.hrefProp} || undefined}`] : []),
        // Where the link opens: written only while it has an href, and a new tab never gets the opener.
        ...(template.element.targetProp ? [`target={${template.element.targetProp} === "_self" ? undefined : ${template.element.targetProp}}`, `rel={${template.element.targetProp} === "_blank" ? "noopener noreferrer" : undefined}`] : []),
        ...(template.interaction?.wave ? ['data-wave'] : []),
        ...(template.interaction?.wave && !template.events.some(event => event.name === 'onClick') ? ['onClick={(e) => { if (blocked) return; waveDown(e.currentTarget); }}'] : []),
        ...(template.interaction?.wave ? [`onAnimationEnd={(e) => { if (e.animationName === '${WAVE_KEYFRAMES}') e.currentTarget.removeAttribute('data-wave-on'); }}`] : []),
        ...dims.map(dim => `data-${dim}={${dim}}`),
        ...(themed ? ['data-theme={theme}'] : []),
        // A persistent state the stylesheet selects as an attribute (`[data-checked]`) is written from its prop.
        ...stateAttributesOf(template).map(({ attr, prop }) => `${attr}={${prop} || undefined}`),
        // A local interaction state is the root's own: written from the local, absent while false, so the stylesheet can follow it.
        ...toggleStatesOf(template).map(state => `${localAttrOf(state)}={${state} || undefined}`),
        // A hover popup opens on the pointer or the focus inside its root and closes when both leave.
        ...(template.popups ?? []).filter(p => p.openOn === 'hover').flatMap(p => { const set = `set${p.state[0].toUpperCase()}${p.state.slice(1)}`; return [`onMouseEnter={() => ${set}(true)}`, `onMouseLeave={() => ${set}(false)}`, `onFocus={() => ${set}(true)}`, `onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) ${set}(false); }}`]; }),
        ...(popupPlacementOf(template) ? [`data-popup-placement={${popupPlacementOf(template).prop}}`] : []),
        // A filtered column says so (its funnel takes the active colour); the host keeps which values are chosen.
        ...(template.filter ? ['data-filtered={filtered || undefined}'] : []),
        // A picture a click previews over the window while its prop holds.
        // A picture that loads with a placeholder shows its fill until it is there.
        ...(template.loading ? [`data-image-loading={(${template.loading.placeholder} && ${template.loading.src} && imageState === 'loading') || undefined}`] : []),
        ...(template.preview ? [
            `data-preview-src={${template.loading?.src === 'src' ? 'imageShown' : 'src'} || undefined}`,
            `onClick={(e) => { if (!${template.preview.when}) return; const group = e.currentTarget.closest("[data-image-group]"); const all = group ? Array.from(group.querySelectorAll<HTMLElement>("[data-preview-src]")) : [e.currentTarget]; setPreviewSources(all.map(el => el.dataset.previewSrc ?? "")); setPreviewIndex(Math.max(0, all.indexOf(e.currentTarget))); setPreviewOpen(true); }}`,
        ] : []),
        // An enum the stylesheet reads from the root (a glyph that follows it: a form control's feedback).
        ...Object.entries(template.props).filter(([, def]) => def.dataAttr === true).map(([name]) => `data-${kebabCase(name)}={${name}}`),
        ...triggerByAttrs(template),
        ...(template.popups ?? []).filter(p => p.align !== undefined).map(p => `data-popup-align={${p.align}}`),
        ...(template.popups ?? []).filter(p => p.matchProp !== undefined).map(p => `data-popup-fit={!${p.matchProp} || undefined}`),
        ...(template.popups ?? []).filter(p => p.arrowIf !== undefined).map(p => `data-no-arrow={!${p.arrowIf} || undefined}`),
        ...(template.popups ?? []).filter(p => p.centerIf !== undefined).map(p => `data-point-center={${p.centerIf} || undefined}`),
        // A toggle control says its state to assistive technology: true, false, or mixed while the state it clears holds.
        ...(template.notice?.pauseOnHover ? [`data-notice-pause={${template.notice.pauseOnHover} || undefined}`] : []),
        ...(template.toggle ? [`aria-${template.toggle.aria ?? 'checked'}={${template.toggle.clears ? `${template.toggle.clears} ? "mixed" : ` : ''}${template.toggle.prop} ? "true" : "false"}`] : []),
        ...sliderAttrs(template),
        ...countedAttrs(counted),
        ...(template.ratio?.double ? [`data-${kebabCase(template.ratio.double)}={${template.ratio.double} || undefined}`] : []),
        ...[...new Set(fieldWritersOf(template).filter(w => w.field === 'layout' || w.field === 'layoutReverse' || w.field === 'justify').map(w => w.prop))].map(prop => `data-${prop}={${prop}}`),
        ...rootSizingWritersOf(template).filter(w => !fieldWritersOf(template).some(f => (f.field === 'layout' || f.field === 'layoutReverse' || f.field === 'justify') && f.prop === w.prop)).map(w => template.props[w.prop].type === 'boolean' ? `data-${kebabCase(w.prop)}={${w.prop} || undefined}` : `data-${w.prop}={${w.prop}}`),
        ...hideAttrsOf(template),
        ...fieldWritersOf(template).filter(w => ROW_BREAKPOINT_FIELDS.includes(w.field)).map(w => `data-${kebabCase(w.prop)}={${w.prop} === 'inherit' ? undefined : ${w.prop}}`),
        ...imageFitPropsOf(template).map(prop => `data-${prop}={${prop} ? "" : undefined}`),
        ...imageFitPropsOf(template).flatMap(prop => [`data-${prop}-fit={${prop}Fit}`, `data-${prop}-scale={${prop}Scale}`, `data-${prop}-rotate={${prop}Rotate}`, `data-${prop}-filter={${prop}Filter}`, `data-${prop}-video={${prop}Video}`, `data-${prop}-crop={${prop}Crop ? "" : undefined}`]),
        ...fillSurfaceKeys(template).map(key => `data-${key}Fill={${key}Fill}`),
        ...fillSurfaceKeys(template).map(key => `data-${key}-gradient={${key}Gradient ? "" : undefined}`),
        ...fillSurfaceKeys(template).map(key => `data-${key}-pattern={${key}Pattern ? "" : undefined}`),
        // The text styles are data attributes the stylesheet draws: italic, each decoration line, and a line clamp while it has a count.
        ...fieldWritersOf(template).filter(w => w.field === 'fontStyle' || w.flag !== undefined).map(w => `data-${kebabCase(w.prop)}={${w.prop} || undefined}`),
        ...fieldWritersOf(template).filter(w => w.field === 'fillColor').map(w => `data-${kebabCase(w.prop)}={${w.prop} ? '' : undefined}`),
        ...fieldWritersOf(template).filter(w => w.field === 'textTruncate' || w.field === 'layoutWrap' || w.field === 'wrapReverse').map(w => `data-${kebabCase(w.prop)}={${w.prop} || undefined}`),
        ...(ml ? [`data-${kebabCase(ml.resize)}={${ml.resize}}`, `data-${kebabCase(ml.autoSize)}={${ml.autoSize} || undefined}`] : []),
        // A prop that aligns the row's content to the end says which end as a data attribute (a Switch's handle).
        ...fieldWritersOf(template).filter(w => w.field === 'primaryAlign').map(w => `data-${w.prop}-align={${alignExprOf(w)}}`),
        // A prop that aligns the row's content on the cross axis (top or centre) says which as a data attribute (an Alert with a description).
        ...fieldWritersOf(template).filter(w => w.field === 'counterAlign').map(w => `data-${w.prop}-cross={${alignExprOf(w)}}`),
        ...fieldWritersOf(template).filter(w => w.field === 'textAlign').map(w => `data-${w.prop}-text={${alignExprOf(w)}}`),
        // Only some elements have a `disabled` attribute; any other root says it with aria-disabled (and the schema's state pseudo selects on it).
        ...(ctl || !disabledAttr ? [] : [DISABLEABLE.has(template.element.link ? fixedTag : tag) ? `disabled={${disabledAttr}}` : `aria-disabled={${disabledAttr} || undefined}`]),
        // A root whose click a prop blocks says so, so the loading rule (see dimRules) matches in Play and in the export alike.
        ...(blockClickProps.length ? ['data-blocked={blocked || undefined}'] : []),
        ...template.events.map(event => `${DOM_EVENT[event.name]}={${event.name === 'onClick' && heldToggleOf(template) ? `blocked ? undefined : (e) => { flip(e); onClick?.(e);${template.interaction?.wave ? ' waveDown(e.currentTarget);' : ''} }` : event.name === 'onClick' ? (template.interaction?.wave ? 'blocked ? undefined : (e) => { if (onClick) onClick(e); waveDown(e.currentTarget); }' : 'blocked ? undefined : onClick') : event.name}}`),
        // Space presses a toggle that is not a button, as the native input antd draws does.
        ...(heldToggleOf(template) && tag !== 'button' ? ['onKeyDown={(e) => { if (e.key === " ") { e.preventDefault(); e.currentTarget.click(); } }}'] : []),
        '{...rest}',
        ...(template.search ? searchHandlers(template) : []),
    // An attribute two rules both write (a marker state's attribute that a wrap writer also says) is written once: JSX takes no attribute twice.
    ].filter((attr, i, all) => { const name = /^([\w-]+)=/.exec(attr)?.[1]; return !name || all.findIndex(a => /^([\w-]+)=/.exec(a)?.[1] === name) === i; });
    const indent = (/** @type {string} */ text, /** @type {number} */ n) => text.split('\n').map(line => ' '.repeat(n) + line).join('\n');
    const [attrType, elementType] = ELEMENT_TYPES[fixedTag] ?? ['HTMLAttributes', `HTMLElementTagNameMap['${fixedTag}']`];
    const renamed = new Set([...(keyed ? keyedRenames(keyed) : []), ...(counted ? [counted.prop, ...(counted.sizer ? [counted.sizer.prop] : [])] : []), ...(picker ? picker.renamed : []), ...(table ? tableRenamed(table) : []), ...(tree ? treeRenamed(tree) : []), ...(template.formField ? [template.formField.children] : [])]);
    const allParams = [...params, ...slotPropsOf(template).map(s => (renamed.has(s.prop) ? `${s.prop}: ${s.prop}Prop` : s.prop)), ...(template.element.codeProps ? ['component', 'flex'] : []), ...(template.element.link ? ['href', 'target', 'block'] : []), ...(template.element.wraps ? ['loading = true', 'children'] : []), 'className', 'style', '...rest'];
    const needsFilled = (template.slots ?? []).some(slot => slot.showEmpty !== true);
    // A template with sub-components is exported as the component with them on it, which needs the plain one under its own name first.
    const local = template.subcomponents?.length ? `${name}Base` : null;
    return [
        // shortcut: the embedded chart code is untyped JavaScript, so its file is not checked inside; the props type stays. Type it when the chart code is.
        ...(chartSizes ? ['// @ts-nocheck'] : []),
        ...propsTypeOf(template, name, elementType, attrType, themed, callbacks, composed, rows, choice, code, formStatus, cascade, keyed, counted, picker, table, tree),
        ...(tagMap ? [`const TAGS: Record<string, string> = ${JSON.stringify(tagMap)};`, ''] : []),
        `${local ? `const ${local}` : `export const ${name}`} = forwardRef<${elementType}, ${name}Props>(function ${name}({ ${allParams.join(', ')} }, ref) {`,
        `  const blocked = ${blockClickProps.join(' || ') || 'false'};`,
        ...(tagMap ? [`  const Tag = (TAGS[${template.element.tagBy.prop} ?? ""] ?? ${JSON.stringify(fixedTag)}) as '${fixedTag}';`] : []),
        ...(template.element.codeProps ? [`  const Tag = (component ?? '${fixedTag}') as '${fixedTag}';`] : []),
        ...(template.element.link ? [`  const Tag = (href && !${disabledAttrOf(template) || 'false'} ? 'a' : '${fixedTag}') as '${fixedTag}';`] : []),
        ...statusLines,
        ...heldLines,
        ...ruleLines,
        ...derivedLines,
        ...controlLines,
        ...dismissLines,
        ...keyLines,
        ...afterLines,
        ...localLines,
        ...reportLines,
        ...dismissExitLines,
        ...(template.element.wraps ? ['  if (loading === false) return <>{children}</>;'] : []),
        ...(uploadOf(template) ? uploadLines(uploadOf(template), disabledAttr) : []),
        ...(chartSizes ? chartBodyLines(template.chart, chartSizes.dimension, chartSizes.fallback) : []),
        '  return (',
        `    <${tag}`,
        ...attrs.map(attr => `      ${attr}`),
        '    >',
        ...children.map(child => indent(child, 6)),
        `    </${tag}>`,
        '  );',
        '});',
        ...subcomponentLines(template, name),
        ...(keyed ? keyedModuleLines(keyed) : []),
        ...(picker ? pickerModuleLines(picker) : []),
        ...(table ? [...tableModuleLines(table), ...tableTypeLines(name)] : []),
        ...(tree ? [...treeModuleLines(tree), ...treeTypeLines(name)] : []),
        ...(counted ? countedModuleLines(counted, counted.slot.window ? [typedSource('countOfPages', 'count: number'), typedSource('clampPage', 'count: number, page: number'), `${typedSource('pageWindowOf', 'count: number, page: number')}`] : []) : []),
        ...noticeApiLines(template, name),
        ...(chartSizes ? ['', ...chartModuleLines(template.id, template.chart, chartSizes.lengths)] : []),
        ...(controlOf(template)?.number ? ['', `const commitNumber = ${typedSource('commitNumber', 'typed: string, committed: string, { min, max, precision }: { min: number | null; max: number | null; precision: number | null }')};`] : []),
        ...((template.press ?? []).some(p => p.resize) ? [
            '',
            `const resizeLimits = ${typedSource('resizeLimits', '{ minHeight, maxHeight }: { minHeight: string; maxHeight: string }, boxHeight: number, fieldHeight: number').replace('const px = text =>', 'const px = (text: string) =>')};`,
            `const resizeHeight = ${EXPORT_SOURCES.resizeHeight.replace('(height, dy, { min, max })', '(height: number, dy: number, { min, max }: { min: number; max: number })')};`,
            `const startResizeDrag = ${typedSource('startResizeDrag', 'box: Element, startY: number, computedOf: (el: Element) => CSSStyleDeclaration').replace('(y) =>', '(y: number) =>').replace('y => {', '(y: number) => {').replace("box.querySelector('textarea')", "box.querySelector('textarea')")};`,
        ] : []),
        ...(uploadOf(template) ? ['', typedSource('accepts', 'file: File, accept: string')] : []),
        ...(timerOf(template) ? ['', typedSource('durationLabel', 'ms: number, format: unknown')] : []),
        ...(template.interaction?.wave ? ['', 'function waveDown(el: (HTMLElement & { disabled?: boolean }) | null) {', "  if (!el || el.disabled) return;", "  el.removeAttribute('data-wave-on');", '  void el.offsetWidth;', "  el.setAttribute('data-wave-on', '');", '}'] : []),
        ...(placedBoxes.size ? PLACED_LINES : []),
        ...(nodeSeparatorOf(template) === undefined ? [] : ['', 'function separated(node: ReactNode, separator: ReactNode): ReactNode {', '  return separator && node != null ? Children.toArray(node).map((item, i) => <Fragment key={i}>{i > 0 && separator}{item}</Fragment>) : node;', '}']),
        ...(needsFilled ? ['', 'function filled(node: ReactNode): boolean {', `  return Array.isArray(node) ? node.some(filled) : node !== undefined && node !== null && typeof node !== 'boolean' && node !== '';`, '}'] : []),
        ...(template.slider?.marks ? ['', typedSource('parseMarks', 'text: unknown')] : []),
        ...(template.slider?.tip ? ['', typedSource('tipLabel', 'format: unknown, value: unknown')] : []),
        ...(template.slider ? ['',
            typedSource('sliderSnap', 'share: number, { min, max, step, marks = [] }: { min: number; max: number; step: number; marks?: number[] }'),
            typedSource('sliderValueAt', '{ x, left, width, thumb, range, second, min, max, step, marks }: { x: number; left: number; width: number; thumb: number; range: boolean; second: boolean; min: number; max: number; step: number; marks?: number[] }'),
            typedSource('sliderKeyNext', 'key: string, now: number, { min, max, step, marks = [] }: { min: number; max: number; step: number; marks?: number[] }'),
        ] : []),
        ...(percentTextOf(template) ? ['', typedSource('percentLabel', 'format: unknown, percent: unknown')] : []),
        ...(template.segments ? ['', typedSource('segmentsOn', 'count: unknown, percent: unknown')] : []),
        ...((template.parts ?? []).some(p => p.arc && (p.arc.sweepBy !== undefined || p.arc.capBy !== undefined || p.arc.gapBy !== undefined)) ? ['', typedSource('ringSectorPath', 'size: number, start: number, ratio: number, share: unknown, span: number, cap: unknown')] : []),
        ...((template.parts ?? []).some(p => p.arc?.gapBy !== undefined) ? ['', typedSource('gapArc', 'degree: unknown, position: unknown')] : []),
        ...(template.ratio ? ['', 'function ratioShare(from: number, to: number, min: number, max: number): number {', '  const at = (v: number) => (max - min > 0 && Number.isFinite(v) ? Math.min(1, Math.max(0, (v - min) / (max - min))) : 0);', '  return Math.max(0, at(to) - at(from));', '}'] : []),
        ...((template.popups ?? []).some(popupKeys) ? ['', typedSource('nextOption', 'current: number, key: string, enabled: boolean[]')] : []),
        '',
        ...fillHelpers(),
    ].join('\n');
}

/** An embedded function with its parameters typed: the generated source's own first parameter list is replaced. */
function typedSource(key, params) {
    const source = EXPORT_SOURCES[key];
    const head = source.slice(0, source.indexOf(') {') + 1);
    return source.replace(head, `${head.slice(0, head.indexOf('('))}(${params})`);
}

/**
 * The sizes a chart's export draws with: the number of each length token (template.chart.lengths, by role) in every mode of the dimension they follow. Null for a template
 * that is no chart, or while that dimension is unbound (the stylesheet reports it).
 */
function chartSizesOf(template, binding, variables) {
    if (!template.chart) return null;
    const token = template.chart.lengths.plotW;
    const dimension = dimensionOfGroup(Object.keys(template.tokens).find(g => template.tokens[g].includes(token)), template.props);
    const modes = (variables.collections || []).find(c => c.id === binding.variables[dimension])?.modes ?? [];
    if (!modes.length) return null;
    const props = resolveProps(template, {});
    const lengthsIn = mode => {
        const vars = previewOf(template, binding, { [dimension]: mode }, variables, props, 'default').vars;
        return Object.fromEntries(Object.entries(template.chart.lengths).map(([role, name]) => [role, parseFloat(vars[cssVarOf(template.id, name)]) || 0]));
    };
    const named = template.props[dimension].defaultMode;
    const fallback = modes.find(m => m.name.toLowerCase() === String(named).toLowerCase()) ?? modes[0];
    return { dimension, fallback: fallback.id, lengths: Object.fromEntries(modes.map(m => [m.id, lengthsIn(m.id)])) };
}

/**
 * A style object as CSS declaration lines: camelCase names become kebab-case, in the object's order.
 * @param {Record<string, string>} style
 * @returns {string[]}
 */
const cssDecls = style => Object.entries(style).map(([prop, value]) => '  ' + prop.replace(/[A-Z]/g, c => '-' + c.toLowerCase()) + ': ' + value + ';\n');

/**
 * A `shownWhen` condition as a JSX expression over the component's props, the same test conditionHolds makes on the canvas.
 * @param {any} cond
 * @returns {string}
 */
/**
 * The JSX clause a swap def adds to its element's gate: the local state it swaps by, negated for the side shown while the state is off.
 * @param {{ by: string | object, is?: unknown }} swap
 */
function swapCondJsx(swap) {
    const shown = typeof swap.by === 'string' ? swap.by : shownJsx(swap.by);
    return swap.is === false ? (typeof swap.by === 'string' ? `!${shown}` : `!(${shown})`) : shown;
}

function shownJsx(cond) {
    if (cond.all) return cond.all.map(c => `(${shownJsx(c)})`).join(' && ');
    if (cond.any) return cond.any.map(c => `(${shownJsx(c)})`).join(' || ');
    if ('is' in cond) return `${cond.prop} === ${JSON.stringify(cond.is)}`;
    const text = `String(${cond.prop} ?? "")`;
    return cond.empty ? `${text} === ""` : `${text} !== ""`;
}

/**
 * One rule per node the display mapping styles from a token: each mapped property is written to its CSS property, reading the
 * token's custom property. Literal sources (width, text) are not CSS and are written by the component.
 * @param {import('../templates/schema.js').TemplateSchema} template
 */
/**
 * A box's four side widths as inset bands, one per side, each at its own width token: a template that maps every side width gets its bottom from the bottom
 * token, so a persistent state that swaps one side (a card tab's bottom edge) moves it. Null when the template maps fewer than four sides.
 * @param {any} template
 * @param {Record<string, string>} props the display mapping of the box
 * @returns {string | null}
 */
function sideBandsOf(template, props) {
    const sides = ['strokeTopWidth', 'strokeRightWidth', 'strokeBottomWidth', 'strokeLeftWidth'];
    if (!sides.every(s => props[s])) return null;
    const v = s => `var(${cssVarOf(template.id, props[s])})`, color = `var(${cssVarOf(template.id, props.stroke)})`;
    return [`inset 0 ${v('strokeTopWidth')} 0 0 ${color}`, `inset calc(-1 * ${v('strokeRightWidth')}) 0 0 0 ${color}`, `inset 0 calc(-1 * ${v('strokeBottomWidth')}) 0 0 ${color}`, `inset ${v('strokeLeftWidth')} 0 0 0 ${color}`].join(', ');
}

/** The root's sides in CSS order (top, right, bottom, left), each with the display key of its width. */
const ROOT_SIDES = [['top', 'strokeTopWidth'], ['right', 'strokeRightWidth'], ['bottom', 'strokeBottomWidth'], ['left', 'strokeLeftWidth']];
/** The sides each padding token pads. */
const PADDING_SIDES = { paddingX: ['left', 'right'], paddingY: ['top', 'bottom'], paddingStart: ['left'], paddingEnd: ['right'] };
/** Whether the root maps a width token to each of its four sides. */
const rootSidesOf = template => ROOT_SIDES.every(([, s]) => template.display.root?.[s] !== undefined);

/** The one side a root draws its stroke on (a bar's bottom line), or undefined for a stroke on every side. */
const rootSideOf = master => ['left', 'top', 'right', 'bottom'].includes(master.strokeSides) ? master.strokeSides : undefined;

function rootBorderWidthOf(master) {
    return typeof master.strokeWidth === 'number' && master.strokeWidth > 0 ? master.strokeWidth : 0;
}
/**
 * Whether a root with no padding of its own draws its solid, uniform stroke as an inset outline: a border would add its width to the box, which the
 * canvas does not (its stroke takes no room), and the padding cannot compensate for a root that has none. Roots with padding keep the border.
 * @param {any} template
 * @param {any} master
 */
export function insetOutlineOf(template, master) {
    const root = template.display.root ?? {};
    return 'stroke' in root && !('shadow' in root) && !('paddingX' in root) && !('paddingY' in root) && lineStyleOf(master) === 'solid' && master.strokeSides === undefined && (rootBorderWidthOf(master) > 0 || stateSwaps(template, 'root', 'strokeWidth'));
}
function displayRules(template, master, childrenOf, geometry) {
    const tokens = Object.values(template.tokens).flat();
    const entry = labelEntryOf(master.id, childrenOf, master);
    // Every layer under the master with the frame that holds it, for the text part each display key draws from.
    const at = (id, parent) => (childrenOf(id) ?? []).flatMap(c => [{ node: c, parent }, ...at(c.id, c)]);
    const under = at(master.id, master);
    // A text part lays out from its own layer: only the value/label fills the row, the rest hug, as on the canvas
    // and in Play. A canvas part matches by marker, an affix text by name; a key with no layer keeps the label layout.
    // A managed text slot has no layer on the master: it lays out as the layer an instance gets (it fills when its slot says so, else it hugs).
    const managedEntry = key => {
        const slot = template.anatomy.find(s => s.id === key && s.managed && s.kind !== 'icon' && s.kind !== 'glyph');
        // A text in a container is laid out in that container (a Card's title in its row), not in the root.
        const holder = slot?.parent === undefined ? master : under.find(({ node: c }) => c.behavior?.group === slot.parent)?.node ?? managedBox(slot.parent) ?? master;
        return slot ? { node: managedTextLayer(template, key, resolveProps(template, {}), { id: key, parentId: master.id }), parent: holder } : undefined;
    };
    // A managed container has no layer on the master unless its condition holds at the sample props: it is laid out as the layer an instance gets.
    const managedBox = key => (template.anatomy.some(s => s.id === key && s.managed && s.kind === 'frame') ? managedContainerLayer(template, key, resolveProps(template, {}), { id: key, parentId: master.id }) : undefined);
    const entryFor = key => under.find(({ node: c }) => c.behavior?.part === key)
        ?? under.find(({ node: c }) => c.type === 'text' && c.name === key && !c.behavior?.part && !c.behavior?.slot)
        ?? managedEntry(key)
        ?? entry;
    // Every template has a root rule (its layout, alignment and width), whether or not a token is drawn on the root.
    return Object.entries({ root: {}, ...template.display }).map(([key, props]) => {
        const kind = targetKindOf(template, key);
        // The root lays its label and its icon slots out like the canvas auto layout frame. Play draws the same rules
        // with display:flex (a real element in its parent's layout); the export is inline-flex so a hug Button keeps its
        // natural width. The label keeps its own width and alignment from its layer.
        const decls = kind === 'glyph' ? ['  display: block;\n', '  flex-shrink: 0;\n', ...(template.anatomy.find(s => s.id === key)?.spin ? [`  animation: ${spinAnimation(template.anatomy.find(s => s.id === key).spin)};\n`] : [])] : key === 'root'
            ? [`  display: ${template.rootBlock ? 'flex' : 'inline-flex'};\n`, '  box-sizing: border-box;\n', ...cssDecls(rootLayoutOf(master, 0)), ...(!template.rootBlock && rootClassWidth(master) !== null ? [`  width: ${rootClassWidth(master)}px;\n`] : [])]
            : kind === 'text' ? cssDecls(labelLayoutOf(entryFor(key)?.node, entryFor(key)?.parent ?? master)) : [];
        // A heading has margins of the browser's own, which the canvas does not draw.
        if (key === 'root' && Object.values(template.element.tagBy?.tags ?? { '': template.element.tag }).some(tag => /^(h[1-6]|p)$/.test(tag))) decls.push('  margin: 0;\n');
        // A container pinned to the right edge is out of the flow: it starts on the box's top border line (the padding box starts inside the border, so top is minus the border)
        // and its height is the box's height token, so it is as tall as the box at every Size mode.
        const pinned = template.anatomy.find(s => s.id === key && s.edge === 'right');
        if (pinned) decls.push('  position: absolute;\n', ...(pinned.centred === true ? ['  top: 50%;\n', '  transform: translateY(-50%);\n'] : [`  top: calc(-1 * var(${cssVarOf(template.id, template.display.root.strokeWidth)}));\n`]), '  right: 0;\n');
        // A lifted part (see LIFT_NODE) is out of its container's flow: centred across the container's size token and on the ring's middle (ringMiddleOffset). The container is the positioning box.
        const lifted = template.parts?.find(p => p.id === key && p.lift !== undefined);
        if (lifted) {
            const box = `var(${cssVarOf(template.id, template.display[lifted.parent].size)})`, self = `var(${cssVarOf(template.id, template.display[key].size)})`;
            if (lifted.lift.orbit) {
                const c = orbitCentre(lifted.lift.orbit);
                decls.push('  position: absolute;\n', `  left: calc(${box} * ${Number(c.x.toFixed(4))} - ${self} / 2);\n`, `  top: calc(${box} * ${Number(c.y.toFixed(4))} - ${self} / 2);\n`);
            } else decls.push('  position: absolute;\n', `  left: calc((${box} - ${self}) / 2);\n`, `  top: calc(${box} * ${(1 - lifted.lift.ring / 100) / 4} - ${self} / 2);\n`);
        }
        if (template.parts?.some(p => p.parent === key && p.lift !== undefined)) decls.push('  position: relative;\n');
        // A root that paints its first child on top (the master's Canvas stacking, as the canvas does) stacks its children by their place: a line under the tabs stays under the active tab.
        // A box of the anatomy may do the same for its own children (a Tabs' nav: the tabs over the baseline).
        const holderOf = template.anatomy.find(s => s.id === key)?.parent;
        const stacks = holderOf === undefined ? master.layoutReverseZ : template.anatomy.find(s => s.id === holderOf)?.reverseZ === true;
        const stackKids = stacks ? template.anatomy.filter(s => s.parent === holderOf) : [];
        if (stackKids.some(s => s.id === key)) decls.push('  position: relative;\n', `  z-index: ${stackKids.length - stackKids.findIndex(s => s.id === key)};\n`);
        // A text the anatomy centres (a Result's title, a Time Option's label) is centred in the export and Play as on the canvas (its node's textAlign).
        if (template.anatomy.some(s => s.id === key && (s.kind === 'text' || s.kind === 'control') && s.align === 'center')) decls.push('  text-align: center;\n');
        // A template that clips its content (a Card's cover follows the rounded top) clips the root's children to its corners, as the canvas does.
        if (key === 'root' && template.clipsContent) decls.push('  overflow: hidden;\n');
        // A rounded box that clips on the canvas (a bordered Descriptions) clips its children to its corners too.
        if (clipsAtCorners(template, key)) decls.push('  overflow: hidden;\n');
        if (key === 'root' && template.outline) {
            // The outline width includes the border: the ring starts back at the border's inner edge (an inside stroke),
            // so the visible ring is the width minus the border with no gap. A border as wide as the outline leaves no ring.
            // Both widths resolve from the binding (see tokenValueOf): a null geometry means the token pass already
            // refused the export, and the CSS below is discarded with it.
            if (geometry.outline === null || geometry.border === null || geometry.outline <= geometry.border) decls.push('  outline: none;\n');
            else decls.push(`  outline: ${geometry.outline}px solid var(${cssVarOf(template.id, 'outline-color')});\n`, `  outline-offset: ${template.outline.offset - geometry.border}px;\n`);
            decls.push(`  transition: ${FOCUS_TRANSITION};\n`);
        }
        // A root with no focus ring of its own (Checkbox, Radio, Switch draw focus on the box border) must not show the browser's default one.
        if (key === 'root' && !template.outline) decls.push('  outline: none;\n');
        // An anchor has no underline of its own (the browser draws one): the underline prop draws it on the label.
        if (key === 'root' && (template.element.hrefProp || template.element.link || template.element.ownHref)) decls.push('  text-decoration: none;\n');
        // A root that draws no border of its own (Switch is a button) must not show the browser's default button border.
        if (key === 'root' && !('stroke' in (template.display.root ?? {}))) decls.push('  border: 0;\n');
        // The root draws its own border, so the children sit inside the compensated padding.
        if (key === 'root' && 'stroke' in (template.display.root ?? {})) { const w = rootBorderWidthOf(master); const swapped = stateSwaps(template, 'root', 'strokeWidth');
        // A state that swaps the border width (the code span's border) makes it the token's value, read from its custom property, not the master's number.
        if (insetOutlineOf(template, master)) {
            // The stroke is an outline drawn inside the box: no layout room, and the width and colour tokens still reach it through the custom properties.
            const width = `var(${cssVarOf(template.id, template.display.root.strokeWidth)})`;
            decls.push(`  border-width: 0px;\n`, `  border-style: none;\n`, `  outline: ${width} solid var(${cssVarOf(template.id, template.display.root.stroke)});\n`, `  outline-offset: calc(-1 * ${width});\n`);
        }
        // A root that maps all four side widths (an underlined Input: the bottom side alone) draws each side at its own width token.
        else if (rootSidesOf(template)) decls.push(`  border-style: ${lineStyleOf(master)};\n`, `  border-width: ${ROOT_SIDES.map(([, s]) => `var(${cssVarOf(template.id, template.display.root[s])})`).join(' ')};\n`);
        // A side whose width a state changes (a Menu Item's underline, 0 until the horizontal mode) reads it from its custom property.
        else if (rootSideOf(master) !== undefined && stateSwaps(template, 'root', 'strokeWidth')) decls.push('  border-style: none;\n', `  border-${rootSideOf(master)}-width: var(${cssVarOf(template.id, template.display.root.strokeWidth)});\n`, `  border-${rootSideOf(master)}-style: ${lineStyleOf(master)};\n`);
        else if (rootSideOf(master) !== undefined) decls.push('  border-style: none;\n', `  border-${rootSideOf(master)}-width: ${w}px;\n`, `  border-${rootSideOf(master)}-style: ${w === 0 ? 'none' : lineStyleOf(master)};\n`);
        else decls.push(`  border-width: ${swapped ? `var(${cssVarOf(template.id, template.display.root.strokeWidth)})` : `${w}px`};\n`, `  border-style: ${w === 0 && !swapped ? 'none' : lineStyleOf(master)};\n`);
        decls.push(`  background-clip: border-box;\n`); }
        if (key === 'root' && (template.interaction?.wave || template.anatomy.some(s => s.corner || s.onCorner || s.centred) || 'stroke' in (template.display.root ?? {}))) decls.push('  position: relative;\n');
        // A box of the anatomy (a group frame) draws its own border the same way, from its own layer: its size includes the border.
        if (key !== 'root' && kind === 'frame' && 'stroke' in props) {
            const held = under.find(({ node: c }) => c.behavior?.group === key)?.node;
            const made = held ? undefined : managedBox(key);
            const box = held ?? made ?? master;
            // A managed box the master does not hold (made while a prop is on: a Pagination's simple field) draws the stroke its width token gives.
            const w = made !== undefined && 'strokeWidth' in props ? Math.max(1, rootBorderWidthOf(box)) : rootBorderWidthOf(box);
            const side = box.strokeSides;
            // A box with a stroke on one side only (the handler column's inline-start and the divider above the down half) draws that side as an inset shadow of the width token. The canvas draws it without taking room, so a child is laid out on the full box.
            const bands = side === undefined && lineStyleOf(box) === 'solid' && !('shadow' in props) ? sideBandsOf(template, props) : null;
            // A rounded box that clips is a real border: only that clips the children at the inner corners (positioned children paint over a shadow or an outline).
            // Its padding gives the border's width back (clippedBorderRules), so the children sit where the canvas draws them.
            if (clipsAtCorners(template, key)) decls.push('  box-sizing: border-box;\n', `  border-width: var(${cssVarOf(template.id, props.strokeWidth)});\n`, '  border-style: solid;\n', `  background-clip: border-box;\n`);
            else if (bands !== null) decls.push('  box-sizing: border-box;\n', `  box-shadow: ${bands};\n`, `  background-clip: border-box;\n`);
            else if (['left', 'top', 'right', 'bottom'].includes(side)) decls.push('  box-sizing: border-box;\n', `  box-shadow: ${sideShadowOf(side,`var(${cssVarOf(template.id, props.strokeWidth)})`, `var(${cssVarOf(template.id, props.stroke)})`)};\n`);
            // A solid box stroke is drawn inside as an inset shadow: a border would add its width to a hugging box, which the canvas does not (its stroke takes no room).
            else if (w > 0 && lineStyleOf(box) === 'solid' && !('shadow' in props)) decls.push('  box-sizing: border-box;\n', `  box-shadow: inset 0 0 0 var(${cssVarOf(template.id, props.strokeWidth)}) var(${cssVarOf(template.id, props.stroke)});\n`, `  background-clip: border-box;\n`);
            // A solid stroke on a box with a shadow: the shadow is its own declaration, so the stroke is an inside outline (no layout room, as the canvas has).
            else if (w > 0 && lineStyleOf(box) === 'solid') decls.push('  box-sizing: border-box;\n', '  border-width: 0px;\n', '  border-style: none;\n', `  outline: var(${cssVarOf(template.id, props.strokeWidth)}) solid var(${cssVarOf(template.id, props.stroke)});\n`, `  outline-offset: calc(-1 * var(${cssVarOf(template.id, props.strokeWidth)}));\n`, `  background-clip: border-box;\n`);
            // A dashed box (an Upload's drop area) is an inside outline of its style: a border would add its width to the box, which the canvas's stroke does not.
            else if (w > 0) decls.push('  box-sizing: border-box;\n', '  border-width: 0px;\n', '  border-style: none;\n', `  outline: var(${cssVarOf(template.id, props.strokeWidth)}) ${lineStyleOf(box)} var(${cssVarOf(template.id, props.stroke)});\n`, `  outline-offset: calc(-1 * var(${cssVarOf(template.id, props.strokeWidth)}));\n`, `  background-clip: border-box;\n`);
            else decls.push('  box-sizing: border-box;\n', '  border-width: 0px;\n', '  border-style: none;\n', `  background-clip: border-box;\n`);
        }
        // A control slot draws as a native input: it owns text only, so the reset comes first and the
        // token-driven declarations below win for colour and font metrics. Generic: any template with a
        // `control` reads this path. Its width is its text's, as the canvas's hugging layer is: the value, or the placeholder while
        // the value is empty (field-sizing), not the browser's default width for an input.
        if (controlOf(template)?.slot === key) decls.push(
            '  field-sizing: content;\n',
            '  background: transparent;\n',
            '  border: none;\n',
            '  outline: none;\n',
            '  box-shadow: none;\n',
            '  padding: 0;\n',
            '  margin: 0;\n',
            '  border-radius: 0;\n',
            '  appearance: none;\n',
            '  font: inherit;\n',
        );
        // A managed icon slot is drawn in its colour token: the icon swapped into it draws with currentColor (the Play DOM sets the same colour
        // on the slot), so the colour is the slot's CSS colour, and the disabled state changes the token it reads.
        const iconDef = kind === 'icon' ? slotDefsOf(template, key)[0] : undefined;
        if (iconDef?.tokens?.colour !== undefined && tokens.includes(iconDef.tokens.colour)) decls.push(`  color: var(${cssVarOf(template.id, iconDef.tokens.colour)});\n`);
        if (iconDef?.cursor !== undefined) decls.push(`  cursor: ${iconDef.cursor};\n`);
        // The gap between wrapped rows applies only while the box wraps (as on the canvas): a column would else take it as its gap.
        const wraps = fieldWritersOf(template).find(w => w.field === 'layoutWrap' && w.key === key);
        let wrapGap = '';
        for (const [prop, source] of Object.entries(props)) {
            const { css, perMember } = NODE_PROPERTIES[kind][prop];
            if (!css || !tokens.includes(source)) continue;
            if (prop === 'gapCross' && wraps) { wrapGap = `.${template.id}[data-${kebabCase(wraps.prop)}]${boxSelector(template, key)} {\n  ${css}: var(${cssVarOf(template.id, source)});\n}\n`; continue; }
            if (perMember) { for (const name of css) decls.push(`  ${name}: var(${cssVarOf(template.id, source)}-${name});\n`); continue; }
            // A root with a width per side takes each side's width out of that side's padding, so the box is as big as the canvas's (its stroke takes no room).
            if (key === 'root' && rootSidesOf(template) && PADDING_SIDES[prop] !== undefined) {
                for (const [name, side] of ROOT_SIDES.filter(([n]) => PADDING_SIDES[prop].includes(n))) decls.push(`  padding-${name}: max(0px, calc(var(${cssVarOf(template.id, source)}) - var(${cssVarOf(template.id, template.display.root[side])})));\n`);
                continue;
            }
            for (const name of [css].flat()) { if (key === 'root' && rootSideOf(master) === undefined && (prop === 'paddingX' || prop === 'paddingY' || prop === 'paddingStart' || prop === 'paddingEnd')) { const bw = rootBorderWidthOf(master); if (stateSwaps(template, 'root', 'strokeWidth')) { decls.push(`  ${name}: max(0px, calc(var(${cssVarOf(template.id, source)}) - var(${cssVarOf(template.id, template.display.root.strokeWidth)})));\n`); continue; } if (bw > 0) { decls.push(`  ${name}: max(0px, calc(var(${cssVarOf(template.id, source)}) - ${bw}px));\n`); continue; } } decls.push(`  ${name}: var(${cssVarOf(template.id, source)});\n`); }
            // A root stroke on one side takes its width out of that side's padding only, so the box is as big as the canvas's (its stroke takes no room).
            const sideSwaps = rootSideOf(master) !== undefined && stateSwaps(template, 'root', 'strokeWidth');
            if (key === 'root' && rootSideOf(master) !== undefined && (prop === 'paddingX' || prop === 'paddingY') && (rootBorderWidthOf(master) > 0 || sideSwaps) && ((prop === 'paddingY') === ['top', 'bottom'].includes(rootSideOf(master)))) decls.push(`  padding-${prop === 'paddingY' ? 'block' : 'inline'}-${['top', 'left'].includes(rootSideOf(master)) ? 'start' : 'end'}: max(0px, calc(var(${cssVarOf(template.id, source)}) - ${sideSwaps ? `var(${cssVarOf(template.id, template.display.root.strokeWidth)})` : `${rootBorderWidthOf(master)}px`}));\n`);
            // A row line (`bottomBorder`) takes its width out of the bottom padding, so the box is as high as the canvas's (its stroke takes no room).
            if (key === 'root' && prop === 'paddingY' && props.bottomBorder !== undefined) decls.push(`  padding-block-end: max(0px, calc(var(${cssVarOf(template.id, source)}) - var(${cssVarOf(template.id, props.bottomBorder)})));\n`);
        }
        if (kind === 'line') decls.push(...lineDecls(template, key, props, tokens));
        if (!decls.length) return '';
        const selector = key === 'root' ? `.${template.id}` : `.${template.id}-${key}`;
        // A gap a token maps may be negative, which CSS drops (the gap is 0 then); each flow child after the first takes min(0px, gap) as its margin.
        const gapRef = props.gap !== undefined && tokens.includes(props.gap) ? `var(${cssVarOf(template.id, props.gap)})` : null;
        let overlap = '';
        if (gapRef !== null) {
            const vertical = (key === 'root' ? template.rootLayout : template.anatomy.find(s => s.id === key)?.layout) === 'vertical';
            overlap = `${selector} > * + * {\n  ${vertical ? 'margin-top' : 'margin-left'}: min(0px, ${gapRef});\n}\n`;
        }
        const rule = `${selector} {\n${decls.join('')}}\n${overlap}${wrapGap}`;
        if (controlOf(template)?.slot === key && props.placeholder) return `${rule}${selector}::placeholder {\n  color: var(${cssVarOf(template.id, props.placeholder)});\n}\n`;
        // A glyph draws its outline as an inline svg: without a display of its own it sits on the text
        // baseline, so the strut pushes it below the span centre on every font. As a block it fills the
        // centred span exactly, and the ink (centred in its own space) lands centred.
        if (kind === 'glyph') return `${rule}${selector} svg {\n  display: block;\n}\n`;
        return rule;
    }).filter(Boolean);
}

/**
 * The stylesheet: one block per combination of variable modes with its base tokens, then one block per state holding only
 * the tokens that state changes. Problems are pushed onto `problems` with the modes they belong to.
 * @param {import('../templates/schema.js').TemplateSchema} template
 * @param {{ variables: Record<string, string | null> }} binding
 * @param {{ collections?: any[], items?: any[] }} variables
 * @param {any[]} problems
 */
/**
 * The declarations of a line slot: an empty block whose one border is the rule, along the slot's axis. The colour and the width are its tokens; the style is solid here
 * and the Style mode's rule (see the variant styles below) makes it dashed or dotted. A rule that fills takes what is left of the row; a fixed one keeps its token's length.
 * @param {any} template
 * @param {string} key the slot id
 * @param {Record<string, string>} props the slot's display mapping
 * @param {string[]} tokens
 * @returns {string[]}
 */
function lineDecls(template, key, props, tokens) {
    const slot = template.anatomy.find(s => s.id === key);
    const v = prop => (props[prop] !== undefined && tokens.includes(props[prop]) ? `var(${cssVarOf(template.id, props[prop])})` : undefined);
    const side = slot.axis === 'horizontal' ? 'top' : 'left';
    const decls = ['  display: block;\n', '  box-sizing: content-box;\n', '  flex-shrink: 0;\n', `  border-${side}: ${v('strokeWidth')} solid ${v('stroke')};\n`];
    if (slot.axis === 'horizontal') decls.push('  height: 0;\n', slot.fill === true ? '  flex: 1 1 0;\n' : `  width: ${v('width')};\n`);
    else decls.push('  width: 0;\n', slot.fill === true ? '  align-self: stretch;\n' : `  height: ${v('height')};\n`);
    return decls;
}

/**
 * The CSS line style of a master's stroke: its own Solid, Dash or Dots. A Variant that sets a style (dashed) overrides it by its
 * attribute rule, so the master's style is the default of every Variant that sets none.
 * @param {any} master
 * @returns {'solid' | 'dashed'}
 */
function lineStyleOf(master) {
    return master.strokeStyle === 'dash' ? 'dashed' : 'solid';
}


/**
 * The hover rule of each icon slot that declares a hover colour token (the Input's clear icon): the slot takes that colour while the pointer
 * is over it and the component is not disabled. Hover has no static canvas visual, so the canvas keeps the rest colour.
 * @param {import('../templates/schema.js').TemplateSchema} template
 * @returns {string[]}
 */
function iconHoverRules(template) {
    const guard = template.focusTarget === 'wrapper' ? ':not(:has(:disabled))' : notDisabledOf(template);
    return iconDefsOf(template).filter(def => def.tokens?.hoverColour !== undefined && def.slot !== undefined)
        .map(def => `.${template.id}${guard} .${template.id}-${def.slot}:hover {\n  color: var(${cssVarOf(template.id, def.tokens.hoverColour)});\n}\n`);
}

/**
 * The disabled colour of each icon slot whose colour token the disabled state does not swap (a Select's chevron): the canvas binds the icon's disabled colour
 * while the component is disabled, so the stylesheet says the same.
 * @param {import('../templates/schema.js').TemplateSchema} template
 * @returns {string[]}
 */
function iconDisabledRules(template) {
    const state = template.element?.disabledState;
    if (state === undefined || !template.persistentStates?.[state]) return [];
    const swapped = template.persistentStates[state].tokens ?? {};
    const on = template.focusTarget === 'wrapper' ? ':has(:disabled)' : pseudoOf(template, state);
    return iconDefsOf(template).filter(def => def.slot !== undefined && def.tokens?.disabledColour !== undefined && def.tokens.disabledColour !== def.tokens.colour && swapped[def.tokens.colour] !== def.tokens.disabledColour)
        .map(def => `.${template.id}${on} .${template.id}-${def.slot} {\n  color: var(${cssVarOf(template.id, def.tokens.disabledColour)});\n}\n`);
}

/**
 * A swap icon's visibility follows its local state: the side shown while the state holds hides until it does, the side shown
 * while it is off hides while it does. Play and the export share them; the export's JSX gates the same way.
 * @param {import('../templates/schema.js').TemplateSchema} template
 * @returns {string[]}
 */
function swapRules(template) {
    return iconDefsOf(template).filter(def => def.swap && def.slot !== undefined).flatMap(def => {
        const by = def.swap.by;
        const attr = toggleStatesOf(template).includes(by) ? localAttrOf(by) : stateAttributesOf(template).find(a => a.prop === (typeof by === 'string' ? by : by.prop))?.attr;
        if (!attr) return [];
        // Only the hidden side is written; the shown side keeps the display its element has. !important, because Play draws a nested icon with an inline display.
        const hidden = def.swap.is === true ? `.${template.id}:not([${attr}]) .${template.id}-${def.slot}` : `.${template.id}[${attr}] .${template.id}-${def.slot}`;
        return [`${hidden} {\n  display: none !important;\n}\n`];
    });
}

/**
 * The blocked rule of a template whose click a prop blocks (see element.blockClickProps): while blocked for a reason
 * other than its disabled state, the root draws at the loading opacity and keeps the pointer (its cursor rule
 * shows); hover and pressed rules are guarded off it instead. A state in element.dimmedBy (a Switch's disabled) draws the same. Play and the export share it.
 * @param {import('../templates/schema.js').TemplateSchema} template
 * @returns {string[]}
 */
function dimRules(template) {
    const blocks = (template.element.blockClickProps?.length ?? 0) > 0, dims = template.element.dimmedBy ?? [];
    if (!blocks && !dims.length) return [];
    const enabled = DISABLEABLE.has(template.element.tag) ? ':not(:disabled)' : ':not([aria-disabled="true"])';
    const targets = [...(blocks ? [`.${template.id}[data-blocked]${enabled}`] : []), ...dims.map(state => `.${template.id}${template.statePseudo[state]}`)];
    const { fill = 'bg', stroke } = template.display.root;
    // The canvas dims the root layer (fill and border) and each child layer on its own. A group opacity would dim the children over the
    // page instead, so the root mixes its own colours with white and each child takes the opacity. Assumes a white page (the Play stage).
    // shortcut: mixes with #ffffff, not the page colour; upgrade when a Play stage has another background.
    // The border mixes with transparent: a transparent border (a solid Button) must stay clear over the mixed fill, and an opaque one over a white fill lands on the canvas colour.
    // shortcut: an opaque border over a non-white fill comes out slightly light; upgrade if a variant needs it.
    const mix = `${Math.round(LOADING_OPACITY * 100)}%`;
    const border = stroke ? `  border-color: color-mix(in srgb, var(${cssVarOf(template.id, stroke)}) ${mix}, transparent);\n` : '';
    return [`${targets.join(', ')} {\n  background-color: color-mix(in srgb, var(${cssVarOf(template.id, fill)}) ${mix}, #ffffff);\n${border}}\n`, `${targets.map(t => `${t} > *`).join(', ')} {\n  opacity: ${LOADING_OPACITY};\n}\n`];
}

/**
 * The click-wave rules for a wave template: the ::after ring inherits the host radius, starts at zero spread and is
 * transparent, and expands to the antd spread while fading when data-wave-on is set. The host colour comes from the
 * wave-color token, so it follows the button colour per mode.
 * @param {import('../templates/schema.js').TemplateSchema} template
 */
function waveRules(template) {
    // The keyframes are one text for every wave template (a page holds several stylesheets, and a second @keyframes of the same name replaces the first), so they
    // read the colour from a custom property the ring sets on its own element, from its template's token.
    const color = `var(${WAVE_COLOR_VAR})`;
    return [
        `.${template.id}[data-wave-on]::after {\n  animation: ${WAVE_ANIMATION};\n}\n`,
        `.${template.id}::after {\n  content: '';\n  position: absolute;\n  inset: 0;\n  border-radius: inherit;\n  pointer-events: none;\n  ${WAVE_COLOR_VAR}: var(${cssVarOf(template.id, 'wave-color')});\n  box-shadow: 0 0 0 0 ${color};\n  opacity: 0;\n}\n`,
        `@keyframes ${WAVE_KEYFRAMES} {\n  0% { box-shadow: 0 0 0 0 ${color}; opacity: ${WAVE_START_OPACITY}; }\n  20% { box-shadow: 0 0 0 ${WAVE_SPREAD} ${color}; }\n  100% { box-shadow: 0 0 0 ${WAVE_SPREAD} ${color}; opacity: 0; }\n}\n`,
    ].join('\n');
}

/**
 * Reduced motion kills the focus transition, the wave and template motion. Emitted per template with interaction or motion behaviour.
 * @param {import('../templates/schema.js').TemplateSchema} template
 */
/**
 * The motion rules of a template, from its schema `motion` (antd timings and easings only): colour
 * transitions, glyph draw-in appearances, the sliding handle and the press grow. Play and the export
 * share them; the canvas never reads them. A disabled root neither transitions nor plays an appearance.
 * @param {import('../templates/schema.js').TemplateSchema} template
 * @returns {string[]}
 */
/**
 * The cursor a root takes: `cursor: [{ when, value }]` while a boolean prop holds (Card's Hoverable: a pointer), `[{ unless, value }]` while it does not
 * (a Breadcrumb's inactive item), each with the prop an attribute state of the root; with neither, always.
 * @param {any} template
 */
function listResetRules(template) {
    const reset = selector => `${selector} {\n  list-style: none;\n  margin: 0;\n  padding: 0;\n}\n`;
    // A root that is a list (Timeline, Stepper, Tree) keeps the browser's list indent (40px) unless reset: the canvas has none.
    const root = ['ol', 'ul'].includes(template.element?.tag) ? [reset(`.${template.id}`)] : [];
    // A list item is a flex box, so the browser's line strut (the inherited line height) does not make it taller than the layer inside it, as the canvas has it.
    return [...root, ...(template.slots ?? []).filter(s => s.between?.kind !== undefined && s.box !== undefined).flatMap(s => [reset(`.${template.id}-${s.box}`), `.${template.id}-${s.box} > li {\n  display: flex;\n}\n`])];
}

/**
 * The columns of a Row (an anatomy frame with `columnRow`): each child takes its share of the row and the gutter from the numbers its own root
 * carries (`--col-span` and the rest, see geometry/grid.js).
 * @param {import('../templates/schema.js').TemplateSchema} template
 */
function columnRules(template) {
    return template.anatomy.filter(slot => slot.columnRow === true || slot.columnsBy !== undefined).map(slot => {
        // A box that is a row of columns only while its columns are said (List grid); a host's own grid lays it out instead.
        const cols = slot.columnRow ? `.${template.id}-${slot.id} > *` : `.${template.id}[data-grid] .${template.id}-${slot.id}:not([data-host-grid]) > *`;
        const share = k => `calc((100% + var(--col-gutter)) * ${k} / ${GRID_COLUMNS})`;
        const width = `calc((100% + var(--col-gutter)) * var(--col-span-now) / ${GRID_COLUMNS} - var(--col-gutter))`;
        // Each value in this window: the last breakpoint the column says, else its own.
        const FIELDS = [['span', GRID_COLUMNS], ['offset', 0], ['order', 0], ['push', 0], ['pull', 0], ['flex', 'initial'], ['max', 'initial']];
        const now = (field, base, count) => BREAKPOINTS.slice(0, count).reduce((rest, [name]) => `var(--col-${field}-${name.toLowerCase()}, ${rest})`, `var(--col-${field}, ${base})`);
        const at = count => FIELDS.map(([field, base]) => `--col-${field}-now: ${now(field, base, count)};`).join('\n  ');
        const media = BREAKPOINTS.slice(1).map(([, min], i) => `@media (min-width: ${min}px) {\n${cols} {\n  ${at(i + 2)}\n}\n}\n`).join('');
        // A span of 0 hides the column in its own window range only (the root says which).
        const hidden = BREAKPOINTS.map(([name, min], i) => {
            const next = BREAKPOINTS[i + 1]?.[1];
            const range = [...(min ? [`(min-width: ${min}px)`] : []), ...(next ? [`(max-width: ${next - 0.02}px)`] : [])].join(' and ');
            return `@media ${range} {\n${cols.slice(0, -1)}[data-hide-${name.toLowerCase()}] {\n  display: none !important;\n}\n}\n`;
        }).join('');
        // Each option of the columns props says its span.
        const counts = slot.columnRow ? '' : [['', 0], ...BREAKPOINTS].map(([name, min]) => {
            const prop = `${slot.columnsBy}${name}`;
            const rules = template.props[prop].options.filter(o => Number(o) > 0).map(o => `.${template.id}[data-${kebabCase(prop)}="${o}"] .${template.id}-${slot.id}:not([data-host-grid]) > * {\n  --col-span${name && `-${name.toLowerCase()}`}: ${GRID_COLUMNS / Number(o)};\n}\n`).join('');
            return min ? `@media (min-width: ${min}px) {\n${rules}}\n` : rules;
        }).join('');
        return `${counts}${cols} {\n  --col-gutter: var(${cssVarOf(template.id, template.display[slot.id].gap)});\n  ${at(1)}\n  flex: var(--col-flex-now, 0 0 ${width});\n  max-width: var(--col-max-now, ${width});\n  min-width: 0px;\n  margin-left: ${share('var(--col-offset-now)')};\n  order: var(--col-order-now);\n  position: relative;\n  left: ${share('(var(--col-push-now) - var(--col-pull-now))')};\n}\n${media}${hidden}`;
    });
}

/**
 * A Row's gutter, justify and align per breakpoint: the root names the option (`data-justify-md`), and from that width up the stylesheet
 * lays the columns out by it. A gutter is the value its collection's mode of that name gives.
 * @returns {string[]}
 */
function rowRules(template, binding, variables, defaults) {
    const box = template.anatomy.find(slot => slot.columnRow === true);
    const writers = fieldWritersOf(template).filter(w => ROW_BREAKPOINT_FIELDS.includes(w.field));
    if (!box || !writers.length) return [];
    const root = `.${template.id}`, cols = boxSelector(template, box.id);
    const collectionOf = dim => (variables.collections || []).find(c => c.id === binding.variables[dim]);
    const firsts = Object.fromEntries(variableProps(template).map(([dim]) => [dim, collectionOf(dim)?.modes?.[0]?.id]));
    // The mode rules name every dimension, so a gutter taken over must name them too to outweigh them.
    const dims = variableProps(template).map(([dim]) => `[data-${dim}]`).join('');
    const css = side => (side === 'start' || side === 'end' ? `flex-${side}` : side);
    return BREAKPOINTS.flatMap(([name, min]) => {
        const rules = writers.filter(w => w.prop.endsWith(name) && w.field.endsWith(name)).flatMap(({ prop }) => {
            const key = prop.slice(0, -name.length), attr = `data-${kebabCase(prop)}`;
            return template.props[prop].options.filter(option => option !== 'inherit').flatMap(option => {
                if (key === 'justify') return [`${root}[${attr}="${option}"]${cols} {\n  justify-content: ${css(option)};\n}\n`];
                if (key === 'align') return [`${root}[${attr}="${option}"]${cols} {\n  align-items: ${css(ROW_ALIGN[option])};\n}\n`];
                const mode = collectionOf(key)?.modes.find(m => m.name.toLowerCase() === option);
                const property = cssVarOf(template.id, key);
                const value = mode && previewOf(template, binding, { ...firsts, [key]: mode.id }, variables, defaults, 'default').vars[property];
                return value === undefined ? [] : [`${root}${dims}[${attr}="${option}"] {\n  ${property}: ${value};\n}\n`];
            });
        });
        if (!rules.length) return [];
        return min ? [`@media (min-width: ${min}px) {\n${rules.join('')}}\n`] : rules;
    });
}

/**
 * A joined box (Space.Compact): the corners where two items meet are square, on the item and on the box it draws inside (`joint.inner`), and the
 * item under the pointer or the focus lies over its neighbour's border.
 * @param {any} template
 * @returns {string[]}
 */
function jointRules(template) {
    if (!template.joint) return [];
    // A joint may hold only while a state does (a Radio Group of buttons): its rules then name that state's attribute.
    const { box, prop, inner, when } = template.joint, items = `.${template.id}-${box}`;
    const only = when ? template.statePseudo[when] ?? '' : '';
    const sides = { horizontal: { first: ['top-left', 'bottom-left'], last: ['top-right', 'bottom-right'] }, vertical: { first: ['top-left', 'top-right'], last: ['bottom-left', 'bottom-right'] } };
    const rules = [];
    // With no direction prop the box always runs across (a Search's Input and button).
    for (const [direction, { first, last }] of Object.entries(sides).filter(([direction]) => prop !== undefined || direction === 'horizontal')) {
        for (const [pseudo, corners] of [['not(:first-child)', first], ['not(:last-child)', last]]) {
            const item = `.${template.id}${only}${prop === undefined ? '' : `[data-${prop}="${direction}"]`} > ${items} > *:${pseudo}`;
            // A box of the same kind inside this one squares everything it holds on that side.
            const nested = (template.slots ?? []).some(s => s.accepts?.includes(template.id)) ? [`${item}.${template.id} *`] : [];
            rules.push(`${[item, ...inner.map(name => `${item} .${name}`), ...nested].join(',\n')} {\n${corners.map(corner => `  border-${corner}-radius: 0 !important;\n`).join('')}}\n`);
        }
    }
    rules.push(`.${template.id}${only} > ${items} > *:hover,\n.${template.id}${only} > ${items} > *:focus-within {\n  position: relative;\n}\n`);
    // The item that is on (antd's checked button, z-index 1) lies over its neighbours' borders: a stack of the box's own items, the box its own stacking context.
    rules.push(`.${template.id}${only} > ${items} {\n  isolation: isolate;\n}\n`, `.${template.id}${only} > ${items} > [aria-checked="true"],\n.${template.id}${only} > ${items} > [aria-selected="true"] {\n  position: relative;\n  z-index: 1;\n}\n`);
    // The overlap runs down a stacked box, not across as the anatomy's direction writes it.
    const gap = template.display[box]?.gap;
    if (gap !== undefined && prop !== undefined) rules.push(`.${template.id}${only}[data-${prop}="vertical"] > ${items} > * + * {\n  margin-left: 0;\n  margin-top: min(0px, var(${cssVarOf(template.id, gap)}));\n}\n`);
    return rules;
}

/**
 * A box that sticks to the top of a scrolling root while a boolean prop holds (a Table's header): the root scrolls on its own axis (so it has a height of its own, the designer's) and
 * the box stays at the top edge. Play and the export only; the canvas has no scrolling. The root is its own stacking context (isolation), and the box takes the dropdown layer inside it, so the rows that are positioned or composited do not paint over it.
 * @param {any} template
 */
/** The step of each preview action on `{ scale, rotate }` (prototype/image-preview.js previewStep). */
/** The preview's rest (PREVIEW_REST) as a JS object literal. */
const PREVIEW_REST_JS = `{ ${Object.entries(PREVIEW_REST).map(([k, v]) => `${k}: ${v}`).join(', ')} }`;

const PREVIEW_STEPS = {
    flipX: '({ ...at, flipX: !at.flipX })',
    flipY: '({ ...at, flipY: !at.flipY })',
    zoomOut: `({ ...at, scale: Math.max(${PREVIEW_ZOOM.min}, at.scale - ${PREVIEW_ZOOM.step}) })`,
    zoomIn: `({ ...at, scale: Math.min(${PREVIEW_ZOOM.max}, at.scale + ${PREVIEW_ZOOM.step}) })`,
    rotateLeft: '({ ...at, rotate: at.rotate - 90 })',
    rotateRight: '({ ...at, rotate: at.rotate + 90 })',
};

/** The preview of a picture over the window (antd's Image preview): the picture on the mask and the toolbar; a click on the mask or close, or Escape, closes it. */
function previewJsx(template) {
    const id = template.id;
    const arrow = (way, d) => `<button type="button" className="${id}-preview-${way}" aria-label="${way === 'prev' ? 'Previous' : 'Next'}" disabled={previewIndex === ${way === 'prev' ? '0' : 'previewSources.length - 1'}} onClick={() => previewGo(${way === 'prev' ? -1 : 1})}><svg viewBox="0 0 24 24" width="100%" height="100%" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="${d}" /></svg></button>`;
    const nav = `{previewSources.length > 1 && <><div className="${id}-preview-count">{previewIndex + 1} / {previewSources.length}</div>${Object.entries(PREVIEW_NAV).map(([way, d]) => arrow(way, d)).join('')}</>}`;
    const buttons = PREVIEW_ACTIONS.map(([action, d]) => `<button type="button" aria-label="${action}" onClick={() => ${action === 'close' ? 'setPreviewOpen(false)' : `setPreviewAt(at => ${PREVIEW_STEPS[action]})`}}><svg viewBox="0 0 24 24" width="100%" height="100%" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="${d}" /></svg></button>`);
    return `{previewOpen && <div className="${id}-preview" role="dialog" onClick={(e) => { e.stopPropagation(); if (e.target === e.currentTarget) setPreviewOpen(false); }}><img className="${id}-preview-image" src={previewSources[previewIndex] || (src ?? undefined)} alt={alt} style={{ transform: \`scale(\${previewAt.flipX ? -previewAt.scale : previewAt.scale}, \${previewAt.flipY ? -previewAt.scale : previewAt.scale}) rotate(\${previewAt.rotate}deg)\` }} /><div className="${id}-preview-bar">${buttons.join('')}</div>${nav}</div>}`;
}

/** The preview's look, from the template's own tokens (the mask, its text colour, the icon size and the gap). */
function previewRules(template) {
    const p = template.preview, id = template.id;
    const loading = template.loading ? [`.${id}[data-image-loading] {\n  background-color: var(${cssVarOf(id, template.loading.placeholderBg)});\n}\n`] : [];
    if (!p) return loading;
    const v = key => `var(${cssVarOf(id, p[key])})`;
    return [
        `.${id}-preview {\n  position: fixed;\n  inset: 0;\n  z-index: var(--z-modal);\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  overflow: hidden;\n  background: ${v('mask')};\n  cursor: default;\n}\n`,
        `.${id}-preview-image {\n  max-width: 100%;\n  max-height: 100%;\n  transition: transform var(--motion-duration-base) var(--motion-easing-out);\n}\n`,
        `.${id}-preview-bar {\n  position: absolute;\n  left: 50%;\n  bottom: calc(${v('gap')} * 4);\n  transform: translateX(-50%);\n  display: flex;\n  gap: calc(${v('gap')} * 3);\n  padding: ${v('gap')};\n  color: ${v('fg')};\n  background: ${v('mask')};\n  border-radius: 9999px;\n}\n`,
        ...loading,
        `.${id}-preview-count {\n  position: absolute;\n  left: 50%;\n  top: calc(${v('gap')} * 4);\n  transform: translateX(-50%);\n  color: ${v('fg')};\n}\n`,
        `.${id}-preview-prev, .${id}-preview-next {\n  all: unset;\n  cursor: pointer;\n  position: absolute;\n  top: 50%;\n  transform: translateY(-50%);\n  display: flex;\n  width: calc(${v('iconSize')} * 2);\n  height: calc(${v('iconSize')} * 2);\n  color: ${v('fg')};\n  background: ${v('mask')};\n  border-radius: 9999px;\n}\n`,
        `.${id}-preview-prev {\n  left: calc(${v('gap')} * 4);\n}\n`,
        `.${id}-preview-next {\n  right: calc(${v('gap')} * 4);\n}\n`,
        `.${id}-preview-prev:disabled, .${id}-preview-next:disabled {\n  opacity: 0.3;\n  cursor: default;\n}\n`,
        `.${id}-preview-bar button {\n  all: unset;\n  cursor: pointer;\n  display: flex;\n  width: ${v('iconSize')};\n  height: ${v('iconSize')};\n}\n`,
    ];
}

/** A filtered column's funnel takes the active colour (Play's filter.js marks the header cell). */
function filterRules(template) {
    const f = template.filter;
    return f ? [`.${template.id}[data-filtered] .${template.id}-${f.icon} {\n  color: var(${cssVarOf(template.id, f.active)});\n}\n`] : [];
}

function stickyRules(template) {
    if (!template.sticky) return [];
    const attr = stateAttributesOf(template).find(a => a.prop === template.sticky.when)?.attr;
    if (!attr) return [];
    return [`.${template.id}[${attr}] {\n  overflow-y: auto;\n  isolation: isolate;\n}\n`, `.${template.id}[${attr}] .${template.id}-${template.sticky.box} {\n  position: sticky;\n  top: 0;\n  z-index: var(--z-dropdown);\n}\n`];
}

/** The rules of a template that covers the window while a boolean holds (antd Spin's fullscreen): fixed over it on its layer, its content centred. */
function fullscreenRules(template) {
    if (!template.fullscreen) return [];
    const attr = stateAttributesOf(template).find(a => a.prop === template.fullscreen.when)?.attr;
    if (!attr) return [];
    return [`.${template.id}[${attr}] {\n  position: fixed !important;\n  inset: 0 !important;\n  width: auto !important;\n  height: auto !important;\n  justify-content: center;\n  align-items: center;\n  z-index: var(--z-${template.fullscreen.layer});\n}\n`];
}

/**
 * Columns that stay at an edge of a scrolling table (`pin`, a Table Row's): while a boolean prop holds, the first or the last child of the row's box sticks to the left or the
 * right edge of the scrolling root. The pinned cell keeps its own fill, so the cells that scroll under it are covered. Play and the export only.
 * @param {any} template
 */
function pinRules(template) {
    if (!template.pin) return [];
    const attrs = stateAttributesOf(template);
    return template.pin.edges.flatMap(e => {
        const attr = attrs.find(a => a.prop === e.when)?.attr;
        if (!attr) return [];
        return [`.${template.id}[${attr}] .${template.id}-${template.pin.box} > :${e.child}-child {\n  position: sticky;\n  ${e.edge}: 0;\n}\n`];
    });
}

/**
 * Equal columns (`fixedColumns`, a Table Row's): while a boolean prop holds, the children of the row's box all take the same share of the row whatever their content (table-layout:
 * fixed). Play and the export only.
 * @param {any} template
 */
function fixedColumnsRules(template) {
    if (!template.fixedColumns) return [];
    const attr = stateAttributesOf(template).find(a => a.prop === template.fixedColumns.when)?.attr;
    if (!attr) return [];
    return [`.${template.id}[${attr}] .${template.id}-${template.fixedColumns.box} > * {\n  flex: 1 1 0;\n  min-width: 0;\n}\n`];
}

/**
 * A root that scrolls sideways while one of its pin switches holds (`scrollX`, a Table's): its rows are as wide as their content, so a row wider than the table scrolls under the
 * pinned cells; `always` names a switch that shows the scrollbar even with nothing to scroll. Play and the export only.
 * @param {any} template
 */
function scrollXRules(template) {
    if (!template.scrollX) return [];
    const attrs = stateAttributesOf(template);
    const always = attrs.find(a => a.prop === template.scrollX.always)?.attr;
    const alwaysRule = always ? [`.${template.id}[${always}] {\n  overflow-x: scroll;\n}\n`] : [];
    const on = template.scrollX.when.map(w => attrs.find(a => a.prop === w)?.attr).filter(Boolean);
    if (!on.length) return alwaysRule;
    return [
        `${on.map(a => `.${template.id}[${a}]`).join(',\n')} {\n  overflow-x: auto;\n  isolation: isolate;\n}\n`,
        `${on.flatMap(a => template.scrollX.boxes.map(b => `.${template.id}[${a}] .${template.id}-${b} > *`)).join(',\n')} {\n  min-width: max-content;\n}\n`,
        // After the pin rule, which has the same weight: a table that always shows its scrollbar keeps it while pinned.
        ...alwaysRule,
    ];
}

function cursorRules(template) {
    const attrOf = prop => stateAttributesOf(template).find(a => a.prop === prop)?.attr;
    return (template.cursor ?? []).flatMap(({ when, unless, value }) => {
        if (unless !== undefined) {
            const attr = attrOf(unless);
            return attr ? [`.${template.id}:hover:not([${attr}]) {\n  cursor: ${value};\n}\n`] : [];
        }
        if (when === undefined) return [`.${template.id} {\n  cursor: ${value};\n}\n`];
        // The disabled state and a prop that blocks the click have no state attribute of their own.
        if (when === template.element.disabledState) return [`.${template.id}${disabledPseudoOf(template)} {\n  cursor: ${value};\n}\n`];
        if (template.element.blockClickProps?.includes(when)) return [`.${template.id}[data-blocked] {\n  cursor: ${value};\n}\n`];
        const attr = attrOf(when);
        return attr ? [`.${template.id}[${attr}] {\n  cursor: ${value};\n}\n`] : [];
    });
}

function motionRules(template) {
    const motion = template.motion;
    if (!motion) return [];
    const out = [];
    const dis = disabledPseudoOf(template);
    const notDis = notDisabledOf(template);
    // The exit of a dismissed root: the fade and scale of the motion, over the transition the exit names (Play only; the export has no such attribute).
    const decls = (d, pad = '  ') => Object.entries(d).map(([p, v]) => `${pad}${p}: ${v};`).join('\n');
    // A motion `by` an enum prop the root says (a Drawer's placement): each option it names leaves or enters its own way, over the base rule.
    const byOf = (by, key) => by ? Object.entries(by[key]).map(([option, d]) => ({ option, d, sel: `.${template.id}[data-${kebabCase(by.prop)}="${option}"]` })) : [];
    if (motion.exit) {
        const { duration, timing, to, by } = motion.exit;
        const props = [...new Set([...Object.keys(to), ...byOf(by, 'to').flatMap(o => Object.keys(o.d))])];
        out.push(`.${template.id} {\n  transition: ${props.map(p => `${p} ${duration} ${timing}`).join(', ')};\n}\n`, `.${template.id}[data-dismissed] {\n${decls(to)}\n}\n`);
        for (const o of byOf(by, 'to')) out.push(`${o.sel}[data-dismissed] {\n${decls(o.d)}\n}\n`);
    }
    // The entrance of the root: a keyframe from the `from` declarations to the root's own look, played when the root is drawn (an overlay opening, a mount).
    if (motion.enter) {
        const { duration, timing, from, by } = motion.enter;
        const name = `midas-${template.id}-enter`;
        out.push(`@keyframes ${name} {\n  from {\n${decls(from, '    ')}\n  }\n}\n`, `.${template.id} {\n  animation: ${name} ${duration} ${timing};\n}\n`);
        for (const o of byOf(by, 'from')) out.push(`@keyframes ${name}-${o.option} {\n  from {\n${decls(o.d, '    ')}\n  }\n}\n`, `${o.sel} {\n  animation-name: ${name}-${o.option};\n}\n`);
    }
    const selOf = key => key === 'root' ? `.${template.id}` : `.${template.id}-${key}`;
    for (const t of motion.transitions ?? []) {
        const sel = selOf(t.key);
        out.push(`${sel} {\n  transition: ${t.props.map(p => `${p} ${t.duration} ${t.timing}${t.delay ? ` ${t.delay}` : ''}`).join(', ')};\n}\n`);
        // A control taking the disabled state swaps colours with no transition, so the swap is instant.
        if (dis) out.push(`${t.key === 'root' ? `.${template.id}${dis}` : `.${template.id}${dis} ${sel}`} {\n  transition: none;\n}\n`);
    }
    for (const a of motion.appearances ?? []) {
        const name = `midas-${template.id}-${a.key}-in`;
        out.push(`@keyframes ${name} {\n  from {\n${Object.entries(a.from).map(([p, v]) => `    ${p}: ${v};`).join('\n')}\n  }\n}\n`);
        const roots = a.states.map(s => `.${template.id}[${stateAttributesOf(template).find(x => x.state === s)?.attr}]${notDis} .${template.id}-${a.key}`);
        out.push(`${roots.join(', ')} {\n  animation: ${name} ${a.duration} ${a.timing}${a.delay ? ` ${a.delay}` : ''} backwards;\n}\n`);
    }
    // The root grows under the pointer (a Rate's star); `off` is a holder where it does not.
    if (motion.hover) {
        const { scale, off, duration, timing } = motion.hover;
        out.push(`.${template.id} {\n  transition: scale ${duration} ${timing};\n}\n`, `.${template.id}:hover {\n  scale: ${scale};\n}\n`, `${off} .${template.id}:hover {\n  scale: none;\n}\n`);
    }
    if (motion.press) {
        const { key, token, prop, growRatio } = motion.press;
        const free = template.element.blockClickProps?.length ? ':not([data-blocked])' : '';
        out.push(`.${template.id}:active${notDis}${free} .${template.id}-${key} {\n  ${prop}: calc(var(${cssVarOf(template.id, token)}) * ${1 + growRatio});\n}\n`);
    }
    return out;
}
/**
 * What a press on a container does to the look, for Play and the export (the canvas is static): the pointer cursor, the hover and pressed colour of the glyph inside it (tokens),
 * and, while its limit is reached (`blockedBy`, a state of the root), a muted half that takes no click. A disabled control changes nothing.
 * @param {any} template
 * @returns {string[]}
 */
function pressRules(template) {
    const id = template.id, out = [];
    const dead = ':not(:has(:disabled))';
    for (const entry of (template.press ?? []).filter(p => template.anatomy.find(s => s.id === p.slot)?.kind === 'frame')) {
        const box = `.${id}-${entry.slot}`;
        const free = entry.blockedBy ? `:not([${stateAttributesOf(template).find(a => a.prop === entry.blockedBy).attr}])` : '';
        out.push(`${box} {\n  cursor: pointer;\n}\n`, `.${id}:has(:disabled) ${box} {\n  cursor: not-allowed;\n}\n`);
        // A frame with no glyph is hovered as a box: its background takes the fill (the Pagination cells and arrows).
        const inner = entry.glyph === undefined ? '' : ` .${id}-${entry.glyph}`;
        const prop = entry.glyph === undefined ? 'background-color' : 'color';
        if (entry.hoverFill) out.push(`.${id}${free}${dead} ${box}:hover${inner} {\n  ${prop}: var(${cssVarOf(id, entry.hoverFill)});\n}\n`);
        if (entry.activeFill) out.push(`.${id}${free}${dead} ${box}:active${inner} {\n  ${prop}: var(${cssVarOf(id, entry.activeFill)});\n}\n`);
        // antd's handler: the half under the pointer takes 60% of the column.
        if (entry.grow) out.push(`${box} {\n  transition: flex-grow var(--motion-duration-base) var(--motion-easing-out);\n}\n`, `.${id}${free}${dead} ${box}:hover {\n  flex-grow: ${entry.grow};\n}\n`);
        if (entry.blockedBy) out.push(`.${id}[${stateAttributesOf(template).find(a => a.prop === entry.blockedBy).attr}] ${box} {\n  cursor: not-allowed;\n  pointer-events: none;\n}\n`);
    }
    return out;
}

/**
 * What an expand press lifts: while the root says it is expanded (`data-expanded`, Play flips it, the export keeps it in local state), the line clamp of the text a prop clamps is gone.
 * !important, because Play draws the clamp as the text layer's inline style.
 * @param {any} template
 * @returns {string[]}
 */
/** A truncated row's ellipsis and its dropdown: the menu of hidden items is shown while the root says the dropdown is open (press.js OVERFLOW_ATTR). */
function overflowRules(template) {
    return (template.slots ?? []).filter(s => s.overflow).flatMap(s => [
        `.${template.id}-${s.overflow.layer} { position: relative; cursor: pointer; }`,
        `.${template.id}-menu { display: none; position: absolute; top: 100%; left: 0; z-index: var(--z-dropdown); background: Canvas; color: CanvasText; white-space: nowrap; }`,
        `.${template.id}[data-overflow-open] .${template.id}-menu { display: block; }`,
        `.${template.id}-menu-item { display: block; padding: 4px 8px; }`,
    ]);
}
/** The class of a popup's box: the box slot's anatomy frame (`optionsBox`), the element the export draws, not the slot id. */
const popupBoxSelector = (template, popup) => `.${template.id}-${popupBoxOf(template, popup)}`;

/** A popup box (a Select's option list): hidden while the root does not carry its state attribute, placed under the root (or above it, see popup.js). */
function popupRules(template) {
    return (template.popups ?? []).flatMap(popup => {
        const attr = localAttrOf(popup.state);
        const box = popupBoxSelector(template, popup);
        const rules = [
            `.${template.id} { position: relative; }`,
        ];
        // The entrance and the exit (Play and the export; the canvas is static): the box eases between shown and hidden over the Motion tokens, and `display` is a discrete
        // transition, so the box stays drawn until its fade ends and is display none after (a flow box then gives its room back). A placed box zooms from the trigger's side with
        // the individual `scale` property (its `transform` and `translate` place it); a list or a flow box drops in a few px. Reduced motion has no transition at all.
        const away = popup.cover ? '' : popup.placement !== undefined ? 'scale: 0.9;' : 'transform: translateY(-4px);';
        const ease = 'var(--motion-duration-base) var(--motion-easing-out)';
        rules.push(
            `${box} { transition: opacity ${ease}, transform ${ease}, scale ${ease}, display ${ease} allow-discrete; }`,
            `.${template.id}:not([${attr}]) ${box} { display: none; opacity: 0; ${away} pointer-events: none; }`,
            `@starting-style { .${template.id}[${attr}] ${box} { opacity: 0; ${away} } }`);
        // Icons that turn over while the popup is shown (an accordion's chevron), over the Motion tokens; reduced motion keeps the turn, not the glide.
        if (popup.turn?.length) {
            // A popup that floats (flowWhen off) opens beside its title: its icons turn only while it folds in place.
            const inPlace = popup.flowWhen === undefined ? '' : template.statePseudo[Object.entries(template.persistentStates).find(([, st]) => st.prop === popup.flowWhen)[0]];
            // An icon of a nested template is that template's slot class (a Table Row turns its expand cell's chevron).
            const icon = t => typeof t === 'string' ? `.${template.id}-${t}` : `.${t.template}-${t.slot}`;
            const turned = popup.turn.map(t => `.${template.id}[${attr}]${inPlace} ${icon(t)}`).join(', ');
            const all = popup.turn.map(icon).join(', ');
            // A closed one inside an open one of the same template (a SubMenu in a SubMenu) keeps its icons upright: written after, at the same weight.
            const upright = popup.turn.map(t => `.${template.id}:not([${attr}]) ${icon(t)}`).join(', ');
            rules.push(`${all} { transition: transform var(--motion-duration-slow) var(--motion-easing-in-out); }`, `${turned} { transform: rotate(${popup.turnDegrees ?? 180}deg); }`, `${upright} { transform: none; }`, `@media (prefers-reduced-motion: reduce) { ${all} { transition: none; } }`);
        }
        // A flow popup (an Accordion's content) stays in the layout: shown or hidden by the root's attribute, never placed.
        if (popup.flow) return rules;
        // A popup over its root (an Image's hover mask): it covers the root's box, under nothing else.
        if (popup.cover) return [...rules, `${box} { position: absolute; inset: 0; }`];
        // A popup in place while its state holds (flowWhen): the placed rules hold only while it does not.
        const floats = popup.flowWhen === undefined ? '' : `:not(${template.statePseudo[Object.entries(template.persistentStates).find(([, st]) => st.prop === popup.flowWhen)[0]]})`;
        const placedOnly = list => (floats ? list.map(r => (r.startsWith(box) ? `.${template.id}${floats} ${r}` : r.replaceAll(`.${template.id}[data-popup-placement`, `.${template.id}${floats}[data-popup-placement`))) : list);
        // A popup placed by a prop: one rule per option on the root's data attribute (the corners line the box's edge up with the trigger's), `auto` is measured by popup.js.
        if (popup.placement !== undefined) {
            const sel = option => `.${template.id}[data-popup-placement="${option}"] ${box}`;
            const at = { top: 'bottom: 100%; left: 50%; transform: translateX(-50%);', bottom: 'top: 100%; left: 50%; transform: translateX(-50%);', left: 'right: 100%; top: 50%; transform: translateY(-50%);', right: 'left: 100%; top: 50%; transform: translateY(-50%);', 'top-left': 'bottom: 100%; left: 0;', 'top-right': 'bottom: 100%; right: 0;', 'bottom-left': 'top: 100%; left: 0;', 'bottom-right': 'top: 100%; right: 0;', 'left-top': 'right: 100%; top: 0;', 'left-bottom': 'right: 100%; bottom: 0;', 'right-top': 'left: 100%; top: 0;', 'right-bottom': 'left: 100%; bottom: 0;', auto: 'top: 100%; left: 0;' };
            // The gap to the trigger is the root's own gap token (the canvas draws it between the trigger and the box); the arrow is a rotated square of the bubble's fill.
            const gapName = template.display?.root?.gap;
            const off = gapName ? `var(--${template.id}-${kebabCase(gapName)})` : '0px';
            const sideOf = o => (o.startsWith('top') ? 'top' : o.startsWith('left') ? 'left' : o.startsWith('right') ? 'right' : 'bottom');
            const margin = { top: 'margin-bottom', bottom: 'margin-top', left: 'margin-right', right: 'margin-left' };
            const out = [...rules, `${box} { position: absolute; z-index: var(--z-${popup.layer ?? 'dropdown'}); width: max-content; }`, ...popupPlacementOf(template).options.map(o => `${sel(o)} { ${at[o]} ${margin[sideOf(o)]}: ${off}; }`), `${sel('auto')}[data-popup-side="above"] { top: auto; bottom: 100%; margin-top: 0; margin-bottom: ${off}; }`];
            if (popup.triggerBy !== undefined) out.push(`${box}::before { content: ""; position: absolute; inset: calc(-1 * ${off}); z-index: -1; }`);
            if (popup.arrow !== undefined) {
                const s = `var(--${template.id}-${kebabCase(popup.arrow)})`;
                const arrowAt = { top: `top: 100%; margin-top: calc(${s} / -2); `, bottom: `bottom: 100%; margin-bottom: calc(${s} / -2); `, left: `left: 100%; margin-left: calc(${s} / -2); `, right: `right: 100%; margin-right: calc(${s} / -2); ` };
                const along = o => (/^(left|right)-top$/.test(o) ? `top: calc(${s} * 1.5); ` : /^(left|right)-bottom$/.test(o) ? `bottom: calc(${s} * 1.5); ` : /-left$/.test(o) ? `left: calc(${s} * 1.5); ` : /-right$/.test(o) ? `right: calc(${s} * 1.5); ` : o === 'left' || o === 'right' ? `top: 50%; margin-top: calc(${s} / -2); ` : `left: 50%; margin-left: calc(${s} / -2); `);
                out.push(`${box}::after { content: ""; position: absolute; width: ${s}; height: ${s}; background: inherit; transform: rotate(45deg); }`);
                for (const o of popupPlacementOf(template).options) out.push(`${sel(o)}::after { ${arrowAt[sideOf(o)]}${o === 'auto' ? 'left: calc(' + s + ' * 1.5); ' : along(o)}}`);
                // Point at center: a corner placement moves the box so the arrow's middle (2 arrow sizes in from the box's edge) sits on the trigger's middle.
                if (popup.centerIf !== undefined) for (const o of popupPlacementOf(template).options) {
                    const edge = /^(left|right)-(top|bottom)$/.exec(o)?.[2] ?? /-(left|right)$/.exec(o)?.[1];
                    if (edge) out.push(`.${template.id}[data-point-center]${sel(o).slice(template.id.length + 1)} { ${edge}: calc(50% - ${s} * 2); }`);
                }
                if (popup.arrowIf !== undefined) out.push(`.${template.id}[data-no-arrow] ${box}::after { display: none; }`);
                out.push(`${sel('auto')}[data-popup-side="above"]::after { bottom: auto; top: 100%; margin-bottom: 0; margin-top: calc(${s} / -2); }`);
            }
            return [...rules, ...placedOnly(out.slice(rules.length))];
        }
        // The search field of an open list stands in for the text it filters by.
        if (popup.search !== undefined) {
            const text = `.${template.id}-${(template.slots ?? []).find(s => s.box === popup.slot || s.id === popup.slot)?.mirror}`;
            rules.push(
                `.${template.id} [data-popup-query] { flex: 1 1 0; min-width: 0; margin: 0; padding: 0; border: 0; outline: 0; background: transparent; font: inherit; color: inherit; }`,
                `.${template.id}:not([${attr}]) [data-popup-query] { display: none; }`,
                // It takes the text's class, so a state that hides the text (chips standing) must not hide the field with it.
                `.${template.id}[${attr}] [data-popup-query] { display: block !important; }`,
                `.${template.id}[${attr}]:has([data-popup-query]) ${text}:not([data-popup-query]) { display: none; }`);
        }
        // A popup of columns (a Cascader, antd's `-menus`): while shown the box is a row of its columns (`<id>-column`, one per level, Play's and the export's), each at least
        // its width and its height, scrolling on its own, padded inside, a line before each column after the first; a column with nothing shown goes; a search is one column.
        if (popup.columns !== undefined) {
            const col = popup.column, v = token => `var(${cssVarOf(template.id, token)})`;
            const pad = col && v(template.display[(template.slots ?? []).find(s => s.id === popup.slot).box].paddingX);
            const shown = `.${template.id}[${attr}] ${box}`, column = `.${template.id}-column`;
            const scroll = col ? ` height: ${v(col.height)}; padding: ${pad}; overflow-y: auto;` : '';
            rules.push(
                `${shown} { display: flex; flex-direction: row; flex-wrap: nowrap; align-items: flex-start;${col ? ' padding: 0;' : ''} }`,
                `${shown} > ${column} { display: flex; flex-direction: column; flex: 1 0 auto; box-sizing: border-box;${col ? ` min-width: ${v(col.width)};` : ''}${scroll} }`,
                `${shown}:not([data-cascade-search]) > ${column}[data-list-empty] { display: none; }`,
                ...(col ? [`${shown} > ${column} + ${column} { border-inline-start: ${v(col.lineWidth)} solid ${v(col.line)}; }`] : []),
                `${shown}[data-cascade-search] { flex-direction: column; align-items: stretch;${scroll} }`,
                `${shown}[data-cascade-search] > ${column} { display: contents; }`);
        }
        // Under its trigger (Play's measure may flip it above), its options as wide as the list, as the canvas fills them; a list at least as wide as its trigger, a panel (ownWidth: a picker's) as wide as its content.
        return [...rules, `${box} { position: absolute; z-index: var(--z-dropdown); top: 100%; left: 0; ${popup.matchTrigger ? 'right: 0;' : popup.ownWidth ? 'width: max-content;' : 'min-width: 100%; width: max-content;'} }`, ...(popup.matchTrigger ? [`${box} > * { align-self: stretch; }`] : []),
            // It stands off its trigger by the gap token, on whichever side Play put it.
            ...(popup.gap === undefined ? [] : [`${box} { margin-top: var(${cssVarOf(template.id, popup.gap)}); }`, `${box}[data-popup-side="above"] { margin-top: 0; margin-bottom: var(${cssVarOf(template.id, popup.gap)}); }`]),
            // The side the placement names, and a list wider than its trigger.
            ...(popup.align === undefined ? [] : [
                `.${template.id}[data-popup-align^="top"] ${box} { top: auto; bottom: 100%; margin-top: 0;${popup.gap === undefined ? '' : ` margin-bottom: var(${cssVarOf(template.id, popup.gap)});`} }`,
                `.${template.id}[data-popup-align$="right"] ${box} { left: auto; right: 0; }`,
            ]),
            ...(popup.matchProp === undefined ? [] : [
                `.${template.id}[data-popup-fit] ${box} { right: auto; min-width: 100%; width: max-content; }`,
                ...(popup.align === undefined ? [] : [`.${template.id}[data-popup-fit][data-popup-align$="right"] ${box} { left: auto; right: 0; }`]),
            ])];
    });
}
/**
 * The sort indicator (a sort press): dimmed while its column is unsorted, full while the cell says it is sorted, and turned for a descending column. The
 * cell's `data-sort` is written by Play only (press.js applySort), so the export keeps the glyph at rest.
 * @param {any} template
 * @returns {string[]}
 */
function sortRules(template) {
    const entry = (template.press ?? []).find(p => p.sort);
    if (!entry) return [];
    const id = template.id, { asc, desc } = entry.sort;
    return [
        `.${id}-${asc}, .${id}-${desc} {\n  opacity: 0.35;\n}\n`,
        `.${id}[data-sort="asc"] .${id}-${asc}, .${id}[data-sort="desc"] .${id}-${desc} {\n  opacity: 1;\n}\n`,
    ];
}
function expandRules(template) {
    if (!(template.press ?? []).some(p => p.expand)) return [];
    const writer = fieldWritersOf(template).find(w => w.field === 'maxLines');
    return [`.${template.id}[${localAttrOf('expanded')}] .${template.id}-${writer.key} {
  display: block !important;
  -webkit-line-clamp: unset !important;
  overflow: visible !important;
}
`];
}

/**
 * The hover colour of a glyph (`hoverFill`, a colour token): Play and the export only, the canvas is static. A disabled control never changes it.
 * @param {any} template
 * @returns {string[]}
 */
function glyphHoverRules(template) {
    const off = template.focusTarget === 'wrapper' ? ':not(:has(:disabled))' : notDisabledOf(template);
    return template.anatomy.filter(slot => slot.kind === 'glyph' && slot.hoverFill !== undefined)
        .map(slot => `.${template.id}${off} .${template.id}-${slot.id}:hover {
  color: var(${cssVarOf(template.id, slot.hoverFill)});
}
`);
}

/**
 * The handler column that appears on hover or focus (`reveal`): drawn on the canvas always, here transparent and one `slide` off to the right until the control is hovered or holds
 * focus, then fading and sliding in over the time and easing antd gives it (motionDurationMid), and back out on leave. A disabled control never reveals it, and reduced motion shows it
 * at once with no slide.
 * @param {any} template
 * @returns {string[]}
 */
function revealRules(template) {
    if (!template.reveal) return [];
    const id = template.id, slot = `.${id}-${template.reveal.slot}`, off = ':not(:has(:disabled))';
    const { duration, easing, slide } = template.reveal;
    return [
        // The slide leaves the box, so the control clips it: the column never shows outside the border while it moves.
        `.${id} {\n  overflow: hidden;\n}\n`,
        `${slot} {\n  opacity: 0;\n  transform: translateX(${slide});\n  pointer-events: none;\n  transition: opacity ${duration} ${easing}, transform ${duration} ${easing};\n}\n`,
        `.${id}:hover${off} ${slot},\n.${id}:focus-within${off} ${slot} {\n  opacity: 1;\n  transform: translateX(0);\n  pointer-events: auto;\n}\n`,
        `@media (prefers-reduced-motion: reduce) {\n  ${slot} {\n    transition: none;\n    transform: none;\n  }\n}\n`,
    ];
}

function reducedMotion(template) {
    // A dismissed root under reduced motion has no exit: it is hidden at once.
    const dismissed = template.motion?.exit ? `\n  .${template.id}[data-dismissed] {\n    display: none;\n  }` : '';
    // Every export and Play stylesheet carries the same global rule (docs/prioritas-p0-p3.md 3.2); the pseudo-elements are the wave's and the ring's.
    return `@media (prefers-reduced-motion: reduce) {\n  *, *::before, *::after {\n    transition: none !important;\n    animation: none !important;\n  }${dismissed}\n}\n`;
}

/**
 * The rules of a multiline control, scoped to the kind that has it (the root says it as a data attribute). The whole box acts as the field: the cursor is the text cursor over
 * it (not-allowed while disabled). The field fills the box in both directions, at least `rows` lines tall (rows x line height, tokens) and, with autoSize, between the min and max
 * rows; the box adds its padding around it. Resize is one rule per option on the data attribute; autoSize never resizes. The native grip is hidden: the grip glyph is the handle.
 * @param {any} template
 * @returns {string[]}
 */
function multilineRules(template) {
    const ml = controlOf(template)?.multiline;
    if (!ml) return [];
    const id = template.id, slot = controlOf(template).slot;
    const kind = ml.when ? `[${enumAttrOf(template, ml.when.prop)}="${ml.when.is}"]` : '';
    const lineHeight = `var(${cssVarOf(id, template.display[slot].typography)}-line-height)`;
    const rows = name => `var(--${id}-${kebabCase(name)})`;
    const height = count => `calc(${count} * ${lineHeight})`;
    const auto = `[data-${kebabCase(ml.autoSize)}]`, root = `.${id}${kind}`, field = `${root} .${id}-${slot}`;
    return [
        `${root} {\n  cursor: text;\n}\n`,
        `${root}:has(:disabled) {\n  cursor: not-allowed;\n}\n`,
        `${field} {\n  display: block;\n  flex: 1 1 auto;\n  align-self: stretch;\n  min-width: 0px;\n  min-height: ${height(rows(ml.rows))};\n  resize: none;\n}\n`,
        `${field}::-webkit-resizer {\n  display: none;\n}\n`,
        `${root}${auto} .${id}-${slot} {\n  min-height: calc(var(--${id}-${kebabCase(ml.minRows)}, ${rows(ml.rows)}) * ${lineHeight});\n  max-height: ${height(rows(ml.maxRows))};\n}\n`,
        `${root}[data-${kebabCase(ml.resize)}="vertical"] .${id}-${slot} {\n  resize: vertical;\n}\n`,
    ];
}

/**
 * The rules that read what the layout, gap and width props put on the root (see fieldStyleOf): a layout is one rule per option on the data attribute, a gap
 * and a width read their custom property (a width falls back to auto, the hugging layer).
 * @param {any} template
 * @returns {string[]}
 */
/**
 * The width of each ratio layer (ratio.js): its share (a custom property the component writes) of the rail's width less the room the thumbs take, one thumb, or two while
 * the doubling boolean holds. More specific than the layer's own class, so it wins over the width the master drew.
 */
function ratioRules(template) {
    const r = template.ratio;
    if (!r) return [];
    // Each way the ratio is drawn: along the rail's width, or (a vertical slider) its height. No thumb: the whole rail is the room.
    return ratioSpecsOf(r).flatMap(spec => {
        const thumbVar = spec.thumb === undefined ? '0px' : `var(--${template.id}-${kebabCase(template.display[spec.thumb].size)})`;
        const sel = layer => `.${template.id} .${template.id}-${layer}`;
        return spec.layers.flatMap(l => [
            `${sel(l.layer)} { ${spec.axis}: calc((100% - ${thumbVar}) * var(--${template.id}-ratio-${l.layer})); }`,
            ...(spec.double ? [`.${template.id}[data-${kebabCase(spec.double)}] .${template.id}-${l.layer} { ${spec.axis}: calc((100% - ${thumbVar} * 2) * var(--${template.id}-ratio-${l.layer})); }`] : []),
        ]);
    });
}
/**
 * A frame on the root's corner while a boolean holds (`onCorner`, antd's Badge over its children): out of the flow, its middle on the root's top-right corner.
 * The canvas places it the same (placeCornerBoxes in the studio).
 */
function onCornerRules(template) {
    return template.anatomy.filter(s => s.onCorner !== undefined).map(s => {
        const attr = stateAttributesOf(template).find(a => a.prop === s.onCorner).attr;
        const move = template.cornerOffset ? `translate(calc(50% + var(--${template.id}-offset-x, 0px)), calc(-50% + var(--${template.id}-offset-y, 0px)))` : 'translate(50%, -50%)';
        return `.${template.id}[${attr}] > .${template.id}-${s.id} {\n  position: absolute;\n  top: 0;\n  right: 0;\n  transform: ${move};\n}\n`;
    });
}
/** The marks of a slider in the export: the list the marks text gives (parseMarks), each label at its point along the rail or up it. */
function sliderMarksJsx(template, standing) {
    const { min, max } = template.slider, marks = template.slider.marks.prop;
    const spec = ratioSpecsOf(template.ratio)[standing ? 1 : 0];
    const thumb = `var(${cssVarOf(template.id, template.display[spec.thumb].size)})`;
    const share = `Math.min(1, Math.max(0, (m.value - Number(${min})) / ((Number(${max}) - Number(${min})) || 1)))`;
    const point = '`calc(' + thumb + ' / 2 + (100% - ' + thumb + ') * ${' + share + '})`';
    const rev = template.slider.reverse;
    const at = standing ? `${rev ? `...(${rev} ? { top: ${point} } : { bottom: ${point} })` : `bottom: ${point}`}, left: 0, transform: ${rev ? `${rev} ? "translateY(-50%)" : ` : ''}"translateY(50%)"` : `${rev ? `...(${rev} ? { right: ${point} } : { left: ${point} })` : `left: ${point}`}, top: 0, transform: ${rev ? `${rev} ? "translateX(50%)" : ` : ''}"translateX(-50%)"`;
    return `{parseMarks(${marks}).map(m => <span key={m.value} className="${template.id}-mark" style={{ position: "absolute", whiteSpace: "nowrap", ${at} }}>{m.label}</span>)}`;
}
/** The dots of a slider's marks on its rail: each at its point, ringed in the primary colour while the filled part reaches it (antd's dot). */
function sliderDotsJsx(template, standing) {
    const { min, max, value, start, range } = template.slider, m = template.slider.marks;
    const spec = ratioSpecsOf(template.ratio)[standing ? 1 : 0];
    const thumb = `var(${cssVarOf(template.id, template.display[spec.thumb].size)})`;
    const share = `Math.min(1, Math.max(0, (m.value - Number(${min})) / ((Number(${max}) - Number(${min})) || 1)))`;
    const point = '`calc(' + thumb + ' / 2 + (100% - ' + thumb + ') * ${' + share + '})`';
    const rev = template.slider.reverse;
    const at = standing ? `${rev ? `...(${rev} ? { top: ${point} } : { bottom: ${point} })` : `bottom: ${point}`}, left: "50%", transform: ${rev ? `${rev} ? "translate(-50%, -50%)" : ` : ''}"translate(-50%, 50%)"` : `${rev ? `...(${rev} ? { right: ${point} } : { left: ${point} })` : `left: ${point}`}, top: "50%", transform: ${rev ? `${rev} ? "translate(50%, -50%)" : ` : ''}"translate(-50%, -50%)"`;
    const reached = `${m.included} !== false && m.value >= (${range} ? Number(${start}) : Number(${min})) && m.value <= Number(${value})`;
    return `{parseMarks(${m.prop}).map(m => <span key={m.value} className="${template.id}-dot" data-reached={(${reached}) || undefined} style={{ position: "absolute", ${at} }} />)}`;
}
/** The marks' labels: the description colour and the marks' text style, in a frame they are placed in. */
/** The blocks of a segmented line: their size, the rest colour, and the colour of the ones the value fills. */
function segmentRules(template) {
    const g = template.segments;
    if (!g) return [];
    const v = token => `var(${cssVarOf(template.id, token)})`;
    return [`.${template.id}-segment {\n  flex-shrink: 0;\n  width: ${v(g.width)};\n  height: ${v(g.height)};\n  background-color: ${v(g.off)};\n}\n.${template.id}-segment[data-on] {\n  background-color: ${v(g.on)};\n}\n`];
}
/** A reversed slider (antd's reverse): each rail runs from its other end, the layers in the same order (the canvas turns the rail round and packs it at that end). */
function sliderReverseRules(template) {
    const sl = template.slider;
    if (!sl?.reverse) return [];
    // A drag on the rail is the slider's, not the page's scroll.
    const attr = `[data-${kebabCase(sl.reverse)}]`;
    return [`.${template.id} {\n  touch-action: none;\n}\n`, `.${template.id}${attr} .${template.id}-${sl.rail} {\n  flex-direction: row-reverse;\n}\n`, ...(sl.railV ? [`.${template.id}${attr} .${template.id}-${sl.railV} {\n  flex-direction: column-reverse;\n}\n`] : [])];
}
function gradientDisplayRules(template) {
    return Object.entries(template.display).filter(([, props]) => props.gradientFrom !== undefined)
        .map(([key, props]) => `.${template.id}-${key} {\n  background-image: linear-gradient(90deg, var(${cssVarOf(template.id, props.gradientFrom)}), var(${cssVarOf(template.id, props.gradientTo)}));\n}\n`);
}
function sliderHoldRules(template) {
    const hold = template.slider?.hold;
    if (!hold) return [];
    const v = token => `var(${cssVarOf(template.id, token)})`;
    const thumbs = [template.slider.parts, template.slider.partsV ?? []].flatMap(p => [p[1], p[3]]).filter(Boolean).map(id => `.${template.id}-${id}`);
    const held = thumbs.flatMap(sel => [`${sel}:hover`, `.${template.id}:focus-visible ${sel}`, `.${template.id}[data-slider-dragging] ${sel}`]);
    // Larger inside the same footprint: the margins take the growth back, so the rail's ratio does not move.
    return [`${held.join(',\n')} {\n  width: ${v(hold.size)};\n  height: ${v(hold.size)};\n  margin: calc((${v('thumbSize')} - ${v(hold.size)}) / 2);\n  outline: ${v(hold.haloWidth)} solid ${v(hold.halo)};\n}\n`];
}
function sliderTipRules(template) {
    const t = template.slider?.tip;
    if (!t) return [];
    const v = token => `var(${cssVarOf(template.id, token)})`, ty = cssVarOf(template.id, t.typography);
    const thumbs = [template.slider.parts, template.slider.partsV ?? []].flatMap(p => [p[1], p[3]]).filter(Boolean).map(id => `.${template.id}-${id}`);
    const shown = thumbs.flatMap(sel => [`${sel}:hover > .${template.id}-tip`, `.${template.id}:focus-visible ${sel} > .${template.id}-tip`, `.${template.id}[data-slider-dragging] ${sel} > .${template.id}-tip`]);
    return [
        `${thumbs.join(',\n')} {\n  position: relative;\n}\n`,
        `.${template.id}-tip {\n  display: none;\n  position: absolute;\n  padding: ${v(t.paddingY)} ${v(t.paddingX)};\n  border-radius: ${v(t.radius)};\n  background-color: ${v(t.bg)};\n  color: ${v(t.fg)};\n  filter: ${v(t.shadow)};\n  white-space: nowrap;\n  pointer-events: none;\n  z-index: var(--z-tooltip);\n  font-family: var(${ty}-font-family);\n  font-size: var(${ty}-font-size);\n  font-weight: var(${ty}-font-weight);\n  line-height: var(${ty}-line-height);\n  letter-spacing: var(${ty}-letter-spacing);\n}\n`,
        `${shown.join(',\n')} {\n  display: block;\n}\n`,
        // Its side (antd's placement): auto is above a slider across and to the right of one standing up.
        ...[['top', `  left: 50%;\n  bottom: calc(100% + ${v(t.gap)});\n  transform: translateX(-50%);\n`], ['bottom', `  left: 50%;\n  top: calc(100% + ${v(t.gap)});\n  transform: translateX(-50%);\n`], ['left', `  top: 50%;\n  right: calc(100% + ${v(t.gap)});\n  transform: translateY(-50%);\n`], ['right', `  top: 50%;\n  left: calc(100% + ${v(t.gap)});\n  transform: translateY(-50%);\n`]].map(([side, decls]) => {
            const sels = [`.${template.id}[data-${kebabCase(t.placement)}="${side}"] .${template.id}-tip`];
            if (side === 'top') sels.push(`.${template.id}[data-${kebabCase(t.placement)}="auto"]:not([data-${kebabCase(template.slider.vertical)}="true"]) .${template.id}-tip`);
            if (side === 'right') sels.push(`.${template.id}[data-${kebabCase(t.placement)}="auto"][data-${kebabCase(template.slider.vertical)}="true"] .${template.id}-tip`);
            return `${sels.join(',\n')} {\n${decls}}\n`;
        }),
    ];
}
function sliderMarkRules(template) {
    const m = template.slider?.marks;
    if (!m) return [];
    const t = cssVarOf(template.id, m.typography);
    const d = m.dot, v = token => `var(${cssVarOf(template.id, token)})`;
    const dots = `.${template.id}-dot {\n  box-sizing: border-box;\n  width: ${v(d.size)};\n  height: ${v(d.size)};\n  border-radius: 50%;\n  background-color: ${v(d.bg)};\n  border: ${v(d.width)} solid ${v(d.border)};\n}\n.${template.id}-dot[data-reached] {\n  border-color: ${v(d.borderActive)};\n}\n`;
    return [`.${template.id}-${m.box},\n.${template.id}-${m.boxV},\n.${template.id}-${template.slider.rail},\n.${template.id}-${template.slider.railV} {\n  position: relative;\n}\n`, dots, `.${template.id}-mark {\n  color: var(${cssVarOf(template.id, m.fg)});\n  font-family: var(${t}-font-family);\n  font-size: var(${t}-font-size);\n  font-weight: var(${t}-font-weight);\n  line-height: var(${t}-line-height);\n  letter-spacing: var(${t}-letter-spacing);\n}\n`];
}
/**
 * The preview states of a persistent state that guards them off (`previews`: a ghost Button's hover recolours its text and border, never its fill): while the state's
 * attribute holds, each preview state reads its own tokens. Play and the export; the canvas draws the rest.
 */
function statePreviewBlocks(template, selector) {
    const blocked = (template.element.blockClickProps?.length ?? 0) ? ':not([data-blocked])' : '';
    return Object.entries(template.persistentStates).filter(([, def]) => def.previews).flatMap(([state, def]) => Object.entries(def.previews).map(([preview, tokens]) =>
        `${selector}${template.statePseudo[state]}${pseudoOf(template, preview)}${notDisabledOf(template)}${blocked} {\n${Object.entries(tokens).map(([base, token]) => `  ${cssVarOf(template.id, base)}: var(${cssVarOf(template.id, token)});\n`).join('')}}\n`));
}
/** The "+N" of a maxed box (`maxBy`) is positioned, so it paints over the items it follows, as they are (a stroked root is positioned): last on top, as the canvas paints. */
function maxByRules(template) {
    return (template.slots ?? []).filter(s => s.maxBy !== undefined).flatMap(s => {
        const p = s.maxBy.popover, v = token => `var(${cssVarOf(template.id, token)})`;
        const panel = p ? [
            `.${template.id}-${p.panel} {\n  display: none;\n  position: absolute;\n  top: 100%;\n  left: 50%;\n  transform: translateX(-50%);\n  flex-direction: row;\n  gap: ${v(p.gap)};\n  padding: ${v(p.padding)};\n  border-radius: ${v(p.radius)};\n  background-color: ${v(p.bg)};\n  box-shadow: ${v(p.shadow)};\n  z-index: var(--z-popover);\n}\n`,
            `.${template.id}-${s.maxBy.box}:hover > .${template.id}-${p.panel} {\n  display: flex;\n}\n`,
        ] : [];
        return [`.${template.id}-${s.maxBy.box} {\n  position: relative;\n}\n`, ...panel];
    });
}
/** The columns of a time panel scroll: they are clipped to a few options, and the rest is a scroll away. */
function timePanelRules(template) {
    return (template.timePanel?.columns ?? []).map(c => `.${template.id}-${c} { overflow-y: auto; }`);
}
/**
 * The selector from the root's attributes to one of its boxes. A box the root holds itself that takes other components is reached as a child only:
 * the same component nested inside it says its own attributes and must not take the outer one's.
 */
function boxSelector(template, key) {
    const holds = (template.slots ?? []).some(slot => slot.holds !== 'image' && boxesOf(slot).includes(key)) && template.anatomy.some(s => s.id === key && s.parent === undefined);
    // The export wraps a <form>'s boxes in a fieldset (form-export.js); forms do not nest, so a descendant selector stays its own.
    return `${holds && !template.form ? ' >' : ''} .${template.id}-${key}`;
}

/**
 * The overlap of a negative gap (each flow child after the first takes min(0px, gap) as its margin) for a layer whose direction or order an enum turns (a
 * Tabs' tabPlacement): per option, the margin on the side its flow meets the previous child.
 */
function turnedOverlapRules(template) {
    const writers = fieldWritersOf(template).filter(w => (w.field === 'layout' || w.field === 'layoutReverse') && template.props[w.prop]?.type === 'enum');
    // Only a layer an enum turns round (`layoutReverse`): the others keep the one overlap rule of their anatomy's direction.
    return [...new Set(writers.filter(w => w.field === 'layoutReverse').map(w => `${w.key}\u0000${w.prop}`))].flatMap(pair => {
        const [key, prop] = pair.split('\u0000');
        const gap = template.display?.[key]?.gap;
        if (gap === undefined) return [];
        const target = key === 'root' ? '' : boxSelector(template, key);
        const layoutW = writers.find(w => w.key === key && w.prop === prop && w.field === 'layout'), reverseW = writers.find(w => w.key === key && w.prop === prop && w.field === 'layoutReverse');
        const still = key === 'root' ? template.rootLayout : template.anatomy.find(a => a.id === key)?.layout;
        return template.props[prop].options.map(option => {
            const vertical = (layoutW ? layoutW.values?.[option] ?? option : still) === 'vertical', reversed = reverseW?.values?.[option] === true;
            const [start, end] = vertical ? ['margin-top', 'margin-bottom'] : ['margin-left', 'margin-right'];
            const [crossA, crossB] = vertical ? ['margin-left', 'margin-right'] : ['margin-top', 'margin-bottom'];
            return `.${template.id}[data-${prop}="${option}"]${target} > * + * {\n  ${crossA}: 0;\n  ${crossB}: 0;\n  ${reversed ? start : end}: 0;\n  ${reversed ? end : start}: min(0px, var(${cssVarOf(template.id, gap)}));\n}\n`;
        });
    });
}

function fieldRules(template, master, childrenOf) {
    // The decoration lines of one layer compose: one rule per line on its own, then one for every pair (more specific, so it wins) with the value the node holds.
    const flagWriters = fieldWritersOf(template).filter(w => w.flag !== undefined);
    return [...turnedOverlapRules(template), ...[...fieldWritersOf(template), ...rootSizingWritersOf(template)].flatMap(({ prop, key, field, values, flag, fillWhenNone }) => {
        const target = key === 'root' ? '' : boxSelector(template, key);
        if (field === 'fontStyle') return [`.${template.id}[data-${kebabCase(prop)}]${target} {\n  font-style: italic;\n}\n`];
        if (flag !== undefined) {
            const same = flagWriters.filter(w => w.key === key && w.field === field);
            const rules = [`.${template.id}[data-${kebabCase(prop)}]${target} {\n  text-decoration: ${flag};\n}\n`];
            if (same[same.length - 1].prop === prop) {
                const all = same.map(w => `[data-${kebabCase(w.prop)}]`).join('');
                if (same.length > 1) rules.push(`.${template.id}${all}${target} {\n  text-decoration: ${textDecorationOf(same.map(w => w.flag))};\n}\n`);
            }
            return rules;
        }
        // A clamp: while the root says it is on, the text shows its rows (the row count prop of the same layer) and cuts the rest.
        if (field === 'textTruncate') {
            const rows = fieldWritersOf(template).find(w => w.field === 'maxLines' && w.key === key);
            return [`.${template.id}[data-${kebabCase(prop)}]${target} {\n  display: -webkit-box;\n  -webkit-box-orient: vertical;\n  -webkit-line-clamp: ${rows ? `var(--${template.id}-${kebabCase(rows.prop)})` : '1'};\n  overflow: hidden;\n}\n`];
        }
        if (field === 'maxLines') return [];
        if (field === 'layoutWrap' || field === 'wrapReverse') return [`.${template.id}[data-${kebabCase(prop)}]${target} {\n  flex-wrap: ${field === 'layoutWrap' ? 'wrap' : 'wrap-reverse'};\n}\n`];
        // Fixed on a nested layer: the layer keeps the width its `width` writer gives (the master class fills it otherwise, with flex 1 1 0).
        if (field === 'widthSizing') {
            // An enum that maps its options to sizings (a Menu's mode: its row hugs its items): the options that hug drop the fill of the master's class.
            // And the options that fill take what is left along their holder's direction for that option (a Tab's row beside its side bar).
            const holderLayout = option => { const holder = key === 'root' ? undefined : template.anatomy.find(a => a.id === key)?.parent ?? 'root'; const w = fieldWritersOf(template).find(x => x.field === 'layout' && x.key === holder && x.prop === prop); return w ? (w.values?.[option] ?? option) : holder === 'root' ? template.rootLayout : template.anatomy.find(a => a.id === holder)?.layout; };
            // The holder's direction on the main component: the class's own sizing was written for it.
            const restingHolderLayout = () => { const holder = template.anatomy.find(a => a.id === key)?.parent; return holder === undefined ? template.rootLayout : template.anatomy.find(a => a.id === holder)?.layout; };
            const optionSel = option => `.${template.id}${template.props[prop].type === 'boolean' ? (option === 'true' ? `[data-${kebabCase(prop)}]` : `:not([data-${kebabCase(prop)}])`) : `[data-${prop}="${option}"]`}${target}`;
            const options = template.props[prop].type === 'boolean' ? ['true', 'false'] : template.props[prop].options ?? Object.keys(values ?? {});
            const fills = values !== undefined && key !== 'root' && ['enum', 'boolean'].includes(template.props[prop].type) ? options.filter(option => values[option] === 'fill').map(option => `${optionSel(option)} {\n${holderLayout(option) === 'horizontal' ? '  flex: 1 1 0%;\n  min-width: 0px;\n  align-self: auto;' : '  flex: none;\n  align-self: stretch;'}\n}\n`) : [];
            // A layer that hugs across a row the main component lays out across too keeps how it sits on the row's height (a rail that fills it); elsewhere hugging is its
            // cross size, so it stops stretching.
            if (values !== undefined && Object.values(values).includes('hug') && !fieldWritersOf(template).some(w => w.field === 'width' && w.key === key)) return [...fills, ...options.filter(option => values[option] === 'hug').map(option => `.${template.id}${template.props[prop].type === 'boolean' ? (option === 'true' ? `[data-${kebabCase(prop)}]` : `:not([data-${kebabCase(prop)}])`) : `[data-${prop}="${option}"]`}${target} {\n  flex: none;\n${key !== 'root' && holderLayout(option) === 'horizontal' && restingHolderLayout() === 'horizontal' ? '' : '  align-self: auto;\n'}  width: auto;\n}\n`)];
            const width = fieldWritersOf(template).find(w => w.field === 'width' && w.key === key);
            return width ? [`.${template.id}[data-${kebabCase(prop)}]${target} {\n  flex: none;\n  width: var(--${template.id}-${width.prop}, auto);\n}\n`] : [];
        }
        // Flipped: the children run in reverse order (the canvas's layoutReverse), along the layout the same prop gives the layer, else the anatomy's.
        if (field === 'layoutReverse') {
            const layoutOf = option => { const w = fieldWritersOf(template).find(x => x.field === 'layout' && x.key === key && x.prop === prop); return w ? (w.values?.[option] ?? option) : key === 'root' ? template.rootLayout : template.anatomy.find(a => a.id === key)?.layout; };
            // Chrome paints a reversed row's children in their visual order, the canvas in layer order: positioned children paint in layer order, so an overlap
            // (a tab's bar over its box) stays as the canvas draws it. :where keeps the rule at no weight, so a child's own position (absolute) wins.
            return (template.props[prop].options ?? []).filter(option => values?.[option] === true).flatMap(option => [
                `.${template.id}[data-${prop}="${option}"]${target} {\n  flex-direction: ${layoutOf(option) === 'horizontal' ? 'row' : 'column'}-reverse;\n}\n`,
                `:where(.${template.id}[data-${prop}="${option}"]${target}) > * {\n  position: relative;\n}\n`,
            ]);
        }
        if (field === 'layout') {
            // A slot that fills the width it is given takes the cross axis of a vertical root and what is left of the row in a horizontal one (flowSizing, per option).
            // What fills the root's direct box follows the layout: a content slot, or a container of the anatomy, that says `fill` (a FormItem's column).
            // A boolean that turns a holder (a Step's labels under the icons) turns the frames that fill in it too, at the root or in a box of the anatomy.
            const turnedFrames = values === undefined || template.props[prop].type === 'boolean' ? (template.anatomy ?? []).filter(a => a.kind === 'frame' && a.fill === true && a.parent === (key === 'root' ? undefined : key)).map(a => a.id) : [];
            const fills = key === 'root' ? [...(template.slots ?? []).filter(slot => slot.fill && slot.parent === undefined).map(slot => slot.id), ...turnedFrames] : turnedFrames;
            const direction = option => `.${template.id}[data-${prop}="${option}"]${target} {\n  flex-direction: ${(values?.[option] ?? option) === 'horizontal' ? 'row' : 'column'};\n}\n`;
            // A frame that fills the height it is given (`fillV`, a vertical Slider's rail) takes the cross axis of a row and what is left of a column.
            const tallFrames = values === undefined || template.props[prop].type === 'boolean' ? (template.anatomy ?? []).filter(a => a.kind === 'frame' && a.fillV === true && a.parent === (key === 'root' ? undefined : key)).map(a => a.id) : [];
            // One rule per box: it takes what is left along the holder's direction when it fills that axis, and stretches across when it fills the other.
            const turned = (option, id) => {
                const across = (values?.[option] ?? option) === 'horizontal';
                const along = (across ? fills : tallFrames).includes(id), cross = (across ? tallFrames : fills).includes(id);
                return `.${template.id}[data-${prop}="${option}"] .${template.id}-${id} {\n${along ? `  flex: 1 1 ${across ? '0' : '0%'};\n  ${across ? 'min-width' : 'min-height'}: 0px;\n` : '  flex: none;\n'}  align-self: ${cross ? 'stretch' : 'auto'};\n}\n`;
            };
            // A boolean prop (a Segmented's vertical) says true or false on the root.
            return (template.props[prop].options ?? ['true', 'false']).flatMap(option => [direction(option), ...[...new Set([...fills, ...tallFrames])].map(id => turned(option, id))]);
        }
        // A prop that aligns the content to the end: one rule per side, selected on the data attribute the root carries.
        if (field === 'counterAlign') {
            const rules = alignValuesOf({ values, field }).map(side => `.${template.id}[data-${prop}-cross="${side}"]${target} {\n  align-items: ${['center', 'baseline', 'stretch'].includes(side) ? side : `flex-${side}`};\n}\n`);
            return rules;
        }
        if (field === 'textAlign') return alignValuesOf({ values, field }).map(side => `.${template.id}[data-${prop}-text="${side}"]${target} {\n  text-align: ${side};\n}\n`);
        if (field === 'justify') return template.props[prop].options.map(side => `.${template.id}[data-${prop}="${side}"]${target} {\n  justify-content: ${side.startsWith('space-') ? side : justifyOf(side)};\n}\n`);
        if (field === 'primaryAlign') return alignValuesOf({ values, field }).map(side => `.${template.id}[data-${prop}-align="${side}"]${target} {\n  justify-content: ${justifyOf(side)};\n}\n`);
        if (field === 'fillColor') return [`.${template.id}[data-${kebabCase(prop)}]${target} {\n  background-color: var(--${template.id}-${kebabCase(prop)});\n}\n`];
        // A picture is drawn on the layer's own box, which clips it, over the box's own flat colour (the fallback until the picture loads, or if it fails). Its fit comes from the
        // fill the main component's layer holds (the same props the canvas reads).
        if (field === 'imageFill') {
            const layer = key === 'root' ? master : childrenOf(master.id).find(c => c.behavior?.group === key || c.behavior?.slot === key);
            const masterFill = layer?.fills?.find(f => f.type === 'image' || f.type === 'video' || isGradientFill(f) || f.type === 'pattern') ?? { mode: 'fill' };
            const layout = imageFillLayout(masterFill) ?? { position: 'center', size: 'cover', repeat: 'no-repeat' };
            const filter = imageAdjustFilter(masterFill);
            const rotation = imageRotationOf(masterFill);
            // A gradient on a picture layer is baked as its full CSS layer (the same string the canvas and Play read); a pattern
            // repeats the runtime picture as its tile (the baked tile size when the natural size is measured, the scale otherwise).
            const gradientBase = isGradientFill(masterFill) ? gradientCss(masterFill) : null;
            const patternBase = !gradientBase && masterFill.type === 'pattern' ? patternLayout(masterFill) : null;
            const tileSize = patternBase && masterFill.iw && masterFill.ih ? `${Math.round(masterFill.iw * (masterFill.scale || 1) * 100) / 100}px ${Math.round(masterFill.ih * (masterFill.scale || 1) * 100) / 100}px` : patternBase?.size;
            const lines = gradientBase ? [`background: ${gradientBase.layer};`] : patternBase
                ? [`background-image: var(--${template.id}-${prop});`, ...(tileSize ? [`background-size: ${tileSize};`] : []), `background-position: ${patternBase.position};`, `background-repeat: ${patternBase.repeat};`]
                : [`background-image: var(--${template.id}-${prop});`];
            if (!gradientBase && !patternBase) {
                if (layout.size) lines.push(`background-size: ${layout.size};`);
                if (layout.position) lines.push(`background-position: ${layout.position};`);
                lines.push(`background-repeat: ${layout.repeat};`);
            }
            if (filter) lines.push(`filter: ${filter};`);
            if (rotation) lines.push(`rotate: ${rotation}deg;`);
            // An instance's own fit overrides the main component's: one rule per fit, selected on the attribute the instance says.
            // Without an override the instance inherits the main component's values above.
            const fits = ['fill', 'fit', 'crop', 'tile'].map(mode => {
                const base = mode === 'crop' && masterFill.mode === 'crop' ? masterFill : { mode };
                const l = imageFillLayout(base) ?? { repeat: 'no-repeat' };
                return `.${template.id}[data-${prop}-fit="${mode}"]${target} {\n  background-size: ${l.size ?? 'auto'};\n  background-position: ${l.position ?? '0 0'};\n  background-repeat: ${l.repeat};\n}\n`;
            });
            const scaleRule = `.${template.id}[data-${prop}-scale]${target} {\n  background-size: var(--${template.id}-${prop}-size);\n}\n`;
            // An instance's own rotation and adjustment override the main component's: the same props the canvas reads, as custom properties the rules read.
            const rotateRule = `.${template.id}[data-${prop}-rotate]${target} {\n  rotate: var(--${template.id}-${prop}-rotate);\n}\n`;
            const filterRule = `.${template.id}[data-${prop}-filter]${target} {\n  filter: var(--${template.id}-${prop}-filter);\n}\n`;
            // An instance's own crop window overrides the main component's: the anchor as percentages and the zoom as a percentage of the box, the same
            // strings the export base draws (see cropCssVars), read from custom properties so one instance's crop never leaks into another's.
            const cropRule = `.${template.id}[data-${prop}-crop]${target} {\n  background-position: var(--${template.id}-${prop}-croppos);\n  background-size: var(--${template.id}-${prop}-cropsize);\n}\n`;
            // An instance's own video source is a video element on the layer's own box, clipped to it and its corners, below the children, with the
            // mode's object fit: the main component's mode is the base, and the fit prop overrides it per instance like it does the background.
            const videoClip = `.${template.id}[data-${prop}-video]${target} {\n  position: relative;\n  overflow: hidden;\n}\n`;
            const videoBase = `.${template.id}[data-${prop}-video]${target} video {\n  position: absolute;\n  inset: 0;\n  width: 100%;\n  height: 100%;\n  object-fit: ${videoObjectFit(masterFill.mode)};\n  object-position: ${videoObjectPosition(masterFill)};\n  border-radius: inherit;\n}\n`;
            const videoFits = [['fill', 'cover'], ['fit', 'contain'], ['tile', 'contain']].map(([mode, fit]) => `.${template.id}[data-${prop}-fit="${mode}"][data-${prop}-video]${target} video {\n  object-fit: ${fit};\n}\n`);
            const videoCrop = `.${template.id}[data-${prop}-fit="crop"][data-${prop}-video]${target} video {\n  object-fit: cover;\n  object-position: ${videoObjectPosition(masterFill.mode === 'crop' ? masterFill : { mode: 'crop' })};\n}\n`;
            return [`.${template.id}[data-${prop}]${target} {\n${lines.map(l => `  ${l}\n`).join('')}}\n`, ...fits, scaleRule, rotateRule, filterRule, cropRule, videoClip, videoBase, ...videoFits, videoCrop];
        }
        // A nested layer with a sizing writer takes its width only while that says Fixed (the rule above): a filling layer keeps its flex size.
        if (field === 'width' && key !== 'root' && fieldWritersOf(template).some(w => w.field === 'widthSizing' && w.key === key)) return [];
        const own = key === 'root' ? `.${template.id}` : `.${template.id}-${key}`;
        // An option a following map gives no width (a Drawer at the top or bottom) spans its container in the export, as antd's does (Play draws the node's own width inline).
        const spans = field === 'width' && fillWhenNone === true ? [...new Set(Object.values(values ?? {}).filter(v => v !== null && typeof v === 'object').flatMap(v => (template.props[v.prop]?.options ?? []).filter(o => v.values[o] === undefined).map(o => `${own}[data-${kebabCase(v.prop)}="${o}"]`)))] : [];
        if (spans.length) return [`${own} {\n  width: var(${fieldVarOf(template, { prop, field })}, auto);\n}\n`, `${spans.join(',\n')} {\n  width: 100%;\n}\n`];
        return [`${own} {
  ${field === 'gap' ? `gap: var(--${template.id}-${prop})` : `${field}: var(${fieldVarOf(template, { prop, field })}, auto)`};
}
`];
    })];
}

/** An anatomy box that is rounded, stroked and clips its children (a bordered Descriptions). */
const clipsAtCorners = (template, key) => template.display[key]?.radius !== undefined && template.display[key]?.stroke !== undefined && template.anatomy.some(s => s.id === key && s.clip === true);

/** A text with `centerWhen` is centred while the root says that state. */
const centerRules = template => template.anatomy.filter(s => s.centerWhen !== undefined).map(s => `.${template.id}${template.statePseudo[s.centerWhen]} .${template.id}-${s.id} {\n  text-align: center;\n}\n`);
/** A field that takes a typed page draws its focus as its border in the focus colour (antd's input focus), not the browser's ring: Play's focusable box and the export's input. */
const pageJumpRules = template => (template.pageJump ?? []).filter(j => j.focus !== undefined).map(j => {
    const d = template.display[j.box];
    return `.${template.id}-${j.box}:focus {\n  outline: none;\n  box-shadow: inset 0 0 0 var(${cssVarOf(template.id, d.strokeWidth)}) var(${cssVarOf(template.id, j.focus)});\n}\n`;
});

/** A container with `hideWhen` is not drawn while the root says that state (dom-tree.js draws it in any case, so it can come back). */
const hideWhenRules = template => template.anatomy.filter(s => s.hideWhen !== undefined).map(s => `.${template.id}${template.statePseudo[s.hideWhen]} .${template.id}-${s.id} {\n  display: none;\n}\n`);

/** The padding of such a box less its border's width, over the box's own padding rule. */
function clippedBorderRules(template) {
    return template.anatomy.filter(s => clipsAtCorners(template, s.id)).map(s => {
        const { paddingX, paddingY, strokeWidth } = template.display[s.id];
        const less = token => `calc(var(${cssVarOf(template.id, token)}) - var(${cssVarOf(template.id, strokeWidth)}))`;
        // A box with no padding of its own has none to give back.
        return paddingX === undefined ? '' : `.${template.id} .${template.id}-${s.id} {\n  padding-inline: ${less(paddingX)};\n  padding-block: ${less(paddingY)};\n}\n`;
    });
}

/** The inset shadow that draws a stroke on one side of a box: the line the canvas paints inside the box, which takes no room in the layout. */
function sideShadowOf(side, width, colour) {
    const offset = { left: [width, '0'], right: [`calc(-1 * ${width})`, '0'], top: ['0', width], bottom: ['0', `calc(-1 * ${width})`] }[side];
    return `inset ${offset[0]} ${offset[1]} 0 ${colour}`;
}
/**
 * The rule of each container of the anatomy: the box frame's own auto layout and flow sizing, as the canvas lays it out (a missing frame is laid out as its
 * schema says). Its children are styled by their own rules.
 * @param {any} template
 * @param {any} master
 * @param {(id: string) => any[]} childrenOf
 * @returns {string[]}
 */
function groupRules(template, master, childrenOf) {
    // The layers of the master, at any depth (a container may sit in a container).
    const below = id => (childrenOf(id) ?? []).flatMap(c => [c, ...below(c.id)]);
    const held = below(master.id);
    // A container the master does not hold is laid out as the layer an instance gets (alignment, sizing, strokes, pinned edge), not as a bare frame.
    const layerOf = slot => held.find(c => c.behavior?.group === slot.id) ?? (slot.managed ? managedContainerLayer(template, slot.id, resolveProps(template, {}), { id: slot.id, parentId: master.id }) : { type: 'frame', layout: slot.layout, w: 0, h: 0, layoutSizingH: 'hug', layoutSizingV: 'hug' });
    return template.anatomy.filter(slot => slot.kind === 'frame').map(slot => {
        const node = layerOf(slot);
        const holder = slot.parent === undefined ? master : layerOf(template.anatomy.find(x => x.id === slot.parent));
        // An axis bound to a variable is the token's value (the display rule writes it): the node's own number is not a second source, and written after the token it would win.
        // The frames of one holder that fill its row share it equally when all of them fill (see fillShareCount): the browser's flex rounding is uneven from zero.
        // The siblings of one holder share it when they all show under the same condition (a Card's action cells show with the actions bar).
        const frames = template.anatomy.filter(s => s.kind === 'frame' && s.parent === slot.parent);
        const sameCondition = frames.every(s => JSON.stringify(s.shownWhen) === JSON.stringify(slot.shownWhen));
        const shares = slot.parent === undefined || !sameCondition ? 1 : fillShareCount(holder, frames.map(s => layerOf(s)));
        // A box shown only for some options of an enum that turns its holder (a Tabs' side line, there while the bar is beside the panes) sits in the holder as those options lay it out.
        const turner = slot.shownWhen && fieldWritersOf(template).find(w => w.field === 'layout' && w.key === (slot.parent ?? 'root') && template.props[w.prop]?.type === 'enum');
        const turned = turner ? [...new Set(template.props[turner.prop].options.filter(o => conditionHolds(slot.shownWhen, resolveProps(template, { [turner.prop]: o }))).map(o => turner.values?.[o] ?? o))] : [];
        const sizing = flowSizing(node, turned.length === 1 ? { ...holder, layout: turned[0] } : holder, shares);
        // A width or height the display maps (a header cell's split) is the token's too.
        if (node.vars?.w !== undefined || template.display[slot.id]?.width !== undefined) delete sizing.width;
        if (node.vars?.h !== undefined || template.display[slot.id]?.height !== undefined) delete sizing.height;
        // Padding and gap a display token maps are the token's: the layer's own fallback numbers would be written after it and win.
        // A frame that stacks its layers (layout none) is a grid of one cell: every layer takes the same cell, so they overlap.
        const layout = node.layout === 'none' ? { display: 'grid' } : flexOf(node, 0);
        const mapped = template.display[slot.id] ?? {};
        if (['paddingX', 'paddingY', 'paddingStart', 'paddingEnd', 'paddingTop', 'paddingBottom'].some(p => mapped[p] !== undefined)) delete layout.padding;
        if (mapped.gap !== undefined) { delete layout.columnGap; delete layout.rowGap; }
        // A container that clips its content (a Rate Star's halves) clips it here too, as the canvas does; a time panel's column scrolls instead (timePanelRules).
        const clip = slot.clip === true && !(template.timePanel?.columns ?? []).includes(slot.id) ? { overflow: 'clip' } : {};
        return `.${template.id}-${slot.id} {
${cssDecls({ ...layout, ...sizing, ...clip }).join('')}}
${node.layout === 'none' ? `.${template.id}-${slot.id} > * {
  grid-area: 1 / 1;
}
` : ''}${node.layout === 'grid' ? `:where(.${template.id}-${slot.id}) > * {
  grid-column: 1 / -1;
}
` : ''}`;
    });
}

/**
 * The rule that hides each glyph while its state attribute is off: the glyph is always in the markup, and the root's attribute (`data-checked`) decides.
 * @param {any} template
 * @returns {string[]}
 */
function glyphRules(template) {
    const attrs = stateAttributesOf(template);
    const attrOf = prop => attrs.find(a => a.prop === prop).attr;
    return template.anatomy.filter(slot => slot.kind === 'glyph').flatMap(slot => {
        const on = `.${template.id}`, glyph = `.${template.id}-${slot.id}`;
        // A glyph is hidden when any of its tests fails: a state that must be on fails without its attribute, one that must be off fails with it, an enum option fails
        // while the root says another.
        const fails = glyphTests(slot.shownWhen).map(t => typeof t.is === 'string' ? `${on}:not([${enumAttrOf(template, t.prop)}="${t.is}"]) ${glyph}` : t.is ? `${on}:not([${attrOf(t.prop)}]) ${glyph}` : `${on}[${attrOf(t.prop)}] ${glyph}`);
        const press = (template.press ?? []).find(p => p.slot === slot.id);
        // A corner glyph is out of the flow, `inset` in from the box's outer corner: the border is inside the padding box, so the offset is the inset minus the border width (as the canvas, whose stroke is inside the box).
        const corner = slot.corner === 'bottom-right' ? [`${glyph} {\n  position: absolute;\n  right: calc(${slot.inset ? `var(${cssVarOf(template.id, slot.inset)})` : '0px'} - var(${cssVarOf(template.id, template.display.root.strokeWidth)}));\n  bottom: calc(${slot.inset ? `var(${cssVarOf(template.id, slot.inset)})` : '0px'} - var(${cssVarOf(template.id, template.display.root.strokeWidth)}));\n}\n`] : [];
        return [`${fails.join(',\n')} {
  display: none;
}
`, ...corner, ...(press ? [`${glyph} {
  cursor: ${press.resize ? 'ns-resize' : 'pointer'};
}
${on}:has(:disabled) ${glyph} {
  cursor: not-allowed;
}
`] : [])];
    });
}

/**
 * The rule of each content slot's element: the slot frame's own auto layout and flow sizing, the canvas rules (a missing frame is laid out as its schema
 * says, so the export still draws; Diagnostics report the missing frame). Nothing of the icon rules (size, colour) applies to slot content.
 * @param {any} template
 * @param {any} master
 * @param {(id: string) => any[]} childrenOf
 * @returns {string[]}
 */
function slotRules(template, master, childrenOf) {
    return (template.slots ?? []).filter(slot => !boxesOf(slot).length).map(slot => {
        // A slot the master holds no layer for (a conditional one, off at the sample props) is styled as the layer an instance makes of it (no gap, no padding, hugging).
        // The slot's layer may sit in a container (a Layout's logo in its sider's logo box): it is found below the master, and it fills along its holder's axis.
        const below = id => childrenOf(id).flatMap(c => [c, ...below(c.id)]);
        const held = below(master.id).find(c => c.propBind?.slot === slot.id);
        const holderSpec = slot.parent === undefined ? null : template.anatomy.find(a => a.id === slot.parent);
        const holder = held ? (held.parentId === master.id ? master : below(master.id).find(c => c.id === held.parentId) ?? master) : holderSpec ? { layout: holderSpec.layout, layoutSizingH: holderSpec.fill === true ? 'fill' : 'hug', layoutSizingV: 'hug' } : master;
        const node = held ?? { type: 'frame', layout: slot.layout, ...(slot.align === 'center' ? { primaryAlign: 'center', counterAlign: 'center' } : {}), w: 0, h: 0, gap: 0, padding: 0, layoutSizingH: slot.fill === true ? 'fill' : 'hug', layoutSizingV: slot.fillCross === true ? 'fill' : 'hug' };
        // An empty hug slot keeps the canvas's floor (emptySlotFloor): `:empty` is the canvas's childCount 0.
        const floorH = emptySlotFloor({ propBind: { slot: slot.id }, sourceId: slot.id }, 'h', node.layoutSizingV ?? 'hug', 0, slotHolderLayout(template, slot));
        const floor = floorH === null ? '' : `.${template.id}-${slot.id}:empty {
  min-height: ${floorH}px;
}
`;
        return `.${template.id}-${slot.id} {
${cssDecls({ ...flexOf(node, 0), ...flowSizing(node, holder) }).join('')}}
${floor}`;
    });
}

/** A column box whose items the canvas fills across (`fillCounter`) fills them in the export too, where each carries the width of its own main component. */
function boxFillRules(template) {
    return (template.slots ?? []).filter(slot => slot.fillCounter === true && slot.layout === 'vertical')
        .flatMap(slot => boxesOf(slot).map(box => `.${template.id} .${template.id}-${box} > * {\n  align-self: stretch;\n  width: auto;\n}\n`));
}

/**
 * The gradient and pattern fills of the main component per surface layer, plus an instance's own params for them: a master gradient is baked
 * as its full CSS layer (the same string the canvas and Play read, over the token colour fallback the display rules draw); a master pattern
 * keeps the token colour (its tile needs a runtime picture). An instance's own stops, positions, alpha, transform or tile, scale, spacing
 * and alignment ride custom properties read by rules that win over the base; an instance that says nothing keeps the main component's fill.
 * @param {any} template
 * @param {any} master
 * @param {(id: string) => any[]} childrenOf
 * @returns {string[]}
 */
function gradientPatternRules(template, master, childrenOf) {
    const layerOf = key => key === 'root' ? master : (childrenOf(master.id) ?? []).find(c => c.behavior?.group === key || c.behavior?.slot === key);
    return fillSurfaceKeys(template).flatMap(key => {
        const target = key === 'root' ? '' : boxSelector(template, key);
        const layer = layerOf(key);
        const fill = layer ? topFillOf(getFills(layer)) : undefined;
        const base = fill && isGradientFill(fill) ? gradientCss(fill) : null;
        return [
            ...(base ? [`.${template.id}${target} {\n  background: ${base.layer};\n}\n`] : []),
            `.${template.id}[data-${key}-gradient]${target} {\n  background: var(--${template.id}-${key}-gradient);\n}\n`,
            `.${template.id}[data-${key}-pattern]${target} {\n  background: var(--${template.id}-${key}-pattern);\n}\n`,
        ];
    });
}

/**
 * An instance's own whole-fill override per surface layer: the rule reads the instance's complete background first and wins by coming after the
 * base and picture rules; an instance that says nothing matches no rule and keeps the main component's fill.
 * @param {any} template
 * @returns {string[]}
 */
function fillOverrideRules(template) {
    return fillSurfaceKeys(template).map(key => {
        const target = key === 'root' ? '' : boxSelector(template, key);
        return `.${template.id}[data-${key}Fill]${target} {\n  background: var(--${template.id}-${key}Fill);\n}\n`;
    });
}
function stylesheet(template, binding, variables, problems, master, childrenOf, options = {}) {
    const dims = variableProps(template).map(([prop]) => prop);
    // One index for every token read below (each mode combination, state and theme): building it per read is what made Play of a full Design System slow.
    const index = indexItems(variables.items || []);
    /** @type {Record<string, string[]>} */
    const modes = {};
    for (const dim of dims) {
        const collectionId = binding.variables[dim];
        if (!collectionId) { problems.push({ dimension: dim, reason: 'dimension-unbound' }); modes[dim] = []; continue; }
        const collection = (variables.collections || []).find(c => c.id === collectionId);
        if (!collection) { problems.push({ dimension: dim, reason: 'collection-missing' }); modes[dim] = []; continue; }
        if (!collection.modes?.length) problems.push({ dimension: dim, reason: 'no-modes' });
        modes[dim] = (collection.modes || []).map(/** @param {{ id: string }} m */ m => m.id);
    }
    const combos = dims.reduce((acc, dim) => acc.flatMap(combo => modes[dim].map(mode => ({ ...combo, [dim]: mode }))), [{}]);
    const geometry = { border: tokenValueOf(template, binding, variables, 'borderWidth'), outline: tokenValueOf(template, binding, variables, 'outlineWidth') };
    const blocks = displayRules(template, master, childrenOf, geometry);
    for (const [dim, def] of variableProps(template)) {
        // A style is keyed by the mode's name; the selector names the mode's id, as every other mode rule does.
        const collection = (variables.collections || []).find(c => c.id === binding.variables[dim]);
        for (const [key, rule] of Object.entries(def.styles ?? {})) {
            const mode = collection && modeOfStyleKey(collection.modes || [], key);
            if (!mode) continue;
            // The root draws the style as its border; a line slot draws it as its rule.
            const selectors = [`.${template.id}[data-${dim}="${mode.id}"]`, ...template.anatomy.filter(s => s.kind === 'line').map(s => `.${template.id}[data-${dim}="${mode.id}"] .${template.id}-${s.id}`)];
            blocks.push(`${selectors.join(',\n')} {\n  border-style: ${rule.borderStyle};\n}\n`);
        }
    }
    if (template.chart) blocks.push(...chartRules(template.id, property => `var(${cssVarOf(template.id, template.chart.labelTypography)}-${property})`));
    const { disabledState } = template.element;
    // A derived boolean (page 1 is the start, a Calendar alone) is the root's attribute, never a default: the base rule is drawn with it off, and its state rule carries
    // what it changes. One that holds at the defaults (a Calendar is alone unless a picker embeds it) would otherwise put its state into the base rule, with nothing to undo it.
    const defaults = Object.fromEntries(Object.entries(resolveProps(template, {})).map(([name, value]) => [name, template.props[name]?.derived !== undefined && typeof value === 'boolean' ? false : value]));
    // A studio preview (studioPreviews) is the canvas's view only: Play and the export never draw it.
    const stateNames = [...Object.keys(template.persistentStates).filter(name => !template.persistentStates[name].as || template.persistentStates[name].inert === true), ...Object.keys(template.previewStates).filter(s => !(template.studioPreviews ?? []).includes(s))];
    /** The tokens a state draws with, in the modes `modesNow`. */
    const changedOf = (state, modesNow) => {
        const persistent = template.persistentStates[state];
        return persistent
            ? previewOf(template, binding, modesNow, variables, { ...defaults, [persistent.prop]: true }, 'default', index).vars
            : previewOf(template, binding, modesNow, variables, template.previewRequires?.[state] ? { ...defaults, [template.previewRequires[state]]: true } : defaults, state, index).vars;
    };
    /** The rules of one state under `selector`: `delta` is what the state changes. */
    const emitState = (state, selector, delta) => {
            const pseudo = pseudoOf(template, state);
            const persistent = template.persistentStates[state];
            // The interaction switch reads the active variable, so status and mode colours fall out of the mode
            // blocks; only the rest colour is resolved. Schema-driven: any template declaring the token pair.
            const restVar = cssVarOf(template.id, 'outline-color');
            const activeTokens = [...(template.tokens.fromVariant ?? []), ...(template.tokens.fromColor ?? []), ...(template.tokens.fromStatus ?? []), ...(template.tokens.fromSize ?? [])];
            // The ring reads the token the state names for it: focus its active colour, keyboard focus its own (a borderless Input rings for the keyboard alone).
            const ringToken = template.previewStates[state]?.['outline-color'] ?? 'outline-color-active';
            if (delta[restVar] !== undefined && activeTokens.includes(ringToken)) delta[restVar] = `var(${cssVarOf(template.id, ringToken)})`;
            // A preview colour a persistent state replaces (a horizontal sub menu's hover fill is none) is read from its variable, so the state's own value wins.
            if (!persistent) for (const [base, target] of Object.entries(template.previewStates[state] ?? {})) {
                if (delta[cssVarOf(template.id, base)] !== undefined && Object.values(template.persistentStates).some(p => Object.hasOwn(p.tokens, target))) delta[cssVarOf(template.id, base)] = `var(${cssVarOf(template.id, target)})`;
            }
            // A disabled element shows only its disabled style: the other states never apply to it.
            // Nor do they apply while a click-blocking prop holds (a loading Button): those guards also exclude [data-blocked].
            // A wrapper focus target reflects the inner control state: the disabled rule matches
            // `:has(:disabled)`, focus matches `:has(:focus-visible)` with a `:focus-within` fallback, and the
            // other states are guarded by `:not(:has(:disabled))`. Plain `:focus`, `:focus-visible` and
            // `:disabled` never match the wrapper, so no dead rule is emitted for them.
            const wrapperTarget = template.focusTarget === 'wrapper';
            // A click-blocking prop held hides the interaction states, like disabled does; a persistent state it carries (a checked Switch that loads) still applies, as the canvas binds it.
            const blockedGuard = !persistent && (template.element.blockClickProps?.length ?? 0) ? ':not([data-blocked])' : '';
            const noDisabled = wrapperTarget ? [':not(:has(:disabled))', ...inertPseudosOf(template).map(p => `:not(:has(${p}))`)].join('') : notDisabledOf(template);
            // A marker state (strong, code) says how the text looks, not what it is doing: a disabled element keeps it, so it carries no disabled guard.
            const guard = state === disabledState || persistent?.marker === true || persistent?.inert === true ? '' : `${noDisabled}${blockedGuard}`;
            if (!Object.keys(delta).length) return;
            // A preview state does not apply while a state the root says as an attribute replaces the tokens it changes (the checked look wins over hover).
            const replaced = persistent ? '' : stateAttributesOf(template).filter(a => Object.keys(template.persistentStates[a.state].tokens).some(base => Object.hasOwn(template.previewStates[state] ?? {}, base))).map(a => `:not(${template.statePseudo[a.state]})`).join('');
            // A preview state gated by a boolean prop (Card's hover needs Hoverable) matches only while the root says the prop's attribute.
            const gateAttr = persistent ? undefined : stateAttributesOf(template).find(a => a.prop === template.previewRequires?.[state])?.attr;
            const gate = gateAttr ? `[${gateAttr}]` : '';
            const sels = !wrapperTarget ? [`${selector}${gate}${pseudo}${replaced}${guard}`]
                : state === disabledState ? [`${selector}:has(:disabled)`]
                // A marker state is said on the root itself (no stepper, a spinner), so it matches there as well as inside.
                // A state the root says as a data attribute (a number past its limit) is on the root itself, which `:has` never matches.
                : persistent && pseudo?.startsWith('[data-') && (persistent.marker === true || stateAttributesOf(template).some(a => a.state === state)) ? [`${selector}${pseudo}${guard}`, `${selector}:has(${pseudo})${guard}`]
                : persistent && pseudo ? [`${selector}:has(${pseudo})${guard}`]
                : pseudo === ':focus' ? [`${selector}:has(:focus-visible)${guard}`, `${selector}:focus-within${guard}`]
                // Keyboard focus only: no focus-within fallback, which a pointer focus matches too.
                : pseudo === ':focus-visible' ? [`${selector}:has(:focus-visible)${guard}`]
                : [`${selector}${pseudo}${guard}`];
            for (const sel of sels) blocks.push(`${sel} {\n${declarations(delta)}}\n`);
    };
    for (const combo of combos) {
        const selector = `.${template.id}${dims.map(dim => `[data-${dim}="${combo[dim]}"]`).join('')}`;
        const base = previewOf(template, binding, combo, variables, defaults, 'default', index);
        for (const u of base.unresolved) problems.push({ ...u, ...combo });
        if (Object.keys(base.vars).length) blocks.push(`${selector} {\n${declarations(base.vars)}}\n`);
        // A state writes what differs from the base, and what an earlier state changed that it sets again (a horizontal Menu Item clears the fill Selected gave it).
        // Only a token the state names itself, over one an earlier persistent state changed: the later rule must set it back.
        const written = new Set();
        for (const state of stateNames) {
            const own = new Set(Object.keys(template.persistentStates[state]?.tokens ?? {}).map(token => cssVarOf(template.id, token)));
            const delta = Object.fromEntries(Object.entries(changedOf(state, combo)).filter(([name, value]) => base.vars[name] !== value || (written.has(name) && own.has(name))));
            if (template.persistentStates[state]) for (const name of Object.keys(delta)) written.add(name);
            emitState(state, selector, delta);
        }
        blocks.push(...statePreviewBlocks(template, selector));
    }
    // The theme: the first mode of the theme collection is what the rules above read; each other mode adds the values that differ from it, on the root that says its mode
    // (`data-theme`, written by Play from the node's resolved mode). A state's rule repeats what it changes in that mode, and what the mode changes under it.
    const themeCollection = options.themes ? (variables.collections || []).find(c => c.name === THEME_COLLECTION && (c.modes?.length ?? 0) > 1) : undefined;
    const differs = (a, b) => Object.fromEntries(Object.entries(a).filter(([name, value]) => b[name] !== value));
    for (const theme of (themeCollection?.modes ?? []).slice(1).map(m => m.id)) for (const combo of combos) {
        const selector = `.${template.id}${dims.map(dim => `[data-${dim}="${combo[dim]}"]`).join('')}[data-theme="${theme}"]`;
        const now = { ...combo, [themeCollection.id]: theme }, first = { ...combo, [themeCollection.id]: themeCollection.modes[0].id };
        const base = previewOf(template, binding, now, variables, defaults, 'default', index).vars;
        const baseDelta = differs(base, previewOf(template, binding, first, variables, defaults, 'default', index).vars);
        if (Object.keys(baseDelta).length) blocks.push(`${selector} {\n${declarations(baseDelta)}}\n`);
        // A theme rule outweighs every rule without the theme, so a later state restates what an earlier one set here (a horizontal item stays unfilled when selected).
        const written = new Set();
        for (const state of stateNames) {
            const drawn = changedOf(state, now);
            const own = Object.keys(template.persistentStates[state]?.tokens ?? {}).map(token => cssVarOf(template.id, token));
            const again = Object.fromEntries(own.filter(name => written.has(name) && drawn[name] !== undefined).map(name => [name, drawn[name]]));
            const delta = { ...differs(drawn, base), ...differs(drawn, changedOf(state, first)), ...again };
            if (template.persistentStates[state]) for (const name of Object.keys(delta)) written.add(name);
            emitState(state, selector, delta);
        }
    }
    // A hiding state takes the root out of Play and the export while it holds (the canvas keeps the node).
    // A hiding state wins over the root's own display (Play writes the root's layout inline).
    for (const [state, def] of Object.entries(template.persistentStates)) if (def.hide === true) blocks.push(`.${template.id}${template.statePseudo[state]} {\n  display: none !important;\n}\n`);
    blocks.push(...iconHoverRules(template), ...iconDisabledRules(template), ...dimRules(template), ...swapRules(template));
    if (template.parts?.some(part => part.spin) || template.anatomy?.some(slot => slot.spin)) blocks.push(`@keyframes ${SPIN_KEYFRAMES} {\n  to { transform: rotate(360deg); }\n}\n`);
    if (template.parts?.some(part => part.scale)) blocks.push(`@keyframes ${SCALE_KEYFRAMES} {\n  0% { transform: scale(0); opacity: 0; }\n  50% { opacity: 1; }\n  100% { transform: scale(1); opacity: 0; }\n}\n`);
    if (template.parts?.some(part => part.pulse)) blocks.push(`@keyframes ${PULSE_KEYFRAMES} {\n  from { opacity: 0.3; transform: scale(0.75); }\n  to { opacity: 1; transform: scale(0.75); }\n}\n`);
    // A frame value may name `$travel`: the loop's travel token (a Size-keyed role), so a travel keeps its proportion at every Size.
    // A part or a container may loop (a container is the whole block: its glyph pulses with it).
    for (const part of [...(template.parts ?? []), ...(template.anatomy ?? [])]) if (part.loop) {
        const travel = part.loop.travel ? `var(${cssVarOf(template.id, part.loop.travel)})` : '';
        blocks.push(`@keyframes ${loopKeyframes(template.id, part.id)} {\n${part.loop.frames.map(f => `  ${f.at}% { ${Object.entries(f.props).map(([p, v]) => `${p}: ${String(v).replaceAll('$travel', travel)};`).join(' ')} }`).join('\n')}\n}\n`);
        // A loop that always runs while its layer is drawn (a Progress's active light) runs in the export too.
        if (part.loop.when === undefined) blocks.push(`.${template.id}-${part.id} {\n  animation: ${loopAnimation(template.id, part.id, part.loop)};\n}\n`);
    }
    if (template.interaction?.wave) blocks.push(waveRules(template));
    if (template.element.link) blocks.push(`.${template.id}[data-block] {\n  width: 100%;\n}\n`);
    if (template.formField) blocks.push(`.${template.id}[hidden] {\n  display: none;\n}\n`);
    blocks.push(...hideWhenRules(template), ...pageJumpRules(template), ...centerRules(template), ...clippedBorderRules(template), ...overflowRules(template), ...expandRules(template), ...sortRules(template), ...pressRules(template), ...popupRules(template), ...stickyRules(template), ...fullscreenRules(template), ...filterRules(template), ...previewRules(template), ...jointRules(template), ...columnRules(template), ...pinRules(template), ...fixedColumnsRules(template), ...scrollXRules(template), ...glyphHoverRules(template), ...ratioRules(template), ...onCornerRules(template), ...maxByRules(template), ...sliderMarkRules(template), ...sliderTipRules(template), ...sliderHoldRules(template), ...gradientDisplayRules(template), ...sliderReverseRules(template), ...segmentRules(template), ...timePanelRules(template), ...fieldRules(template, master, childrenOf), ...rowRules(template, binding, variables, defaults), ...gradientPatternRules(template, master, childrenOf), ...fillOverrideRules(template), ...cursorRules(template), ...listResetRules(template), ...multilineRules(template), ...revealRules(template), ...motionRules(template), ...groupRules(template, master, childrenOf), ...glyphRules(template), ...slotRules(template, master, childrenOf), ...(options.cssOnly === true ? [] : boxFillRules(template)), ...noticeRules(template));
    blocks.push(reducedMotion(template));
    const css = ownBoxRules(template, blocks.join('\n'));
    return [css, ...(css.includes('var(--motion-') ? [motionRootCss(variables, problems)] : []), ...(css.includes('var(--z-') ? [zRootCss(variables, problems)] : [])].join('\n');
}

/**
 * A template that takes itself (a Layout in a Layout's content) reaches its own boxes from its root's attributes child by child, along the anatomy:
 * the one nested inside says its own attributes and must not take the outer one's.
 */
function ownBoxRules(template, css) {
    if (!(template.slots ?? []).some(slot => slot.accepts?.includes(template.id))) return css;
    const frames = new Map(template.anatomy.filter(a => a.kind === 'frame').map(a => [a.id, a]));
    const path = id => `${frames.get(id).parent === undefined ? '' : path(frames.get(id).parent)} > .${template.id}-${id}`;
    const loose = new RegExp(`(\\.${template.id}(?:\\[[^\\]]*\\])+) \\.${template.id}-([A-Za-z]+)(?![\\w-])`, 'g');
    return css.replace(loose, (all, root, box) => (frames.has(box) ? `${root}${path(box)}` : all));
}

/**
 * The :root custom properties of the Motion collections, read from the document's variables (base mode, the first mode). A variable
 * the document lacks is a problem: Generate base makes it.
 * @param {{ collections?: any[], items?: any[] }} variables
 * @param {any[]} problems
 */
export function motionRootCss(variables, problems) {
    const collections = variables?.collections ?? [], items = variables?.items ?? [];
    const lines = [];
    for (const [collection, name] of MOTION_VARIABLES) {
        const coll = collections.find(c => c.name === collection);
        const item = coll ? items.find(i => i.collectionId === coll.id && i.name === name) : undefined;
        const value = item && coll.modes?.[0] ? item.values?.[coll.modes[0].id] : undefined;
        if (value === undefined) { problems.push({ reason: 'motion-missing', variable: `${collection}/${name}` }); continue; }
        lines.push(`  --motion-${name}: ${typeof value === 'number' ? `${value}ms` : value};`);
    }
    return `:root {\n${lines.join('\n')}\n}\n`;
}

/**
 * The :root custom properties of the Z-index collection, read from the document's variables (base mode). A variable the document lacks is a problem: Generate base makes it.
 * @param {{ collections?: any[], items?: any[] }} variables
 * @param {any[]} problems
 */
export function zRootCss(variables, problems) {
    const collections = variables?.collections ?? [], items = variables?.items ?? [];
    const coll = collections.find(c => c.name === 'Z-index');
    const lines = [];
    for (const name of Z_VARIABLES) {
        const item = coll ? items.find(i => i.collectionId === coll.id && i.name === name) : undefined;
        const value = item && coll.modes?.[0] ? item.values?.[coll.modes[0].id] : undefined;
        if (value === undefined) { problems.push({ reason: 'z-index-missing', variable: `Z-index/${name}` }); continue; }
        lines.push(`  --${name}: ${value};`);
    }
    return `:root {\n${lines.join('\n')}\n}\n`;
}

/**
 * @param {Record<string, string>} vars
 */
function declarations(vars) {
    return Object.entries(vars).map(([name, value]) => `  ${name}: ${value};\n`).join('');
}

/**
 * The name a template's component is written under: its name as an identifier, each word capitalised and the separators dropped ("Icon Button" is `IconButton`).
 * @param {{ name: string }} template
 * @returns {string}
 */
export function componentNameOf(template) {
    return template.name.split(/[^A-Za-z0-9]+/).filter(Boolean).map(word => word[0].toUpperCase() + word.slice(1)).join('');
}

/**
 * The tag of each mode id of the prop a template's element tag follows (`element.tagBy`), or null for a fixed tag: the export reads it from the mode a Title is in.
 * @param {any} template
 * @param {{ variables: Record<string, string | null> }} binding
 * @param {{ collections?: any[] }} variables
 * @returns {Record<string, string> | null}
 */
function tagMapOf(template, binding, variables) {
    const by = template.element.tagBy;
    if (!by) return null;
    const collection = (variables.collections || []).find(c => c.id === binding.variables[by.prop]);
    return Object.fromEntries((collection?.modes || []).map(m => [m.id, elementTagOf(template, m.name)]));
}

/**
 * The component and its stylesheet for a bound master. Refused (no files) when anything is unresolved, with the reasons.
 * @param {import('../templates/schema.js').TemplateSchema} template
 * @param {{ variables: Record<string, string | null> }} binding the master's binding
 * @param {{ collections?: any[], items?: any[] }} variables the document's variables
 * @param {string} name the component name, e.g. `Button`
 * @param {any} master the master's node: the root's layout comes from its fields
 * @param {(id: string) => any[]} childrenOf how to reach the master's subtree, for the label layer
 * @param {{ themes?: boolean, cssOnly?: boolean, composed?: (templateId: string) => any }} [options] `themes`: the stylesheet also carries the rules of every theme mode but the first, and the component takes a `theme` prop (the mode's id) that writes `data-theme` on its root.
 * `composed` gives the binding of a composed template (a Popconfirm's Button), whose mode ids the .tsx passes on; `cssOnly` (Play) reads the stylesheet alone and needs none.
 * @returns {{ files: Record<string, string> | null, problems: Record<string, unknown>[] }}
 */
export function generateComponent(template, binding, variables, name, master, childrenOf, options = {}) {
    if (!/^[A-Z][A-Za-z0-9]*$/.test(name)) throw new Error(`"${name}" is not a component name`);
    if (!master) throw new Error('generateComponent needs the master node');
    if (typeof childrenOf !== 'function') throw new Error('generateComponent needs a childrenOf lookup');
    /** @type {any[]} */
    const problems = [];
    // Play reads the stylesheet only: it draws composed components from their own nodes, so it needs no binding for them.
    const composed = options.cssOnly === true ? [] : composedOf(template, binding, variables, options.composed, problems);
    const rows = options.cssOnly === true ? [] : rowItemsOf(template, binding, variables, options.composed, problems);
    const choice = options.cssOnly === true ? null : choiceOf(template, binding, variables, options.composed);
    const code = options.cssOnly === true ? null : codeOf(template, binding, variables, options.composed);
    const cascade = options.cssOnly === true ? null : cascadeOf(template, binding, variables, options.composed);
    const keyed = options.cssOnly === true ? null : keyedOf(template, binding, variables, options.composed, { registry: TEMPLATES, componentNameOf, modeNamed, slotPropsOf });
    const counted = options.cssOnly === true ? null : countedOf(template, binding, variables, options.composed, { registry: TEMPLATES, componentNameOf, modeNamed, slotPropsOf });
    const picker = options.cssOnly === true ? null : pickerExportOf(template, binding, variables, options.composed, { registry: TEMPLATES, componentNameOf, modeNamed, slotPropsOf });
    const table = options.cssOnly === true ? null : tableExportOf(template, binding, variables, options.composed, { registry: TEMPLATES, componentNameOf, modeNamed, slotPropsOf });
    const tree = options.cssOnly === true ? null : treeExportOf(template, binding, variables, options.composed, { registry: TEMPLATES, componentNameOf, modeNamed, slotPropsOf });
    const themed = options.themes === true && (variables.collections || []).some(c => c.name === THEME_COLLECTION && (c.modes?.length ?? 0) > 1);
    const formStatus = options.cssOnly === true ? null : formStatusOf(template, binding, variables);
    let jsx = componentSource(template, name, problems, partWidthOf(master, childrenOf), tagMapOf(template, binding, variables), imageTileBases(template, master, childrenOf), themed, chartSizesOf(template, binding, variables), composed, defaultModesOf(template, binding, variables, master), rows, choice, code, formStatus, cascade, keyed, counted, picker, table, tree);
    // A calendar holds its view and value and draws its grid and header itself, as antd's Calendar (calendar-export.js).
    const calendar = options.cssOnly === true ? null : calendarExportOf(template, binding, variables, options.composed, componentNameOf);
    if (calendar) jsx = calendarExportJsx(jsx, template, calendar);
    if (template.delay) jsx = delayExportJsx(jsx, template.delay);
    // The clear button of a choice slot empties its value before it tells the host.
    if (controlOf(template) && !controlOf(template).number) jsx = jsx.replaceAll('onClick={() => { onClear?.(); }}', 'onClick={() => { setInnerValue(""); onChange?.({ target: { value: "" } } as ReactChangeEvent<HTMLInputElement>); onClear?.(); }}');
    if (choice) jsx = jsx.replaceAll('onClick={() => { onClear?.(); }}', `onClick={(e) => { e.stopPropagation(); ${template.props.disabled ? 'if (disabled) return; ' : ''}choose(${choice.many !== undefined ? `${choice.many} ? [] : null` : choice.multiple ? '[]' : 'null'}); onClear?.(); }}`);
    // The clear button of a Cascader drawn from data empties its value too.
    if (counted && !counted.slot.window) jsx = jsx.replaceAll('e.preventDefault(); onChange?.(Math.min(', 'e.preventDefault(); pick(Math.min(');
    if (counted?.slot.window) jsx = jsx.replaceAll('onStep?.(', 'step(').replace('const step = (to: number | \'first\' | \'prev\' | \'next\' | \'last\') => { step(to);', 'const step = (to: number | \'first\' | \'prev\' | \'next\' | \'last\') => { onStep?.(to);');
    jsx = modalApiJsx(template, modalJsx(template, jsx));
    const suggest = options.cssOnly === true ? null : suggestExportOf(template, binding, variables, options.composed, { registry: TEMPLATES, componentNameOf, modeNamed }, itemPartOf);
    jsx = suggestExportJsx(template, jsx, suggest);
    if (options.cssOnly !== true) jsx = uploadExportJsx(jsx, uploadExportOf(template, binding, variables, options.composed, { registry: TEMPLATES, componentNameOf, modeNamed }, itemPartOf));
    if (picker?.placeholder !== undefined) jsx = jsx.replace(`{value || ${JSON.stringify(picker.placeholder)}}`, '{value || placeholder}');
    // After the suggestion and upload passes: some props rewrite what they wrote.
    jsx = codePropsJsx(template, jsx);
    jsx = formJsx(template, jsx);
    if (table) jsx = jsx.replace('(hasPagination === true) && <div', `(hasPagination === true || (data && ${table.pager} !== undefined)) && <div`);
    if (picker?.kind === 'field') jsx = jsx.replaceAll('onClick={() => { onClear?.(); }}', 'onClick={(e) => { e.stopPropagation(); commit(""); onClear?.(); }}').replaceAll('onChange?.(datePresetRuntime()', 'commit(datePresetRuntime()');
    if (cascade) jsx = jsx.replaceAll('onClick={() => { onClear?.(); }}', `onClick={(e) => { e.stopPropagation(); ${template.props.disabled ? 'if (disabled) return; ' : ''}choose([]); onClear?.(); }}`);
    const css = stylesheet(template, binding, variables, problems, master, childrenOf, options);
    // The paths a search found stand in one column.
    const styled = code ? css + codeCss(template) : css;
    if (problems.length) return { files: null, problems };
    // The rows rule is plain JavaScript (its text comes from export-sources), so it sits in a file of its own and the component stays type-checked.
    const helpers = rows.length ? { 'descriptionsRuntime.ts': `// @ts-nocheck\nexport ${typedSource('descriptionsRuntime', '')}\n` } : {};
    if (template.anatomy.some(x => x.text?.color !== undefined)) helpers['colorRuntime.ts'] = `// @ts-nocheck\nexport ${typedSource('colorRuntime', '')}\n`;
    if (cascade) helpers['cascadeRuntime.ts'] = `// @ts-nocheck\nexport ${typedSource('cascadeRuntime', '')}\n`;
    if (calendar) helpers['calendarRuntime.ts'] = `// @ts-nocheck\nexport ${typedSource('calendarRuntime', '')}\n`;
    if (template.dateField?.presets) helpers['datePresetRuntime.ts'] = `// @ts-nocheck\nexport ${typedSource('datePresetRuntime', '')}\n`;
    if (formStatus !== null || providesStatus(template) || template.reportsValue === true) helpers['formStatus.ts'] = FORM_STATUS_FILE;
    if (template.form || template.formField) helpers['formContext.ts'] = FORM_CONTEXT_FILE;
    if (validatesOf(template)) helpers['formRules.ts'] = FORM_RULES_FILE;
    const sheet = semanticRootCss(variables, template.id, template.modal ? modalRules(template, styled, cssVarOf(template.id, template.modal.mask)) : codePropRules(template, suggestRules(styled, template, suggest)) + formFieldCss(template));
    return { files: { [`${name}.tsx`]: jsx, [`${name}.css`]: sheet, ...helpers }, problems: [] };
}
