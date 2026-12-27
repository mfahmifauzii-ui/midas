import test from 'node:test';
import assert from 'node:assert/strict';
import { listItemsOf, listBoxOf, fitListColumns } from '../src/prototype/list-items.js';

/** A small element: attributes, children and a parent. */
function el(attrs = {}, children = []) {
    const node = { a: { ...attrs }, style: {}, children, parentElement: null, hasAttribute: n => n in node.a, getAttribute: n => (n in node.a ? node.a[n] : null), setAttribute: (n, v) => { node.a[n] = v; }, removeAttribute: n => { delete node.a[n]; } };
    for (const c of children) c.parentElement = node;
    return node;
}

test("a list box of columns (antd's Cascader menus) is still one list in its place, and a column with nothing shown goes", () => {
    const a = el({ 'data-list-place': '0', 'data-level': '1' }), a1 = el({ 'data-list-place': '1', 'data-level': '2' }), b = el({ 'data-list-place': '2', 'data-level': '1' }), a2 = el({ 'data-list-place': '3', 'data-level': '2' });
    const c1 = el({ 'data-list-column': '1' }, [a, b]), c2 = el({ 'data-list-column': '2' }, [a1, a2]), c3 = el({ 'data-list-column': '3' }, []);
    const box = el({}, [c1, c2, c3]);
    assert.deepEqual(listItemsOf(box), [a, a1, b, a2]);
    assert.equal(listBoxOf(a1), box);
    const flat = el({}, [el(), el()]);
    assert.equal(listBoxOf(flat.children[0]), flat);
    assert.equal(listItemsOf(flat).length, 2);
    a1.style.display = 'none'; a2.style.display = 'none';
    fitListColumns(box);
    assert.ok(c2.hasAttribute('data-list-empty') && c3.hasAttribute('data-list-empty') && !c1.hasAttribute('data-list-empty'));
});
