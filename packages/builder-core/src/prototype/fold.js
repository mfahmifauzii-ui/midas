// A flat tree that folds (Play). A row says its depth (`data-fold-level`, 1 and up, from its template's `fold.level` mode), whether it has rows under it (`data-has-children`) and whether it is folded
// (`data-collapsed`, the local state its chevron's press flips). The rows under a folded row, down to the next row at its depth or above, are hidden; a folded row inside an open one stays folded.
// Nothing here names a template: the attributes say what folds. Pure over element-like objects.

/** @typedef {{ getAttribute(n: string): string | null, hasAttribute(n: string): boolean, style: any, parentElement: any, querySelector(sel: string): any }} FoldElement */

/** The state attribute a fold row's press flips. */
export const COLLAPSED_ATTR = 'data-collapsed';

/**
 * Hides the rows under every folded row of the box that holds `row`, shows the others, and turns each chevron to its state. Rows without a level are left alone.
 * @param {FoldElement} row a row whose folded state just changed
 * @returns {boolean} whether the row is a fold row
 */
export function applyFold(row) {
    if (!row.hasAttribute('data-fold-level')) return false;
    const rows = Array.from(row.parentElement?.children ?? [row]).filter(r => r.hasAttribute?.('data-fold-level'));
    let foldedAt = null;
    for (const r of rows) {
        const level = Number(r.getAttribute('data-fold-level'));
        if (foldedAt !== null && level > foldedAt) { r.style.display = 'none'; continue; }
        foldedAt = null;
        r.style.removeProperty('display');
        const folded = r.hasAttribute('data-has-children') && r.hasAttribute(COLLAPSED_ATTR);
        if (folded) foldedAt = level;
        const chevron = r.querySelector(`[data-press-attr="${COLLAPSED_ATTR}"]`);
        if (chevron) chevron.style.rotate = folded ? '-90deg' : '';
    }
    return true;
}
