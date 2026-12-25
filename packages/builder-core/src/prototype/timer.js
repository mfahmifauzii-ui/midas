// A timer's text in Play (a Statistic with Timer countdown or countup): each tick writes the time it shows, counted from when Play first ticked it. A countdown stops at
// zero. The text says its start (`data-timer-ms`), its way (`data-timer`) and its format (dom-tree.js); nothing here reads a template. Element-like objects only.
import { durationLabel } from '../behavior-engine/display.js';

/**
 * Writes every timer text under the root for the time now.
 * @param {any} root
 * @param {number} now the time in milliseconds (Date.now())
 */
export function tickTimers(root, now) {
    for (const el of root.querySelectorAll('[data-timer]')) {
        if (!el.hasAttribute('data-timer-from')) el.setAttribute('data-timer-from', String(now));
        const passed = now - Number(el.getAttribute('data-timer-from')), start = Number(el.getAttribute('data-timer-ms')) || 0;
        const ms = el.getAttribute('data-timer') === 'countdown' ? Math.max(0, start - passed) : start + passed;
        const text = durationLabel(ms, el.getAttribute('data-timer-format'));
        if (el.textContent !== text) el.textContent = text;
    }
}
