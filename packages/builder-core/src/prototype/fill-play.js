// A fill-driven box in Play (a Rate's stars): a click on an item fills the items up to it, and, while the box allows it (`data-fill-clear`, antd's allowClear), a click that gives
// the value it already has empties them all, so the value can be set and cleared. While the box allows halves (`data-fill-half`, antd's allowHalf), a point on the left half of an
// item fills that item's first half only. The box says which attributes the items' filled and half states are (dom-tree.js `data-fill-by`, `data-fill-half`); nothing here reads a
// template. Element-like objects only.

/**
 * The value an item gives at a point: its place plus one, or a half less on its left half while the box allows halves.
 * @param {any} box
 * @param {any} item
 * @param {number} at the item's place
 * @param {number | undefined} x the pointer's x in client pixels
 */
function valueAt(box, item, at, x) {
    if (!box.hasAttribute('data-fill-half') || typeof x !== 'number' || typeof item.getBoundingClientRect !== 'function') return at + 1;
    const r = item.getBoundingClientRect();
    return x < r.left + r.width / 2 ? at + 0.5 : at + 1;
}

/** Writes a value on the items: whole ones carry `filled`, the one it ends in the middle of carries `half`. */
function writeValue(items, value, filled, half) {
    items.forEach((item, i) => {
        if (i < Math.floor(value)) item.setAttribute(filled, ''); else item.removeAttribute(filled);
        if (half && i === Math.floor(value) && value % 1 !== 0) item.setAttribute(half, ''); else if (half) item.removeAttribute(half);
    });
}

/**
 * A click on an item of a fill box.
 * @param {any} target the clicked element
 * @param {number} [x] the pointer's x in client pixels (a half needs it)
 * @returns {boolean} whether it was an item of a fill box
 */
export function applyFill(target, x) {
    const box = target.closest?.('[data-fill-by]');
    if (!box) return false;
    const attr = box.getAttribute('data-fill-by'), half = box.getAttribute('data-fill-half') || null;
    const items = [...box.children];
    const at = items.findIndex(item => item.contains(target));
    if (at < 0) return false;
    const now = items.filter(item => item.hasAttribute(attr)).length + (half && items.some(item => item.hasAttribute(half)) ? 0.5 : 0);
    const given = valueAt(box, items[at], at, x);
    // The click that gives the value again clears it while the box allows it: the same click again is "no rating".
    writeValue(items, box.hasAttribute('data-fill-clear') && given === now ? 0 : given, attr, half);
    return true;
}

/**
 * The pointer over an item of a fill box previews the rating: the items up to it show as filled (`data-fill-preview`, the stylesheet draws it as the filled state; on the left half
 * of an item while halves are allowed, that item shows its first half, `data-fill-preview-half`) until the pointer leaves the box.
 * @param {any} target the element the pointer entered or left
 * @param {boolean} on true on entering an item, false on leaving the box
 * @param {number} [x] the pointer's x in client pixels
 */
export function previewFill(target, on, x) {
    const box = target.closest?.('[data-fill-by]');
    if (!box) return;
    const items = [...box.children];
    const at = on ? items.findIndex(item => item.contains(target)) : -1;
    writeValue(items, at < 0 ? 0 : valueAt(box, items[at], at, x), 'data-fill-preview', 'data-fill-preview-half');
}

/**
 * A key on a fill box that takes the keys (`data-fill-keys`, antd's keyboard): the right and up arrows fill one item more, the left and down arrows one less (a half with
 * halves allowed), from none to every item.
 * @param {any} target the focused element
 * @param {string} key
 * @returns {boolean} whether the key moved the value
 */
export function fillKey(target, key) {
    const box = target.closest?.('[data-fill-keys]');
    const by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[key];
    if (!box || by === undefined) return false;
    const attr = box.getAttribute('data-fill-by'), half = box.getAttribute('data-fill-half') || null;
    const items = [...box.children];
    const now = items.filter(item => item.hasAttribute(attr)).length + (half && items.some(item => item.hasAttribute(half)) ? 0.5 : 0);
    writeValue(items, Math.min(items.length, Math.max(0, now + by * (half ? 0.5 : 1))), attr, half);
    return true;
}
