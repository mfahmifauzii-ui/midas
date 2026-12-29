// A flat tree's rows dragged in Play (antd Tree draggable): a row moves with the deeper rows under it, before the row it is dropped on when it comes
// from below, after that row's own block when it comes from above. Depth is the row's `data-fold-level`; levels stay as they were.
import { applyFold } from './fold.js';

/** @typedef {{ getAttribute(n: string): string | null }} Row */

const levelOf = row => Number(row.getAttribute('data-fold-level')) || 1;
const blockEnd = (rows, at) => { let end = at + 1; while (end < rows.length && levelOf(rows[end]) > levelOf(rows[at])) end++; return end; };

/**
 * The rows in their new order after `from` is dropped on `to`; the same order when the drop is on its own block.
 * @template {Row} T
 * @param {T[]} rows
 * @param {number} from
 * @param {number} to
 * @returns {T[]}
 */
export function moveTreeRows(rows, from, to) {
    const end = blockEnd(rows, from);
    if (to >= from && to < end) return rows;
    const block = rows.slice(from, end), rest = [...rows.slice(0, from), ...rows.slice(end)];
    const target = rest.indexOf(rows[to]);
    const at = to > from ? blockEnd(rest, target) : target;
    return [...rest.slice(0, at), ...block, ...rest.slice(at)];
}

/** The row of a draggable tree that holds `el`, or null. */
export const treeRowOf = el => el?.closest?.('[data-tree-drag] > [data-fold-level]') ?? null;

/**
 * Drops `row` (and its deeper rows) on `over`: the box's children move, and folded rows stay folded.
 * @returns {boolean} whether anything moved
 */
export function dropTreeRow(row, over) {
    if (!row || !over || row.parentElement !== over.parentElement) return false;
    const box = row.parentElement, rows = Array.from(box.children), next = moveTreeRows(rows, rows.indexOf(row), rows.indexOf(over));
    if (next === rows) return false;
    next.forEach(r => box.appendChild(r));
    applyFold(next[0]);
    return true;
}
