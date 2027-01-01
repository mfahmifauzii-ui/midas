import test from 'node:test';
import assert from 'node:assert/strict';
import { encodeSnapshotHash, decodeSnapshotHash, runDocLintChecks } from '../src/engine/tahapCModals.js';

test('encodeSnapshotHash and decodeSnapshotHash round-trip .midas payload cleanly', () => {
    const data = { version: 2, name: 'Test', pages: [{ id: 'p1', name: 'Home', nodes: [{ id: 'n1', type: 'frame', w: 100, h: 50 }] }] };
    const hash = encodeSnapshotHash(data);
    assert.ok(hash.startsWith('#s=mds1_'));
    assert.deepEqual(decodeSnapshotHash(hash), data);
    assert.equal(decodeSnapshotHash('#s=bdz1_other'), null);
});

test('runDocLintChecks reports R048, R012 and R010', () => {
    const page = {
        nodes: [
            { id: 'a', name: 'Zero', type: 'frame', w: 0, h: 10 },
            { id: 'b', name: 'Tiny', type: 'text', w: 40, h: 12, fontSize: 9 },
            { id: 'c', name: 'Pic', type: 'rect', w: 40, h: 40, fills: [{ type: 'image' }] },
        ],
    };
    const codes = new Set(runDocLintChecks(page).map(i => i.code));
    assert.deepEqual([...codes].sort(), ['R010-image-alt', 'R012-type-min-size', 'R048-zero-size']);
});
