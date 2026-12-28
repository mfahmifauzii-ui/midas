import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SEARCH } from '../src/templates/search.js';

test('antd onSearch: the schema names the callback the export reports', () => {
    assert.equal(SEARCH.search, 'onSearch');
});
