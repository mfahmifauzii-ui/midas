// Popups in Play: a box a template lists in `popups` (display.js popupAttrsOf) is shown while its root carries the state attribute the press flips. The box sits
// below its trigger (the root) by default, flips above it when there is no room below, and is kept inside the window's width. Outside pointer, Escape, a pick
// (closeOnPick) and the keys close it or move through its options. Element-like objects only, so a DOM-less test drives it; nothing here reads a template.

import { capChoices } from './mirror.js';
import { commitTyped } from './search.js';
import { dismissRoot } from './press.js';
import { listItemsOf, listBoxOf } from './list-items.js';

/** The side a popup opens to: below when it fits, else above when there is more room above. */
export function popupSide({ spaceBelow, spaceAbove, height }) {
    return spaceBelow >= height || spaceBelow >= spaceAbove ? 'below' : 'above';
}

/**
 * The option a key moves to: ArrowDown and ArrowUp step and wrap at the ends (from no option, -1, ArrowDown takes the first and ArrowUp the last);
 * Home and End take the first and the last. A disabled option (`enabled[i]` false) is skipped. Returns -1 when no option is enabled.
 * @param {number} current the focused option's index, -1 for none
 * @param {string} key
 * @param {boolean[]} enabled one entry per option
 * @returns {number}
 */
export function nextOption(current, key, enabled) {
    const n = enabled.length;
    if (!enabled.some(Boolean)) return -1;
    if (key === 'Home') return enabled.indexOf(true);
    if (key === 'End') return enabled.lastIndexOf(true);
    const step = key === 'ArrowDown' ? 1 : key === 'ArrowUp' ? -1 : 0;
    if (!step) return current;
    let i = current;
    for (let k = 0; k < n; k++) {
        i = current < 0 && k === 0 ? (step > 0 ? 0 : n - 1) : (((i + step) % n) + n) % n;
        if (enabled[i]) return i;
    }
    return -1;
}

/** The root of a popup box: the press root that holds it. */
const rootOf = box => box.closest?.('[data-press-root]');

/** The popup boxes shown now: their root carries the state attribute the box names. */
export function openPopups(scope) {
    // A flow popup (an Accordion's content) opens in place and is closed by its own press only: no outside click, no Escape, no keys.
    return [...scope.querySelectorAll('[data-popup]')].filter(box => !box.hasAttribute('data-popup-flow') && rootOf(box)?.hasAttribute(box.getAttribute('data-popup')));
}

/** The trigger that shows a popup box: the press that flips the box's state attribute. */
const triggerOf = box => rootOf(box)?.querySelector(`[data-press="toggle"][data-press-attr="${box.getAttribute('data-popup')}"]`);

/** Takes a shown popup box out: its root loses the state attribute. Focus that was in the box returns to the trigger. */
function closeBox(box) {
    const inside = box.contains?.(box.ownerDocument?.activeElement);
    rootOf(box)?.removeAttribute(box.getAttribute('data-popup'));
    if (inside) triggerOf(box)?.focus?.();
}

/** The options of a box: its children that are toggles (the Select's options). A disabled one stays in the list and is skipped by the keys. */
const optionsOf = box => listItemsOf(box).filter(c => c.hasAttribute('data-toggle') && !c.hasAttribute('data-heading') && c.style?.display !== 'none');

/**
 * Opening a box moves the focus into it: to the selected option, or the first enabled one (the ARIA listbox pattern), so the arrows work at once.
 * @param {any} box the popup box, shown now (laid out)
 */
export function focusOnOpen(box) {
    capChoices(box);
    const options = optionsOf(box);
    const picked = options.find(o => o.getAttribute('aria-selected') === 'true') ?? options.find(o => !o.hasAttribute('aria-disabled'));
    picked?.focus?.();
}

/**
 * Places the popup box of a root that has just opened: below the root (top at its bottom edge) or above it (bottom at its top edge), by the room the window
 * leaves; and to the left of the root's edge when it would run past the window's right side.
 * @param {any} root the press root that opened
 * @param {any} box its popup box, shown now (it must be laid out to be measured)
 */
export function placePopup(root, box) {
    // A list's height (`data-popup-height`): it scrolls past it.
    const tall = box.getAttribute?.('data-popup-height');
    if (tall) { box.style.maxHeight = `${tall}px`; box.style.overflowY = 'auto'; }
    // A popup over its root (`data-popup-cover`, an Image's mask) covers it as the stylesheet says: nothing to measure.
    if (box.hasAttribute?.('data-popup-cover')) return;
    // A popup placed by a prop (`data-popup-placement`) is positioned by the stylesheet; only `auto` is measured here.
    const placement = root.getAttribute?.('data-popup-placement');
    if (placement && placement !== 'auto') { clampPopup(box, root.ownerDocument?.defaultView); return; }
    const win = root.ownerDocument?.defaultView;
    const rect = root.getBoundingClientRect();
    const height = box.getBoundingClientRect().height;
    const spaceBelow = (win?.innerHeight ?? 0) - rect.bottom;
    // A list with a placement (`data-popup-align`) opens to its side while there is room there, and lines up with its edge.
    const align = root.getAttribute?.('data-popup-align') ?? '';
    const side = align.startsWith('top') && (rect.top >= height || rect.top >= spaceBelow) ? 'above' : popupSide({ spaceBelow, spaceAbove: rect.top, height });
    box.style.top = side === 'below' ? '100%' : 'auto';
    box.style.bottom = side === 'above' ? '100%' : '';
    box.setAttribute('data-popup-side', side);
    const width = box.getBoundingClientRect().width;
    const right = align.endsWith('right') || rect.left + width > (win?.innerWidth ?? Infinity);
    box.style.left = right ? 'auto' : '0';
    box.style.right = right ? '0' : '';
}

/**
 * A click outside a shown popup's root closes it. The click on the trigger itself is inside the root, so it does not close the popup it toggles.
 * @param {any} scope the Play overlay
 * @param {any} target the clicked element
 */
export function closeOutsidePopups(scope, target) {
    for (const box of openPopups(scope)) if (!rootOf(box).contains(target)) closeBox(box);
}

/**
 * A pick in a popup box that closes on pick: the option the click turned on closes its box. A pick that turned the option off closes nothing.
 * @param {any} toggle the option the click landed on (a toggle root)
 */
export function closeOnPick(toggle) {
    const box = listBoxOf(toggle);
    const attr = toggle.getAttribute('data-toggle');
    if (box?.getAttribute?.('data-popup-pick') === 'close' && !box.hasAttribute?.('data-mirror-many') && attr && toggle.hasAttribute(attr)) closeBox(box);
}

/**
 * A click on a component that answers a confirm panel (its box says `data-popup-close`: a Popconfirm's Cancel and OK) closes the popup that holds it; outside any popup
 * (a Dialog's footer) it takes the root that holds it out.
 */
export function closeOnPress(target) {
    const answer = target.closest?.('[data-popup-close]');
    if (!answer) return;
    const box = target.closest?.('[data-popup]');
    if (box) { closeBox(box); return; }
    const root = answer.parentElement?.closest?.('[data-press-root]');
    if (root) dismissRoot(root);
}

/** A right click opens the popups that open that way (`data-popup-context`), and keeps the browser's menu away. Returns whether one did. */
export function contextPopup(target) {
    for (let root = target.closest?.('[data-press-root]'); root; root = root.parentElement?.closest?.('[data-press-root]')) {
        const box = [...root.querySelectorAll('[data-popup-context]')].find(b => rootOf(b) === root);
        if (box) { root.setAttribute(box.getAttribute('data-popup'), ''); placePopup(root, box); return true; }
    }
    return false;
}

/**
 * A key in Play while a popup is shown: Escape closes it; ArrowUp and ArrowDown move the focus through its options; Enter picks the focused option. A focused
 * toggle that is not in a popup (a Select's trigger) opens on Enter or Space through its own press. Returns whether the key was taken.
 * @param {any} scope the Play overlay
 * @param {string} key
 * @param {any} active the focused element
 * @returns {boolean}
 */
export function popupKey(scope, key, active) {
    const box = openPopups(scope).at(-1);
    if (!box) {
        if ((key === 'Enter' || key === ' ') && active?.getAttribute?.('data-press') === 'toggle' && !active.hasAttribute('aria-disabled')) { active.click(); return true; }
        return false;
    }
    if (key === 'Escape') { closeBox(box); return true; }
    const options = optionsOf(box);
    const at = options.indexOf(active);
    // In the search field Home and End move the caret, and Enter picks the first option left.
    if (active?.hasAttribute?.('data-popup-query')) {
        if (key === 'Home' || key === 'End') return false;
        if (key === 'Enter') { commitTyped(box, active); return true; }
        // Backspace in an empty field takes the last chosen option off (the last chip).
        if (key === 'Backspace' && active.value === '' && box.hasAttribute('data-mirror-many')) {
            const chosen = options.filter(o => o.hasAttribute(o.getAttribute('data-toggle')) && !o.hasAttribute('aria-disabled'));
            chosen.at(-1)?.click();
            return false;
        }
    }
    if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(key)) {
        const to = nextOption(at, key, options.map(o => !o.hasAttribute('aria-disabled')));
        if (to >= 0) options[to].focus?.();
        return true;
    }
    if (key === 'Enter' && at >= 0 && !options[at].hasAttribute('aria-disabled')) { options[at].click(); return true; }
    return false;
}

/**
 * The shift that brings a box back inside the window, per axis (0 where it already fits). Pure: the rect and the window's size are given.
 * @param {{ left: number, right: number, top: number, bottom: number }} rect
 * @param {{ width: number, height: number }} view
 * @returns {{ dx: number, dy: number }}
 */
export function clampShift(rect, view) {
    const dx = rect.left < 0 ? -rect.left : rect.right > view.width ? view.width - rect.right : 0;
    const dy = rect.top < 0 ? -rect.top : rect.bottom > view.height ? view.height - rect.bottom : 0;
    return { dx, dy };
}

/** Keeps a placed popup inside the window with the CSS `translate`, which does not meet the `transform` that centres it. */
function clampPopup(box, win) {
    if (!win) return;
    box.style.translate = '';
    const { dx, dy } = clampShift(box.getBoundingClientRect(), { width: win.innerWidth, height: win.innerHeight });
    if (dx || dy) box.style.translate = `${dx}px ${dy}px`;
}

/** The one pending open or close of each popup box. */
const pending = new WeakMap();

/** Runs after the delay, in place of what the box was waiting for; a repeat of the same direction keeps the first wait. */
function after(box, on, seconds, run) {
    const waiting = pending.get(box);
    if (waiting?.on === on) return;
    clearTimeout(waiting?.id);
    pending.delete(box);
    if (!(seconds > 0)) return run();
    pending.set(box, { on, id: setTimeout(() => { pending.delete(box); run(); }, seconds * 1000) });
}

/**
 * A hover popup (a Tooltip's bubble) opens while the pointer or the focus is inside its root and closes when it leaves. Every press root from the target upward is asked, so a
 * tooltip around a control that has its own root still opens.
 * @param {any} target the element the pointer entered or left, or that took or lost focus
 * @param {any} related the element it came from or went to (null when outside the page)
 * @param {boolean} on true for enter or focus, false for leave or blur
 */
export function hoverPopup(target, related, on, focus = false) {
    for (let root = target.closest?.('[data-press-root]'); root; root = root.parentElement?.closest?.('[data-press-root]')) {
        for (const box of root.querySelectorAll(focus ? '[data-popup-hover], [data-popup-focus]' : '[data-popup-hover]')) {
            if (rootOf(box) !== root) continue;
            const attr = box.getAttribute('data-popup');
            // The pointer's own delays (`data-popup-delay`: enter, leave, in seconds); the focus opens and closes at once.
            const [enter, leave] = focus ? [] : (box.getAttribute('data-popup-delay') ?? '').split(',').map(Number);
            const open = root.hasAttribute(attr);
            if (on) after(box, true, open ? 0 : enter, () => { if (!root.hasAttribute(attr)) { root.setAttribute(attr, ''); placePopup(root, box); } });
            else if (!root.contains(related)) after(box, false, open ? leave : 0, () => root.removeAttribute(attr));
        }
    }
}
