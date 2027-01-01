import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateBrowserLimits, renderMemoryPillHtml } from '../src/engine/limitsPill.js';

test('evaluateBrowserLimits escalates ok -> memory-pill -> limit-banner -> safety-line', () => {
    const budget = 200 * 1024 * 1024;
    assert.equal(evaluateBrowserLimits(100, 0, budget).escalation, 'ok');
    assert.equal(evaluateBrowserLimits(100, 90 * 1024 * 1024, budget).escalation, 'memory-pill');
    assert.equal(evaluateBrowserLimits(100, 130 * 1024 * 1024, budget).escalation, 'limit-banner');
    assert.equal(evaluateBrowserLimits(100, 160 * 1024 * 1024, budget).escalation, 'safety-line');
    assert.ok(renderMemoryPillHtml(evaluateBrowserLimits(100, 160 * 1024 * 1024, budget)).includes('danger'));
});
