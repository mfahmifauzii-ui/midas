// Rate, Slider, Calendar, Time Picker and Date Picker (Modula batch 3, P1): the stars filled by value, the slider's ratio widths, and what each of the others draws and does.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { generateComponent } from '../src/behavior-engine/codegen.js';
import { validateTemplateSchema } from '../src/behavior-engine/validate-schema.js';
import { templateDependencies } from '../src/behavior-engine/design-system.js';
import { filledByValue, halvesByValue, listByIndex, parentsByLevel } from '../src/behavior-engine/box-status.js';
import { shareOf, ratioShare, ratioPx } from '../src/behavior-engine/ratio.js';
import { modelFor, instanceFor } from './helpers/box-template.js';
import { playRootOf } from './helpers/play-root.js';

const get = id => TEMPLATES.get(id);
const layers = (template, props) => instanceFor(modelFor(template), props).slice(1).map(n => n.behavior?.slot ?? n.behavior?.group ?? n.propBind?.slot ?? n.name);
const exportOf = (template, name) => {
    const model = modelFor(template);
    const out = generateComponent(template, model.binding, model.variables, name, model.frame, id => model.created.filter(n => n.parentId === id));
    assert.deepEqual(out.problems, []);
    return { jsx: out.files[`${name}.tsx`] , css: out.files[`${name}.css`] };
};

test('every schema of the batch is valid', () => {
    for (const id of ['antd-rate-star', 'antd-rate', 'antd-slider']) assert.deepEqual(validateTemplateSchema(get(id)), [], id);
});

test('the Rate holds `count` stars, the first `value` filled, and depends on the star', () => {
    const [stars] = get('antd-rate').slots;
    assert.equal(stars.count, 'count');
    assert.deepEqual(stars.fillBy, { value: 'value', prop: 'filled', readOnly: 'disabled', clear: 'allowClear', keyboard: 'keyboard', count: 'count' });
    assert.deepEqual(templateDependencies(get('antd-rate'), [...TEMPLATES.values()]), ['antd-rate-star']);
    assert.deepEqual(filledByValue(3, 5), [true, true, true, false, false]);
    assert.deepEqual(filledByValue(0, 3), [false, false, false]);
    assert.deepEqual(filledByValue(9, 2), [true, true]);
    assert.deepEqual(filledByValue(NaN, 2), [false, false]);
    assert.deepEqual(filledByValue(2.9, 4), [true, true, false, false], 'a part of a star does not fill it');
});

test('a star is the warning colour while filled and the content fill while empty', () => {
    const star = get('antd-rate-star');
    assert.equal(star.tokenRoles.fgFirst, 'fill-secondary');
    assert.equal(star.tokenRoles.fgSecond, 'fill-secondary');
    assert.equal(star.tokenRoles['fg-filled'], 'preset-warning-solid');
    assert.deepEqual(star.persistentStates.filled.tokens, { fgFirst: 'fg-filled', fgSecond: 'fg-filled' });
    assert.deepEqual(star.persistentStates.half.tokens, { fgFirst: 'fg-filled' }, 'a half star fills its first half');
    assert.deepEqual(star.icons.map(d => [d.slot, d.role, d.component, d.tokens.colour]), [['starFirst', 'star', 'icon', 'fgFirst'], ['starSecond', 'star', 'icon', 'fgSecond']]);
});

test('a star is two clipped halves that each hold the whole character: the icon, or a text in a box as wide as the star', () => {
    const star = get('antd-rate-star');
    const anatomy = Object.fromEntries(star.anatomy.map(a => [a.id, a]));
    assert.deepEqual(['firstHalf', 'secondHalf'].map(id => [anatomy[id].parent, anatomy[id].clip, anatomy[id].fill, anatomy[id].primaryAlign]), [['starBox', true, true, 'start'], ['starBox', true, true, 'end']]);
    assert.deepEqual(layers(star, {}).filter(k => /^(star|char)(First|Second)/.test(k)), ['starFirst', 'starSecond'], 'an icon star by default');
    assert.deepEqual(layers(star, { textCharacter: true, character: 'A' }).filter(k => /^(star|char)(First|Second)/.test(k)), ['charFirstBox', 'charFirst', 'charSecondBox', 'charSecond']);
    assert.deepEqual([star.display.charFirstBox.width, star.display.starBox.size], ['iconSize', 'iconSize']);
    assert.ok(!layers(star, {}).includes('tipBox'), 'no tooltip without a text');
    assert.ok(layers(star, { tooltip: 'good' }).includes('tipBox'));
    assert.deepEqual(star.popups, [{ slot: 'tipContent', state: 'tipOpen', openOn: 'hover', placement: 'tooltipPlacement', layer: 'tooltip' }]);
});

test('the Rate half fills the star its value ends in the middle of, passes its character, and gives each star its tooltip', () => {
    const [stars] = get('antd-rate').slots;
    assert.deepEqual(stars.halfBy, { value: 'value', when: 'allowHalf', prop: 'half' });
    assert.deepEqual(stars.listBy, { value: 'tooltips', prop: 'tooltip' });
    assert.deepEqual(stars.propagate, { characterKind: { prop: 'textCharacter', is: 'text' }, character: 'character', characterIcon: 'icon' });
    assert.deepEqual(halvesByValue(2.5, true, 5), [false, false, true, false, false]);
    assert.deepEqual(halvesByValue(2.5, false, 5), [false, false, false, false, false], 'no halves without Allow half');
    assert.deepEqual(halvesByValue(3, true, 5), [false, false, false, false, false]);
    assert.deepEqual(halvesByValue(2.4, true, 3), [false, false, false], 'less than a half fills none');
    assert.deepEqual(filledByValue(2.5, 4), [true, true, false, false]);
    assert.deepEqual(listByIndex('terrible, bad, normal', 5), ['terrible', 'bad', 'normal', '', '']);
    assert.deepEqual(listByIndex('', 2), ['', '']);
    const play = JSON.stringify(playRootOf(get('antd-rate'), { allowHalf: true }).root);
    assert.ok(play.includes('"data-fill-half":"data-half"'));
    assert.ok(!JSON.stringify(playRootOf(get('antd-rate'), {}).root).includes('data-fill-half'));
});

test('the share a layer covers is its stretch of the scale, clamped, and the width is that share of the rail less the thumbs', () => {
    assert.equal(shareOf(40, 0, 100), 0.4);
    assert.equal(shareOf(150, 0, 100), 1);
    assert.equal(shareOf(-5, 0, 100), 0);
    assert.equal(shareOf(5, 10, 10), 0, 'an empty span covers nothing');
    assert.equal(shareOf('x', 0, 100), 0);
    assert.equal(ratioShare({ from: 20, to: 60, min: 0, max: 100 }), 0.4);
    assert.equal(ratioShare({ from: 60, to: 20, min: 0, max: 100 }), 0, 'a backwards stretch is nothing');
    assert.equal(ratioPx({ from: 0, to: 50, min: 0, max: 100, total: 240, reserve: 20 }), 110);
    assert.equal(ratioPx({ from: 20, to: 60, min: 0, max: 100, total: 240, reserve: 40 }), 80);
});

test('the Slider has the lead and the first thumb only in range, and writes its widths from the value', () => {
    const slider = get('antd-slider');
    const single = layers(slider, { range: false });
    assert.ok(single.includes('fill') && single.includes('thumb') && !single.includes('lead') && !single.includes('thumbStart'));
    const range = layers(slider, { range: true });
    assert.ok(range.includes('lead') && range.includes('thumbStart'));
    assert.deepEqual(slider.ratio.layers, [{ layer: 'lead', to: 'start' }, { layer: 'fill', to: 'value', from: 'start', fromIf: 'range' }]);
    assert.equal(slider.rootWidth, 240);
});

test('the Slider export takes the share of the rail less one thumb, or two in range, and writes the share from the props', () => {
    const { jsx, css } = exportOf(get('antd-slider'), 'Slider');
    assert.match(jsx, /'--antd-slider-ratio-fill': String\(ratioShare\(range \? start : min, value, min, max\)\)/);
    assert.match(jsx, /data-range=\{range \|\| undefined\}/);
    assert.match(jsx, /function ratioShare\(from: number, to: number, min: number, max: number\)/);
    assert.match(css, /\.antd-slider \.antd-slider-fill \{ width: calc\(\(100% - var\(--antd-slider-thumb-size\)\) \* var\(--antd-slider-ratio-fill\)\); \}/);
    assert.match(css, /\.antd-slider\[data-range\] \.antd-slider-fill \{ width: calc\(\(100% - var\(--antd-slider-thumb-size\) \* 2\) \* var\(--antd-slider-ratio-fill\)\); \}/);
});

// ---- Calendar ----

import { dayCells, monthCells, yearCells, calendarCells, calendarTitle, calendarStep, calendarSuperStep, isIsoDate, isoOf, decadeOf, VIEW_SHAPE } from '../src/behavior-engine/calendar-grid.js';
import { resolveProps } from '../src/behavior-engine/instance-props.js';

test('the day view is six Monday-first weeks: the days of the neighbouring months are outside, and the chosen day, today and the limits are flagged', () => {
    const cells = dayCells({ year: 2026, month: 12, value: '2026-12-13', today: '2026-12-14', min: '2026-12-05', max: '2026-12-20' });
    assert.equal(cells.length, 42);
    assert.deepEqual(cells.slice(0, 3).map(c => [c.label, c.value, c.outside]), [['30', '2026-11-30', true], ['1', '2026-12-01', false], ['2', '2026-12-02', false]]);
    assert.equal(cells[41].value, '2027-01-10');
    assert.deepEqual(cells.filter(c => c.selected).map(c => c.value), ['2026-12-13']);
    assert.deepEqual(cells.filter(c => c.today).map(c => c.value), ['2026-12-14']);
    assert.equal(cells.find(c => c.value === '2026-12-04').disabled, true, 'before the minimum');
    assert.equal(cells.find(c => c.value === '2026-12-05').disabled, false);
    assert.equal(cells.find(c => c.value === '2026-12-21').disabled, true, 'after the maximum');
});

test('a month that starts on Monday has no days of the month before, and leap days are real', () => {
    assert.equal(dayCells({ year: 2025, month: 12 })[0].value, '2025-12-01');
    assert.ok(dayCells({ year: 2028, month: 2 }).some(c => c.value === '2028-02-29' && !c.outside));
    assert.ok(!dayCells({ year: 2026, month: 2 }).some(c => c.value === '2026-02-29'));
});

test('the month and year views hold twelve cells: a month is chosen while the value is in it, and the year view is the rc-picker decade with a year out of view at each end', () => {
    const months = monthCells({ year: 2026, value: '2026-12-13', min: '2026-03-10', max: '2026-11-20' });
    assert.deepEqual(months.map(c => c.label).slice(0, 3), ['Jan', 'Feb', 'Mar']);
    assert.deepEqual(months.filter(c => c.selected).map(c => c.value), ['2026-12']);
    assert.deepEqual(months.filter(c => c.disabled).map(c => c.label), ['Jan', 'Feb', 'Dec']);
    assert.equal(decadeOf(2026), 2020);
    const years = yearCells({ year: 2026, value: '2026-12-13' });
    assert.deepEqual([years[0].label, years[11].label], ['2019', '2030']);
    assert.deepEqual(years.filter(c => c.outside).map(c => c.label), ['2019', '2030']);
    assert.deepEqual(years.filter(c => c.selected).map(c => c.label), ['2026']);
    assert.equal(calendarCells('month', { year: 2026 }).length, 12);
    assert.equal(calendarCells('year', { year: 2026 }).length, 12);
    assert.equal(calendarCells('date', { year: 2026, month: 1 }).length, 42);
    assert.deepEqual(VIEW_SHAPE, { date: { columns: 7, rows: 6 }, month: { columns: 3, rows: 4 }, year: { columns: 3, rows: 4 } });
});

test('the title and the arrows follow the view', () => {
    assert.equal(calendarTitle('date', 2026, 12), 'Dec 2026');
    assert.equal(calendarTitle('month', 2026, 12), '2026');
    assert.equal(calendarTitle('year', 2026, 12), '2020-2029');
    assert.deepEqual(calendarStep('date', 2026, 12, 1), { year: 2027, month: 1 });
    assert.deepEqual(calendarStep('date', 2026, 1, -1), { year: 2025, month: 12 });
    assert.deepEqual(calendarStep('month', 2026, 6, 1), { year: 2027, month: 6 });
    assert.deepEqual(calendarStep('year', 2026, 6, -1), { year: 2016, month: 6 });
});

test('ISO dates are checked as real days', () => {
    assert.ok(isIsoDate('2026-12-13') && isIsoDate('2028-02-29'));
    assert.ok(!isIsoDate('2026-02-29') && !isIsoDate('2026-13-01') && !isIsoDate('26-1-1') && !isIsoDate(''));
    assert.equal(isoOf(2026, 12, 32), '2027-01-01');
});

test('the Calendar reads its rows and columns from the view: six rows of seven, or four of three, and passes the columns to its rows', () => {
    const cal = get('antd-calendar');
    for (const id of ['antd-day-cell', 'antd-calendar-row', 'antd-calendar']) assert.deepEqual(validateTemplateSchema(get(id)), [], id);
    const read = type => { const v = resolveProps(cal, { type }); return [v.weeks, v.columns]; };
    assert.deepEqual(read('date'), [6, 7]);
    assert.deepEqual(read('month'), [4, 3]);
    assert.deepEqual(read('year'), [4, 3]);
    const rows = cal.slots.find(s => s.id === 'rows');
    assert.deepEqual(rows.propagate, { columns: 'columns', wideView: 'wide', fullView: 'full' });
    assert.equal(rows.count, 'weeks');
    assert.equal(get('antd-calendar-row').slots[0].count, 'columns');
    assert.deepEqual(templateDependencies(cal, [...TEMPLATES.values()]).sort(), ['antd-calendar-row', 'antd-radio-group', 'antd-select']);
    assert.deepEqual(templateDependencies(get('antd-calendar-row'), [...TEMPLATES.values()]), ['antd-day-cell']);
});

test('the weekday labels are there in the day view only', () => {
    const cal = get('antd-calendar');
    assert.ok(layers(cal, { type: 'date' }).includes('weekdays'));
    assert.ok(!layers(cal, { type: 'month' }).includes('weekdays'));
});

test('a Day Cell is exclusive in its grid, and its states mute, ring or fill it', () => {
    const cell = get('antd-day-cell');
    assert.deepEqual(cell.toggle, { prop: 'selected', once: true, exclusive: true });
    assert.deepEqual(Object.keys(cell.persistentStates), ['wide', 'full', 'today', 'focused', 'inRange', 'rangeStart', 'rangeEnd', 'selected', 'fullToday', 'fullSelected', 'outside', 'disabled']);
    assert.equal(cell.persistentStates.today.tokens.border, 'border-today');
    assert.equal(cell.persistentStates.selected.tokens.bg, 'bg-selected');
});

// ---- Calendar in Play ----

import { applyCalendar } from '../src/prototype/calendar-play.js';

/** A small element tree with the selectors calendar-play.js uses: `.class`, `[attr]`, `[attr="value"]` and `a,b` (a tag list). */
function fakeEl(tag, attrs = {}, parent = null, cls = '') {
    const el = {
        tag, cls, a: { ...attrs }, parentElement: parent, kids: [], style: {}, textContent: '',
        hasAttribute: n => n in el.a, getAttribute: n => (n in el.a ? el.a[n] : null), setAttribute: (n, v) => { el.a[n] = v; }, removeAttribute: n => { delete el.a[n]; },
        matches(sel) {
            if (sel.includes(',')) return sel.split(',').some(s => el.matches(s.trim()));
            if (sel.startsWith('.')) return el.cls === sel.slice(1);
            const m = /^\[([^=\]]+)(?:="([^"]*)")?\]$/.exec(sel);
            return m ? (m[2] === undefined ? m[1] in el.a : el.a[m[1]] === m[2]) : el.tag === sel;
        },
        closest(sel) { for (let c = el; c; c = c.parentElement) if (c.matches(sel)) return c; return null; },
        contains(t) { for (let c = t; c; c = c.parentElement) if (c === el) return true; return false; },
        querySelectorAll(sel) { const out = []; const walk = n => n.kids.forEach(k => { if (k.matches(sel)) out.push(k); walk(k); }); walk(el); return out; },
        querySelector(sel) { return el.querySelectorAll(sel)[0] ?? null; },
    };
    Object.defineProperty(el, 'children', { get: () => el.kids });
    parent?.kids.push(el);
    return el;
}

/** A Calendar as Play draws it: the root, a header (title, two arrows), the weekday row and six rows of seven cells. */
function playCalendar(extra = {}) {
    const root = fakeEl('div', { 'data-cal-type': 'date', 'data-cal-year': '2026', 'data-cal-month': '12', 'data-cal-value': '2026-12-13', 'data-cal-today': '', 'data-cal-min': '', 'data-cal-max': '', 'data-cal-title': 'cal-title', 'data-cal-weekdays': 'cal-weekdays', ...extra });
    const prev = fakeEl('div', { 'data-press': 'calendar', 'data-press-calendar': 'prev' }, root);
    const view = fakeEl('div', { 'data-press': 'calendar', 'data-press-calendar': 'view' }, root);
    const title = fakeEl('span', {}, view, 'cal-title');
    const next = fakeEl('div', { 'data-press': 'calendar', 'data-press-calendar': 'next' }, root);
    const weekdays = fakeEl('div', {}, root, 'cal-weekdays');
    const rows = Array.from({ length: 6 }, () => { const row = fakeEl('div', { 'data-cal-row': '' }, root); return { row, cells: Array.from({ length: 7 }, () => { const cell = fakeEl('div', { 'data-cal-cell': '', class: 'antd-day-cell' }, row); fakeEl('div', {}, cell, 'antd-day-cell-bandStart'); fakeEl('span', {}, fakeEl('div', {}, cell, 'antd-day-cell-dayInner'), 'antd-day-cell-label'); fakeEl('div', {}, cell, 'antd-day-cell-bandEnd'); return cell; }) }; });
    return { root, prev, next, view, title, weekdays, rows };
}

test('the arrows move the month and re-label the grid; the title switches the view and hides the weekdays and the spare rows and columns', () => {
    const c = playCalendar();
    assert.equal(applyCalendar(c.next), true);
    assert.equal(c.root.getAttribute('data-cal-year'), '2027');
    assert.equal(c.root.getAttribute('data-cal-month'), '1');
    assert.equal(c.title.textContent, 'Jan 2027');
    assert.equal(c.rows[0].cells[0].getAttribute('data-value'), '2026-12-28');
    assert.equal(c.rows[0].cells[0].querySelector('.antd-day-cell-label').textContent, '28', 'the label, not the band before it');
    assert.ok(c.rows[0].cells[0].hasAttribute('data-outside'));
    applyCalendar(c.prev);
    assert.equal(c.title.textContent, 'Dec 2026');
    applyCalendar(c.view);
    assert.equal(c.root.getAttribute('data-cal-type'), 'month');
    assert.equal(c.title.textContent, '2026');
    assert.equal(c.weekdays.style.display, 'none');
    // antd's month view has the super arrows only, and wide cells under a narrower body padding.
    assert.equal(c.prev.style.display, 'none');
    assert.equal(c.next.style.display, 'none');
    assert.ok(c.root.hasAttribute('data-wide-view'));
    assert.ok(c.rows[0].cells[0].hasAttribute('data-wide'));
    assert.equal(c.rows[3].row.style.display, '');
    assert.equal(c.rows[4].row.style.display, 'none');
    assert.equal(c.rows[0].cells[2].style.display, '');
    assert.equal(c.rows[0].cells[3].style.display, 'none');
    assert.equal(c.rows[0].cells[0].querySelector('.antd-day-cell-label').textContent, 'Jan');
    assert.ok(c.rows[3].cells[2].hasAttribute('data-selected'), 'December holds the chosen day');
});

test('a month picked in the month view goes back to its days, a year picked in the year view to its months', () => {
    const c = playCalendar();
    applyCalendar(c.view);
    applyCalendar(c.view);
    assert.equal(c.root.getAttribute('data-cal-type'), 'year');
    assert.equal(c.title.textContent, '2020-2029');
    const march = c.rows[0].cells[2];
    assert.equal(march.getAttribute('data-value'), '2021');
    assert.equal(applyCalendar(march.kids[0]), true);
    assert.equal(c.root.getAttribute('data-cal-type'), 'month');
    assert.equal(c.root.getAttribute('data-cal-year'), '2021');
    const mar = c.rows[0].cells[2];
    assert.equal(mar.getAttribute('data-value'), '2021-03');
    applyCalendar(mar.kids[0]);
    assert.equal(c.root.getAttribute('data-cal-type'), 'date');
    assert.equal(c.root.getAttribute('data-cal-month'), '3');
    assert.equal(c.title.textContent, 'Mar 2021');
});

test('a day chosen becomes the calendar value, and a disabled cell or a click outside a calendar does nothing', () => {
    const c = playCalendar();
    const cell = c.rows[2].cells[3];
    cell.setAttribute('data-value', '2026-12-17');
    cell.setAttribute('data-selected', '');
    assert.equal(applyCalendar(cell.kids[0]), false);
    assert.equal(c.root.getAttribute('data-cal-value'), '2026-12-17');
    applyCalendar(c.view);
    cell.setAttribute('aria-disabled', 'true');
    assert.equal(applyCalendar(cell), false);
    assert.equal(applyCalendar(fakeEl('div')), false);
});

test('the super arrows move a year in the day and month views and a block of years in the year view (antd)', () => {
    const c = playCalendar();
    const superNext = fakeEl('div', { 'data-press': 'calendar', 'data-press-calendar': 'superNext' }, c.root);
    const superPrev = fakeEl('div', { 'data-press': 'calendar', 'data-press-calendar': 'superPrev' }, c.root);
    applyCalendar(superNext);
    assert.equal(c.root.getAttribute('data-cal-year'), '2027');
    assert.equal(c.root.getAttribute('data-cal-month'), '12');
    assert.equal(c.title.textContent, 'Dec 2027');
    applyCalendar(superPrev);
    applyCalendar(superPrev);
    assert.equal(c.title.textContent, 'Dec 2025');
    assert.deepEqual(calendarSuperStep('year', 2026, 12, 1), { year: 2036, month: 12 });
});

test("antd's Today (a Date Picker's footer, v6 useShowNow): on for a single date picker, off for a range or a month picker; in Play it picks today and closes the field", () => {
    const dp = get('antd-date-picker'), cal = get('antd-calendar');
    const shown = props => resolveProps(dp, props).todayShown;
    assert.equal(shown({}), true);
    assert.equal(shown({ range: true }), false);
    assert.equal(shown({ picker: 'month' }), false);
    assert.equal(shown({ showNow: false }), false);
    assert.equal(dp.slots.find(s => s.id === 'popupContent').propagate.todayShown, 'showToday');
    assert.equal(cal.anatomy.find(a => a.id === 'footer').shownWhen.prop, 'showToday');
    const c = playCalendar();
    const field = fakeEl('div', { 'data-date-field': '' });
    c.root.parentElement = field; field.kids.push(c.root);
    const today = fakeEl('div', { 'data-press': 'calendar', 'data-press-calendar': 'today' }, c.root);
    assert.equal(applyCalendar(today), true);
    const now = new Date(), iso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    assert.equal(c.root.getAttribute('data-cal-value'), iso);
    assert.equal(field.getAttribute('data-date-part'), iso);
});

test('a Cascader marks the options that have children (parentBy), and the export gives them the arrow', () => {
    assert.deepEqual(parentsByLevel([1, 2, 3, 2, 1, 1, 2]), [true, true, false, false, false, true, false]);
    const opts = get('antd-cascader').slots.find(s => s.cascade);
    assert.deepEqual(opts.parentBy, { prop: 'expandable', level: 'level' });
    assert.equal(get('antd-cascader-option').anatomy.find(a => a.id === 'expandIcon').shownWhen.prop, 'expandable');
});

test('the Calendar press says its arrows and its title, and the export reports them to the host', () => {
    const cal = get('antd-calendar');
    assert.deepEqual(cal.press, [{ slot: 'superPrevBox', calendar: 'superPrev' }, { slot: 'prevBox', calendar: 'prev' }, { slot: 'nextBox', calendar: 'next' }, { slot: 'superNextBox', calendar: 'superNext' }, { slot: 'titleBox', calendar: 'view' }, { slot: 'todayBox', calendar: 'today', glyph: 'todayText', hoverFill: 'link-hover' }]);
    const { jsx } = exportOf(cal, 'Calendar');
    assert.doesNotMatch(jsx, /onStep|data-press/);
    assert.match(jsx, /onCalendar\?: \(action: 'prev' \| 'next' \| 'superPrev' \| 'superNext' \| 'view' \| 'today'\) => void;/);
    for (const action of ['prev', 'next', 'superPrev', 'superNext', 'view', 'today']) assert.match(jsx, new RegExp(`onClick=\\{\\(\\) => \\{ onCalendar\\?\\.\\("${action}"\\); \\}\\}`));
});

// ---- ranges, and a calendar in a Date Picker ----

test('a range marks both ends and the days between, and a start alone limits the days that can end it', () => {
    const cells = dayCells({ year: 2026, month: 12, value: '2026-12-10', end: '2026-12-14' });
    assert.deepEqual(cells.filter(c => c.selected).map(c => c.value), ['2026-12-10', '2026-12-14']);
    assert.deepEqual(cells.filter(c => c.inRange).map(c => c.value), ['2026-12-11', '2026-12-12', '2026-12-13']);
    // antd's band runs from the middle of each end: the start and the end are marked.
    assert.deepEqual(cells.filter(c => c.rangeStart).map(c => c.value), ['2026-12-10']);
    assert.deepEqual(cells.filter(c => c.rangeEnd).map(c => c.value), ['2026-12-14']);
    const open = dayCells({ year: 2026, month: 12, value: '2026-12-10', maxDays: 3 });
    assert.deepEqual(open.filter(c => c.selected).map(c => c.value), ['2026-12-10']);
    assert.equal(open.find(c => c.value === '2026-12-13').disabled, false);
    assert.equal(open.find(c => c.value === '2026-12-14').disabled, true);
    assert.equal(open.find(c => c.value === '2026-12-06').disabled, true, 'a day before the start counts as far');
    assert.ok(open.every(c => !c.inRange));
});

test('in Play a range takes its start, then its end, and a third click starts again; its days between are in range, and the max days limit the end', () => {
    const c = playCalendar({ 'data-cal-range': '', 'data-cal-value': '', 'data-cal-max-days': '5' });
    applyCalendar(c.next);
    applyCalendar(c.prev);
    const cell = iso => c.rows.flatMap(r => r.cells).find(x => x.getAttribute('data-value') === iso);
    assert.equal(applyCalendar(cell('2026-12-10')), true);
    assert.equal(c.root.getAttribute('data-cal-value'), '2026-12-10');
    assert.ok(cell('2026-12-17').hasAttribute('aria-disabled'), 'more than five days from the start');
    assert.ok(!cell('2026-12-14').hasAttribute('aria-disabled'));
    applyCalendar(cell('2026-12-13'));
    assert.equal(c.root.getAttribute('data-cal-end'), '2026-12-13');
    assert.ok(cell('2026-12-11').hasAttribute('data-in-range') && cell('2026-12-12').hasAttribute('data-in-range'));
    assert.ok(cell('2026-12-10').hasAttribute('data-selected') && cell('2026-12-13').hasAttribute('data-selected'));
    applyCalendar(cell('2026-12-02'));
    assert.deepEqual([c.root.getAttribute('data-cal-value'), c.root.getAttribute('data-cal-end')], ['2026-12-02', ''], 'a third click starts again');
    assert.ok(!cell('2026-12-11').hasAttribute('data-in-range'));
});

test('a calendar in a Date Picker writes its date into the picker\'s text and closes the popup', () => {
    const field = fakeEl('div', { 'data-date-field': '', 'data-press-root': '', 'data-open': '', 'data-date-text': 'field-text' });
    const text = fakeEl('span', {}, field, 'field-text');
    fakeEl('div', { 'data-popup': 'data-open' }, field);
    const c = playCalendar();
    c.root.parentElement = field;
    field.kids.push(c.root);
    const cell = c.rows[2].cells[3];
    cell.setAttribute('data-value', '2026-12-17');
    cell.setAttribute('data-selected', '');
    applyCalendar(cell.kids[0]);
    assert.equal(text.textContent, '2026-12-17');
    assert.ok(!field.hasAttribute('data-open'), 'the popup is closed');
    const range = playCalendar({ 'data-cal-range': '', 'data-cal-value': '2026-12-10' });
    range.root.parentElement = field;
    field.kids.push(range.root);
    field.setAttribute('data-open', '');
    const end = range.rows[1].cells[0];
    end.setAttribute('data-value', '2026-12-13');
    applyCalendar(end.kids[0]);
    assert.equal(text.textContent, '2026-12-10 – 2026-12-13');
    assert.ok(!field.hasAttribute('data-open'));
});

// ---- Time Panel and the pickers ----

import { applyTime } from '../src/prototype/time-play.js';
import { numberedLabel } from '../src/behavior-engine/box-count.js';

/** A time panel in a picker, as Play draws it: three columns of options 00..n and an actions box holding Now and OK. */
function playTime() {
    const field = fakeEl('div', { 'data-date-field': '', 'data-open': '', 'data-date-text': 'field-text' });
    const text = fakeEl('span', {}, field, 'field-text');
    fakeEl('div', { 'data-popup': 'data-open' }, field);
    const panel = fakeEl('div', { 'data-time-panel': '', 'data-time-cols': 'h,m,s', 'data-time-actions': 'acts' }, field);
    const cols = [['h', 24], ['m', 60], ['s', 60]].map(([cls, n]) => { const col = fakeEl('div', {}, panel, cls); const opts = Array.from({ length: n }, (_, i) => fakeEl('div', { 'data-time-option': '', 'data-value': numberedLabel(i) }, col)); return { col, opts }; });
    const acts = fakeEl('div', {}, panel, 'acts');
    const now = fakeEl('div', {}, acts), ok = fakeEl('div', {}, acts);
    return { field, text, panel, cols, now, ok };
}
const pick = (t, c, i) => { t.cols[c].opts.forEach(o => o.removeAttribute('data-selected')); t.cols[c].opts[i].setAttribute('data-selected', ''); applyTime(t.cols[c].opts[i]); };

test('numbered boxes label their items by place with a zero pad', () => {
    assert.equal(numberedLabel(0), '00');
    assert.equal(numberedLabel(7), '07');
    assert.equal(numberedLabel(59), '59');
    assert.equal(numberedLabel(7, 3), '007');
    // A step (antd's minuteStep 15) numbers every step-th: 00, 15, 30, 45.
    assert.deepEqual([0, 1, 2, 3].map(i => numberedLabel(i, 2, 15)), ['00', '15', '30', '45']);
});

test('a time picked in the three columns is written as HH:mm:ss once every column has one, and OK closes the popup', () => {
    const t = playTime();
    pick(t, 0, 9);
    assert.equal(t.text.textContent, '', 'a column still has none');
    pick(t, 1, 5);
    pick(t, 2, 30);
    assert.equal(t.text.textContent, '09:05:30');
    assert.ok(t.field.hasAttribute('data-open'));
    assert.equal(applyTime(t.ok), true);
    assert.ok(!t.field.hasAttribute('data-open'));
    assert.equal(applyTime(fakeEl('div')), false);
});

test('Now picks the current time in every column and writes it, and a date and a time are joined in the field', () => {
    const t = playTime();
    applyTime(t.now);
    const selected = t.cols.map(c => c.opts.findIndex(o => o.hasAttribute('data-selected')));
    assert.ok(selected.every(i => i >= 0), 'one option selected in each column');
    assert.equal(t.text.textContent, selected.map(i => numberedLabel(i)).join(':'));
    assert.ok(t.field.hasAttribute('data-open'), 'Now leaves the popup open');
    t.field.setAttribute('data-date-part', '2026-12-17');
    pick(t, 0, 1);
    assert.equal(t.text.textContent, `2026-12-17 ${numberedLabel(1)}:${numberedLabel(selected[1])}:${numberedLabel(selected[2])}`);
});

test('the pickers are a trigger and a popup of a calendar and a time panel, and the time panel numbers its three columns', () => {
    const date = get('antd-date-picker'), time = get('antd-time-picker'), panel = get('antd-time-panel');
    for (const id of ['antd-time-option', 'antd-time-panel', 'antd-date-picker', 'antd-time-picker']) assert.deepEqual(validateTemplateSchema(get(id)), [], id);
    assert.deepEqual(date.press, [{ slot: 'trigger', toggleState: 'open' }, { slot: 'clearBox', clear: true }]);
    assert.deepEqual(date.popups, [{ slot: 'popupContent', state: 'open', gap: 'popupGap', ownWidth: true, controlled: true }]);
    assert.deepEqual(date.slots[0].accepts, ['antd-picker-presets', 'antd-calendar', 'antd-time-panel']);
    assert.deepEqual(time.slots[0].accepts, ['antd-time-panel']);
    assert.equal(date.icons[0].role, 'calendar');
    assert.equal(time.icons[0].role, 'clock');
    assert.deepEqual(panel.slots.slice(0, 3).map(x => [x.count, x.numbered.pad, x.numbered.step]), [['hourCount', 2, 'hourStep'], ['minuteCount', 2, 'minuteStep'], ['secondCount', 2, 'secondStep']]);
    assert.deepEqual([panel.props.hours.default, panel.props.minutes.default, panel.props.seconds.default], [24, 60, 60]);
    assert.deepEqual(templateDependencies(date, [...TEMPLATES.values()]).sort(), ['antd-calendar', 'antd-picker-presets', 'antd-time-panel']);
    assert.deepEqual(templateDependencies(panel, [...TEMPLATES.values()]).sort(), ['antd-link', 'antd-time-option', 'button']);
    assert.equal(panel.anatomy.find(x => x.id === 'hoursBox').clip, true);
});

test('a Date Picker draws its trigger text and the popup for the Play marks', () => {
    const root = playRootOf(get('antd-date-picker'), {}).root.attrs;
    assert.equal(root['data-date-text'], 'antd-date-picker-triggerText');
    const panel = playRootOf(get('antd-time-panel'), {}).root.attrs;
    assert.equal(panel['data-time-cols'], 'antd-time-panel-hoursBox,antd-time-panel-minutesBox,antd-time-panel-secondsBox');
    assert.equal(panel['data-time-actions'], 'antd-time-panel-actionsBox');
    const cell = playRootOf(get('antd-day-cell'), { value: '2026-12-17' }).root.attrs;
    assert.equal(cell['data-value'], '2026-12-17');
});

// ---- the parts that were open: rate clicks, slider drag and keys ----

import { applyFill, fillKey } from '../src/prototype/fill-play.js';
import { sliderSnap, sliderValueAt, startSliderDrag, sliderKey } from '../src/prototype/slider-play.js';

test('a click on a star fills the stars up to it, and with Allow clear a click on the last filled star clears them', () => {
    const box = fakeEl('div', { 'data-fill-by': 'data-filled', 'data-fill-clear': '' });
    const stars = Array.from({ length: 5 }, (_, i) => fakeEl('span', i < 3 ? { 'data-filled': '' } : {}, box));
    const filled = () => stars.map(s => (s.hasAttribute('data-filled') ? 'F' : 'e')).join('');
    assert.equal(applyFill(stars[4]), true);
    assert.equal(filled(), 'FFFFF');
    applyFill(stars[1]);
    assert.equal(filled(), 'FFeee');
    applyFill(stars[1]);
    assert.equal(filled(), 'eeeee', 'the last filled star clears');
    assert.equal(applyFill(fakeEl('div')), false);
    const kept = fakeEl('div', { 'data-fill-by': 'data-filled' });
    const two = Array.from({ length: 3 }, (_, i) => fakeEl('span', i < 2 ? { 'data-filled': '' } : {}, kept));
    applyFill(two[1]);
    assert.deepEqual(two.map(x => x.hasAttribute('data-filled')), [true, true, false], 'without Allow clear the value stays');
});

test('a disabled Rate takes no click: the stars carry no fill attribute then; Allow clear says so on the box', () => {
    const on = playRootOf(get('antd-rate'), {}).root;
    const box = n => (n.children ?? []).find(c => c.attrs?.['data-fill-by'] !== undefined || (c.children ?? []).some(x => x.attrs?.['data-fill-by'] !== undefined));
    const has = tree => JSON.stringify(tree).includes('data-fill-by');
    assert.ok(has(on), 'a rate takes a click');
    assert.ok(JSON.stringify(on).includes('data-fill-clear'), 'Allow clear is on by default');
    assert.ok(!JSON.stringify(playRootOf(get('antd-rate'), { allowClear: false }).root).includes('data-fill-clear'));
    assert.ok(!has(playRootOf(get('antd-rate'), { disabled: true }).root), 'a disabled rate does not');
    assert.ok(box);
});

test('a slider value snaps to whole steps from the minimum, stays on the scale, and a drag reads the pointer along the room the thumbs leave', () => {
    const scale = { min: 0, max: 100, step: 5 };
    assert.equal(sliderSnap(0.42, scale), 40);
    assert.equal(sliderSnap(0.43, scale), 45);
    assert.equal(sliderSnap(2, scale), 100);
    assert.equal(sliderSnap(-1, scale), 0);
    assert.equal(sliderSnap(0.5, { min: 10, max: 20, step: 4 }), 14, 'steps count from the minimum');
    assert.equal(sliderSnap(1, { min: 10, max: 19, step: 4 }), 18, 'the last whole step when the step does not divide the span');
    // A 240 wide rail with a 20 thumb: the room is 220 and the first centre is 10 in.
    assert.equal(sliderValueAt({ x: 10, left: 0, width: 240, thumb: 20, range: false, second: false, min: 0, max: 100, step: 1 }), 0);
    assert.equal(sliderValueAt({ x: 120, left: 0, width: 240, thumb: 20, range: false, second: false, min: 0, max: 100, step: 1 }), 50);
    assert.equal(sliderValueAt({ x: 230, left: 0, width: 240, thumb: 20, range: false, second: false, min: 0, max: 100, step: 1 }), 100);
    assert.equal(sliderValueAt({ x: 30, left: 0, width: 240, thumb: 20, range: true, second: true, min: 0, max: 100, step: 1 }), 0, 'the second thumb of a range starts a thumb further');
});

/** A slider as Play draws it: the root with its attributes and four layers, measured by the rects given. */
function playSlider(attrs = {}) {
    const root = fakeEl('div', { 'data-slider': '', 'data-slider-min': '0', 'data-slider-max': '100', 'data-slider-step': '1', 'data-slider-value': '40', 'data-slider-start': '20', 'data-slider-parts': 'lead,first,fill,thumb', ...attrs });
    root.getBoundingClientRect = () => ({ left: 0, width: 240 });
    const mk = cls => { const el = fakeEl('div', {}, root, cls); el.getBoundingClientRect = () => ({ left: 0, width: 20 }); return el; };
    return { root, lead: mk('lead'), first: mk('first'), fill: mk('fill'), thumb: mk('thumb') };
}

test('a drag on a slider sets the value and the fill width, and a disabled slider does not drag', () => {
    const s = playSlider();
    const drag = startSliderDrag(s.thumb, 120);
    assert.equal(s.root.getAttribute('data-slider-value'), '50');
    assert.equal(s.fill.style.width, '110px');
    drag.move(230);
    assert.equal(s.root.getAttribute('data-slider-value'), '100');
    assert.equal(s.fill.style.width, '220px');
    assert.equal(s.root.getAttribute('aria-valuenow'), '100');
    assert.equal(startSliderDrag(playSlider({ 'aria-disabled': 'true' }).thumb, 100), null);
    assert.equal(startSliderDrag(fakeEl('div'), 100), null);
});

test('a range drag moves the nearer thumb and never lets the first pass the second', () => {
    const s = playSlider({ 'data-slider-range': '', 'data-slider-start': '20', 'data-slider-value': '60' });
    s.first.getBoundingClientRect = () => ({ left: 40, width: 20 });
    s.thumb.getBoundingClientRect = () => ({ left: 140, width: 20 });
    const drag = startSliderDrag(s.root, 60);
    assert.equal(s.root.getAttribute('data-slider-value'), '60', 'the first thumb is the nearer one');
    assert.notEqual(s.root.getAttribute('data-slider-start'), '20');
    drag.move(230);
    assert.equal(s.root.getAttribute('data-slider-start'), '60', 'the first thumb stops at the second');
});

test('the keys step a slider, and Shift moves the first thumb of a range', () => {
    const s = playSlider({ 'data-slider-step': '5' });
    assert.equal(sliderKey(s.root, 'ArrowRight'), true);
    assert.equal(s.root.getAttribute('data-slider-value'), '45');
    sliderKey(s.root, 'PageUp');
    assert.equal(s.root.getAttribute('data-slider-value'), '95');
    sliderKey(s.root, 'ArrowUp');
    sliderKey(s.root, 'ArrowUp');
    assert.equal(s.root.getAttribute('data-slider-value'), '100');
    sliderKey(s.root, 'Home');
    assert.equal(s.root.getAttribute('data-slider-value'), '0');
    sliderKey(s.root, 'End');
    assert.equal(s.root.getAttribute('data-slider-value'), '100');
    assert.equal(sliderKey(s.root, 'a'), false);
    assert.equal(sliderKey(fakeEl('div'), 'ArrowRight'), false);
    const r = playSlider({ 'data-slider-range': '', 'data-slider-step': '5' });
    sliderKey(r.root, 'ArrowRight', true);
    assert.equal(r.root.getAttribute('data-slider-start'), '25');
    assert.equal(r.root.getAttribute('data-slider-value'), '40');
});

test('the Slider root says its scale to Play, with a step prop, and is focusable', () => {
    const attrs = playRootOf(get('antd-slider'), { step: 5, value: 45 }).root.attrs;
    assert.equal(attrs['data-slider-step'], '5');
    assert.equal(attrs['data-slider-value'], '45');
    assert.equal(attrs['data-slider-parts'], 'antd-slider-lead,antd-slider-thumbStart,antd-slider-fill,antd-slider-thumb');
    assert.equal(attrs.tabindex, '0');
    assert.ok(!('data-slider-range' in attrs));
});

// ---- the calendar keyboard ----

import { shiftFocus } from '../src/behavior-engine/calendar-grid.js';
import { calendarKey } from '../src/prototype/calendar-play.js';

test('the focus moves by a cell, a week or a month in the day view, and by a row or a year in the month and year views', () => {
    assert.equal(shiftFocus('date', '2026-12-13', 'ArrowRight'), '2026-12-14');
    assert.equal(shiftFocus('date', '2026-12-31', 'ArrowRight'), '2027-01-01');
    assert.equal(shiftFocus('date', '2026-12-13', 'ArrowUp'), '2026-12-06');
    assert.equal(shiftFocus('date', '2026-12-13', 'ArrowDown'), '2026-12-20');
    assert.equal(shiftFocus('date', '2026-12-31', 'PageDown'), '2027-01-31');
    assert.equal(shiftFocus('date', '2026-01-31', 'PageDown'), '2026-02-28', 'a day past the end of the month is its last day');
    assert.equal(shiftFocus('date', '2026-12-13', 'Home'), '2026-12-07');
    assert.equal(shiftFocus('date', '2026-12-13', 'End'), '2026-12-13');
    assert.equal(shiftFocus('month', '2026-12', 'ArrowRight'), '2027-01');
    assert.equal(shiftFocus('month', '2026-02', 'ArrowUp'), '2025-11');
    assert.equal(shiftFocus('month', '2026-02', 'PageUp'), '2025-02');
    assert.equal(shiftFocus('month', '2026-05', 'End'), '2026-12');
    assert.equal(shiftFocus('year', '2026', 'ArrowDown'), '2029');
    assert.equal(shiftFocus('year', '2026', 'Home'), '2020');
    assert.equal(shiftFocus('year', '2026', 'End'), '2029');
    assert.equal(shiftFocus('date', '2026-12-13', 'a'), null);
});

test('the keys move the focused cell, carry the view with it, and Enter chooses it', () => {
    const c = playCalendar();
    applyCalendar(c.next);
    applyCalendar(c.prev);
    const cell = iso => c.rows.flatMap(r => r.cells).find(x => x.getAttribute('data-value') === iso);
    assert.equal(calendarKey(c.root, 'ArrowRight'), true);
    assert.equal(c.root.getAttribute('data-cal-focus'), '2026-12-14', 'from the chosen day');
    assert.ok(cell('2026-12-14').hasAttribute('data-focused'));
    calendarKey(c.root, 'ArrowDown');
    assert.ok(cell('2026-12-21').hasAttribute('data-focused') && !cell('2026-12-14').hasAttribute('data-focused'));
    for (let i = 0; i < 11; i++) calendarKey(c.root, 'ArrowRight');
    assert.equal(c.root.getAttribute('data-cal-focus'), '2027-01-01');
    assert.equal(c.root.getAttribute('data-cal-month'), '1', 'the view followed the focus');
    assert.equal(c.title.textContent, 'Jan 2027');
    assert.equal(calendarKey(c.root, 'Enter'), true);
    assert.equal(c.root.getAttribute('data-cal-value'), '2027-01-01');
    assert.ok(cell('2027-01-01').hasAttribute('data-selected'));
    assert.equal(calendarKey(c.root, 'q'), false);
    assert.equal(calendarKey(fakeEl('div'), 'ArrowRight'), false);
});

test('a calendar root can take the keys', () => {
    assert.equal(playRootOf(get('antd-calendar'), {}).root.attrs.tabindex, '0');
});

// ---- scrolling a time column ----

import { scrollTimePanel } from '../src/prototype/time-play.js';

test('a time panel scrolls each column to its choice, and the columns scroll in Play and the export', () => {
    const t = playTime();
    t.cols.forEach(({ col, opts }, i) => {
        col.clientHeight = 200;
        opts.forEach((o, k) => { o.offsetTop = k * 32; o.offsetHeight = 32; });
        opts[[9, 5, 0][i]].setAttribute('data-selected', '');
    });
    scrollTimePanel(t.panel);
    assert.equal(t.cols[0].col.scrollTop, 9 * 32 - 84, 'in the middle of the room');
    assert.equal(t.cols[1].col.scrollTop, 76);
    assert.equal(t.cols[2].col.scrollTop, 0, 'never above the top');
    const { css } = exportOf(get('antd-time-panel'), 'TimePanel');
    assert.match(css, /\.antd-time-panel-hoursBox \{ overflow-y: auto; \}/);
    assert.match(css, /\.antd-time-panel-secondsBox \{ overflow-y: auto; \}/);
});

// ---- the pickers' clear button and underline look ----

import { applyClear } from '../src/prototype/picker-play.js';

test('the clear button empties the date, the time and the calendar choice, and the placeholder shows again', () => {
    const t = playTime();
    t.field.setAttribute('data-date-text', 'field-text');
    t.text.textContent = 'Select date';
    pick(t, 0, 9); pick(t, 1, 5); pick(t, 2, 30);
    assert.equal(t.text.textContent, '09:05:30');
    const cal = playCalendar({ 'data-cal-value': '2026-12-17', 'data-cal-end': '2026-12-20' });
    cal.root.parentElement = t.field;
    t.field.kids.push(cal.root);
    const button = fakeEl('div', { 'data-press': 'clear' }, t.field);
    assert.equal(applyClear(button), true);
    assert.equal(t.text.textContent, 'Select date');
    assert.ok(!t.field.hasAttribute('data-time-part'));
    assert.equal(cal.root.getAttribute('data-cal-value'), '');
    assert.equal(cal.root.getAttribute('data-cal-end'), '');
    assert.ok(t.cols.every(c => c.opts.every(o => !o.hasAttribute('data-selected'))));
});

test('a disabled or read only picker keeps its value, and a click elsewhere clears nothing', () => {
    const t = playTime();
    t.text.textContent = 'Select time';
    pick(t, 0, 1); pick(t, 1, 2); pick(t, 2, 3);
    const button = fakeEl('div', { 'data-press': 'clear' }, t.field);
    t.field.setAttribute('aria-disabled', 'true');
    assert.equal(applyClear(button), false);
    t.field.removeAttribute('aria-disabled');
    t.field.setAttribute('readonly', '');
    assert.equal(applyClear(button), false);
    assert.equal(t.text.textContent, '01:02:03');
    assert.equal(applyClear(fakeEl('div')), false);
});

test('a picker has a clear button while Clearable is on, antd\'s variant (outlined, filled, borderless, underlined), and reports the clear to the host', () => {
    for (const id of ['antd-date-picker', 'antd-time-picker']) {
        const picker = get(id);
        assert.deepEqual(validateTemplateSchema(picker), [], id);
        assert.ok(layers(picker, { clearable: true }).includes('clearBox'));
        assert.ok(!layers(picker, { clearable: false }).includes('clearBox'));
        assert.deepEqual(picker.props.variant.modes, ['outlined', 'filled', 'borderless', 'underlined']);
        assert.deepEqual(picker.tokenRoles.borderLeftWidth, { outlined: 'border-width', filled: 'border-width-none', borderless: 'border-width-none', underlined: 'border-width-none' });
        assert.equal(picker.tokenRoles.borderBottomWidth.underlined, 'border-width', 'the underline keeps its bottom side');
        assert.deepEqual(picker.tokenRoles.radius, { outlined: './radiusSize', filled: './radiusSize', borderless: './radiusSize', underlined: 'radius-none' });
        assert.equal(picker.display.trigger.minHeight, 'height', `${id} is controlHeight high`);
        assert.equal(picker.tokenRoles.bg.filled, 'bg-subtle');
    }
    const { jsx } = exportOf(get('antd-date-picker'), 'DatePicker');
    assert.match(jsx, /onClear\?: \(\) => void;/);
    assert.match(jsx, /onClick=\{\(\) => \{ onClear\?\.\(\); \}\}/);
});

import { previewFill } from '../src/prototype/fill-play.js';

test('the pointer over a star previews the rating up to it, and leaving the box takes the preview away', () => {
    const box = fakeEl('div', { 'data-fill-by': 'data-filled' });
    const stars = Array.from({ length: 4 }, () => fakeEl('span', {}, box));
    previewFill(stars[2], true);
    assert.deepEqual(stars.map(s => s.hasAttribute('data-fill-preview')), [true, true, true, false]);
    previewFill(stars[0], true);
    assert.deepEqual(stars.map(s => s.hasAttribute('data-fill-preview')), [true, false, false, false]);
    previewFill(stars[0], false);
    assert.ok(stars.every(s => !s.hasAttribute('data-fill-preview')));
    previewFill(fakeEl('div'), true);
    assert.deepEqual(get('antd-rate-star').persistentStates.preview.tokens, { fgFirst: 'fg-filled', fgSecond: 'fg-filled' });
});

test('with halves a point on the left of a star gives its half: a click and a preview, and the same value again clears it', () => {
    const box = fakeEl('div', { 'data-fill-by': 'data-filled', 'data-fill-half': 'data-half', 'data-fill-clear': '' });
    const stars = Array.from({ length: 4 }, (_, i) => Object.assign(fakeEl('span', {}, box), { getBoundingClientRect: () => ({ left: i * 20, width: 20 }) }));
    const state = () => stars.map(s => (s.hasAttribute('data-filled') ? 'F' : s.hasAttribute('data-half') ? 'h' : 'e')).join('');
    applyFill(stars[2], 45);
    assert.equal(state(), 'FFhe', '2.5');
    applyFill(stars[2], 55);
    assert.equal(state(), 'FFFe', 'the right half fills it');
    applyFill(stars[2], 55);
    assert.equal(state(), 'eeee', 'the same value again clears');
    applyFill(stars[0], 5);
    assert.equal(state(), 'heee');
    previewFill(stars[1], true, 25);
    assert.deepEqual(stars.map(s => [s.hasAttribute('data-fill-preview'), s.hasAttribute('data-fill-preview-half')]), [[true, false], [false, true], [false, false], [false, false]]);
    previewFill(stars[1], false);
    assert.ok(stars.every(s => !s.hasAttribute('data-fill-preview') && !s.hasAttribute('data-fill-preview-half')));
    const whole = fakeEl('div', { 'data-fill-by': 'data-filled' });
    const two = Array.from({ length: 2 }, () => fakeEl('span', {}, whole));
    applyFill(two[1], 1);
    assert.deepEqual(two.map(s => s.hasAttribute('data-filled')), [true, true], 'without halves a point gives the whole star');
});

test('Date Picker Min and Max pass to the Calendar of its popup', async () => {
    const { TEMPLATES } = await import('../src/behavior-engine/registry.js');
    const { validateTemplateSchema } = await import('../src/behavior-engine/validate-schema.js');
    const picker = TEMPLATES.get('antd-date-picker');
    const p = picker.slots.find(s => s.id === 'popupContent').propagate;
    assert.deepEqual([p.minDate, p.maxDate, p.range], ['minDate', 'maxDate', 'range']);
    assert.equal(picker.props.minDate.default, '');
    assert.equal(TEMPLATES.get('antd-time-picker').props.minDate, undefined);
    assert.deepEqual(validateTemplateSchema(picker, { templateIds: new Set(TEMPLATES.keys()), schemas: TEMPLATES }), []);
});

test('a Rate with Keyboard (antd keyboard) takes the focus and the arrows move its value a star, or a half with halves', () => {
    const rate = get('antd-rate');
    assert.equal(rate.props.keyboard.default, true);
    const play = JSON.stringify(playRootOf(rate, {}).root);
    assert.ok(play.includes('"data-fill-keys":""') && play.includes('"tabindex":"0"'));
    assert.ok(!JSON.stringify(playRootOf(rate, { keyboard: false }).root).includes('data-fill-keys'));
    assert.ok(!JSON.stringify(playRootOf(rate, { disabled: true }).root).includes('data-fill-keys'), 'a disabled rate takes no keys');
    const box = fakeEl('div', { 'data-fill-by': 'data-filled', 'data-fill-keys': '' });
    const stars = Array.from({ length: 3 }, (_, i) => fakeEl('span', i < 1 ? { 'data-filled': '' } : {}, box));
    const state = () => stars.map(s => (s.hasAttribute('data-filled') ? 'F' : s.hasAttribute('data-half') ? 'h' : 'e')).join('');
    assert.equal(fillKey(box, 'ArrowRight'), true);
    assert.equal(state(), 'FFe');
    fillKey(box, 'ArrowUp'); fillKey(box, 'ArrowUp');
    assert.equal(state(), 'FFF', 'no more than the count');
    fillKey(box, 'ArrowLeft'); fillKey(box, 'ArrowDown'); fillKey(box, 'ArrowDown'); fillKey(box, 'ArrowDown');
    assert.equal(state(), 'eee', 'no less than none');
    assert.equal(fillKey(box, 'Enter'), false);
    box.setAttribute('data-fill-half', 'data-half');
    fillKey(box, 'ArrowRight');
    assert.equal(state(), 'hee', 'a half step with halves');
    const { jsx } = exportOf(rate, 'Rate');
    assert.match(jsx, /onChange\?: \(value: number\) => void;/);
    assert.match(jsx, /tabIndex=\{keyboard && !disabled \? 0 : undefined\}/);
    assert.match(jsx, /\(allowHalf \? 0\.5 : 1\)/);
});

test('a slider with no step (antd step null) goes only to its marks, by drag and by key', () => {
    assert.equal(sliderSnap(0.3, { min: 0, max: 100, step: null, marks: [0, 26, 37, 100] }), 26);
    assert.equal(sliderSnap(0.34, { min: 0, max: 100, step: null, marks: [0, 26, 37, 100] }), 37);
    const s = playSlider({ 'data-slider-step': '', 'data-slider-marks': '0,26,37,100', 'data-slider-value': '26' });
    startSliderDrag(s.thumb, 240 * 0.8);
    assert.equal(s.root.getAttribute('data-slider-value'), '100');
    assert.equal(sliderKey(s.root, 'ArrowLeft'), true);
    assert.equal(s.root.getAttribute('data-slider-value'), '37');
    sliderKey(s.root, 'Home');
    assert.equal(s.root.getAttribute('data-slider-value'), '0');
});

test('a reversed slider (antd reverse) reads the pointer from its right end', () => {
    const s = playSlider({ 'data-slider-reverse': '' });
    s.root.getBoundingClientRect = () => ({ left: 0, right: 240, width: 240 });
    startSliderDrag(s.thumb, 240 - 120);
    assert.equal(s.root.getAttribute('data-slider-value'), '50');
    startSliderDrag(s.thumb, 230 - 220);
    assert.equal(s.root.getAttribute('data-slider-value'), '100', 'near the left end is the maximum');
});

test('Date Picker picker (antd): the Calendar starts in that view and a month or a year picked there is the value; range is RangePicker', async () => {
    const { TEMPLATES } = await import('../src/behavior-engine/registry.js');
    const p = TEMPLATES.get('antd-date-picker').slots.find(s => s.id === 'popupContent').propagate;
    assert.deepEqual(p.picker, { prop: 'type', map: { date: 'date', month: 'month', year: 'year' }, only: ['antd-calendar'] });
    assert.deepEqual(p.pickerView.from, 'picker');
    const { applyCalendar } = await import('../src/prototype/calendar-play.js');
    const attrs = new Map([['data-cal-type', 'month'], ['data-cal-picker', 'month'], ['data-cal-year', '2026'], ['data-cal-month', '12'], ['data-cal-value', '']]);
    const cell = { getAttribute: n => (n === 'data-value' ? '2026-03' : null), hasAttribute: () => false };
    const root = { getAttribute: n => attrs.get(n) ?? null, setAttribute: (n, v) => attrs.set(n, v), removeAttribute: n => attrs.delete(n), hasAttribute: n => attrs.has(n), contains: () => true, querySelector: () => null, querySelectorAll: () => [], closest: () => null };
    const target = { closest: sel => (sel === '[data-cal-type]' ? root : sel === '[data-cal-cell]' ? cell : null) };
    applyCalendar(target);
    assert.deepEqual([attrs.get('data-cal-value'), attrs.get('data-cal-type')], ['2026-03', 'month'], 'the month is the value and the view stays');
});

test("antd's use12Hours: the hours are 12, 01 to 11 and an AM | PM column follows; the Time Picker passes it on", async () => {
    const { numberedLabel } = await import('../src/behavior-engine/box-count.js');
    const { resolveProps } = await import('../src/behavior-engine/instance-props.js');
    const panel = get('antd-time-panel');
    assert.equal(resolveProps(panel, { use12Hours: true }).hourCount, 12);
    assert.equal(resolveProps(panel, {}).hourCount, 24);
    const zero = panel.slots.find(s => s.id === 'hoursList').numbered.zero;
    assert.deepEqual([0, 1, 11].map(i => numberedLabel(i, 2, 1, zero.label)), ['12', '01', '11']);
    assert.deepEqual(panel.anatomy.find(a => a.id === 'meridiemBox').shownWhen, { prop: 'use12Hours', is: true });
    assert.deepEqual(panel.slots.find(s => s.id === 'meridiemList').seed.map(s => s.props.label), ['AM', 'PM']);
    assert.equal(get('antd-time-picker').slots[0].propagate.use12Hours, 'use12Hours');
});

test('a 12-hour panel writes hh:mm:ss and its AM | PM, once both are chosen', () => {
    const t = playTime();
    t.panel.setAttribute('data-time-meridiem', 'mer');
    const mer = fakeEl('div', {}, t.panel, 'mer');
    const am = fakeEl('div', { 'data-time-option': '', 'data-value': 'AM' }, mer), pm = fakeEl('div', { 'data-time-option': '', 'data-value': 'PM' }, mer);
    pick(t, 0, 9);
    pick(t, 1, 5);
    pick(t, 2, 30);
    assert.equal(t.text.textContent, '', 'no half of the day yet');
    pm.setAttribute('data-selected', '');
    applyTime(pm);
    assert.equal(t.text.textContent, '09:05:30 PM');
    assert.equal(am.hasAttribute('data-selected'), false);
});

test('a held thumb grown inside negative margins leaves the rail\'s room as at rest', () => {
    const s = playSlider();
    s.thumb.getBoundingClientRect = () => ({ left: 0, width: 24 });
    s.thumb.ownerDocument = { defaultView: { getComputedStyle: () => ({ marginLeft: '-2px', marginRight: '-2px' }) } };
    startSliderDrag(s.thumb, 120);
    assert.equal(s.root.getAttribute('data-slider-value'), '50');
    assert.equal(s.fill.style.width, '110px');
});
