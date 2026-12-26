import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyConduct } from '../src/prototype/conduct.js';

// A fake element: attributes, children, parentElement, closest and querySelector over [attr] selectors only.
function el(attrs = {}, children = []) {
    const e = {
        attrs: { ...attrs }, children, parentElement: null,
        getAttribute: n => (n in e.attrs ? e.attrs[n] : null), hasAttribute: n => n in e.attrs,
        setAttribute: (n, v) => { e.attrs[n] = v; }, removeAttribute: n => { delete e.attrs[n]; },
        closest: sel => { const names = sel.split(', ').map(n => n.slice(1, -1)); for (let x = e; x; x = x.parentElement) if (names.some(n => x.hasAttribute(n))) return x; return null; },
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

// A multiple Cascader: rows that say data-level, a root holding the trigger text and, if asked, one chip per row.
function cascader({ show, chips = false } = {}) {
    const target = { textContent: '' };
    const rowOf = (level, text) => { const r = el({ 'data-level': String(level), 'data-toggle': 'data-active' }, [check(), el({}, [])]); r.querySelector = sel => (sel === '.opt-label' ? { textContent: text } : r.children.find(c => c.hasAttribute('data-toggle'))); return r; };
    const rows = [rowOf(1, 'Asia'), rowOf(2, 'China'), rowOf(2, 'Japan'), rowOf(1, 'Europe'), rowOf(2, 'France')];
    const chipBox = el({ 'data-chips-of': '' }, rows.map(() => { const c = el({}); c.style = { display: 'none' }; return c; }));
    const root = el({ 'data-press-root': '' }, []);
    root.querySelector = sel => (sel === '[data-mirror-to]' ? target : sel === '[data-chips-of]' && chips ? chipBox : null);
    const box = el({ 'data-check-conduct': '', 'data-cascade': '', 'data-mirror-empty': 'Select', 'data-mirror-label': 'opt-label', ...(show ? { 'data-check-show': show } : {}) }, rows);
    box.parentElement = root;
    const click = i => { const c = rows[i].children[0]; c.setAttribute('data-checked', ''); applyConduct(c); };
    const chipsShown = () => chipBox.children.map(c => c.style.display !== 'none');
    return { target, root, click, chipsShown };
}

test('a multiple Cascader: rows say data-level, and the trigger lists the checked rows whose parent is not checked (SHOW_PARENT)', () => {
    const f = cascader();
    f.click(1);
    assert.equal(f.target.textContent, 'China');
    f.click(2);
    assert.equal(f.target.textContent, 'Asia', 'all of Asia is checked: the parent stands for them');
    f.click(4);
    assert.equal(f.target.textContent, 'Asia, Europe');
    assert.equal(f.root.hasAttribute('data-blank'), false);
});

test("SHOW_CHILD lists the checked leaves, never a parent", () => {
    const f = cascader({ show: 'child' });
    f.click(0);
    assert.equal(f.target.textContent, 'China, Japan');
});

test('with chips the checked rows are the chips that show, and none checked makes the root blank', () => {
    const f = cascader({ chips: true });
    f.click(0);
    assert.deepEqual(f.chipsShown(), [true, false, false, false, false]);
    assert.equal(f.target.textContent, '', 'the chips stand for the text');
    const g = cascader({ chips: true, show: 'child' });
    g.click(0);
    assert.deepEqual(g.chipsShown(), [false, true, true, false, false]);
});
