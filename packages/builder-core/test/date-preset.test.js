import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { validateTemplateSchema } from '../src/behavior-engine/validate-schema.js';
import { presetDates, applyPreset } from '../src/prototype/date-preset.js';

const TODAY = new Date(2026, 11, 26);

test('a preset says today, a count of days from today, an ISO date, or a range of those', () => {
    assert.deepEqual(presetDates('today', TODAY), { start: '2026-12-26', end: null });
    assert.deepEqual(presetDates('-1', TODAY), { start: '2026-12-25', end: null });
    assert.deepEqual(presetDates('+7', TODAY), { start: '2027-01-02', end: null }, 'across the year');
    assert.deepEqual(presetDates('2026-01-31', TODAY), { start: '2026-01-31', end: null });
    assert.deepEqual(presetDates('-7..today', TODAY), { start: '2026-12-19', end: '2026-12-26' });
});

test('the presets validate, start with three choices, and go in a Date Picker popup', () => {
    for (const id of ['antd-picker-preset', 'antd-picker-presets', 'antd-date-picker']) assert.deepEqual(validateTemplateSchema(TEMPLATES.get(id), { templateIds: new Set(TEMPLATES.keys()), schemas: TEMPLATES }), [], id);
    const slot = TEMPLATES.get('antd-picker-presets').slots[0];
    assert.deepEqual(slot.seed.map(s => s.props.datePreset), ['today', '-1', '-7..today']);
    assert.ok(TEMPLATES.get('antd-date-picker').slots.find(s => s.id === 'popupContent').accepts.includes('antd-picker-presets'));
    assert.equal(TEMPLATES.get('antd-picker-preset').props.datePreset.dataAttr, true);
});

// A fake element: attributes, closest by one [attr] selector, querySelector by class or [attr].
function el(attrs = {}, children = []) {
    const e = { attrs: { ...attrs }, children, parentElement: null, textContent: '',
        getAttribute: n => e.attrs[n] ?? null, hasAttribute: n => n in e.attrs, setAttribute: (n, v) => { e.attrs[n] = String(v); }, removeAttribute: n => { delete e.attrs[n]; },
        closest: sel => { const n = sel.slice(1, -1); for (let x = e; x; x = x.parentElement) if (x.hasAttribute(n)) return x; return null; },
        querySelector: sel => { const test = sel.startsWith('.') ? x => x.attrs.class === sel.slice(1) : x => x.hasAttribute(sel.slice(1, -1)); const walk = n => { for (const c of n.children) { if (test(c)) return c; const f = walk(c); if (f) return f; } return null; }; return walk(e); },
        querySelectorAll: () => [] };
    for (const c of children) c.parentElement = e;
    return e;
}

test('a click on a preset writes its dates into the trigger and closes the popup', () => {
    const text = el({ class: 'antd-date-picker-triggerText' });
    const preset = el({ 'data-date-preset': '-7..today' });
    const box = el({ 'data-popup': 'data-open' }, [preset]);
    const field = el({ 'data-date-field': '', 'data-date-text': 'antd-date-picker-triggerText', 'data-open': '' }, [el({}, [text]), box]);
    assert.equal(applyPreset(preset, TODAY), true);
    assert.equal(text.textContent, '2026-12-19 – 2026-12-26');
    assert.equal(field.hasAttribute('data-open'), false);
    assert.equal(applyPreset(el(), TODAY), false, 'a click elsewhere is no preset');
});
