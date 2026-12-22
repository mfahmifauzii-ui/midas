// A slot's seed is made with a box, on create (`seedOnCreate`), or when the sync makes a conditional slot's layer: any other seed never runs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES } from '../src/behavior-engine/registry.js';

test('every seeded slot is one that gets filled', () => {
    const never = [];
    for (const [id, t] of TEMPLATES) {
        const anatomy = new Map((t.anatomy ?? []).map(a => [a.id, a]));
        const conditional = s => { for (let p = anatomy.get(s.parent); p; p = anatomy.get(p.parent)) if (p.managed) return true; return s.shownWhen !== undefined; };
        for (const s of t.slots ?? []) if (s.seed?.length && s.box === undefined && s.seedOnCreate !== true && !conditional(s)) never.push(`${id} ${s.id}`);
    }
    assert.deepEqual(never, []);
});
