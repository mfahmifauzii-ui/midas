import { pickerSchema } from './picker-base.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Date Picker (Modula WDS date picker; antd DatePicker structure): the picker shape of picker-base.js with a calendar icon and, in its popup, a Calendar (and a Time Panel the designer
// adds beside it). In Play a day picked in the calendar is written into the trigger's text and closes the popup; a range (the Calendar's own Range, with its Max days) is written as
// "start – end" once both ends are chosen (calendar-play.js); a Time Panel in the popup adds the time (time-play.js). Range and Show time are the Calendar's and the popup content's, not props of the picker;
// Min and Max are, and the picker passes them on.

/** @type {TemplateSchema} */
const BASE = pickerSchema({
    id: 'antd-date-picker',
    name: 'Date Picker',
    placeholder: 'Select date',
    iconRole: 'calendar',
    iconLabel: 'Calendar icon',
    accepts: ['antd-calendar', 'antd-time-panel'],
    seed: 'antd-calendar',
    contentName: 'Content',
    contentDescription: 'The calendar of the popup, and a time panel beside it',
});

// Min and Max (ISO dates) are the Calendar's own limits, set from the picker: its popup's Calendar takes them (propagate), the Time Panel beside it has none.
export const DATE_PICKER = {
    ...BASE,
    props: {
        ...BASE.props,
        minDate: { source: 'literal', type: 'string', default: '' },
        maxDate: { source: 'literal', type: 'string', default: '' },
    },
    slots: BASE.slots.map(slot => (slot.id === 'popupContent' ? { ...slot, propagate: { minDate: 'minDate', maxDate: 'maxDate' } } : slot)),
};
