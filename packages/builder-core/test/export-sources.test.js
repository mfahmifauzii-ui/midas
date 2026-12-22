// The export embeds the text of these functions from a generated file (the studio minifies builder-core): it must hold what the source files say.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { exportSources, target } from '../../../scripts/build-export-sources.mjs';

test('export-sources.js is up to date (node scripts/build-export-sources.mjs)', () => {
    assert.equal(readFileSync(target, 'utf8').replace(/\r\n/g, '\n'), exportSources);
});
