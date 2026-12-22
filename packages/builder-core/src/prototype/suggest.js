// Suggestions under a text field (Play). The box of suggestions (`data-popup-input`, its items' label class in `data-suggest-label`) belongs to a root that holds the field: typing opens the box
// (the root's state attribute) and keeps the items whose label holds the typed text, case ignored; a pick writes the item's label into the field and closes the box. Nothing here names a
// template. Pure over element-like objects.

/** The suggestion box of the root that holds `input`, and the root. */
function suggestionsOf(input) {
    const root = input?.closest?.('[data-press-root]');
    const box = root?.querySelector('[data-popup-input]');
    return box && input.tagName === 'INPUT' ? { root, box } : null;
}

const labelOf = (item, labelClass) => item.querySelector(`.${labelClass}`)?.textContent ?? '';

/**
 * The field's text changed: the box shows the items that match it, and is open while some do and the field is not empty.
 * @param {any} input the field
 * @returns {boolean} whether the field has a suggestion box
 */
export function suggestInput(input) {
    const found = suggestionsOf(input);
    if (!found || input.hasAttribute('disabled') || input.hasAttribute('readonly')) return false;
    const { root, box } = found;
    const typed = String(input.value ?? '').trim().toLowerCase();
    const labelClass = box.getAttribute('data-suggest-label');
    let any = false;
    for (const item of Array.from(box.children)) {
        const match = typed !== '' && labelOf(item, labelClass).toLowerCase().includes(typed);
        if (match) { item.style.removeProperty('display'); any = true; } else item.style.display = 'none';
    }
    const state = box.getAttribute('data-popup');
    if (any) root.setAttribute(state, ''); else root.removeAttribute(state);
    return true;
}

/**
 * A suggestion was clicked: its label goes into the field, the box closes, and no suggestion stays marked as chosen.
 * @param {any} item the item that was clicked
 * @returns {boolean} whether it was an item of a suggestion box
 */
export function suggestPick(item) {
    const box = item.parentElement;
    if (!box?.hasAttribute?.('data-popup-input')) return false;
    const root = box.closest('[data-press-root]');
    const input = root?.querySelector('input');
    if (!input) return false;
    input.value = labelOf(item, box.getAttribute('data-suggest-label'));
    const attr = item.getAttribute('data-toggle');
    if (attr) for (const other of Array.from(box.children)) other.removeAttribute(attr);
    root.removeAttribute(box.getAttribute('data-popup'));
    return true;
}
