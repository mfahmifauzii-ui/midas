// Shared flex layout: the canvas rules for auto layout, used by Play and the code generator alike so a component draws
// exactly as its master does. Gap and padding are token-driven (the codegen writes them from variables); display is set
// by the surface (flex in Play and on canvas, inline-flex in generated code so a hug-sized component still hugs).
import { layoutPads, layoutGap, layoutGapCross, ownSizingOf, strokeOutside } from '../geometry/autolayout.js';
import { BREAKPOINT_FIELDS, ROW_BREAKPOINT_FIELDS, GRID_COLUMNS, colFlexCss, colSpanOf, colShare, keepsGridWidth } from '../geometry/grid.js';
/**
 * The width the component's class carries for its root: the master's own width, but only for a fixed master with no width variable (a
 * variable binds the width in every mode, and a hugging or filling master has no width of its own). Play and the export read this one rule;
 * an instance whose own sizing is not fixed drops that class width, so it takes its node's sizing.
 * @param {{ layoutSizingH?: string, w?: number, vars?: Record<string, unknown> }} master
 * @returns {number | null}
 */
export function rootClassWidth(master) {
    return master.layoutSizingH === 'fixed' && master.vars?.w === undefined && master.w > 0 ? master.w : null;
}

/**
 * How a child of an auto layout frame sizes itself on the parent's main axis (the flow direction) and on its cross axis.
 * - main fill: takes the free space (flex 1, may shrink to zero). Main fixed or hug: keeps its size and does not shrink, so a child
 *   wider than its frame is clipped by the frame instead of squeezed.
 * - cross fill: stretches across the parent. Cross fixed or hug: keeps its size, aligned to the start.
 * A text layer takes its natural size on a fixed or hug axis; only a fill axis changes it.
 * @param {any} n
 * @param {any} parent an auto layout frame
 * @param {number} [shares] the equal fill shares of the row (see fillShareCount); 1 grows from zero
 * @param {any[]} [children] the layers directly under `n` (a grid child's width depends on them, see keepsGridWidth)
 * @returns {Record<string, string>}
 */
export function flowSizing(n, parent, shares = 1, children = []) {
    if (parent.layout === 'grid') return gridChildSizing(n, parent, children);
    if (parent.columnRow === true) return columnSizing(n, parent);
    const vertical = parent.layout === 'vertical';
    const mainAxis = vertical ? { sizing: ownSizingOf(n, 'v'), size: 'height', length: n.h, min: 'minHeight' } : { sizing: ownSizingOf(n, 'h'), size: 'width', length: n.w, min: 'minWidth' };
    const crossAxis = vertical ? { sizing: ownSizingOf(n, 'h'), size: 'width', length: n.w } : { sizing: ownSizingOf(n, 'v'), size: 'height', length: n.h };
    /** @type {Record<string, string>} */
    const style = {};
    if (mainAxis.sizing === 'fill') {
        // In a parent that hugs its content a filling child keeps its own width and grows only into what is left (as the canvas does);
        // in a fixed parent it takes the row from zero.
        // A column takes `0%`, not 0: where its own height follows the content, a percentage basis is the content, and 0 would draw the child with no height.
        // A content-share box gives each fill child its content width, and the free space in equal parts (antd's auto columns).
        style.flex = parent.contentShare === true || ownSizingOf(parent, vertical ? 'v' : 'h') === 'hug' ? '1 1 auto' : shares > 1 ? `1 1 calc(100% / ${shares})` : vertical ? '1 1 0%' : '1 1 0';
        style[mainAxis.min] = '0px';
    }
    else {
        style.flexShrink = '0';
        if (mainAxis.sizing !== 'hug' && n.type !== 'text') style[mainAxis.size] = `${mainAxis.length}px`;
    }
    // A fixed or hug cross axis keeps its size and takes the parent's cross alignment (align-items), as on the canvas.
    if (crossAxis.sizing === 'fill') {
        style.alignSelf = 'stretch';
    }
    else if (crossAxis.sizing !== 'hug' && n.type !== 'text') {
        style[crossAxis.size] = `${crossAxis.length}px`;
    }
    const outside = strokeOutside(n, parent);
    if (outside) style.margin = `${outside}px`;
    return style;
}

const saysRowBreakpoints = row => row.columnRow === true && ROW_BREAKPOINT_FIELDS.some(f => row[f] != null);

/**
 * A column of a Row (a `columnRow` frame): its width, the room before it, its place and its move, each a share of the row and the gutter
 * (geometry/grid.js, `colWidth`). A fixed height is kept, a fill one stretches over the line.
 * @param {any} n
 * @param {any} parent a column row
 * @returns {Record<string, string>}
 */
function columnSizing(n, parent) {
    const gutter = Math.max(0, layoutGap(parent)), share = k => `calc((100% + ${gutter}px) * ${k} / ${GRID_COLUMNS})`;
    const width = `calc((100% + ${gutter}px) * ${colShare(n)} / ${GRID_COLUMNS} - ${gutter}px)`;
    /** @type {Record<string, string>} */
    const style = { minWidth: '0px' };
    // With breakpoints the column follows the window, which only the stylesheet knows (codegen columnRules).
    if (BREAKPOINT_FIELDS.some(f => n[f] != null)) {
        for (const f of ['colSpan', ...BREAKPOINT_FIELDS]) if (f.startsWith('colSpan') && n[f] != null) style[`--col-span${f.slice('colSpan'.length) && `-${f.slice('colSpan'.length).toLowerCase()}`}`] = String(n[f]);
    }
    if (!BREAKPOINT_FIELDS.some(f => n[f] != null) && !saysRowBreakpoints(parent)) {
        const flex = colFlexCss(n.colFlex, `${gutter}px`);
        Object.assign(style, flex ? { flex } : { flex: `0 0 ${width}`, maxWidth: width });
        if (n.colOffset) style.marginLeft = share(n.colOffset);
        if (n.colOrder) style.order = String(n.colOrder);
        const move = (n.colPush ?? 0) - (n.colPull ?? 0);
        if (move) Object.assign(style, { position: 'relative', left: share(move) });
    }
    const v = ownSizingOf(n, 'v');
    if (v === 'fill') style.alignSelf = 'stretch';
    else if (v !== 'hug') style.height = `${n.h}px`;
    return style;
}

/**
 * A child of a grid frame: it spans its columns and the track gives its width, unless it keeps its own (keepsGridWidth). A fixed
 * height is kept, a fill height stretches over the row, a hug one is its content's.
 * @param {any} n
 * @param {any} parent a grid frame
 * @returns {Record<string, string>}
 */
function gridChildSizing(n, parent, children) {
    /** @type {Record<string, string>} */
    // A child that keeps its width keeps its class's min width too (a Switch's track).
    const style = { gridColumn: `span ${colSpanOf(n)}`, ...(keepsGridWidth(n, children) ? {} : { minWidth: '0px' }) };
    if (keepsGridWidth(n, children)) style.justifySelf = ({ center: 'center', end: 'end' })[parent.primaryAlign] ?? 'start';
    const v = ownSizingOf(n, 'v');
    if (v === 'fill') style.alignSelf = 'stretch';
    else if (v !== 'hug' && n.type !== 'text') style.height = `${n.h}px`;
    const outside = strokeOutside(n, parent);
    if (outside) style.margin = `${outside}px`;
    return style;
}

/**
 * The equal fill shares of a row: when a fixed auto layout frame's flow children all fill its main axis, each takes 1/N of the row
 * (flowSizing), else 1. A hugging parent never shares.
 * @param {any} parent
 * @param {any[]} children the parent's children (a hidden layer still counts: the codegen passes the anatomy's slots, which hide by condition)
 * @returns {number}
 */
export function fillShareCount(parent, children) {
    const axis = parent.layout === 'vertical' ? 'v' : 'h';
    const flow = children.filter(c => c.isMask !== true && c.layoutPositioning !== 'absolute');
    if (flow.length < 2 || ownSizingOf(parent, axis) === 'hug') return 1;
    return flow.every(c => ownSizingOf(c, axis) === 'fill') ? flow.length : 1;
}
/**
 * The flex container style of an auto layout frame: the spacing and alignment the canvas layout engine uses (`layoutPads`, the gaps,
 * `gapAuto` for space between, evenly or around, and the alignments). A grid frame is a CSS grid (`gridOf`).
 * @param {any} n
 * @param {number} flowCount the children in the flow
 */
export function flexOf(n, flowCount) {
    if (n.layout === 'grid') return gridOf(n);
    const vertical = n.layout === 'vertical';
    // A negative gap is never a flex gap (CSS refuses it): the flow's children take it as a negative margin instead (overlapMarginOf).
    const P = layoutPads(n), gap = layoutGap(n), mainGap = n.gapAuto && !n.gapKeep ? 0 : Math.max(0, gap), crossGap = Math.max(0, layoutGapCross(n, gap));
    const edge = { start: 'flex-start', center: 'center', end: 'flex-end', stretch: 'stretch' };
    const mode = n.gapMode || 'between';
    let justify = edge[n.primaryAlign ?? 'start'] ?? 'flex-start';
    if (n.gapAuto && mode === 'evenly') justify = 'space-evenly';
    else if (n.gapAuto && mode === 'around') justify = 'space-around';
    else if (n.gapAuto && flowCount > 1) justify = 'space-between';
    const style = {
        display: 'flex',
        flexDirection: vertical ? 'column' : 'row',
        flexWrap: n.layoutWrap ? (n.wrapReverse ? 'wrap-reverse' : 'wrap') : 'nowrap',
        columnGap: `${vertical ? crossGap : mainGap}px`,
        rowGap: `${vertical ? mainGap : crossGap}px`,
        padding: `${P.t}px ${P.r}px ${P.b}px ${P.l}px`,
        justifyContent: justify,
        alignItems: !vertical && n.alignBaseline ? 'baseline' : edge[n.counterAlign ?? n.layoutAlign ?? 'start'] ?? 'flex-start',
        alignContent: 'flex-start',
        boxSizing: 'border-box',
    };
    // A Row with breakpoints follows the window for its gap, justify and align, which only the stylesheet knows (codegen rowRules).
    if (saysRowBreakpoints(n)) for (const key of ['columnGap', 'rowGap', 'justifyContent', 'alignItems']) delete style[key];
    return style;
}

/**
 * The CSS grid of a grid frame: equal columns (12 or 4), the gap between columns and the row gap, the padding, and the counter alignment
 * for a child shorter than its row. A negative gap is none (CSS refuses it).
 * @param {any} n
 */
function gridOf(n) {
    const P = layoutPads(n), gap = layoutGap(n), edge = { start: 'start', center: 'center', end: 'end' };
    return {
        display: 'grid',
        gridTemplateColumns: `repeat(${GRID_COLUMNS}, minmax(0, 1fr))`,
        columnGap: `${Math.max(0, gap)}px`,
        rowGap: `${Math.max(0, layoutGapCross(n, gap))}px`,
        padding: `${P.t}px ${P.r}px ${P.b}px ${P.l}px`,
        alignItems: edge[n.counterAlign ?? n.layoutAlign ?? 'start'] ?? 'start',
        alignContent: 'start',
        boxSizing: 'border-box',
    };
}

/**
 * A negative gap as the margin each flow child after the first takes along the main axis (Play writes it; the export writes the same with min()).
 * Null when the gap is not negative or is auto.
 * @param {any} n
 * @returns {Record<string, string> | null}
 */
export function overlapMarginOf(n) {
    if (n.layout === 'grid' || n.gapAuto || !(layoutGap(n) < 0)) return null;
    return n.layout === 'vertical' ? { marginTop: `${layoutGap(n)}px` } : { marginLeft: `${layoutGap(n)}px` };
}

/**
 * The flex layout of a template root from its master node: direction, justification and cross alignment, as the canvas
 * lays them out, at any of the nine positions. Gap, padding and display are owned elsewhere (tokens and the surface); absent alignments
 * are the start. The template's `rootAlign` is only the cross alignment a new master is created with (see template-master.js); the
 * node's own alignment decides, as on the canvas.
 * @param {any} master an auto layout frame (a master, or an instance with its own layout fields)
 * @param {number} flowCount the children in the flow
 * @returns {Record<string, string>} { flexDirection, flexWrap, justifyContent, alignItems, alignContent }
 */
export function rootLayoutOf(master, flowCount) {
    const { display, columnGap, rowGap, padding, boxSizing, ...layout } = flexOf(master, flowCount);
    // A root a prop turns round (`layoutReverse`: a Tabs whose panes come first) runs its flow backwards, as the canvas does.
    return master.layoutReverse ? { ...layout, flexDirection: `${layout.flexDirection}-reverse` } : layout;
}


/** The fields of an auto layout frame that place its children: an instance's own value wins, as it does on the canvas. */
const LAYOUT_FIELDS = ['layout', 'layoutReverse', 'layoutWrap', 'wrapReverse', 'primaryAlign', 'counterAlign', 'layoutAlign', 'alignBaseline', 'gapAuto', 'gapKeep', 'gapMode'];

/**
 * The auto layout of a template instance: its master's, with each field the instance sets itself.
 * @param {any} master
 * @param {any} instance
 */
export function instanceLayoutOf(master, instance) {
    const own = Object.fromEntries(LAYOUT_FIELDS.filter(key => instance[key] !== undefined).map(key => [key, instance[key]]));
    return { ...master, ...own };
}

/**
 * The label style from its canvas layer: a fill label takes the free space, a fixed or hug one keeps its size and never
 * squeezes, exactly as the canvas flow sizes it; the text aligns as the layer says. The sizing stays the layer's own.
 * @param {any} label the text layer, or null when the master has none
 * @param {any} parent the auto layout frame that holds it
 * @returns {Record<string, string>}
 */
export function labelLayoutOf(label, parent) {
    if (!label) return {};
    const style = flowSizing(label, parent);
    if (label.textAlign) style.textAlign = label.textAlign;
    return style;
}
