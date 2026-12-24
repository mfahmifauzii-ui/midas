// Search in a popup list (Play): a box that says so (`data-popup-search`) gets a field in its trigger while it is open, which keeps the options
// holding the typed text, case ignored; none left shows the box's "not found" line. Element-like objects only; nothing here names a template.

/** The text an option is found by: the label it shows. */
const textOf = option => String(option.textContent ?? '');

/**
 * Keeps the options of `box` that hold `query`. With none, a disabled copy of the first option says the box's `data-popup-not-found`.
 * @param {any} box the popup box
 * @param {string} query what was typed
 */
export function filterOptions(box, query) {
    for (const old of [...box.children].filter(c => c.hasAttribute('data-popup-empty'))) old.remove();
    const typed = query.trim().toLowerCase();
    const options = [...box.children];
    let any = false;
    for (const option of options) {
        const match = textOf(option).toLowerCase().includes(typed);
        option.style.display = match ? '' : 'none';
        any ||= match;
    }
    if (any || !options.length) return;
    const empty = options[0].cloneNode(true);
    for (const name of ['data-toggle', 'data-node-id', 'aria-selected', 'data-active']) empty.removeAttribute(name);
    empty.setAttribute('data-popup-empty', '');
    empty.setAttribute('aria-disabled', 'true');
    empty.style.display = '';
    const label = empty.querySelector('span') ?? empty;
    label.textContent = box.getAttribute('data-popup-not-found') ?? '';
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
