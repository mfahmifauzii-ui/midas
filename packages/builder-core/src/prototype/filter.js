import { applyToggle } from './toggle.js';

// A table's column filter in Play (a Table Cell's `filter`): OK keeps the body rows whose text in the column is one of the checked filters, Reset unchecks them and
// shows every row. Each filtered column holds its values on its header cell, so the filters of several columns hold together. Pure over element-like objects; Play
// calls applyFilter on a click (the panel closes by its own data-popup-close). The canvas keeps every row; the export has no filter state.

/** The header cell attribute of a filtered column (the stylesheet colours its funnel), and the one that holds its values. */
export const FILTERED_ATTR = 'data-filtered';
const VALUES_ATTR = 'data-filter-values';
/** A body row the filters hide, and its own display while hidden. */
const OUT_ATTR = 'data-filtered-out';

const bodyRowsOf = table => [...table.querySelectorAll('[role="row"]')].filter(row => !row.querySelector('[data-header]'));
const cellsOf = row => [...row.querySelectorAll('[role="cell"]')];

/**
 * A click on the OK or Reset of a column filter.
 * @param {any} target the clicked element
 * @returns {boolean} whether the click was on a filter's OK or Reset
 */
export function applyFilter(target) {
    const action = target.closest?.('[data-filter]');
    if (!['apply', 'reset'].includes(action?.getAttribute('data-filter'))) return false;
    const cell = action.closest('[data-filter-root]');
    const row = cell?.closest('[role="row"]'), table = cell?.closest('[role="table"]');
    if (!row || !table) return false;
    const checked = [...(cell.querySelector('[data-filter="options"]')?.querySelectorAll('[role="checkbox"][aria-checked="true"]') ?? [])];
    const reset = action.getAttribute('data-filter') === 'reset';
    if (reset) for (const box of checked) applyToggle(box);
    const values = reset ? [] : checked.map(box => box.textContent.trim());
    if (values.length) { cell.setAttribute(FILTERED_ATTR, ''); cell.setAttribute(VALUES_ATTR, JSON.stringify(values)); }
    else { cell.removeAttribute(FILTERED_ATTR); cell.removeAttribute(VALUES_ATTR); }
    const filters = [...table.querySelectorAll(`[data-filter-root][${FILTERED_ATTR}]`)].map(h => ({ column: cellsOf(h.closest('[role="row"]')).indexOf(h), values: JSON.parse(h.getAttribute(VALUES_ATTR)) }));
    for (const r of bodyRowsOf(table)) {
        const cells = cellsOf(r);
        const shown = filters.every(f => f.values.includes((cells[f.column]?.textContent ?? '').trim()));
        if (shown && r.hasAttribute(OUT_ATTR)) { r.style.display = r.getAttribute(OUT_ATTR); r.removeAttribute(OUT_ATTR); }
        if (!shown && !r.hasAttribute(OUT_ATTR)) { r.setAttribute(OUT_ATTR, r.style.display ?? ''); r.style.display = 'none'; }
    }
    return true;
}
