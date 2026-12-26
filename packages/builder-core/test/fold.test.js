// A flat tree folds in Play: the rows under a folded row are hidden by their depth, a folded row inside an open one stays folded.
import test from 'node:test';
import assert from 'node:assert/strict';
import { applyFold, COLLAPSED_ATTR } from '../src/prototype/fold.js';
import { applyPress } from '../src/prototype/press.js';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { validateTemplateSchema } from '../src/behavior-engine/validate-schema.js';

function row(level, { children = false, collapsed = false } = {}) {
    const attrs = new Map([['data-fold-level', String(level)]]);
    if (children) attrs.set('data-has-children', '');
    if (collapsed) attrs.set(COLLAPSED_ATTR, '');
    const styles = new Map();
    const chevron = { style: { rotate: '' }, getAttribute: () => null };
    const el = {
        parentElement: null, chevron,
        hasAttribute: n => attrs.has(n), getAttribute: n => attrs.get(n) ?? null,
        setAttribute: (n, v) => attrs.set(n, v), removeAttribute: n => attrs.delete(n),
        querySelector: () => chevron,
        style: { get display() { return styles.get('display') ?? ''; }, set display(v) { styles.set('display', v); }, removeProperty: n => styles.delete(n) },
    };
    return el;
}
const box = rows => { const parent = { children: rows }; for (const r of rows) r.parentElement = parent; return rows; };

test('a folded row hides the deeper rows under it, down to the next row at its depth', () => {
    const rows = box([row(1, { children: true, collapsed: true }), row(2), row(3), row(1), row(2)]);
    assert.equal(applyFold(rows[0]), true);
    assert.deepEqual(rows.map(r => r.style.display), ['', 'none', 'none', '', '']);
    assert.equal(rows[0].chevron.style.rotate, '-90deg');
    rows[0].removeAttribute(COLLAPSED_ATTR);
    applyFold(rows[0]);
    assert.deepEqual(rows.map(r => r.style.display), ['', '', '', '', '']);
    assert.equal(rows[0].chevron.style.rotate, '');
});

test('a folded row inside an open one stays folded when the outer row opens', () => {
    const rows = box([row(1, { children: true, collapsed: true }), row(2, { children: true, collapsed: true }), row(3), row(2)]);
    applyFold(rows[0]);
    assert.deepEqual(rows.map(r => r.style.display), ['', 'none', 'none', 'none']);
    rows[0].removeAttribute(COLLAPSED_ATTR);
    applyFold(rows[0]);
    assert.deepEqual(rows.map(r => r.style.display), ['', '', 'none', '']);
});

test('a row with no children is not folded, and an element with no depth is not a fold row', () => {
    const rows = box([row(1, { collapsed: true }), row(2)]);
    applyFold(rows[0]);
    assert.deepEqual(rows.map(r => r.style.display), ['', '']);
    assert.equal(applyFold({ hasAttribute: () => false }), false);
});

test('the Tree Node declares its fold and a chevron press, and validates', () => {
    const node = TEMPLATES.get('antd-tree-node');
    assert.deepEqual(node.fold, { level: 'level' });
    assert.deepEqual(node.press, [{ slot: 'chevron', toggleState: 'collapsed', controlled: true }]);
    assert.deepEqual(validateTemplateSchema(node, { templateIds: new Set(TEMPLATES.keys()) }), []);
    assert.equal(typeof applyPress, 'function');
});

test('a Tree with multiple (antd): its box says data-select-many, so a node toggles beside the others and a second click clears it', async () => {
    const { TEMPLATES } = await import('../src/behavior-engine/registry.js');
    const { applyToggle } = await import('../src/prototype/toggle.js');
    assert.equal(TEMPLATES.get('antd-tree').slots[0].many, 'multiple');
    const el = (attrs = {}, parent = null) => {
        const a = new Map(Object.entries(attrs)), kids = [];
        const node = { parentElement: parent, children: kids, getAttribute: n => (a.has(n) ? a.get(n) : null), setAttribute: (n, v) => a.set(n, String(v)), removeAttribute: n => a.delete(n), hasAttribute: n => a.has(n), closest: () => null, querySelectorAll: () => [] };
        if (parent) parent.children.push(node);
        return node;
    };
    const box = el({ 'data-select-many': '' });
    const nodes = [0, 1].map(() => el({ 'data-toggle': 'data-selected', 'data-toggle-once': 'true', 'data-toggle-exclusive': 'true', 'data-toggle-group': 'm', 'data-toggle-aria': 'selected' }, box));
    applyToggle(nodes[0]); applyToggle(nodes[1]);
    assert.deepEqual(nodes.map(n => n.hasAttribute('data-selected')), [true, true], 'both stay selected');
    applyToggle(nodes[0]);
    assert.equal(nodes[0].hasAttribute('data-selected'), false, 'a second click clears it');
});
