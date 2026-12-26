// A preset of a Date Picker in Play (antd's presets): a row that says its date (`data-date-preset`) inside a picker's root (`data-date-field`). A click writes that date into the
// picker's trigger, sets the calendar beside it to it, and closes the popup. A date is `today`, a count of days from today (`-1`, `+7`), an ISO date, or a range `start..end`
// of those. Element-like objects only; nothing here names a template.
import { closeField, composeField } from './date-field.js';
import { setCalendarValue } from './calendar-play.js';
import { datePresetRuntime } from '../behavior-engine/date-preset-data.js';

const { presetDates, presetText } = datePresetRuntime();

/**
 * A click in Play: on a preset of a picker, the picker takes its date and closes.
 * @param {any} target the clicked element
 * @param {Date} [today]
 * @returns {boolean} whether the click was on a preset
 */
export function applyPreset(target, today = new Date()) {
    const preset = target.closest?.('[data-date-preset]');
    const field = preset?.closest('[data-date-field]');
    if (!field || preset.hasAttribute('disabled') || preset.getAttribute('aria-disabled') === 'true') return false;
    const { start, end } = presetDates(preset.getAttribute('data-date-preset'), today);
    field.setAttribute('data-date-part', presetText(preset.getAttribute('data-date-preset'), today));
    composeField(field);
    const calendar = field.querySelector('[data-cal-type]');
    if (calendar) setCalendarValue(calendar, start, end ?? '');
    closeField(field);
    return true;
}
