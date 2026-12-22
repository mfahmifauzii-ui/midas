// Chart data as text (Modula WDS Chart): the series of a chart typed in one prop, and the sample data each type starts with. The text is one series (or point) per line, a line also ending at a
// `|`: `Orders: 12, 19, 8` for a series over the categories, `Active: 52` for a slice, a funnel step or a waterfall step (`End: sum` is a total), `Leads: 1,4; 2,7` for the points of a scatter
// and `Accounts: 1,4,10; 2,7,30` for those of a bubble (x, y, size). A gauge takes one value, `Uptime: 72`. Every parse reads the same text for every type, so the type can change without retyping.

// Everything sits inside one function: the React export embeds its source (codegen.js), which must hold after the studio build minified it.
export function chartDataRuntime() {
    /** The sample data of each type, as the Modula docs show them. */
    const SAMPLE_DATA = {
        line: 'Orders: 12, 19, 8, 24, 16, 21', spline: 'Orders: 12, 19, 8, 24, 16, 21', area: 'Orders: 12, 19, 8, 24, 16, 21', areaspline: 'Orders: 12, 19, 8, 24, 16, 21', column: 'Orders: 12, 19, 8, 24, 16, 21', bar: 'Orders: 12, 19, 8, 24, 16, 21',
        scatter: 'Leads: 1,4; 2,7; 3,5; 4,11; 5,9; 6,14; 7,10', bubble: 'Accounts: 1,4,10; 2,7,30; 3,5,18; 4,11,50; 5,9,24',
        waterfall: 'Start: 100 | Sales: 60 | Refunds: -25 | Costs: -40 | End: sum',
        pie: 'Active: 52 | Pending: 28 | Closed: 20', donut: 'Active: 52 | Pending: 28 | Closed: 20', funnel: 'Visits: 1200 | Sign-ups: 640 | Trials: 310 | Paid: 120',
        radar: 'Team A: 8, 6, 7, 9, 5', gauge: 'Uptime: 72',
    };

    /** The categories the sample data of a type is read against. */
    const SAMPLE_CATEGORIES = { radar: 'Speed, Quality, Cost, Support, Scale' };
    const MONTHS = 'Jan, Feb, Mar, Apr, May, Jun';

    /** The categories of a type: the typed ones, else the sample ones (the months, the radar's axes). */
    function categoriesOf(type, text) {
        const typed = splitList(text);
        if (typed.length) return typed;
        return splitList(SAMPLE_CATEGORIES[type] ?? MONTHS);
    }

    /** The lines of a text: split at line ends and `|`, trimmed, empty ones dropped. */
    const linesOf = text => String(text ?? '').split(/\n|\|/).map(l => l.trim()).filter(Boolean);
    const splitList = text => String(text ?? '').split(',').map(s => s.trim()).filter(Boolean);
    const numbers = list => list.map(Number).filter(Number.isFinite);

    /**
     * The series of a chart type read from its text (the sample text of the type when empty).
     * @param {string} type
     * @param {string} text
     * @returns {{ name: string, data: any[] }[]}
     */
    function parseSeries(type, text) {
        const lines = linesOf(String(text ?? '').trim() ? text : SAMPLE_DATA[type] ?? '');
        const entries = lines.map(line => {
            const at = line.indexOf(':');
            return at < 0 ? { name: line, value: '' } : { name: line.slice(0, at).trim(), value: line.slice(at + 1).trim() };
        });
        if (type === 'pie' || type === 'donut' || type === 'funnel') return [{ name: 'Series', data: entries.map(e => ({ name: e.name, y: Number(e.value) || 0 })) }];
        if (type === 'waterfall') return [{ name: 'Series', data: entries.map(e => (e.value.toLowerCase() === 'sum' ? { name: e.name, isSum: true } : { name: e.name, y: Number(e.value) || 0 })) }];
        if (type === 'gauge') return [{ name: entries[0]?.name ?? 'Value', data: [Number(entries[0]?.value) || 0] }];
        if (type === 'scatter' || type === 'bubble') return entries.map(e => ({ name: e.name, data: e.value.split(';').map(p => numbers(splitList(p))).filter(p => p.length >= 2) }));
        return entries.map(e => ({ name: e.name, data: numbers(splitList(e.value)) }));
    }

    return { SAMPLE_DATA, SAMPLE_CATEGORIES, categoriesOf, parseSeries };
}

export const { SAMPLE_DATA, SAMPLE_CATEGORIES, categoriesOf, parseSeries } = chartDataRuntime();
