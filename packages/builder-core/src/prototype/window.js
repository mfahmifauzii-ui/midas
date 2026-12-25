// A windowed page list in Play (a Pagination's page numbers): a click on a number sets the page, and the items are labelled again from the window of that
// page (box-window.js), so the list keeps its slots. An ellipsis does nothing. The box says its window in data attributes (see dom-tree.js); nothing here reads a
// template.
import { clampPage, pageWindowOf } from '../behavior-engine/box-window.js';
import { rangeLabel } from '../behavior-engine/display.js';
import { pagesOf } from '../behavior-engine/instance-props.js';
import { deriveStates } from './toggle.js';

/**
 * A click on a window item in Play: moves the box's page to the item's number and re-labels the items. Returns whether the click moved the page.
 * @param {{ closest(sel: string): any }} target
 * @returns {boolean}
 */
export function applyWindowPick(target) {
    const item = target.closest?.('[data-window-index]');
    const box = item?.closest('[data-window-max]');
    if (!item || !box || offOf(box)) return false;
    const total = Number(box.getAttribute('data-window-total')), page = Number(box.getAttribute('data-window-page'));
    const picked = pageWindowOf(total, page)[Number(item.getAttribute('data-window-index'))];
    if (picked === null || picked === undefined || picked === page) return false;
    setWindowPage(box, clampPage(total, picked));
    return true;
}

/**
 * A click on an arrow of a windowed page list's root (first, previous, next, last): moves the page by that step, held within the pages. Returns whether the page moved.
 * @param {{ closest(sel: string): any }} target
 * @returns {boolean}
 */
export function applyPageStep(target) {
    const arrow = target.closest?.('[data-press="page"]');
    const box = arrow?.closest('[data-press-root]')?.querySelector('[data-window-max]');
    if (!box || offOf(box)) return false;
    const total = Number(box.getAttribute('data-window-total')), page = Number(box.getAttribute('data-window-page'));
    const to = { first: 1, prev: page - 1, next: page + 1, last: total }[arrow.getAttribute('data-press-page')];
    const next = clampPage(total, to);
    if (next === page) return false;
    setWindowPage(box, next);
    return true;
}

/** Whether the list's root is disabled (a disabled Pagination takes no click, key or pick). */
const offOf = box => box.closest?.('[data-press-root]')?.getAttribute?.('aria-disabled') === 'true';

/**
 * A pick in the page size changer (an option of the Select in a box marked `data-page-sizes`): the number in its label is the page size, so the page count
 * is the items over it, the page is held within the new count, and the texts that say the range or the count follow. Returns whether it was a size pick.
 * @param {any} option the picked option's root
 * @returns {boolean}
 */
export function applyPageSize(option) {
    const sizes = option?.closest?.('[data-page-sizes]');
    const root = sizes?.closest('[data-press-root]');
    const box = root?.querySelector('[data-window-max]');
    const size = Number(/\d+/.exec(option.textContent ?? '')?.[0]);
    if (!box || !(size > 0)) return false;
    const pages = pagesOf(sizes.getAttribute('data-page-items'), size);
    box.setAttribute('data-window-total', String(pages));
    for (const text of root.querySelectorAll('[data-page-range]')) text.setAttribute('data-range-size', String(size));
    for (const text of root.querySelectorAll('[data-page-count]')) text.textContent = String(pages);
    setWindowPage(box, clampPage(pages, Number(box.getAttribute('data-window-page'))));
    return true;
}

/** The text of a page field: its own element of the class the field names, made when the field has none (an empty quick jumper). */
function fieldText(field) {
    const cls = field.getAttribute('data-page-jump');
    let el = field.querySelector(`.${cls}`);
    if (!el) {
        el = field.ownerDocument.createElement('span');
        el.className = cls;
        field.appendChild(el);
    }
    return el;
}

/**
 * A key typed in a field that takes a page (a Pagination's quick jumper or simple field): a digit is added, Backspace takes the last one, and Enter goes to the
 * typed page, held within the pages. The quick jumper empties after Enter; the simple field shows the page it went to. Returns whether the key was the field's.
 * @param {any} target the focused element
 * @param {string} key
 * @returns {boolean}
 */
export function pageJumpKey(target, key) {
    const field = target?.closest?.('[data-page-jump]');
    const box = field?.closest('[data-press-root]')?.querySelector('[data-window-max]');
    if (!field || !box || offOf(box)) return false;
    const text = fieldText(field);
    if (/^\d$/.test(key)) { text.textContent = (text.textContent ?? '') + key; return true; }
    if (key === 'Backspace') { text.textContent = (text.textContent ?? '').slice(0, -1); return true; }
    if (key !== 'Enter') return false;
    const typed = Number(text.textContent);
    const total = Number(box.getAttribute('data-window-total'));
    if (String(text.textContent ?? '').trim() !== '' && typed > 0) setWindowPage(box, clampPage(total, typed));
    if (!field.hasAttribute('data-page-mirror')) text.textContent = '';
    else text.textContent = box.getAttribute('data-window-page');
    return true;
}

/** Sets the box's page and brings each item in line with the window of that page: its label, whether it is active, and whether it is an ellipsis. */
function setWindowPage(box, page) {
    const total = Number(box.getAttribute('data-window-total'));
    box.setAttribute('data-window-page', String(page));
    // The root says where the page is (the derived states atStart and atEnd): the stylesheet mutes the arrows that cannot move.
    const root = box.closest('[data-press-root]');
    if (page <= 1) root?.setAttribute('data-at-start', ''); else root?.removeAttribute('data-at-start');
    if (page >= total) root?.setAttribute('data-at-end', ''); else root?.removeAttribute('data-at-end');
    // The states read from them (an arrow blocked at its limit) follow.
    if (root?.getAttribute) deriveStates(root);
    // The text of the items the page shows (showTotal) follows the page.
    for (const text of root?.querySelectorAll('[data-page-range]') ?? []) text.textContent = rangeLabel(text.getAttribute('data-page-range'), text.getAttribute('data-range-total'), text.getAttribute('data-range-size'), page);
    // A simple field shows the page.
    for (const field of root?.querySelectorAll('[data-page-jump][data-page-mirror]') ?? []) fieldText(field).textContent = String(page);
    const slots = pageWindowOf(total, page);
    // The list holds one item per slot of the window: a copy of the last item for each one more, the last ones taken out for each one less (a new page size).
    const held = () => Array.from(box.querySelectorAll(':scope > [data-window-index]'));
    while (held().length < slots.length && held().length) { const copy = held().at(-1).cloneNode(true); copy.setAttribute('data-window-index', String(held().length)); box.appendChild(copy); }
    while (held().length > slots.length && held().length > 1) held().at(-1).remove();
    const labelClass = box.getAttribute('data-window-label');
    for (const item of box.querySelectorAll(':scope > [data-window-index]')) {
        const value = slots[Number(item.getAttribute('data-window-index'))];
        const label = item.querySelector(`.${labelClass}`);
        if (label) label.textContent = value === null ? '…' : String(value);
        if (value === null) { item.setAttribute('disabled', ''); item.setAttribute('aria-disabled', 'true'); item.setAttribute('tabindex', '-1'); }
        else { item.removeAttribute('disabled'); item.removeAttribute('aria-disabled'); item.removeAttribute('tabindex'); }
        if (value !== null && value === page) item.setAttribute('data-active', ''); else item.removeAttribute('data-active');
    }
}
