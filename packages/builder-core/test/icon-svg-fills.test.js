import test from 'node:test';
import assert from 'node:assert/strict';
import { ICON_SET, iconNodes } from '../src/index.js';
import { iconSvg, isIconComponent } from '../src/library/icon-svg.js';

test('every icon of the Design System draws something in the published package', () => {
    let id = 0;
    const empty = ICON_SET.filter(entry => {
        const nodes = iconNodes(entry, () => `n${++id}`);
        assert.ok(isIconComponent({ id: nodes[0].id, nodes }), entry.name);
        return !iconSvg(nodes, nodes[0].id).parts.length;
    }).map(e => e.name);
    assert.deepEqual(empty, []);
});
