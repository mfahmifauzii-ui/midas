import { pickerSchema } from './picker-base.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Date Picker (Modula WDS date picker; antd DatePicker structure): the picker shape of picker-base.js with a calendar icon and, in its popup, a Calendar (and a Time Panel the designer
// adds beside it, and a Picker Presets column, antd's presets). In Play a day picked in the calendar is written into the trigger's text and closes the popup; a range (the Calendar's own Range, with its Max days) is written as
// "start – end" once both ends are chosen (calendar-play.js); a Time Panel in the popup adds the time (time-play.js). Range and Show time are the Calendar's and the popup content's, not props of the picker;
// Min and Max are, and the picker passes them on.

/** The picker's view is the Calendar's, by the same name. */
const VIEWS = { date: 'date', month: 'month', year: 'year' };

/** @type {TemplateSchema} */
const BASE = pickerSchema({
    id: 'antd-date-picker',
    name: 'Date Picker',
    placeholder: 'Select date',
    iconRole: 'calendar',
    iconLabel: 'Calendar icon',
    accepts: ['antd-picker-presets', 'antd-calendar', 'antd-time-panel'],
    seed: 'antd-calendar',
    contentName: 'Content',
    contentDescription: 'The calendar of the popup, and a time panel beside it',
});

// Min and Max (ISO dates) are the Calendar's own limits, set from the picker: its popup's Calendar takes them (propagate), the Time Panel beside it has none.
export const DATE_PICKER = {
    ...BASE,
    element: { ...BASE.element, dateExtras: true },
    // A click on a preset in the popup (Picker Presets, antd presets) writes its date: Play by date-preset.js, the export through onChange.
    dateField: { ...BASE.dateField, presets: true, default: 'antd-calendar' },
    props: {
        ...BASE.props,
        minDate: { source: 'literal', type: 'string', default: '' },
        maxDate: { source: 'literal', type: 'string', default: '' },
        // antd's picker: what a pick is (a day, a month, a year); the Calendar starts in that view and picks in it.
        picker: { source: 'literal', type: 'enum', options: ['date', 'month', 'year'], labels: { date: 'Date', month: 'Month', year: 'Year' }, default: 'date' },
        // antd's RangePicker: two clicks choose the start and the end, written "start – end".
        range: { source: 'literal', type: 'boolean', default: false },
        // antd's showNow (useShowNow): the footer's Today, on by default for a single date picker; a range or a month or year picker has none.
        showNow: { source: 'literal', type: 'boolean', default: true },
        todayShown: { source: 'literal', type: 'boolean', default: true, derived: { when: { all: [{ prop: 'showNow', is: true }, { prop: 'range', is: false }, { prop: 'picker', is: 'date' }] } } },
    },
    slots: BASE.slots.map(slot => (slot.id === 'popupContent' ? {
        ...slot,
        // antd's presets stand left of the calendar, wherever the column was put in.
        leading: ['antd-picker-presets'],
        propagate: {
            ...slot.propagate,
            minDate: 'minDate', maxDate: 'maxDate', range: 'range', todayShown: 'showToday',
            picker: { prop: 'type', map: VIEWS, only: ['antd-calendar'] },
            pickerView: { from: 'picker', prop: 'picker', map: VIEWS, only: ['antd-calendar'] },
        },
    } : slot)),
};
