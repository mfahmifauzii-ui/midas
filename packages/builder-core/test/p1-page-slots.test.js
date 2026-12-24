// What a full page needs of two slots: a FormItem's control takes a Select as well as an Input, and a Table's Pagination fills the
// Table's width (its own master is 1200 wide).
import test from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { slotFillPatch } from '../src/behavior-engine/slot-rules.js';

test('a FormItem control slot takes an Input or a Select', () => {
    assert.deepEqual(TEMPLATES.get('formitem').slots[0].accepts, ['input', 'antd-select', 'inputnumber', 'antd-autocomplete', 'antd-input-otp', 'antd-date-picker', 'antd-time-picker', 'antd-cascader', 'checkbox', 'antd-checkbox-group', 'radio', 'antd-radio-group', 'switch', 'antd-slider', 'antd-rating']);
});

test('a Table fills its Pagination across its width', () => {
    const slot = TEMPLATES.get('antd-table').slots.find(s => s.id === 'pagination');
    assert.deepEqual(slotFillPatch(slot, slot.layout), { layoutSizingH: 'fill' });
});
