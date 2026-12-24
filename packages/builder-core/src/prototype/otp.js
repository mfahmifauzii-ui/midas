// Typing into a row of code cells (Input OTP) in Play. The box of the cells says it takes a code (`data-otp`, `data-otp-mask`, `data-otp-char` the class of a cell's
// character). A cell's focus target takes the keys: a character fills the cell and moves on, Backspace clears it or the one before, the arrows move, and a paste spreads
// from the focused cell. Nothing here names a template. Pure over element-like objects.

/** The cells of a box: its element children that hold a focus target (a separator is a text of its own). */
const cellsOf = box => Array.from(box.children ?? []).filter(c => c.querySelector('[tabindex]'));

/** The box, its cells and the place of the cell the target is in, or null where the target is no cell of a code that takes input. */
function placeOf(target) {
    const box = target?.closest?.('[data-otp]');
    if (!box || box.hasAttribute('data-otp-disabled')) return null;
    const cells = cellsOf(box), at = cells.findIndex(c => c.contains(target));
    return at < 0 ? null : { box, cells, at };
}

const charOf = (box, cell) => cell.querySelector(`.${box.getAttribute('data-otp-char')}`);

/** Writes one character into a cell (an empty one clears it). */
function write(box, cell, char) {
    let el = charOf(box, cell);
    if (char === '') {
        el?.remove();
        cell.removeAttribute('data-filled');
        return;
    }
    if (!el) {
        el = cell.ownerDocument.createElement('span');
        el.className = box.getAttribute('data-otp-char');
        cell.querySelector('[tabindex]').appendChild(el);
    }
    el.textContent = box.hasAttribute('data-otp-mask') ? '\u2022' : char;
    cell.setAttribute('data-filled', '');
}

const focusCell = (cells, i) => cells[Math.max(0, Math.min(cells.length - 1, i))].querySelector('[tabindex]').focus();

/**
 * A key typed in a code cell.
 * @param {any} target the focused element
 * @param {string} key
 * @returns {boolean} whether the key was taken (the caller keeps it from the browser)
 */
export function otpKey(target, key) {
    const place = placeOf(target);
    if (!place) return false;
    const { box, cells, at } = place;
    if (key === 'ArrowLeft' || key === 'ArrowRight') { focusCell(cells, at + (key === 'ArrowLeft' ? -1 : 1)); return true; }
    if (key === 'Backspace') {
        const empty = !charOf(box, cells[at]);
        const from = empty ? Math.max(0, at - 1) : at;
        write(box, cells[from], '');
        focusCell(cells, from);
        return true;
    }
    if (Array.from(key).length !== 1 || key === ' ') return false;
    write(box, cells[at], key);
    focusCell(cells, at + 1);
    return true;
}

/**
 * A paste into a code cell: the text (spaces left out) spreads over the cells from the focused one.
 * @param {any} target
 * @param {string} text
 * @returns {boolean}
 */
export function otpPaste(target, text) {
    const place = placeOf(target);
    if (!place) return false;
    const { box, cells, at } = place;
    const chars = Array.from(String(text ?? '').replace(/\s/g, '')).slice(0, cells.length - at);
    chars.forEach((c, i) => write(box, cells[at + i], c));
    if (chars.length) focusCell(cells, at + chars.length);
    return true;
}
