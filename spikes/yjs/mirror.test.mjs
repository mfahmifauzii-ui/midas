import { test } from 'node:test';
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { fromY, toY } from './mirror.mjs';

export const ANT = new URL('../../scripts/ant-design/Ant Design.midas', import.meta.url);
export const PERF = new URL('../../.artifacts/perf-20000.midas', import.meta.url);

for (const file of [ANT, PERF]) test(`round trip ${file.pathname.split('/').pop()}`, () => {
    const data = JSON.parse(readFileSync(file, 'utf8'));
    const { assets, ...expected } = data;
    assert.deepStrictEqual(fromY(toY(data)), expected);
});
