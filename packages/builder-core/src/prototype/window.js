// A windowed page list in Play (a Pagination's page numbers): a click on a number sets the page, and the items are labelled again from the window of that
// page (box-window.js), so the list keeps its slots. An ellipsis does nothing. The box says its window in data attributes (see dom-tree.js); nothing here reads a
// template.
import { clampPage, pageWindowOf } from '../behavior-engine/box-window.js';

/**
 * A click on a window item in Play: moves the box's page to the item's number and re-labels the items. Returns whether the click moved the page.
 * @param {{ closest(sel: string): any }} target
 * @returns {boolean}
 */
export function applyWindowPick(target) {
    const item = target.closest?.('[data-window-index]');
    const box = item?.closest('[data-window-max]');
    if (!item || !box) return false;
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
    if (!box) return false;
    const total = Number(box.getAttribute('data-window-total')), page = Number(box.getAttribute('data-window-page'));
    const to = { first: 1, prev: page - 1, next: page + 1, last: total }[arrow.getAttribute('data-press-page')];
    const next = clampPage(total, to);
    if (next === page) return false;
    setWindowPage(box, next);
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
    if (!field || !box) return false;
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
    // A simple field shows the page.
    for (const field of root?.querySelectorAll('[data-page-jump][data-page-mirror]') ?? []) fieldText(field).textContent = String(page);
    const slots = pageWindowOf(total, page);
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
