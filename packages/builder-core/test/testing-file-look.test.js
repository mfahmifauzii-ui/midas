// testing.midas is what the browser tests and their screenshots show: its icons must read as icons and its components must sit as the template makes them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildTestingFile } from '../../../scripts/make-testing-file.js';
import { TEMPLATES } from '../src/behavior-engine/registry.js';

const nodes = buildTestingFile().pages.flatMap(p => p.nodes);

test('every icon of testing.midas is a closed, filled shape that scales with its frame', () => {
    const paths = nodes.filter(n => n.type === 'path');
    assert.ok(paths.length > 0);
    for (const n of paths) assert.ok(n.closed === true && n.points.length > 3 && n.fills.length > 0, `${n.id} is an open or unfilled outline`);
    for (const n of paths) assert.deepEqual([n.constraintH, n.constraintV], ['scale', 'scale'], `${n.id} is cut, not scaled, in a slot smaller than its frame`);
});

test('every bound component of testing.midas is aligned as its template says, so its icons sit in the middle', () => {
    const masters = nodes.filter(n => n.component && n.behavior?.templateId);
    assert.ok(masters.length >= 2);
    for (const m of masters) {
        const template = TEMPLATES.get(m.behavior.templateId);
        assert.equal(m.counterAlign, template.rootAlign, `${m.name} counterAlign`);
    }
});
