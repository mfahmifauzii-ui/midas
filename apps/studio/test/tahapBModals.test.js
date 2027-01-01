import test from 'node:test';
import assert from 'node:assert/strict';
import { computeTraceStats, TRACE_PRESETS } from '../src/engine/tahapBModals.js';

test('computeTraceStats finds foreground and edge pixels across 10 trace presets', () => {
    assert.equal(TRACE_PRESETS.length, 10);
    const rgba = new Uint8ClampedArray(4 * 4 * 4).fill(255);
    for (let y = 1; y < 3; y++) {
        for (let x = 1; x < 3; x++) {
            const i = (y * 4 + x) * 4;
            rgba[i] = 0; rgba[i + 1] = 0; rgba[i + 2] = 0; rgba[i + 3] = 255;
        }
    }
    assert.deepEqual(computeTraceStats(rgba, 4, 4, 128), { fg: 4, edges: 4 });
});
