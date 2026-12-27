// A status-driven box (a slot with `statusBy`): the items take a status from their place and the owner's current index, as a stepper's steps do: the ones before it are
// finish, the one at it is process (or the owner's status), the ones after are wait. An item the designer set to error keeps it. A negative index leaves every item as it is.

/**
 * The status each item of the box should have (antd's Steps): the ones before the current one are finish, the current one is the owner's status (process unless it says
 * otherwise), the ones after are wait. An item the designer set to error keeps it. A negative index leaves every item as it is.
 * @param {number} current the owner's current index (0-based); a negative or non-numeric value means "leave the items alone"
 * @param {string[]} own the items' present statuses, in order
 * @param {string} [at] the current item's status
 * @returns {string[]}
 */
export function statusesByIndex(current, own, at = 'process') {
    if (!Number.isFinite(current) || current < 0) return own;
    return own.map((status, i) => (status === 'error' ? 'error' : i < current ? 'finish' : i === current ? at : 'wait'));
}

/**
 * The striped flag of each item of a box that alternates (a Table's body rows): every second item (the 2nd, 4th, ...) is on while the owner's switch is on, else none.
 * @param {boolean} on the owner's switch
 * @param {number} count how many items the box holds
 * @returns {boolean[]}
 */
export function stripedByIndex(on, count) {
    return Array.from({ length: count }, (_, i) => on === true && i % 2 === 1);
}

/**
 * The last flag of each item of a box (a Timeline's last item draws no tail): on for the last item only, and for none while `none` holds (a pending item follows).
 * @param {number} count how many items the box holds
 * @param {boolean} [none]
 * @returns {boolean[]}
 */
export function lastByIndex(count, none = false) {
    return Array.from({ length: count }, (_, i) => none !== true && i === count - 1);
}

/**
 * The parent flag of each item of a flat list of levels (a Cascader's options): an item is a parent while the item after it sits deeper.
 * @param {number[]} levels each item's level, in order
 * @returns {boolean[]}
 */
export function parentsByLevel(levels) {
    return levels.map((level, i) => i + 1 < levels.length && Number(levels[i + 1]) > Number(level));
}

/**
 * The grouped flag of each item of a flat list with group headings (a Select's option groups): an item after a heading is in its group; a heading itself is not.
 * @param {boolean[]} headings each item's heading flag, in order
 * @returns {boolean[]}
 */
export function groupedByHeading(headings) {
    let inGroup = false;
    return headings.map(heading => { if (heading === true) { inGroup = true; return false; } return inGroup; });
}

/**
 * The first flag of each item of a box (a Steps' first step draws no line before its icon while the labels sit under the icons): on for the first item only.
 * @param {number} count how many items the box holds
 * @returns {boolean[]}
 */
export function firstByIndex(count) {
    return Array.from({ length: count }, (_, i) => i === 0);
}

/**
 * The highlighted flag of each item of a box whose first rows are marked (a Table's highlighted rows): the first `count` items are on. A count that is not a number marks none.
 * @param {number} count the owner's number of rows to highlight
 * @param {number} total how many items the box holds
 * @returns {boolean[]}
 */
export function highlightedByIndex(count, total) {
    return filledByValue(count, total);
}

/**
 * The label of each item of a box that numbers its rows (a Table's row numbers): 1, 2, ... while the owner's switch is on, else the items' own labels stay.
 * @param {boolean} on the owner's switch
 * @param {string[]} own the items' present labels, in order
 * @param {number} [start] the first number (antd's Steps `initial` + 1)
 * @returns {string[]}
 */
export function rowNumbersByIndex(on, own, start = 1) {
    const first = Number.isFinite(Number(start)) ? Math.floor(Number(start)) : 1;
    return on === true ? own.map((_, i) => String(i + first)) : own;
}

/**
 * The character each item of a box that spells a code shows (an OTP or PIN cell): the character of its place in the owner's value, a dot while masked, empty past the end of the value.
 * @param {string} value the owner's value
 * @param {boolean} masked whether the characters are hidden
 * @param {number} count how many items the box holds
 * @returns {string[]}
 */
export function charsByIndex(value, masked, count) {
    const chars = Array.from(String(value ?? ''));
    return Array.from({ length: count }, (_, i) => (i < chars.length ? (masked === true ? '\u2022' : chars[i]) : ''));
}

/**
 * The half flag of each item of a box that fills by a value in halves (antd's allowHalf): the item the value ends in the middle of (a half or more of it, under a whole one)
 * is half filled; no other is. Without halves none is.
 * @param {number} value
 * @param {boolean} on whether halves are allowed
 * @param {number} count how many items the box holds
 * @returns {boolean[]}
 */
export function halvesByValue(value, on, count) {
    const v = Number.isFinite(value) ? value : 0, whole = Math.floor(v);
    return Array.from({ length: count }, (_, i) => on === true && i === whole && v - whole >= 0.5);
}

/**
 * The text of each item of a box that takes one entry of the owner's list by its place (a Rate's tooltips): the list is split at commas and trimmed; an item past its end
 * takes no text.
 * @param {unknown} list the owner's text
 * @param {number} count how many items the box holds
 * @returns {string[]}
 */
export function listByIndex(list, count) {
    const entries = String(list ?? '').split(',').map(t => t.trim());
    return Array.from({ length: count }, (_, i) => (String(list ?? '').trim() === '' ? '' : entries[i] ?? ''));
}

/**
 * The filled flag of each item of a box that fills by a value (a rating's stars): the first `value` items are on, the rest off. A value that is not a number fills none; one above
 * the count fills all.
 * @param {number} value
 * @param {number} count how many items the box holds
 * @returns {boolean[]}
 */
export function filledByValue(value, count) {
    const n = Number.isFinite(value) ? Math.floor(value) : 0;
    return Array.from({ length: count }, (_, i) => i < n);
}

/** The first number in a text ("1,240 pts" is 1240, "of 120" is 120), or null when it holds none. */
export function numberIn(text) {
    const found = /-?\d[\d,]*(?:\.\d+)?/.exec(String(text ?? ''));
    return found ? Number(found[0].replace(/,/g, '')) : null;
}

/**
 * The order of a box that ranks its items by a score (a Leaderboard's entries): the indexes of the items, the highest score first. Equal scores and texts with no number keep their place.
 * @param {string[]} scores the items' score texts, in their present order
 * @returns {number[]}
 */
export function orderByScore(scores) {
    const value = scores.map(text => numberIn(text) ?? -Infinity);
    return value.map((_, i) => i).sort((a, b) => value[b] - value[a] || a - b);
}

/**
 * The share a goal has reached: the number in `current` over the number in `target`, as a whole percent. Null when either holds no number or the target is not above zero.
 * @param {string} current the current value's text
 * @param {string} target the target's text
 * @returns {{ percent: number, text: string } | null}
 */
export function shareOfText(current, target) {
    const now = numberIn(current), goal = numberIn(target);
    if (now === null || goal === null || !(goal > 0)) return null;
    const percent = Math.max(0, Math.round((now / goal) * 100));
    return { percent, text: `${percent}%` };
}

/**
 * The options a slot's nested choice list holds (`choices`: a Pagination's page sizes): the whole numbers in the text prop, in order, each label the format with
 * `{n}` filled in, and the place of the one equal to the chosen number (the first when none is).
 * @param {{ from: string, format: string, selected: string }} spec
 * @param {Record<string, unknown>} values the owner's resolved props
 * @returns {{ labels: string[], chosen: number }}
 */
export function choicesOf(spec, values) {
    const numbers = [...String(values[spec.from] ?? '').matchAll(/\d+/g)].map(m => Number(m[0])).filter(n => n > 0);
    const at = numbers.indexOf(Number(values[spec.selected]));
    return { labels: numbers.map(n => spec.format.replaceAll('{n}', String(n))), chosen: numbers.length ? Math.max(0, at) : -1 };
}
