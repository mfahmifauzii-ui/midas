// The studio's production build minifies builder-core. What the export writes must not change with it: a function it embeds keeps its name and its text.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as core from '@midas/builder-core';
import { modelFor } from '../../../packages/builder-core/test/helpers/box-template.js';
import { minifiedCore } from './helpers/minifiedCore.js';

test('every template exports the same files from a minified builder-core', async () => {
    const minified = await minifiedCore();
    const changed = [];
    let checked = 0;
    for (const template of core.TEMPLATES.values()) {
        // The chart embeds its own functions, which hold under a new name (chartExport.test.js runs them).
        if (template.chart) continue;
        const model = modelFor(template);
        const childrenOf = id => model.created.filter(n => n.parentId === id);
        const out = lib => lib.generateComponent(template, model.binding, model.variables, 'Component', model.frame, childrenOf).files;
        const expected = out(core);
        if (!expected) continue;
        checked++;
        const got = out(minified);
        if (Object.entries(expected).some(([name, text]) => got?.[name] !== text)) changed.push(template.id);
    }
    assert.ok(checked > 50, `only ${checked} templates exported`);
    assert.deepEqual(changed, []);
});
