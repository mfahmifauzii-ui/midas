// Generate Design System writes every layer and page through the document (docs/rust-plan.md, 3b): the whole run goes over a
// guarded document, where a direct write throws (and counts as a problem of its template), and it ends as an unguarded run does.
import test from 'node:test';
import assert from 'node:assert/strict';
import { generatedDesignSystem } from './helpers/studioReplay.js';

test('Generate Design System writes through the document only', () => {
    const plain = generatedDesignSystem(), run = generatedDesignSystem({ guarded: true });
    assert.deepEqual(run.counts, plain.counts);
    assert.ok(run.counts.created > 100);
    assert.equal(run.page.nodes.length, plain.page.nodes.length);
});
