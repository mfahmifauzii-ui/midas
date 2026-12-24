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
    showChips(box);
    capChoices(box);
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

/** At a box's `data-max-count` chosen items, the others are disabled; below it they are free again. */
export function capChoices(box) {
    const max = Number(box.getAttribute('data-max-count'));
    if (!(max > 0)) return;
    const items = Array.from(box.children);
    const chosen = item => item.hasAttribute(item.getAttribute('data-toggle') ?? '');
    const full = items.filter(chosen).length >= max;
    for (const item of items) {
        const block = full && !chosen(item);
        // Only what this cap disabled is freed: an option disabled by its own prop stays so.
        if (block && !item.hasAttribute('disabled')) { item.setAttribute('disabled', ''); item.setAttribute('aria-disabled', 'true'); item.setAttribute('data-max-blocked', ''); }
        else if (!block && item.hasAttribute('data-max-blocked')) for (const name of ['disabled', 'aria-disabled', 'data-max-blocked']) item.removeAttribute(name);
    }
}

/** The chips of a box's chosen items (a Select's mode multiple): the chip at each item's place shows while the item is selected. */
export function showChips(box) {
    const chips = box.parentElement?.querySelector?.('[data-chips-of]');
    if (!chips?.children) return;
    Array.from(box.children).forEach((item, i) => {
        const chip = chips.children[i];
        if (chip) chip.style.display = box.hasAttribute('data-mirror-many') && item.hasAttribute(item.getAttribute('data-toggle') ?? '') ? '' : 'none';
    });
}

/**
 * A press on a chip's close (Play): the chip's option is no longer chosen. A disabled Select keeps it.
 * @param {any} target the pressed element
 * @returns {boolean} whether the press was on a chip, so it must not act as anything else
 */
export function removeChip(target) {
    const press = target.closest?.('[data-press="dismiss"]');
    const chips = press?.closest('[data-chips-of]');
    if (!chips) return false;
    const chip = Array.from(chips.children).find(c => c.contains(press));
    const root = chips.closest('[data-press-root]');
    const box = root?.querySelector('[data-mirror-label]');
    const item = box?.children[Array.from(chips.children).indexOf(chip)];
    const attr = item?.getAttribute('data-toggle');
    if (!attr || root.hasAttribute('aria-disabled') || item.hasAttribute('disabled')) return true;
    item.removeAttribute(attr);
    item.setAttribute('aria-selected', 'false');
    applyMirror(item);
    return true;
}
