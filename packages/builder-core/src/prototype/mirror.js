// The text a box's selection writes into its owner (a Select's trigger), in Play: after an option is picked, the trigger shows that option's label. The
// box says which class holds the label (dom-tree.js `data-mirror-label`) and the trigger carries `data-mirror-to`; nothing here reads a template.
// A box that allows several selected items says how to join their labels and what to show when none is (`data-mirror-join`, `data-mirror-empty`).

import { setToggleState } from './link.js';
import { applyConduct } from './conduct.js';
import { listItemsOf, listBoxOf } from './list-items.js';

/**
 * A click on a selectable item in a mirrored box (Play): copies the item's label into the owner's mirror text. Runs after the toggle took the click.
 * @param {{ parentElement: any, hasAttribute(n: string): boolean }} root the toggle root that was clicked
 * @returns {boolean} whether the label was copied
 */
export function applyMirror(root) {
    const box = listBoxOf(root);
    const labelClass = box?.getAttribute?.('data-mirror-label');
    if (!labelClass) return false;
    const target = box.parentElement?.querySelector('[data-mirror-to]');
    if (!target) return false;
    // A cascade mid-path (antd's Cascader without changeOnSelect) writes nothing yet.
    if (box.hasAttribute('data-mirror-hold')) return false;
    showChips(box);
    capChoices(box);
    // Several selected: the labels of every selected item, in order, or the empty text.
    if (box.hasAttribute('data-mirror-join') || box.hasAttribute('data-mirror-many')) {
        const on = listItemsOf(box).filter(item => item.hasAttribute(item.getAttribute('data-toggle') ?? ''));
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
    const items = listItemsOf(box).filter(item => !item.hasAttribute('data-heading'));
    const chosen = item => item.hasAttribute(item.getAttribute('data-toggle') ?? '');
    const full = items.filter(chosen).length >= max;
    for (const item of items) {
        const block = full && !chosen(item);
        // Only what this cap disabled is freed: an option disabled by its own prop stays so.
        if (block && !item.hasAttribute('disabled')) { item.setAttribute('disabled', ''); item.setAttribute('aria-disabled', 'true'); item.setAttribute('data-max-blocked', ''); }
        else if (!block && item.hasAttribute('data-max-blocked')) for (const name of ['disabled', 'aria-disabled', 'data-max-blocked']) item.removeAttribute(name);
    }
}

/**
 * What the chips of a list show: each chosen option's text, cut at `length` characters; with more than `count` chosen, the rest hide behind
 * one last chip that says how many (`more`). Without a limit, the options as they are. 0 is no limit.
 * @param {{ text: string, on: boolean }[]} options one per option, in order
 * @param {{ count?: number, length?: number }} limits
 * @returns {{ text: string, on: boolean, more?: boolean }[]}
 */
export function chipEntries(options, { count = 0, length = 0 }) {
    let chosen = 0;
    const out = options.map(({ text, on }) => {
        const cut = length > 0 && text.length > length ? `${text.slice(0, length)}...` : text;
        return { text: cut, on: on && (!(count > 0) || ++chosen <= count) };
    });
    if (!(count > 0) || !options.length) return out;
    const rest = options.filter(o => o.on).length - count;
    return [...out, { text: `+ ${Math.max(rest, 0)} ...`, on: rest > 0, more: true }];
}

/** The chips that stand for an option each: all but the one that counts the hidden ones. */
export const optionChips = chips => Array.from(chips.children).filter(c => !c.hasAttribute?.('data-chip-more'));

/** The chips of a box's chosen items (a Select's mode multiple): the chip at each item's place shows while the item is selected. */
export function showChips(box) {
    const chips = box.parentElement?.querySelector?.('[data-chips-of]');
    if (!chips?.children) return;
    const own = optionChips(chips);
    const items = listItemsOf(box).slice(0, own.length);
    const many = box.hasAttribute('data-mirror-many');
    const limits = { count: Number(box.getAttribute('data-max-tag-count')), length: Number(box.getAttribute('data-max-tag-length')) };
    const labelClass = box.getAttribute('data-mirror-label');
    const entries = chipEntries(items.map(item => ({ text: item.querySelector?.(`.${labelClass}`)?.textContent ?? '', on: many && item.hasAttribute(item.getAttribute('data-toggle') ?? '') })), limits);
    entries.slice(0, items.length).forEach(({ text, on }, i) => {
        own[i].style.display = on ? '' : 'none';
        if (limits.length > 0 && on) (own[i].querySelector('span') ?? own[i]).textContent = text;
    });
    for (const old of Array.from(chips.children).filter(c => c.hasAttribute?.('data-chip-more'))) old.remove();
    const more = entries.find(e => e.more);
    if (!many || !more?.on) return;
    const chip = own[0].cloneNode(true);
    chip.removeAttribute('data-node-id');
    chip.setAttribute('data-chip-more', '');
    chip.querySelector('[data-press="dismiss"]')?.remove();
    (chip.querySelector('span') ?? chip).textContent = more.text;
    chip.style.display = '';
    chips.append(chip);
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
    const chip = optionChips(chips).find(c => c.contains(press));
    const root = chips.closest('[data-press-root]');
    const box = root?.querySelector('[data-mirror-label]');
    const item = box && listItemsOf(box)[optionChips(chips).indexOf(chip)];
    const attr = item?.getAttribute('data-toggle');
    if (!attr || root.hasAttribute('aria-disabled') || item.hasAttribute('disabled')) return true;
    // A box whose checkboxes carry the value (a multiple Cascader): the chip's close clears its option's checkbox, and the tree follows.
    if (box.hasAttribute('data-check-conduct')) {
        const check = item.querySelector('[data-toggle]');
        if (check) { setToggleState(check, false); applyConduct(check); }
        return true;
    }
    item.removeAttribute(attr);
    item.setAttribute('aria-selected', 'false');
    applyMirror(item);
    return true;
}
