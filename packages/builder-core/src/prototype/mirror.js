// The text a box's selection writes into its owner (a Select's trigger), in Play: after an option is picked, the trigger shows that option's label. The
// box says which class holds the label (dom-tree.js `data-mirror-label`) and the trigger carries `data-mirror-to`; nothing here reads a template.
// A box that allows several selected items says how to join their labels and what to show when none is (`data-mirror-join`, `data-mirror-empty`).

/**
 * A click on a selectable item in a mirrored box (Play): copies the item's label into the owner's mirror text. Runs after the toggle took the click.
 * @param {{ parentElement: any, hasAttribute(n: string): boolean }} root the toggle root that was clicked
 * @returns {boolean} whether the label was copied
 */
export function applyMirror(root) {
    const box = root.parentElement;
    const labelClass = box?.getAttribute?.('data-mirror-label');
    if (!labelClass) return false;
    const target = box.parentElement?.querySelector('[data-mirror-to]');
    if (!target) return false;
    // Several selected: the labels of every selected item, in order, or the empty text.
    if (box.hasAttribute('data-mirror-join') || box.hasAttribute('data-mirror-many')) {
        const on = Array.from(box.children).filter(item => item.hasAttribute(item.getAttribute('data-toggle') ?? ''));
        const labels = on.map(item => item.querySelector(`.${labelClass}`)?.textContent).filter(text => text !== undefined && text !== '');
        target.textContent = labels.length ? labels.join(box.getAttribute('data-mirror-join')) : box.getAttribute('data-mirror-empty');
        if (labels.length) box.parentElement?.removeAttribute?.('data-blank'); else box.parentElement?.setAttribute?.('data-blank', '');
        return true;
    }
    // Only an item that is now selected writes: a disabled item the click did not select leaves the text as it was.
    if (!root.hasAttribute('data-toggle-exclusive') || !root.hasAttribute(root.getAttribute('data-toggle'))) return false;
    const label = root.querySelector(`.${labelClass}`);
    if (!label) return false;
    target.textContent = label.textContent;
    box.parentElement?.removeAttribute?.('data-blank');
    return true;
}
