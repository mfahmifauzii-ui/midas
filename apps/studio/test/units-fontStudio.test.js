import test from 'node:test';
import assert from 'node:assert/strict';
import { fromPx, toPx, formatUnit } from '../src/engine/units.js';
import { searchFontsByVibe, suggestPairings } from '../src/engine/fontStudio.js';

test('DocUnit converts px/pt/mm/cm/in/pc accurately', () => {
    assert.equal(fromPx(96, 'in'), 1);
    assert.equal(toPx(1, 'in'), 96);
    assert.equal(fromPx(96, 'pt'), 72);
    assert.equal(formatUnit(96, 'in'), '1in');
    assert.equal(formatUnit(16, 'px'), '16px');
    assert.ok(Math.abs(fromPx(96, 'mm') - 25.4) < 1e-6);
});

test('Font Studio searches by vibe, hides overused, and suggests contrastive pairings', () => {
    const res = searchFontsByVibe('warm editorial');
    assert.equal(res[0].family, 'Instrument Serif');
    const filtered = searchFontsByVibe('clean', { hideOverused: true });
    assert.ok(filtered.every(f => f.family !== 'Inter'));
    const pairs = suggestPairings('Instrument Serif');
    assert.ok(pairs.some(p => p.category === 'sans'));
    assert.ok(pairs.every(p => p.category !== 'serif'));
});
