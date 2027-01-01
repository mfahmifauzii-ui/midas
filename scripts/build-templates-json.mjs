// Generates pure JSON template registry (`packages/builder-core/src/templates/registry.json`)
// from `BUILT_IN_TEMPLATES` so both Rust (`midas-core`) and JS/export read the exact same data.
import { writeFileSync } from 'node:fs';
import { BUILT_IN_TEMPLATES } from '../packages/builder-core/src/behavior-engine/registry.js';

const out = new URL('../packages/builder-core/src/templates/registry.json', import.meta.url);
const list = [...BUILT_IN_TEMPLATES.values()];

const json = JSON.stringify(list, (_key, value) => {
    if (typeof value === 'function') {
        throw new Error(`Template contains a non-JSON function: ${_key}`);
    }
    return value;
});

writeFileSync(out, json + '\n');
console.log(`Wrote ${list.length} templates (${(Buffer.byteLength(json) / 1024).toFixed(1)} kB) to registry.json`);
