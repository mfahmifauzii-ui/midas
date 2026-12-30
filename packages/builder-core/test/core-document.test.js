// The Rust document model (crates/midas-core `document`), through the WASM bridge: a file comes out of a load and a save byte for byte,
// and a `behavior` version this build does not read is refused in the words of the JS load rules.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { roundTripDocument } from '../src/core/index.js';
import { activateDocumentTemplates, assertBehaviorData } from '../src/index.js';

const root = new URL('../../../', import.meta.url);
const files = ['testing.midas', ...readdirSync(new URL('scripts/fixtures/', root)).filter(f => f.endsWith('.midas')).map(f => `scripts/fixtures/${f}`)];

/** The message a load is refused with. */
const refusal = load => {
    try {
        load();
    }
    catch (err) {
        return err.message;
    }
    return assert.fail('the document loaded');
};

test('every repository file round-trips byte for byte', () => {
    assert.ok(files.length >= 9);
    for (const file of files) {
        const text = readFileSync(new URL(file, root), 'utf8');
        assert.ok(roundTripDocument(text) === text, file);
        // What the studio writes (serialize) and reads back.
        const compact = JSON.stringify(JSON.parse(text));
        assert.ok(roundTripDocument(compact) === compact, `${file}, compact`);
    }
});

test('values JSON.stringify writes in its own way come back as written', () => {
    const text = JSON.stringify({ name: 'é \u2028 \ud800 "\\\u0001', assets: { b: 1e21, a: -1.5e-7, 2: 0.1 + 0.2, 1: null }, pages: [] });
    assert.equal(roundTripDocument(text), text);
});

test('an unknown behavior version of a node is refused as assertBehaviorData refuses it', () => {
    for (const behavior of [{ version: 3, props: {} }, { version: '2' }, {}, { version: null }, { version: [2, 3] }, null, 7]) {
        const doc = { pages: [{ id: 'p', name: 'Home', nodes: [{ id: 'n0', name: 'Plain' }, { id: 'n1', name: 'Save', isInstance: true, behavior }] }] };
        assert.equal(refusal(() => roundTripDocument(JSON.stringify(doc))), refusal(() => assertBehaviorData(doc)), JSON.stringify(behavior));
    }
});

test('an unknown behavior version of the document is refused as activateDocumentTemplates refuses it', () => {
    for (const behavior of [{ version: 1, templates: {} }, { version: '2', templates: {} }, { version: 3, extra: 1 }, [], null]) {
        assert.equal(refusal(() => roundTripDocument(JSON.stringify({ behavior, pages: [] }))), refusal(() => activateDocumentTemplates(behavior)), JSON.stringify(behavior));
    }
});
