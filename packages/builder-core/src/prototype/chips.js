// A field that makes chips from what is typed (Play). The root says it holds chips (`data-chips-root`), the box of its chips says the limit and whether a word may repeat
// (`data-chips`, `data-chips-max`, `data-chips-duplicates`). Enter or a comma turns the typed word into a chip: a copy of one the box already holds, with the word as its text.
// Backspace in an empty field takes the last chip away. A chip closed by its own press (`data-dismissed`) is no longer counted. Nothing here names a template. Pure over element-like objects.

/** The keys that turn the typed word into a chip. */
const ADD_KEYS = ['Enter', ','];

/** A chip to copy, kept for each box: the last one the box held, so a box emptied by Backspace can still grow. */
const protoOf = new WeakMap();

const liveChips = box => Array.from(box.children ?? []).filter(c => !c.hasAttribute('data-dismissed'));

/** The first element with text of its own: where a chip's label sits. */
function labelOf(chip) {
    for (const el of chip.querySelectorAll('*')) if (el.children.length === 0 && (el.textContent ?? '').trim() !== '') return el;
    return null;
}

/**
 * A key typed in a chip field's input.
 * @param {any} input the focused element
 * @param {string} key
 * @returns {boolean} whether the key was taken (the caller keeps it from the browser)
 */
export function chipsKey(input, key) {
    const root = input?.closest?.('[data-chips-root]');
    const box = root?.querySelector('[data-chips]');
    if (!box || input.tagName !== 'INPUT' || input.hasAttribute('disabled') || input.hasAttribute('readonly')) return false;
    const chips = liveChips(box);
    if (chips.length > 0) protoOf.set(box, chips[chips.length - 1].cloneNode(true));
    const word = String(input.value ?? '').trim();
    if (key === 'Backspace') {
        if (word !== '' || chips.length === 0) return false;
        chips[chips.length - 1].remove();
        return true;
    }
    if (!ADD_KEYS.includes(key)) return false;
    // A comma or Enter with nothing typed is ordinary (Enter may submit a form); a word that cannot be added is kept for the user to change.
    if (word === '') return key === ',';
    const max = Number(box.getAttribute('data-chips-max'));
    const proto = protoOf.get(box);
    if (!proto || (max > 0 && chips.length >= max)) return true;
    if (!box.hasAttribute('data-chips-duplicates') && chips.some(c => labelOf(c)?.textContent === word)) return true;
    const chip = proto.cloneNode(true);
    chip.removeAttribute('data-dismissed');
    chip.style.removeProperty('display');
    const label = labelOf(chip);
    if (!label) return true;
    label.textContent = word;
    box.appendChild(chip);
    input.value = '';
    return true;
}
