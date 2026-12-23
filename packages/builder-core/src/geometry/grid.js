// Grid layout (pure): 24 equal columns, as antd's Row and Col. The canvas, Play and the export read the same column count, span and
// placement from here (docs/grid-plan.md).

export const GRID_COLUMNS = 24;

/**
 * Whether a grid child keeps its own width instead of taking the columns it spans: a component instance that hugs (a Button), or whose
 * width is a variable's (a Switch's track). A hugging vertical one with a child that fills across it is a block (Tabs and its baseline)
 * and takes its columns.
 * @param {any} n
 * @param {any[]} children the layers directly under it
 */
export const keepsGridWidth = (n, children = []) => n.isInstance === true && (n.vars?.w !== undefined
    || (n.layoutSizingH === 'hug' && !(n.layout === 'vertical' && children.some(c => c.visible !== false && c.layoutSizingH === 'fill'))));

/**
 * How many columns a child spans: a whole row when it has no colSpan, else its colSpan rounded and clamped to 1..24.
 * @param {any} child
 */
export const colSpanOf = child => (child.colSpan == null ? GRID_COLUMNS : Math.min(GRID_COLUMNS, Math.max(1, Math.round(child.colSpan))));

/**
 * The colSpan to store for a span: a whole row is stored as undefined (no key), never as the column count.
 * @param {number} span
 * @returns {number | undefined}
 */
export function colSpanPatch(span) {
    const k = colSpanOf({ colSpan: span });
    return k === GRID_COLUMNS ? undefined : k;
}

/**
 * Where each in-flow child sits, from their order and spans: a child goes after the previous one on the row, or starts the next
 * row when its span does not fit. Columns and rows count from 0.
 * @param {any[]} children
 * @returns {{ col: number, row: number, span: number }[]}
 */
export function gridPlacement(children) {
    let col = 0, row = 0;
    return children.map(child => {
        const span = colSpanOf(child);
        if (col + span > GRID_COLUMNS) { col = 0; row++; }
        const at = { col, row, span };
        col += span;
        return at;
    });
}

/**
 * The width of one column: the inner width less the gutters, shared equally (1fr each).
 * @param {number} inner width inside the padding
 * @param {number} gutter
 */
export const gridColumnWidth = (inner, gutter) => Math.max(0, (inner - gutter * (GRID_COLUMNS - 1)) / GRID_COLUMNS);

/**
 * The width of a child that spans columns: the columns it covers plus the gutters between them. The span owns this width.
 * @param {number} span
 * @param {number} colW
 * @param {number} gutter
 */
export const gridSpanWidth = (span, colW, gutter) => span * colW + (span - 1) * gutter;

// antd Row and Col (a `columnRow` flex frame): the gutter is the flex gap, and a column is its share of the row plus one gutter, less the
// gutter, which lays out as antd's padding gutters with their negative margin.

/** @param {number} span @param {number} inner the row's width inside its padding @param {number} gutter */
export const colWidth = (span, inner, gutter) => Math.max(0, ((inner + gutter) * span) / GRID_COLUMNS - gutter);

/** The room a column leaves before it (`colOffset`). */
export const colLead = (col, inner, gutter) => ((inner + gutter) * (col.colOffset ?? 0)) / GRID_COLUMNS;

/** How far a column is moved from its place (`colPush` right, `colPull` left); its neighbours stay. */
export const colShift = (col, inner, gutter) => ((inner + gutter) * ((col.colPush ?? 0) - (col.colPull ?? 0))) / GRID_COLUMNS;

/** The columns as they are laid out: by `colOrder`, equal ones as they are. @param {any[]} cols */
export const orderedCols = cols => [...cols].sort((a, b) => (a.colOrder ?? 0) - (b.colOrder ?? 0));

/** antd's breakpoints: each applies from its width up, over the ones before it. xs has no lower bound. */
export const BREAKPOINTS = [['Xs', 0], ['Sm', 576], ['Md', 768], ['Lg', 992], ['Xl', 1200], ['Xxl', 1600]];
/** The node fields a column may say per breakpoint: `colSpanMd`, `colOffsetLg`. */
export const BREAKPOINT_FIELDS = BREAKPOINTS.flatMap(([name]) => [`colSpan${name}`, `colOffset${name}`]);

/** The column as it is in a window (on the canvas, a top-level frame) `width` wide. */
export function colAt(col, width) {
    const at = { ...col };
    for (const [name, min] of BREAKPOINTS) {
        if (width < min) continue;
        for (const field of ['colSpan', 'colOffset']) if (col[field + name] != null) at[field] = col[field + name];
    }
    return at;
}

/**
 * A column's `flex` as antd reads it: a number grows and shrinks from its content, `auto` is 1, `none` neither, a length is a fixed width (px
 * only here). Null for none said (or one not read), so the span rules.
 * @returns {{ grow: number, shrink: number, basis: number | null } | null}
 */
export function parseColFlex(flex) {
    const text = String(flex ?? '').trim();
    if (text === 'auto') return { grow: 1, shrink: 1, basis: null };
    if (text === 'none') return { grow: 0, shrink: 0, basis: null };
    if (/^\d+(\.\d+)?$/.test(text)) return { grow: Number(text), shrink: Number(text), basis: null };
    const px = /^(\d+(?:\.\d+)?)px$/.exec(text);
    return px ? { grow: 0, shrink: 0, basis: Number(px[1]) } : null;
}

/** The CSS `flex` of a column that says one, else null. */
export function colFlexCss(flex) {
    const f = parseColFlex(flex);
    return f && `${f.grow} ${f.shrink} ${f.basis == null ? 'auto' : `${f.basis}px`}`;
}

/**
 * The widths of a row's columns in their laid order: each starts at its basis (its span, its flex length, or `natural`, its content's width),
 * lines break by those, and a line's spare room goes by grow and its lack by shrink times basis, as CSS flex does.
 * @param {{ col: any, natural: number }[]} items
 */
export function colWidths(items, inner, gutter, wrap) {
    const all = items.map(({ col, natural }) => {
        const f = parseColFlex(col.colFlex);
        return f ? { ...f, size: f.basis ?? natural, lead: colLead(col, inner, gutter) } : { grow: 0, shrink: 0, size: colWidth(colSpanOf(col), inner, gutter), lead: colLead(col, inner, gutter) };
    });
    const lines = [];
    let line = [], run = 0;
    for (const item of all) {
        const outer = item.size + item.lead;
        if (wrap && line.length && run + gutter + outer > inner + 0.001) { lines.push(line); line = []; run = 0; }
        run += (line.length ? gutter : 0) + outer;
        line.push(item);
    }
    if (line.length) lines.push(line);
    return lines.flatMap(items => {
        const free = inner - items.reduce((sum, i) => sum + i.size + i.lead, 0) - gutter * (items.length - 1);
        const weight = i => (free > 0 ? i.grow : i.shrink * i.size);
        const total = items.reduce((sum, i) => sum + weight(i), 0);
        return items.map(i => Math.max(0, i.size + (total ? (free * weight(i)) / total : 0)));
    });
}
