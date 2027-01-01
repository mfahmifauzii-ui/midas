import test from 'node:test';
import assert from 'node:assert/strict';
import {
    allTools,
    computeSmartSnap,
    simplifyPencil,
    featherMask,
    gradientHandles,
    interpolateBrush,
    applyLiquifyBrush,
    createToolMachine,
} from '@midas/builder-core';

test('exposes all 30 Bleed-style tools and runs atomic ToolMachine lifecycle', () => {
    const tools = allTools();
    assert.equal(tools.length, 30);
    assert.ok(tools.includes('liquify'));
    assert.ok(tools.includes('cloneStamp'));
    assert.ok(tools.includes('healing'));

    const m = createToolMachine();
    m.setMode('photo');
    m.setTool('brush');
    const a1 = m.handle({ type: 'pointerDown', x: 10, y: 10, shift: false, alt: false });
    assert.equal(a1.action, 'beginTx');
    assert.equal(a1.phase, 'painting');
    const a2 = m.handle({ type: 'pointerMove', x: 30, y: 20, shift: false, alt: false });
    assert.equal(a2.action, 'update');
    const a3 = m.handle({ type: 'pointerUp', x: 30, y: 20 });
    assert.equal(a3.action, 'commitTx');
    assert.equal(m.state().phase, 'idle');
    m.free();
});

test('computes smart guides, simplifies pencil strokes, feathers masks, and emits gradient handles', () => {
    const snap = computeSmartSnap({ x: 102, y: 50, w: 80, h: 40 }, [{ x: 100, y: 120, w: 80, h: 40 }], 4);
    assert.equal(snap.dx, -2);
    assert.ok(snap.guides.length >= 1);

    const simplified = simplifyPencil([{ x: 0, y: 0 }, { x: 5, y: 0.1 }, { x: 10, y: 0 }], 0.5);
    assert.equal(simplified.length, 2);

    const soft = featherMask(new Uint8Array([0, 0, 0, 0, 255, 0, 0, 0, 0]), 3, 3, 1);
    assert.ok(soft[0] > 0 && soft[4] < 255);

    const gh = gradientHandles('radial', 0, 0, 100, 100, 0);
    assert.equal(gh.length, 2);

    const dabs = interpolateBrush({ x: 0, y: 0 }, { x: 20, y: 0 }, 5, 0.8);
    assert.equal(dabs.length, 4);

    const warped = applyLiquifyBrush(null, 0.5, 0.5, 0.1, 0.0, 0.4, 1.0, 'push');
    assert.equal(warped.cols, 8);
    assert.ok(warped.offsets.some(o => o[0] > 0));
});
