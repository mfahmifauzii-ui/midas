import { pickerSchema } from './picker-base.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Time Picker (Modula WDS time picker): the picker shape of picker-base.js with a clock icon and, in its popup, a Time Panel. In Play a number picked in a column writes `HH:mm:ss`
// into the trigger's text, Now picks the current time and OK closes the popup (time-play.js).

/** @type {TemplateSchema} */
const BASE = pickerSchema({
    id: 'antd-time-picker',
    name: 'Time Picker',
    placeholder: 'Select time',
    iconRole: 'clock',
    iconLabel: 'Clock icon',
    accepts: ['antd-time-panel'],
    seed: 'antd-time-panel',
    contentName: 'Content',
    contentDescription: 'The time panel of the popup',
    max: 1,
});

// antd's hourStep, minuteStep, secondStep and use12Hours: the Time Panel in the popup takes them.
export const TIME_PICKER = {
    ...BASE,
    element: { ...BASE.element, timeExtras: true },
    dateField: { ...BASE.dateField, default: 'antd-time-panel' },
    props: {
        ...BASE.props,
        // antd's format: HH:mm drops the seconds column and the seconds of the text.
        format: { source: 'literal', type: 'enum', options: ['HH:mm:ss', 'HH:mm'], default: 'HH:mm:ss' },
        hourStep: { source: 'literal', type: 'number', default: 1 },
        minuteStep: { source: 'literal', type: 'number', default: 1 },
        secondStep: { source: 'literal', type: 'number', default: 1 },
        use12Hours: { source: 'literal', type: 'boolean', default: false },
    },
    slots: BASE.slots.map(slot => (slot.id === 'popupContent' ? { ...slot, propagate: { ...slot.propagate, hourStep: 'hourStep', minuteStep: 'minuteStep', secondStep: 'secondStep', use12Hours: 'use12Hours', format: { prop: 'showSecond', is: 'HH:mm:ss' } } } : slot)),
};
