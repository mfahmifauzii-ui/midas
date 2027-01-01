import test from 'node:test';
import assert from 'node:assert/strict';
import { evalNumericExpr } from '../src/engine/expr.js';

test('evalNumericExpr handles arithmetic, units, variables and relative ops', () => {
    assert.equal(evalNumericExpr('120'), 120);
    assert.equal(evalNumericExpr('120px'), 120);
    assert.equal(evalNumericExpr('45deg'), 45);
    assert.equal(evalNumericExpr('(100 + 20) / 2'), 60);
    assert.equal(evalNumericExpr('+16', 100), 116);
    assert.equal(evalNumericExpr('*2', 50), 100);
    assert.equal(evalNumericExpr('/2', 80), 40);
    assert.equal(evalNumericExpr('50%', 200), 100);
    assert.equal(evalNumericExpr('w / 2', 0, { w: 320 }), 160);
    assert.equal(evalNumericExpr('1 / 0', 10), null);
    assert.equal(evalNumericExpr('nope', 10), null);
    assert.equal(evalNumericExpr('', 10), null);
});
