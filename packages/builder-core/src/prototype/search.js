// Search in a popup list (Play): a box that says so (`data-popup-search`) gets a field in its trigger while it is open, which keeps the options
// holding the typed text, case ignored; none left shows the box's "not found" line. Element-like objects only; nothing here names a template.

import { optionChips } from './mirror.js';
import { cascadeSearch } from './cascade.js';
import { listItemsOf } from './list-items.js';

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
        (chips ? optionChips(chips)[i] : undefined)?.remove();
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
    // A cascading box (a Cascader) finds whole paths, one column of them.
    if (box.hasAttribute?.('data-cascade')) {
        if (cascadeSearch(box, query) > 0) return;
        const items = listItemsOf(box).filter(c => c.hasAttribute('data-level'));
        if (!items.length) return;
        const empty = copyOption(items[0], box.getAttribute('data-popup-not-found') ?? '');
        for (const name of ['data-toggle', 'data-level', 'data-cascade-label']) empty.removeAttribute(name);
        empty.setAttribute('data-popup-empty', '');
        empty.setAttribute('aria-disabled', 'true');
        box.append(empty);
        return;
    }
    const typed = query.trim().toLowerCase();
    const all = [...box.children];
    const options = all.filter(c => !c.hasAttribute('data-heading'));
    let any = false;
    let exact = false;
    // A heading shows while an option under it does.
    let heading = null;
    for (const option of all) {
        if (option.hasAttribute('data-heading')) { heading = option; heading.style.display = 'none'; continue; }
        const text = textOf(option).toLowerCase();
        const match = text.includes(typed);
        option.style.display = match ? '' : 'none';
        if (match && heading) heading.style.display = '';
        any ||= match;
        exact ||= text === typed;
    }
    if (!options.length) return;
    if (typed && !exact && box.hasAttribute?.('data-popup-tags')) {
        const tag = copyOption(options[0], query.trim());
        tag.setAttribute('data-popup-tag', '');
        const chips = chipsOf(box);
        const own = chips ? optionChips(chips) : [];
        if (own.length) {
            const chip = own[0].cloneNode(true);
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
 * The text cut at any of the separator characters: the whole pieces, and the one still being typed.
 * @param {string} text
 * @param {string} separators each character separates
 */
export function splitTokens(text, separators) {
    if (!separators) return { tokens: [], rest: text };
    const parts = [''];
    for (const ch of text) if (separators.includes(ch)) parts.push(''); else parts[parts.length - 1] += ch;
    const rest = parts.pop();
    return { tokens: parts.map(p => p.trim()).filter(p => p !== ''), rest };
}

/**
 * Chooses what the field holds: the typed tag, else the first option left that can be chosen. A tag leaves the field empty for the next.
 * @param {any} box the popup box, filtered by the field
 * @param {any} input the search field
 */
export function commitTyped(box, input) {
    const options = listItemsOf(box).filter(c => c.hasAttribute('data-toggle') && !c.hasAttribute('data-heading') && c.style.display !== 'none');
    const tag = options.find(o => o.hasAttribute('data-popup-tag'));
    (tag ?? options.find(o => !o.hasAttribute('aria-disabled')))?.click();
    if (tag) { input.value = ''; filterOptions(box, ''); }
}

/** Chooses the option that says `text`, or makes it a tag; one already chosen stays. */
function chooseToken(box, input, text) {
    input.value = text;
    filterOptions(box, text);
    const option = listItemsOf(box).find(c => textOf(c).toLowerCase() === text.toLowerCase() && c.hasAttribute('data-toggle') && !c.hasAttribute('data-heading'));
    if (option && !option.hasAttribute(option.getAttribute('data-toggle'))) option.click();
}

/**
 * The search field's text changed: its box keeps the matching options. In a tags box, each piece before a separator is chosen at once.
 * @param {any} input the typed field
 */
export function searchInput(input) {
    if (!input?.hasAttribute?.('data-popup-query')) return;
    const box = input.closest('[data-press-root]')?.querySelector('[data-popup-search]');
    if (!box) return;
    const { tokens, rest } = splitTokens(input.value, box.getAttribute('data-token-separators') ?? '');
    for (const token of tokens) chooseToken(box, input, token);
    if (tokens.length) input.value = rest;
    filterOptions(box, input.value);
}
