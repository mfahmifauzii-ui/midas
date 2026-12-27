// A calendar in Play: its arrows move the month (or the year, or the block of years), its title switches the view (date, month, year), and a month or a year picked in
// those views goes back down, unless that view is the one it picks in (`data-cal-picker`, antd's picker month or year: the month or the year is the value). The calendar's root says the date it shows (dom-tree.js `data-cal-*`); its rows and cells are marked by their templates (`data-cal-row`,
// `data-cal-cell`). The cells' labels, values and flags are the same ones the studio writes on the canvas (calendar-grid.js). Element-like objects only.
import { composeField, closeField } from './date-field.js';
import { calendarCells, calendarStep, calendarSuperStep, calendarTitle, isoOf, shiftFocus, VIEW_SHAPE, yearChoices, monthChoices, inMonth, CALENDAR_MODES } from '../behavior-engine/calendar-grid.js';
import { setToggleState } from './link.js';
import { deriveStates } from './toggle.js';

const read = root => ({
    type: root.getAttribute('data-cal-type'), picker: root.getAttribute('data-cal-picker') || 'date', year: Number(root.getAttribute('data-cal-year')), month: Number(root.getAttribute('data-cal-month')),
    value: root.getAttribute('data-cal-value') ?? '', end: root.getAttribute('data-cal-end') ?? '', maxDays: root.hasAttribute('data-cal-max-days') ? Number(root.getAttribute('data-cal-max-days')) : undefined, today: root.getAttribute('data-cal-today') ?? '', min: root.getAttribute('data-cal-min') ?? '', max: root.getAttribute('data-cal-max') ?? '',
});

/** Writes a flag attribute: present while it holds. */
const flag = (el, name, on) => (on ? el.setAttribute(name, '') : el.removeAttribute(name));

/** The box of a header control (antd Calendar's year or month Select, or its mode switch), by the class the root names. */
const controlOf = (root, name) => {
    const cls = root.getAttribute(name);
    return cls ? root.querySelector(`.${cls}`) : null;
};

/** A control's choices in order: a Select's options, a Radio Group's radios (the toggles it holds). */
const choicesIn = box => Array.from(box.querySelectorAll('[data-toggle]'));

/**
 * Writes a header control's choices: each item's label (its template's `-label` text), the one at `chosen` on and the others off, items past the labels hidden, and the
 * Select's trigger text the chosen label.
 */
function writeChoices(box, { labels, chosen }) {
    if (!box) return;
    choicesIn(box).forEach((item, i) => {
        item.style.display = i < labels.length ? '' : 'none';
        const label = item.querySelector(`.${String(item.getAttribute('class') ?? '').split(' ')[0]}-label`);
        if (label && i < labels.length) label.textContent = labels[i];
        setToggleState(item, i === chosen);
    });
    const trigger = box.querySelector('[data-mirror-to]');
    if (trigger && labels[chosen] !== undefined) trigger.textContent = labels[chosen];
}

/** antd Calendar's header: the years and months around the shown date, the month Select in the day view only, the switch on the view. */
function renderHeader(root, state) {
    writeChoices(controlOf(root, 'data-cal-year-select'), yearChoices(state.year, state.min, state.max));
    const months = controlOf(root, 'data-cal-month-select');
    if (months) months.style.display = state.type === 'date' ? '' : 'none';
    writeChoices(months, monthChoices(state.year, state.month, state.min, state.max));
    writeChoices(controlOf(root, 'data-cal-mode'), { labels: CALENDAR_MODES.map(m => m.label), chosen: CALENDAR_MODES.findIndex(m => m.type === state.type) });
}

/**
 * A pick in antd Calendar's header: a year or a month chosen in its Select shows it (the month held within Min and Max), and the mode switch shows the days or the
 * months. Returns whether the click was such a pick.
 */
function pickInHeader(root, target, state) {
    const item = target.closest?.('[data-toggle]');
    const at = name => { const box = controlOf(root, name); return box && item && box.contains(item) ? choicesIn(box).indexOf(item) : -1; };
    const year = at('data-cal-year-select'), month = at('data-cal-month-select'), mode = at('data-cal-mode');
    if (year >= 0) {
        const next = yearChoices(state.year, state.min, state.max).values[year], months = monthChoices(next, state.month, state.min, state.max).values;
        root.setAttribute('data-cal-year', String(next));
        if (!months.includes(state.month) && months.length) root.setAttribute('data-cal-month', String(state.month < months[0] ? months[0] : months.at(-1)));
    } else if (month >= 0) root.setAttribute('data-cal-month', String(monthChoices(state.year, state.month, state.min, state.max).values[month]));
    else if (mode >= 0) root.setAttribute('data-cal-type', CALENDAR_MODES[mode].type);
    else return false;
    root.removeAttribute('data-cal-focus');
    render(root);
    return true;
}

/** Draws the view the root's attributes say: the title, the weekday row, and the rows and cells that the view holds, each cell with its label, value and flags. */
function render(root) {
    const state = read(root), shape = VIEW_SHAPE[state.type], cells = calendarCells(state.type, state), focus = root.getAttribute('data-cal-focus') ?? '';
    renderHeader(root, state);
    const title = root.querySelector(`.${root.getAttribute('data-cal-title')}`);
    if (title) title.textContent = calendarTitle(state.type, state.year, state.month);
    const weekdays = root.querySelector(`.${root.getAttribute('data-cal-weekdays')}`);
    if (weekdays) weekdays.style.display = state.type === 'date' ? '' : 'none';
    // The month and year views have the super arrows only, and wide cells under a narrower body padding (the Calendar's and the cells' wide markers).
    root.querySelectorAll('[data-press-calendar="prev"], [data-press-calendar="next"]').forEach(arrow => { arrow.style.display = state.type === 'date' ? '' : 'none'; });
    flag(root, 'data-wide-view', state.type !== 'date');
    root.querySelectorAll('[data-cal-row]').forEach((row, r) => {
        row.style.display = r < shape.rows ? '' : 'none';
        row.querySelectorAll('[data-cal-cell]').forEach((el, c) => {
            el.style.display = c < shape.columns ? '' : 'none';
            const cell = cells[r * shape.columns + c];
            if (!cell || c >= shape.columns) return;
            // The label is the cell's slot text (`<template>-label`, or `-fullLabel` in a fullscreen date block): the cell's first layers are its range bands.
            const cls = String(el.getAttribute('class') ?? '').split(' ')[0];
            const label = el.querySelector(`.${cls}-label, .${cls}-fullLabel`);
            if (label) label.textContent = cell.label;
            el.setAttribute('data-value', cell.value);
            flag(el, 'data-selected', cell.selected);
            flag(el, 'data-today', cell.today);
            flag(el, 'data-in-range', cell.inRange);
            flag(el, 'data-range-start', cell.rangeStart);
            flag(el, 'data-range-end', cell.rangeEnd);
            flag(el, 'data-wide', state.type !== 'date');
            flag(el, 'data-focused', Boolean(focus) && cell.value === focus);
            flag(el, 'data-outside', cell.outside);
            flag(el, 'aria-disabled', cell.disabled);
            flag(el, 'disabled', cell.disabled);
            // The states read from these (a fullscreen block's choice and today) follow them.
            deriveStates(el);
        });
    });
}

/**
 * A calendar that sits in a Date Picker hands the date it has settled on to the picker's field and closes the picker: a single date, or a range once both its ends are chosen
 * (written as `start,end`, the way Modula's value is). The field is the picker's root (`data-date-field`); its input shows the text.
 * @param {any} root the calendar's root
 */
function finish(root) {
    const field = root.closest?.('[data-date-field]');
    if (!field) return;
    const start = root.getAttribute('data-cal-value') ?? '', end = root.getAttribute('data-cal-end') ?? '';
    field.setAttribute('data-date-part', root.hasAttribute('data-cal-range') ? `${start} – ${end}` : start);
    composeField(field);
    // With a time panel beside the calendar the popup stays open for the time; else the date closes it.
    if (!field.querySelector('[data-time-panel]')) closeField(field);
}

/** Sets a calendar's choice (a preset picked beside it): the value, the end of a range, and the month shown, then draws it again. */
export function setCalendarValue(root, value, end = '') {
    root.setAttribute('data-cal-value', value);
    root.setAttribute('data-cal-end', end);
    root.removeAttribute('data-cal-focus');
    if (/^\d{4}-\d{2}/.test(value)) { root.setAttribute('data-cal-year', value.slice(0, 4)); root.setAttribute('data-cal-month', String(Number(value.slice(5, 7)))); }
    render(root);
}

/** Empties a calendar's choice (the value and the end of a range) and draws it again. */
export function clearCalendar(root) {
    root.setAttribute('data-cal-value', '');
    root.setAttribute('data-cal-end', '');
    root.removeAttribute('data-cal-focus');
    render(root);
}

/**
 * A click in Play on a calendar: an arrow or the title (a press), or a cell of the month or year view. Returns whether the click moved the view.
 * @param {any} target the clicked element
 * @returns {boolean}
 */
export function applyCalendar(target) {
    const root = target.closest?.('[data-cal-type]');
    if (!root) return false;
    const state = read(root);
    if (pickInHeader(root, target, state)) return true;
    const press = target.closest('[data-press="calendar"]');
    if (press && root.contains(press)) {
        const action = press.getAttribute('data-press-calendar');
        // A view of another kind has its own focus: it starts again from the date the keys reach.
        root.removeAttribute('data-cal-focus');
        // antd's Today (a Date Picker's footer): today is the value, its month is shown, and the picker takes it.
        if (action === 'today') {
            const now = new Date(), iso = isoOf(now.getFullYear(), now.getMonth() + 1, now.getDate());
            root.setAttribute('data-cal-value', iso);
            root.setAttribute('data-cal-end', '');
            root.setAttribute('data-cal-year', String(now.getFullYear()));
            root.setAttribute('data-cal-month', String(now.getMonth() + 1));
            render(root);
            finish(root);
            return true;
        }
        if (action === 'view') root.setAttribute('data-cal-type', state.type === 'date' ? 'month' : 'year');
        else {
            const step = action === 'next' || action === 'superNext' ? 1 : -1;
            const next = action.startsWith('super') ? calendarSuperStep(state.type, state.year, state.month, step) : calendarStep(state.type, state.year, state.month, step);
            root.setAttribute('data-cal-year', String(next.year));
            root.setAttribute('data-cal-month', String(next.month));
        }
        render(root);
        return true;
    }
    const cell = target.closest('[data-cal-cell]');
    if (!cell || !root.contains(cell) || cell.hasAttribute('aria-disabled')) return false;
    const value = cell.getAttribute('data-value') ?? '';
    root.setAttribute('data-cal-focus', value);
    // A day chosen is the calendar's value (the toggle has selected it), or an end of its range; a month or a year chosen goes back down a view.
    if (state.type === 'date') {
        if (root.hasAttribute('data-cal-range')) {
            // The first click sets the start; the second sets the end (a day before the start begins again); then the range is done.
            const again = !state.value || state.end || value < state.value;
            root.setAttribute('data-cal-value', again ? value : state.value);
            root.setAttribute('data-cal-end', again ? '' : value);
            render(root);
            if (!again) finish(root);
            return true;
        }
        if (!cell.hasAttribute('data-selected')) return false;
        root.setAttribute('data-cal-value', value);
        // A calendar alone shows the month of a day picked outside it (antd's Calendar).
        if (root.hasAttribute('data-alone') && value.slice(0, 7) !== isoOf(state.year, state.month, 1).slice(0, 7)) {
            root.setAttribute('data-cal-year', value.slice(0, 4));
            root.setAttribute('data-cal-month', String(Number(value.slice(5, 7))));
            render(root);
            return true;
        }
        finish(root);
        return false;
    }
    // A month picked in a calendar alone's year view is its month, the day kept, and the view stays (antd's Calendar in mode year).
    if (root.hasAttribute('data-alone') && state.type === 'month') {
        const year = Number(value.slice(0, 4)), month = Number(value.slice(5, 7));
        root.setAttribute('data-cal-year', String(year));
        root.setAttribute('data-cal-month', String(month));
        root.setAttribute('data-cal-value', inMonth(state.value, year, month) || isoOf(year, month, 1));
        render(root);
        return true;
    }
    // The view the picker picks in (antd's picker month or year): the month or the year chosen there is the value.
    if (state.type === state.picker) {
        root.setAttribute('data-cal-value', value);
        render(root);
        finish(root);
        return true;
    }
    if (state.type === 'month') { root.setAttribute('data-cal-type', 'date'); root.setAttribute('data-cal-year', value.slice(0, 4)); root.setAttribute('data-cal-month', String(Number(value.slice(5, 7)))); }
    else { root.setAttribute('data-cal-type', 'month'); root.setAttribute('data-cal-year', value); }
    render(root);
    return true;
}

const pad = n => String(n).padStart(2, '0');

/** Where the keys start from: the chosen date, else the first of the month shown (the first month of the year, the year itself). */
function focusStart(state) {
    if (state.type === 'date') return state.value || `${state.year}-${pad(state.month)}-01`;
    if (state.type === 'month') return state.value.startsWith(String(state.year)) ? state.value.slice(0, 7) : `${state.year}-${pad(state.month)}`;
    return String(state.value ? Number(state.value.slice(0, 4)) : state.year);
}

/**
 * A key on a calendar (a press on its root or in it): the arrows, Page Up and Down, Home and End move the focused cell and carry the view to it; Enter and Space choose the focused
 * cell as a click does. Returns whether the key was taken.
 * @param {any} target the focused element
 * @param {string} key
 * @returns {boolean}
 */
export function calendarKey(target, key) {
    const root = target.closest?.('[data-cal-type]');
    if (!root) return false;
    if (key === 'Enter' || key === ' ') {
        const cell = [...root.querySelectorAll('[data-cal-cell]')].find(c => c.hasAttribute('data-focused'));
        if (!cell || cell.hasAttribute('aria-disabled')) return false;
        root.querySelectorAll('[data-cal-cell]').forEach(c => c.removeAttribute('data-selected'));
        cell.setAttribute('data-selected', '');
        applyCalendar(cell);
        return true;
    }
    const state = read(root);
    const next = shiftFocus(state.type, root.getAttribute('data-cal-focus') || focusStart(state), key);
    if (next === null) return false;
    root.setAttribute('data-cal-focus', next);
    if (state.type === 'date') { root.setAttribute('data-cal-year', next.slice(0, 4)); root.setAttribute('data-cal-month', String(Number(next.slice(5, 7)))); }
    else if (state.type === 'month') { root.setAttribute('data-cal-year', next.slice(0, 4)); root.setAttribute('data-cal-month', String(Number(next.slice(5, 7)))); }
    else root.setAttribute('data-cal-year', String(Number(next)));
    render(root);
    return true;
}
