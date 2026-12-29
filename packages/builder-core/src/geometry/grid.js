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

/** A column's span in a `columnRow` frame: of 24, a fraction kept (a Descriptions of 5 columns). */
export const colShare = col => (col.colSpan == null ? GRID_COLUMNS : Math.min(GRID_COLUMNS, Math.max(0, col.colSpan)));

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

/** The columns as they are laid out: by `colOrder`, equal ones as they are. `at` gives a column as it is at the width. @param {any[]} cols */
export const orderedCols = (cols, at = col => col) => [...cols].sort((a, b) => (at(a).colOrder ?? 0) - (at(b).colOrder ?? 0));

/** antd's breakpoints: each applies from its width up, over the ones before it. xs has no lower bound. */
export const BREAKPOINTS = [['Xs', 0], ['Sm', 576], ['Md', 768], ['Lg', 992], ['Xl', 1200], ['Xxl', 1600], ['Xxxl', 1920]];
/** What a column may say per breakpoint: `colSpanMd`, `colFlexLg`. */
const AT_BREAKPOINT = ['colSpan', 'colOffset', 'colOrder', 'colPush', 'colPull', 'colFlex'];
export const BREAKPOINT_FIELDS = BREAKPOINTS.flatMap(([name]) => AT_BREAKPOINT.map(field => field + name));

/** The column as it is in a window (on the canvas, a top-level frame) `width` wide. */
export function colAt(col, width) {
    const at = { ...col };
    for (const [name, min] of BREAKPOINTS) {
        if (width < min) continue;
        for (const field of AT_BREAKPOINT) if (col[field + name] != null) at[field] = col[field + name];
    }
    return at;
}

/** What a Row may say per breakpoint (antd's responsive gutter, justify and align): `atGutterMd`, `atAlignLg`. */
const ROW_AT = ['gutter', 'rowGutter', 'justify', 'align'];
const rowField = (name, key) => `at${key[0].toUpperCase()}${key.slice(1)}${name}`;
export const ROW_OPTIONS = {
    gutter: ['none', 'small', 'medium', 'large', 'xlarge'],
    justify: ['start', 'center', 'end', 'space-between', 'space-around', 'space-evenly'],
    align: ['stretch', 'top', 'middle', 'bottom'],
};
export const ROW_BREAKPOINT_FIELDS = BREAKPOINTS.flatMap(([name]) => ROW_AT.map(key => rowField(name, key)));

/** What a Row says in a window `width` wide: the last breakpoint that says each. @returns {{ gutter?: string, rowGutter?: string, justify?: string, align?: string }} */
export function rowAt(row, width) {
    const at = {};
    for (const [name, min] of BREAKPOINTS) {
        if (width < min) continue;
        for (const key of ROW_AT) if (row[rowField(name, key)] != null) at[key] = row[rowField(name, key)];
    }
    return at;
}

/** antd's Row align as CSS align-items says it. */
export const ROW_ALIGN = { stretch: 'stretch', top: 'start', middle: 'center', bottom: 'end' };

/** The frame fields a Row's justify and align are (the gutter is a variable's, the surface resolves it). */
export function rowPatch({ justify, align }) {
    const spread = justify?.startsWith('space-');
    return {
        ...(justify ? { primaryAlign: spread ? 'start' : justify, gapAuto: spread, gapKeep: spread, gapMode: spread ? justify.slice('space-'.length) : 'between' } : {}),
        ...(align ? { counterAlign: ROW_ALIGN[align], alignBaseline: false } : {}),
    };
}

/**
 * A column's `flex` as antd reads it: a number grows and shrinks from its content, `auto` is 1, `none` neither, a px or % length is a fixed
 * width, and `grow shrink basis` is CSS's own. Null for none said (or one not read), so the span rules.
 * @returns {{ grow: number, shrink: number, basis: number | null, percent: boolean } | null}
 */
export function parseColFlex(flex) {
    const text = String(flex ?? '').trim();
    const of = (grow, shrink, length = 'auto') => ({ grow, shrink, basis: length === 'auto' ? null : parseFloat(length), percent: length.endsWith('%') });
    if (text === 'auto') return of(1, 1);
    if (text === 'none') return of(0, 0);
    if (/^\d+(\.\d+)?$/.test(text)) return of(Number(text), Number(text));
    if (/^\d+(\.\d+)?(px|%)$/.test(text)) return of(0, 0, text);
    const all = /^(\d+(?:\.\d+)?) (\d+(?:\.\d+)?) (auto|0|\d+(?:\.\d+)?(?:px|%))$/.exec(text);
    return all ? of(Number(all[1]), Number(all[2]), all[3]) : null;
}

/**
 * The CSS `flex` of a column that says one, else null. A length is antd's padded column, so the gutter (`gutter`, a CSS length) comes out of it.
 */
export function colFlexCss(flex, gutter = 'var(--col-gutter)') {
    const f = parseColFlex(flex);
    if (!f) return null;
    const basis = f.basis == null ? 'auto' : f.percent ? `calc((100% + ${gutter}) * ${f.basis / 100} - ${gutter})` : `calc(${f.basis}px - ${gutter})`;
    return `${f.grow} ${f.shrink} ${basis}`;
}

/**
 * The widths of a row's columns in their laid order: each starts at its basis (its span, its flex length, or `natural`, its content's width),
 * lines break by those, and a line's spare room goes by grow and its lack by shrink times basis, as CSS flex does.
 * @param {{ col: any, natural: number }[]} items
 */
export function colWidths(items, inner, gutter, wrap) {
    const all = items.map(({ col, natural }) => {
        const f = parseColFlex(col.colFlex);
        const length = f && f.basis != null && Math.max(0, (f.percent ? ((inner + gutter) * f.basis) / 100 : f.basis) - gutter);
        return f ? { ...f, size: f.basis == null ? natural : length, lead: colLead(col, inner, gutter) } : { grow: 0, shrink: 0, size: colWidth(colShare(col), inner, gutter), lead: colLead(col, inner, gutter) };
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

/**
 * The column spans a box's items take from its owner's columns props (antd List grid): `prop` and `prop` + a breakpoint name, each a number
 * of columns as text, 'none' meaning none of its own.
 * @param {Record<string, unknown>} values the owner's resolved props
 * @param {string} prop
 * @returns {Record<string, number | undefined>} `colSpan`, `colSpanXs` … (undefined: not said)
 */
export function columnSpansOf(values, prop) {
    const span = raw => (Number(raw) > 0 ? GRID_COLUMNS / Number(raw) : undefined);
    return Object.fromEntries([['', ''], ...BREAKPOINTS.map(([name]) => [name, name])].map(([name]) => [`colSpan${name}`, span(values[prop + name])]));
}
