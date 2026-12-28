import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TIME_PANEL } from '../src/templates/time-panel.js';
import { TIME_PICKER } from '../src/templates/time-picker.js';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { validateTemplateSchema } from '../src/behavior-engine/validate-schema.js';

test('antd TimePicker format HH:mm: the panel has no seconds column', () => {
    for (const t of [TIME_PANEL, TIME_PICKER]) assert.deepEqual(validateTemplateSchema(t, { templateIds: new Set(TEMPLATES.keys()) }), [], t.id);
    const box = TIME_PANEL.anatomy.find(a => a.id === 'secondsBox');
    assert.deepEqual(box.shownWhen, { prop: 'showSecond', is: true });
    assert.deepEqual(TIME_PICKER.props.format.options, ['HH:mm:ss', 'HH:mm']);
    assert.deepEqual(TIME_PICKER.slots.find(s => s.id === 'popupContent').propagate.format, { prop: 'showSecond', is: 'HH:mm:ss' });
});
