import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SPIN } from '../src/templates/spin.js';

test('antd Spin delay: the schema names the prop the export holds the spinner back by', () => {
    assert.equal(SPIN.props.delay.default, 0);
    assert.deepEqual(SPIN.delay, { prop: 'delay', holds: 'spinning' });
});
