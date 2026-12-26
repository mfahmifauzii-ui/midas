// The checkboxes of a flat tree that follow each other (Play; antd's Tree without checkStrictly). The box carries `data-check-conduct`; each row says its depth (`data-fold-level`) and holds
// its checkbox (a `[data-toggle]` inside the row). A click on a row's checkbox checks or clears every row under it; then each row with rows under it is checked while all its children are,
// mixed while some are (or one is mixed), clear while none is. Nothing here names a template: the attributes say what follows what. Pure over element-like objects.
import { setToggleState } from './link.js';

/** The checkbox a row holds (not the row itself, which may be a toggle of its own: a node's selection). */
const checkOf = row => row.querySelector('[data-toggle]');
const onOf = toggle => toggle.hasAttribute(toggle.getAttribute('data-toggle'));
const mixedOf = toggle => { const clears = toggle.getAttribute('data-toggle-clears'); return !!clears && toggle.hasAttribute(clears); };

/**
 * Called after a click flipped `toggle`. Brings the tree's checkboxes in line when the toggle is the checkbox of a row in a conducting box.
 * @param {any} toggle
 * @returns {boolean} whether the toggle was a row's checkbox in a conducting box
 */
export function applyConduct(toggle) {
    const row = toggle.parentElement?.closest?.('[data-fold-level]');
    const box = row?.parentElement;
    if (!row || !box?.hasAttribute?.('data-check-conduct') || checkOf(row) !== toggle) return false;
    const rows = Array.from(box.children).filter(r => r.hasAttribute?.('data-fold-level'));
    const levels = rows.map(r => Number(r.getAttribute('data-fold-level')));
    const at = rows.indexOf(row), on = onOf(toggle);
    // Down: every row under the clicked one takes its state.
    for (let i = at + 1; i < rows.length && levels[i] > levels[at]; i++) { const c = checkOf(rows[i]); if (c) setToggleState(c, on); }
    // Up: from the last row to the first, a row with children takes what they say.
    for (let i = rows.length - 1; i >= 0; i--) {
        const kids = [];
        for (let j = i + 1; j < rows.length && levels[j] > levels[i]; j++) if (levels[j] === levels[i] + 1) kids.push(checkOf(rows[j]));
        const own = checkOf(rows[i]);
        if (!own || !kids.length || kids.some(k => !k)) continue;
        const all = kids.every(k => onOf(k) && !mixedOf(k)), some = kids.some(k => onOf(k) || mixedOf(k));
        setToggleState(own, all, !all && some);
    }
    return true;
}
