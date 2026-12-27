// The items of a list box in Play. A box may hold its items in columns (a Cascader's menus, antd's `-menus` of `-menu`s: one scrolling column per level, `data-list-column`);
// its items are still one list, in the order the canvas holds them (`data-list-place`). Nothing here names a template. Pure over element-like objects.

/** Whether an element is a column of its list box. */
const isColumn = el => el?.hasAttribute?.('data-list-column') === true;

/**
 * The items of a list box, in order: its children, or, for a box of columns, the items of every column in their place.
 * @param {any} box
 * @returns {any[]}
 */
export function listItemsOf(box) {
    const kids = Array.from(box?.children ?? []);
    if (!kids.some(isColumn)) return kids;
    const place = el => Number(el.getAttribute?.('data-list-place') ?? Infinity);
    return kids.flatMap(c => (isColumn(c) ? Array.from(c.children) : [c])).sort((a, b) => place(a) - place(b));
}

/**
 * The list box an item is in: its parent, or the box its column is in.
 * @param {any} item
 * @returns {any}
 */
export function listBoxOf(item) {
    const parent = item?.parentElement;
    return isColumn(parent) ? parent.parentElement : parent;
}

/**
 * Hides the columns with nothing shown (the levels under the open path), so the next one's line and room go with them.
 * @param {any} box
 */
export function fitListColumns(box) {
    for (const column of Array.from(box?.children ?? []).filter(isColumn)) {
        const shown = Array.from(column.children).some(item => item.style?.display !== 'none');
        if (shown) column.removeAttribute('data-list-empty'); else column.setAttribute('data-list-empty', '');
    }
}
