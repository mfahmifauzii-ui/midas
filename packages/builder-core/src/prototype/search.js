// Search in a popup list (Play): a box that says so (`data-popup-search`) gets a field in its trigger while it is open, which keeps the options
// holding the typed text, case ignored; none left shows the box's "not found" line. Element-like objects only; nothing here names a template.

/** The text an option is found by: the label it shows. */
const textOf = option => String(option.textContent ?? '');

/** The chips of the root that holds `box`, one per option in order (a list that holds many). */
const chipsOf = box => box.closest?.('[data-press-root]')?.querySelector('[data-chips-of]');

/** The element that holds an option's or a chip's text. */
const labelOf = el => el.querySelector('span') ?? el;

/** A copy of the first option that shows `text` and is chosen by nothing yet. */
function copyOption(option, text) {
    const copy = option.cloneNode(true);
    for (const name of ['data-node-id', 'aria-selected', option.getAttribute('data-toggle')]) if (name) copy.removeAttribute(name);
    labelOf(copy).textContent = text;
    copy.style.display = '';
    return copy;
}

/** Takes out the typed options nothing chose, each with its chip. */
function dropUnchosenTags(box) {
    const chips = chipsOf(box);
    for (let i = box.children.length - 1; i >= 0; i--) {
        const option = box.children[i];
        if (!option.hasAttribute('data-popup-tag') || option.hasAttribute(option.getAttribute('data-toggle'))) continue;
        option.remove();
        chips?.children[i]?.remove();
    }
}

/**
 * Keeps the options of `box` that hold `query`. In a box that takes tags (`data-popup-tags`), text that is no option is offered as one.
 * With none left, a disabled copy of the first option says the box's `data-popup-not-found`.
 * @param {any} box the popup box
 * @param {string} query what was typed
 */
export function filterOptions(box, query) {
    for (const old of [...box.children].filter(c => c.hasAttribute('data-popup-empty'))) old.remove();
    dropUnchosenTags(box);
    const typed = query.trim().toLowerCase();
    const options = [...box.children];
    let any = false;
    let exact = false;
    for (const option of options) {
        const text = textOf(option).toLowerCase();
        const match = text.includes(typed);
        option.style.display = match ? '' : 'none';
        any ||= match;
        exact ||= text === typed;
    }
    if (!options.length) return;
    if (typed && !exact && box.hasAttribute?.('data-popup-tags')) {
        const tag = copyOption(options[0], query.trim());
        tag.setAttribute('data-popup-tag', '');
        const chips = chipsOf(box);
        if (chips?.children.length) {
            const chip = chips.children[0].cloneNode(true);
            labelOf(chip).textContent = query.trim();
            chip.style.display = 'none';
            chips.append(chip);
        }
        box.append(tag);
        return;
    }
    if (any) return;
    const empty = copyOption(options[0], box.getAttribute('data-popup-not-found') ?? '');
    empty.removeAttribute('data-toggle');
    empty.setAttribute('data-popup-empty', '');
    empty.setAttribute('aria-disabled', 'true');
    box.append(empty);
}

/**
 * A searchable box opened: its trigger gets the search field (made once), empty and focused, and every option shows again.
 * @param {any} root the press root that opened
 * @param {any} box its popup box
 */
export function openSearch(root, box) {
    if (!box.hasAttribute?.('data-popup-search')) return;
    const text = root.querySelector('[data-mirror-to]');
    if (!text) return;
    let input = root.querySelector('[data-popup-query]');
    if (!input) {
        input = root.ownerDocument.createElement('input');
        input.setAttribute('data-popup-query', '');
        input.setAttribute('type', 'text');
        input.setAttribute('autocomplete', 'off');
        input.className = text.className;
        text.before(input);
    }
    input.value = '';
    filterOptions(box, '');
    input.focus();
}

/**
 * The search field's text changed: its box keeps the matching options.
 * @param {any} input the typed field
 */
export function searchInput(input) {
    if (!input?.hasAttribute?.('data-popup-query')) return;
    const box = input.closest('[data-press-root]')?.querySelector('[data-popup-search]');
    if (box) filterOptions(box, input.value);
}
