// Select maxTagCount, maxTagTextLength and tokenSeparators (antd).
import test from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { popupAttrsOf } from '../src/behavior-engine/display.js';
import { chipEntries, resolveProps } from '../src/index.js';
import { splitTokens } from '../src/prototype/search.js';

const options = [{ text: 'Jakarta', on: true }, { text: 'Bandung', on: false }, { text: 'Surabaya', on: true }, { text: 'Bogor', on: true }];

test('past maxTagCount the chosen chips hide behind one that counts them', () => {
    const out = chipEntries(options, { count: 1 });
    assert.deepEqual(out.filter(e => e.on).map(e => e.text), ['Jakarta', '+ 2 ...']);
    assert.equal(out.length, 5);
    assert.equal(out.at(-1).more, true);
    assert.equal(chipEntries(options, { count: 5 }).at(-1).on, false);
});

test('no limit leaves the chips as the options are; maxTagTextLength cuts the text', () => {
    assert.deepEqual(chipEntries(options, {}), options);
    assert.deepEqual(chipEntries(options, { length: 3 }).map(e => e.text), ['Jak...', 'Ban...', 'Sur...', 'Bog...']);
});

test('typed text is split at any separator; the last piece is still being typed', () => {
    assert.deepEqual(splitTokens('a, b;c', ',;'), { tokens: ['a', 'b'], rest: 'c' });
    assert.deepEqual(splitTokens('a,', ','), { tokens: ['a'], rest: '' });
    assert.deepEqual(splitTokens('a b', ''), { tokens: [], rest: 'a b' });
});

test('only a tags box names its separators', () => {
    const select = TEMPLATES.get('antd-select');
    const attrs = values => popupAttrsOf(select, 'optionsBox', resolveProps(select, values));
    assert.equal(attrs({ mode: 'tags', tokenSeparators: ',' })['data-token-separators'], ',');
    assert.equal(attrs({ mode: 'multiple', tokenSeparators: ',' })['data-token-separators'], undefined);
});
