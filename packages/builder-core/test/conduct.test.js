import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyConduct } from '../src/prototype/conduct.js';

// A fake element: attributes, children, parentElement, closest and querySelector over [attr] selectors only.
function el(attrs = {}, children = []) {
    const e = {
        attrs: { ...attrs }, children, parentElement: null,
        getAttribute: n => (n in e.attrs ? e.attrs[n] : null), hasAttribute: n => n in e.attrs,
        setAttribute: (n, v) => { e.attrs[n] = v; }, removeAttribute: n => { delete e.attrs[n]; },
        closest: sel => { const name = sel.slice(1, -1); for (let x = e; x; x = x.parentElement) if (x.hasAttribute(name)) return x; return null; },
        querySelector: sel => { const name = sel.slice(1, -1); const walk = n => { for (const c of n.children) { if (c.hasAttribute(name)) return c; const f = walk(c); if (f) return f; } return null; }; return walk(e); },
    };
    for (const c of children) c.parentElement = e;
    return e;
}
const check = () => el({ 'data-toggle': 'data-checked', 'data-toggle-clears': 'data-indeterminate' });
const row = level => el({ 'data-fold-level': String(level), 'data-toggle': 'data-selected' }, [check()]);
const tree = (levels, conduct = true) => el(conduct ? { 'data-check-conduct': '' } : {}, levels.map(row));
const state = box => box.children.map(r => { const c = r.children[0]; return c.hasAttribute('data-indeterminate') ? 'mixed' : c.hasAttribute('data-checked') ? 'on' : 'off'; });
const click = (box, i) => { const c = box.children[i].children[0]; c.setAttribute('data-checked', ''); c.removeAttribute('data-indeterminate'); return applyConduct(c); };

test('checking a parent checks every node under it, and stops at the next node at its depth', () => {
    const box = tree([1, 2, 3, 2, 1]);
    assert.equal(click(box, 0), true);
    assert.deepEqual(state(box), ['on', 'on', 'on', 'on', 'off']);
});

test('a parent is mixed while some of its children are checked, and checked once all are', () => {
    const box = tree([1, 2, 2, 1]);
    click(box, 1);
    assert.deepEqual(state(box), ['mixed', 'on', 'off', 'off']);
    click(box, 2);
    assert.deepEqual(state(box), ['on', 'on', 'on', 'off']);
});

test('a mixed grandchild makes its ancestors mixed', () => {
    const box = tree([1, 2, 3, 3]);
    click(box, 2);
    assert.deepEqual(state(box), ['mixed', 'mixed', 'on', 'off']);
});

test('with checkStrictly (no data-check-conduct) each checkbox is its own', () => {
    const box = tree([1, 2], false);
    assert.equal(click(box, 1), false);
    assert.deepEqual(state(box), ['off', 'on']);
});
