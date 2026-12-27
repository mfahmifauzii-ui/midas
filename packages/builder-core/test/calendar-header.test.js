import test from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { yearChoices, monthChoices, inMonth, CALENDAR_MODES } from '../src/behavior-engine/calendar-grid.js';
import { resolveProps } from '../src/behavior-engine/instance-props.js';

test("antd Calendar's header Selects: ten years either side of the shown year, or Min to Max; the months cut at Min and Max in their own years", () => {
    const years = yearChoices(2026);
    assert.equal(years.values.length, 20);
    assert.deepEqual([years.values[0], years.values.at(-1), years.chosen], [2016, 2035, 10]);
    assert.deepEqual(yearChoices(2024, '2022-03-01', '2025-08-31').values, [2022, 2023, 2024, 2025]);
    assert.deepEqual(monthChoices(2026, 12).labels.slice(0, 3), ['Jan', 'Feb', 'Mar']);
    assert.equal(monthChoices(2026, 12).chosen, 11);
    assert.deepEqual(monthChoices(2022, 5, '2022-03-01', '2025-08-31').values, [3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    assert.deepEqual(monthChoices(2025, 5, '2022-03-01', '2025-08-31').values, [1, 2, 3, 4, 5, 6, 7, 8]);
    assert.deepEqual(CALENDAR_MODES.map(m => m.label), ['Month', 'Year']);
    assert.equal(inMonth('2026-01-31', 2026, 2), '2026-02-28');
    assert.equal(inMonth('', 2026, 2), '');
});

test('a Calendar alone has the Select header and no border; in a picker it has the arrows and title', () => {
    const cal = TEMPLATES.get('antd-calendar');
    const shown = (id, props) => { const a = cal.anatomy.find(x => x.id === id); return a.shownWhen === undefined || evalShown(a.shownWhen, resolveProps(cal, props)); };
    const evalShown = (w, v) => w.all ? w.all.every(x => evalShown(x, v)) : w.empty !== undefined ? (v[w.prop] === '' || v[w.prop] == null) === w.empty : v[w.prop] === w.is;
    assert.ok(shown('selectHeader', {}) && !shown('header', {}));
    assert.ok(shown('header', { embedded: true }) && !shown('selectHeader', { embedded: true }));
    assert.ok(!shown('monthBox', { type: 'month' }), 'the month Select shows in the day view only');
    assert.equal(cal.display.root.stroke, undefined);
    assert.deepEqual(cal.persistentStates.alone.tokens, { bodyPadX: 'alonePadX', bodyPadY: 'alonePadY' });
    assert.equal(cal.tokenRoles.yearWidth.md, 'space-80');
    assert.equal(cal.tokenRoles.monthWidth.md, 'space-70');
    for (const id of ['yearSelect', 'monthSelect', 'modeSwitch']) assert.deepEqual(cal.slots.find(s => s.id === id).propagate.size.map.md, 'sm', `${id} is small at md`);
    assert.equal(cal.slots.find(s => s.id === 'modeSwitch').seed[0].props.optionType, 'button');
});
