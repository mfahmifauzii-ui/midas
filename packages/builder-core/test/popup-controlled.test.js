import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TOOLTIP } from '../src/templates/tooltip.js';
import { POPOVER } from '../src/templates/popover.js';

test('antd Tooltip and Popover: the host may hold `open` in the export (onOpenChange)', () => {
    for (const t of [TOOLTIP, POPOVER]) assert.equal(t.popups[0].controlled, true, t.id);
});
