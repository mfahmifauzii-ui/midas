import test from 'node:test';
import assert from 'node:assert/strict';
import { evalEasing, matchMorphLayers, interpolateMorphFrame } from '../src/prototype/morph.js';
import { checkFlows } from '../src/prototype/check-flows.js';

test('evalEasing evaluates standard and spring curves cleanly', () => {
    assert.equal(evalEasing('linear', 0), 0);
    assert.equal(evalEasing('linear', 0.5), 0.5);
    assert.equal(evalEasing('linear', 1), 1);
    assert.ok(evalEasing('ease-out', 0.5) > 0.5);
    assert.ok(evalEasing('spring-gentle', 0.5) > 0.5);
    assert.ok(evalEasing('spring-bouncy', 0.35) > 0.7);
    assert.equal(evalEasing('spring-quick', 1), 1);
});

test('matchMorphLayers matches layers by path and interpolates properties', () => {
    const from = [
        { id: 'f1', type: 'frame', name: 'Card', x: 0, y: 0, w: 200, h: 100, opacity: 1, radius: 4 },
        { id: 'b1', type: 'rect', name: 'Box', parentId: 'f1', x: 10, y: 10, w: 40, h: 40, opacity: 0.5, radius: 0 },
    ];
    const to = [
        { id: 'f2', type: 'frame', name: 'Card', x: 0, y: 0, w: 300, h: 100, opacity: 1, radius: 12 },
        { id: 'b2', type: 'rect', name: 'Box', parentId: 'f2', x: 50, y: 10, w: 80, h: 40, opacity: 1, radius: 8 },
    ];
    const pairs = matchMorphLayers(from, to);
    assert.equal(pairs.length, 2);
    const box = pairs.find(p => p.key === 'Card/Box');
    const mid = interpolateMorphFrame(box, 0.5);
    assert.equal(mid.x, 30);
    assert.equal(mid.w, 60);
    assert.equal(mid.opacity, 0.75);
    assert.equal(mid.radius, 4);
});

test('checkFlows reports broken_target, self_loop, unreachable_frame and dead_end_overlay', () => {
    const doc = {
        pages: [{
            id: 'p1',
            name: 'Page 1',
            prototype: { flows: [{ id: 'fl1', name: 'Main', startFrameId: 'a' }] },
            nodes: [
                {
                    id: 'a', type: 'frame', name: 'A',
                    prototype: { interactions: [{ id: 'i1', trigger: { type: 'on-click' }, actions: [{ type: 'navigate-to', targetId: 'a' }, { type: 'open-overlay', targetId: 'ov' }] }] },
                },
                { id: 'ov', type: 'frame', name: 'Modal', prototype: { interactions: [] } },
                {
                    id: 'orphan', type: 'frame', name: 'Orphan',
                    prototype: { interactions: [{ id: 'i2', trigger: { type: 'on-click' }, actions: [{ type: 'navigate-to', targetId: 'missing' }] }] },
                },
            ],
        }],
    };
    const codes = new Set(checkFlows(doc).map(i => i.code));
    assert.ok(codes.has('self_loop'));
    assert.ok(codes.has('broken_target'));
    assert.ok(codes.has('unreachable_frame'));
    assert.ok(codes.has('dead_end_overlay'));
});
