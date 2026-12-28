// A time panel in Play: a number picked in a column (an hour, a minute, a second) writes `HH:mm:ss` into the field the panel sits in, Now picks the current time, and OK closes the
// popup. The panel's root says the classes of its three columns and of its actions (dom-tree.js `data-time-cols`, `data-time-actions`); an option says its number
// (`data-value`). A 12-hour panel (antd's use12Hours) also says its AM | PM column (`data-time-meridiem`): the text is `hh:mm:ss AM`. Element-like objects only.
import { composeField, closeField } from './date-field.js';

const pad = n => String(n).padStart(2, '0');

/** The three column elements of a panel, hours first. */
// A panel without seconds (the picker's HH:mm format) has no third column.
const columnsOf = panel => String(panel.getAttribute('data-time-cols') ?? '').split(',').filter(Boolean).map(cls => panel.querySelector(`.${cls}`)).filter(Boolean);

/** The time the panel's selected options say, or empty while a column has none. */
/** The AM | PM column of a 12-hour panel, while it has one. */
const meridiemOf = panel => (panel.hasAttribute('data-time-meridiem') ? panel.querySelector(`.${panel.getAttribute('data-time-meridiem')}`) : null);
const chosenOf = col => [...(col?.children ?? [])].find(o => o.hasAttribute('data-selected'));
const textOf = o => o.getAttribute('data-value') ?? o.textContent;

function timeOf(panel) {
    const parts = columnsOf(panel).map(chosenOf);
    if (parts.length < 2 || !parts.every(Boolean)) return '';
    const meridiem = meridiemOf(panel);
    if (!meridiem) return parts.map(textOf).join(':');
    const half = chosenOf(meridiem);
    return half ? `${parts.map(textOf).join(':')} ${textOf(half)}` : '';
}

/**
 * Scrolls each column of a panel so its selected option is in the middle of the room the column shows (the top of the column for the first ones). The columns scroll
 * (overflow-y auto in Play and the export), so a long column shows part of its numbers and the choice is never out of sight.
 * @param {any} panel the time panel's root
 */
export function scrollTimePanel(panel) {
    for (const col of columnsOf(panel)) {
        const chosen = [...(col?.children ?? [])].find(o => o.hasAttribute('data-selected'));
        if (col && chosen) col.scrollTop = Math.max(0, chosen.offsetTop - (col.clientHeight - chosen.offsetHeight) / 2);
    }
}

/** Selects the option of each column that stands for a number, and none other. */
function select(panel, numbers) {
    columnsOf(panel).forEach((col, i) => [...(col?.children ?? [])].forEach((o, k) => { if (k === numbers[i]) o.setAttribute('data-selected', ''); else o.removeAttribute('data-selected'); }));
}

/**
 * A click in Play on a time panel. Returns whether it was one of the panel's.
 * @param {any} target the clicked element
 * @returns {boolean}
 */
export function applyTime(target) {
    const panel = target.closest?.('[data-time-panel]');
    if (!panel) return false;
    const field = panel.closest('[data-date-field]');
    const actionsClass = panel.getAttribute('data-time-actions');
    const actions = actionsClass ? panel.querySelector(`.${actionsClass}`) : null;
    if (actions?.contains(target)) {
        const index = [...actions.children].findIndex(b => b.contains(target));
        // Now is the first action, OK the last: any other is the designer's own.
        if (index === 0) {
            const now = new Date(), meridiem = meridiemOf(panel);
            select(panel, [meridiem ? now.getHours() % 12 : now.getHours(), now.getMinutes(), now.getSeconds()]);
            if (meridiem) [...meridiem.children].forEach((o, k) => { if (k === (now.getHours() >= 12 ? 1 : 0)) o.setAttribute('data-selected', ''); else o.removeAttribute('data-selected'); });
            scrollTimePanel(panel);
        }
        else if (index < 0 || index !== actions.children.length - 1) return false;
        if (field) { field.setAttribute('data-time-part', timeOf(panel)); composeField(field); if (index > 0) closeField(field); }
        return true;
    }
    if (!target.closest('[data-time-option]') || !field) return false;
    field.setAttribute('data-time-part', timeOf(panel));
    composeField(field);
    return true;
}
