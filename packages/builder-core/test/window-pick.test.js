// A click on a number of a windowed page list (Play): the page moves to that number and the items are labelled again from the window; an ellipsis does nothing.
// Element-like objects stand in for the DOM (the attributes and the label text are all that is read).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyWindowPick, applyPageStep, pageJumpKey } from '../src/prototype/window.js';

function el(attrs = {}, extra = {}) {
    const a = { ...attrs };
    const node = {
        getAttribute: n => (n in a ? a[n] : null),
        hasAttribute: n => n in a,
        setAttribute: (n, v) => { a[n] = String(v); },
        removeAttribute: n => { delete a[n]; },
        closest(sel) { return sel.startsWith('[data-window-index]') ? (a['data-window-index'] !== undefined ? node : (this.parent?.closest(sel) ?? null)) : (a['data-window-max'] !== undefined ? node : (this.parent?.closest(sel) ?? null)); },
        ...extra,
    };
    return node;
}

// A 100-page list on page 1: slots 1 2 3 4 5 … 100. The items are made once, as the DOM's are.
function listOnPage(page) {
    const box = el({ 'data-window-max': '7', 'data-window-total': '100', 'data-window-page': String(page), 'data-window-label': 'antd-pagination-item-label' });
    const slots = [1, 2, 3, 4, 5, null, 100];
    box.items = slots.map((v, i) => {
        const label = { textContent: v === null ? '…' : String(v) };
        const item = el({ 'data-window-index': String(i), ...(v === null ? { disabled: '' } : {}), ...(v === page ? { 'data-active': '' } : {}) }, { querySelector: () => label });
        item.label = label;
        item.parent = box;
        return item;
    });
    box.querySelectorAll = () => box.items;
    return box;
}

test('a click on a number sets the page and labels the list again from its window', () => {
    const box = listOnPage(1);
    const five = box.items[4];
    assert.equal(applyWindowPick(five), true);
    assert.equal(box.getAttribute('data-window-page'), '5');
    assert.deepEqual(box.items.map(i => i.label.textContent), ['1', '…', '4', '5', '6', '…', '100']);
    assert.equal(box.items[3].hasAttribute('data-active'), true, 'the new current page is active');
    assert.equal(box.items[0].hasAttribute('data-active'), false);
});

test('an ellipsis does nothing, and the current page does nothing', () => {
    const box = listOnPage(1);
    assert.equal(applyWindowPick(box.items[5]), false, 'an ellipsis');
    assert.equal(box.getAttribute('data-window-page'), '1');
    assert.equal(applyWindowPick(box.items[0]), false, 'the current page');
});

// The arrows of the list's root: each moves the page by its step (held within the pages) and the root says where the page is (the states the arrows are muted by).
test('an arrow steps the page and the root says whether it is at the start or the end', () => {
    const box = listOnPage(1);
    const root = el({ 'data-press-root': '', 'data-at-start': '' });
    box.closest = sel => (sel === '[data-press-root]' ? root : null);
    root.querySelector = () => box;
    root.querySelectorAll = () => [];
    const arrow = step => { const a = el({ 'data-press': 'page', 'data-press-page': step }); a.closest = sel => (sel === '[data-press="page"]' ? a : root); return a; };
    assert.equal(applyPageStep(arrow('prev')), false, 'previous on page 1 stays');
    assert.equal(applyPageStep(arrow('next')), true);
    assert.equal(box.getAttribute('data-window-page'), '2');
    assert.equal(root.hasAttribute('data-at-start'), false);
    assert.equal(applyPageStep(arrow('last')), true);
    assert.equal(box.getAttribute('data-window-page'), '100');
    assert.equal(root.hasAttribute('data-at-end'), true);
    assert.equal(applyPageStep(arrow('next')), false, 'next on the last page stays');
    assert.equal(applyPageStep(arrow('first')), true);
    assert.equal(root.hasAttribute('data-at-start'), true);
    assert.equal(root.hasAttribute('data-at-end'), false);
});

// A field that takes a typed page (a Pagination's quick jumper, its simple field): digits and Backspace edit its text, Enter goes to the page, held within the pages.
function jumpRig({ mirror }) {
    const box = listOnPage(1);
    const root = el({ 'data-press-root': '' });
    const text = { className: 'antd-pagination-jumpLabel', textContent: mirror ? '1' : '' };
    const field = el({ 'data-page-jump': 'antd-pagination-jumpLabel', ...(mirror ? { 'data-page-mirror': '' } : {}) }, { querySelector: () => text });
    field.closest = sel => (sel === '[data-page-jump]' ? field : sel === '[data-press-root]' ? root : null);
    box.closest = sel => (sel === '[data-press-root]' ? root : null);
    root.querySelector = () => box;
    root.querySelectorAll = sel => (sel.includes('data-page-mirror') && mirror ? [field] : []);
    return { box, root, field, text };
}

test('the quick jumper takes digits, Backspace and Enter: it goes to the typed page and empties', () => {
    const { box, field, text } = jumpRig({ mirror: false });
    for (const k of ['4', '2', '7']) assert.equal(pageJumpKey(field, k), true);
    assert.equal(pageJumpKey(field, 'Backspace'), true);
    assert.equal(text.textContent, '42');
    assert.equal(pageJumpKey(field, 'a'), false, 'a letter is not the field\'s');
    assert.equal(pageJumpKey(field, 'Enter'), true);
    assert.equal(box.getAttribute('data-window-page'), '42');
    assert.equal(text.textContent, '', 'the jumper empties');
    for (const k of ['9', '9', '9', 'Enter']) pageJumpKey(field, k);
    assert.equal(box.getAttribute('data-window-page'), '100', 'held within the pages');
});

test('the simple field goes to the typed page and shows it', () => {
    const { box, root, field, text } = jumpRig({ mirror: true });
    pageJumpKey(field, 'Backspace');
    for (const k of ['7', 'Enter']) pageJumpKey(field, k);
    assert.equal(box.getAttribute('data-window-page'), '7');
    assert.equal(text.textContent, '7');
    assert.equal(root.hasAttribute('data-at-start'), false);
    for (const k of ['Backspace', 'Enter']) pageJumpKey(field, k);
    assert.equal(box.getAttribute('data-window-page'), '7', 'an empty field leaves the page');
    assert.equal(text.textContent, '7', 'and shows it again');
});
