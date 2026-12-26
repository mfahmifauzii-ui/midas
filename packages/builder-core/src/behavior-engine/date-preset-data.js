// The date a preset of a Date Picker says (antd's presets): `today`, a count of days from today (`-1`, `+7`), an ISO date, or a range `start..end` of those. One factory, so Play
// (prototype/date-preset.js) and the React export (embedded through export-sources.js) read the same rule.

export function datePresetRuntime() {
    const pad = n => String(n).padStart(2, '0');
    const isoOf = date => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
    /** The ISO date one end says, from today. */
    function dayOf(text, today) {
        const t = String(text ?? '').trim();
        if (t === '' || t === 'today') return isoOf(today);
        if (/^[+-]\d+$/.test(t)) return isoOf(new Date(today.getFullYear(), today.getMonth(), today.getDate() + Number(t)));
        return t;
    }
    /**
     * What a preset picks: its start and, for a range, its end.
     * @param {string} text the preset's date
     * @param {Date} today
     * @returns {{ start: string, end: string | null }}
     */
    function presetDates(text, today) {
        const [a, b] = String(text ?? '').split('..');
        return { start: dayOf(a, today), end: b === undefined ? null : dayOf(b, today) };
    }
    /** The text a preset writes into its picker: the date, or `start – end`. */
    function presetText(text, today) {
        const { start, end } = presetDates(text, today);
        return end === null ? start : `${start} – ${end}`;
    }
    return { presetDates, presetText };
}
