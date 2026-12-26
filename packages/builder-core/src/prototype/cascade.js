// A flat list that cascades (Play). The items of a box that cascades (`data-cascade`) carry their depth (`data-level`, 1 and up) and are in order: an item's children are the items after it that are
// deeper, down to the next item of its level or above. One item per parent is chosen (its toggle's attribute); the first level always shows and an item shows only while every ancestor is chosen.
// Nothing here names a template. Pure over element-like objects.

const levelOf = item => Number(item.getAttribute('data-level')) || 1;

/** Whether `items[i]` has children: the next item is deeper. */
const hasChildren = (items, i) => i + 1 < items.length && levelOf(items[i + 1]) > levelOf(items[i]);

/**
 * Shows the items whose ancestors are all chosen, hides the others.
 * @param {any} box the cascading box
 */
export function cascadeLayout(box) {
    const items = Array.from(box.children).filter(c => c.hasAttribute('data-level'));
    const chosen = [];
    for (const item of items) {
        const level = levelOf(item), attr = item.getAttribute('data-toggle');
        chosen.length = level - 1;
        const visible = level === 1 || chosen.slice(0, level - 1).every(Boolean);
        if (visible) item.style.removeProperty('display'); else item.style.display = 'none';
        chosen[level - 1] = visible && !!attr && item.hasAttribute(attr);
    }
}

/**
 * An item of a cascading box was clicked (after its toggle flipped): it stays chosen, the other items of its parent and everything under them are cleared, the columns follow, and a choice with
 * no children closes the popup.
 * @param {any} item the item that was clicked
 * @returns {boolean} whether it was an item of a cascading box
 */
export function cascadePick(item) {
    const box = item.parentElement;
    if (!box?.hasAttribute?.('data-cascade')) return false;
    const items = Array.from(box.children).filter(c => c.hasAttribute('data-level'));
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
    // A choice with children writes the path only with changeOnSelect (antd's): else the trigger keeps its text until a leaf is chosen (mirror.js reads the hold).
    if (hasChildren(items, at) && !box.hasAttribute('data-cascade-change')) box.setAttribute('data-mirror-hold', ''); else box.removeAttribute('data-mirror-hold');
    if (!hasChildren(items, at)) box.closest('[data-press-root]')?.removeAttribute(box.getAttribute('data-popup'));
    return true;
}
