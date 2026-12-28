// A flat list that cascades (Play). The items of a box that cascades (`data-cascade`) carry their depth (`data-level`, 1 and up) and are in order: an item's children are the items after it that are
// deeper, down to the next item of its level or above. One item per parent is chosen (its toggle's attribute); the first level always shows and an item shows only while every ancestor is chosen.
// The box may hold its items in a column per level (antd's menus, list-items.js): a column with nothing shown goes, and a search lays the found items out as one column.
// Nothing here names a template. Pure over element-like objects.
import { listItemsOf, listBoxOf, fitListColumns } from './list-items.js';

const levelOf = item => Number(item.getAttribute('data-level')) || 1;

/** The element that holds an item's label text. */
const labelOf = el => el.querySelector?.('span') ?? el;

/** The items of a cascading box, in order. */
const itemsOf = box => listItemsOf(box).filter(c => c.hasAttribute('data-level'));

/** The places of an item's ancestors, nearest last. */
function ancestorsOf(items, at) {
    const out = [];
    let level = levelOf(items[at]);
    for (let i = at - 1; i >= 0 && level > 1; i--) if (levelOf(items[i]) < level) { out.unshift(i); level = levelOf(items[i]); }
    return out;
}

/** The text an item shows: its own label, or the one it had before a search wrote its path. */
const ownLabel = item => item.getAttribute('data-cascade-label') ?? String(labelOf(item).textContent ?? '');

/** Ends a search: every label is its own again and the columns come back. */
function endSearch(box) {
    box.removeAttribute('data-cascade-search');
    for (const item of itemsOf(box)) {
        if (item.hasAttribute('data-cascade-label')) { labelOf(item).textContent = item.getAttribute('data-cascade-label'); item.removeAttribute('data-cascade-label'); }
        // A found item keeps its place in the one column the search lays out.
        item.style.removeProperty?.('order');
    }
}

/**
 * Search in a cascading box (antd's showSearch): while `query` is not empty the box is one column of the items with no children whose path (the labels from the first level down, joined by
 * " / ") holds it, case ignored, each showing that path; an empty query brings the columns back.
 * @param {any} box the cascading box
 * @param {string} query what was typed
 * @returns {number} how many items match (all of them for an empty query)
 */
export function cascadeSearch(box, query) {
    endSearch(box);
    const typed = query.trim().toLowerCase(), items = itemsOf(box);
    if (!typed) { cascadeLayout(box); return items.length; }
    box.setAttribute('data-cascade-search', '');
    let found = 0;
    items.forEach((item, i) => {
        const path = [...ancestorsOf(items, i).map(a => ownLabel(items[a])), ownLabel(item)].join(' / ');
        const match = !hasChildren(items, i) && path.toLowerCase().includes(typed);
        item.style.display = match ? '' : 'none';
        if (!match) return;
        found++;
        item.setAttribute('data-cascade-label', ownLabel(item));
        labelOf(item).textContent = path;
        item.style.order = String(i);
    });
    return found;
}

/** Whether `items[i]` has children: the next item is deeper. */
const hasChildren = (items, i) => i + 1 < items.length && levelOf(items[i + 1]) > levelOf(items[i]);

/**
 * Shows the items whose ancestors are all chosen, hides the others.
 * @param {any} box the cascading box
 */
export function cascadeLayout(box) {
    const items = itemsOf(box);
    const chosen = [];
    for (const item of items) {
        const level = levelOf(item), attr = item.getAttribute('data-toggle');
        chosen.length = level - 1;
        const visible = level === 1 || chosen.slice(0, level - 1).every(Boolean);
        if (visible) item.style.removeProperty('display'); else item.style.display = 'none';
        chosen[level - 1] = visible && !!attr && item.hasAttribute(attr);
    }
    fitListColumns(box);
}

/**
 * antd's expandTrigger hover: the pointer on a parent opens its children, as a click does; a leaf is picked by a click alone.
 * @param {any} target the hovered element
 */
export function cascadeHover(target) {
    const item = target.closest?.('[data-toggle]'), box = item && listBoxOf(item);
    if (!box?.hasAttribute?.('data-cascade-hover') || box.hasAttribute('data-cascade-search')) return false;
    if (item.hasAttribute(item.getAttribute('data-toggle')) || item.getAttribute('aria-disabled') === 'true') return false;
    const items = itemsOf(box);
    return hasChildren(items, items.indexOf(item)) ? cascadePick(item) : false;
}

/**
 * An item of a cascading box was clicked (after its toggle flipped): it stays chosen, the other items of its parent and everything under them are cleared, the columns follow, and a choice with
 * no children closes the popup.
 * @param {any} item the item that was clicked
 * @returns {boolean} whether it was an item of a cascading box
 */
export function cascadePick(item) {
    const box = listBoxOf(item);
    if (!box?.hasAttribute?.('data-cascade')) return false;
    // A match picked in a search chooses its whole path, then the search ends (the field empties, the labels are their own again).
    if (box.hasAttribute('data-cascade-search')) {
        const items = itemsOf(box), at = items.indexOf(item), attr = item.getAttribute('data-toggle');
        const path = new Set([...ancestorsOf(items, at), at]);
        items.forEach((it, i) => (path.has(i) ? it.setAttribute(attr, '') : it.removeAttribute(attr)));
        endSearch(box);
        const field = box.closest('[data-press-root]')?.querySelector?.('[data-popup-query]');
        if (field) field.value = '';
        cascadeLayout(box);
        box.removeAttribute('data-mirror-hold');
        box.closest('[data-press-root]')?.removeAttribute(box.getAttribute('data-popup'));
        return true;
    }
    const items = itemsOf(box);
    const at = items.indexOf(item), level = levelOf(item), attr = item.getAttribute('data-toggle');
    // The parent's run: back to the item's parent, forward to the next item of a level above this one.
    let from = at, to = at;
    while (from > 0 && levelOf(items[from - 1]) >= level) from--;
    while (to + 1 < items.length && levelOf(items[to + 1]) >= level) to++;
    for (let i = from; i <= to; i++) if (items[i] !== item) items[i].removeAttribute(attr);
    item.setAttribute(attr, '');
    // What is under the chosen item starts unchosen.
    for (let i = at + 1; i < items.length && levelOf(items[i]) > level; i++) items[i].removeAttribute(attr);
    cascadeLayout(box);
    // A multiple list's checkboxes carry the value (conduct.js writes the trigger): a click on a label only opens its children, and the list stays open.
    if (box.hasAttribute('data-check-conduct')) { box.setAttribute('data-mirror-hold', ''); return true; }
    // A choice with children writes the path only with changeOnSelect (antd's): else the trigger keeps its text until a leaf is chosen (mirror.js reads the hold).
    if (hasChildren(items, at) && !box.hasAttribute('data-cascade-change')) box.setAttribute('data-mirror-hold', ''); else box.removeAttribute('data-mirror-hold');
    if (!hasChildren(items, at)) box.closest('[data-press-root]')?.removeAttribute(box.getAttribute('data-popup'));
    return true;
}
