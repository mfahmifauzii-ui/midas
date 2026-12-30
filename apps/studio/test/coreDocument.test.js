// The Rust document model (crates/midas-core `document`) on the largest document the studio makes: a generated Design System, saved as the
// studio saves a file (DocumentModel.serialize), comes out of the core's load and save byte for byte.
import test from 'node:test';
import assert from 'node:assert/strict';
import { persistedDocumentOf } from '@midas/builder-core';
import { roundTripDocument } from '../../../packages/builder-core/src/core/index.js';
import { generatedDesignSystem } from './helpers/studioReplay.js';

test('a generated Design System round-trips byte for byte', () => {
    const { doc } = generatedDesignSystem();
    const text = JSON.stringify({ ...persistedDocumentOf(doc.data), format: 'midas', version: 1 });
    assert.ok(text.length > 1_000_000, `${text.length} bytes`);
    const saved = roundTripDocument(text);
    let at = 0;
    while (at < text.length && text[at] === saved[at]) at++;
    assert.ok(saved === text, `differs at ${at}: ${text.slice(at - 40, at + 40)} | ${saved.slice(at - 40, at + 40)}`);
});
