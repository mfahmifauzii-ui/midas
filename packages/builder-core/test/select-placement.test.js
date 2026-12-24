// Select placement (antd: bottomLeft, bottomRight, topLeft, topRight) and popupMatchSelectWidth.
import test from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { placePopup } from '../src/prototype/popup.js';

const rect = r => ({ getBoundingClientRect: () => r });
function setup(align, { top = 100, bottom = 132, height = 100 } = {}) {
    const attrs = { 'data-popup-align': align };
    const root = { getAttribute: n => attrs[n] ?? null, ownerDocument: { defaultView: { innerHeight: 600, innerWidth: 800 } }, ...rect({ top, bottom, left: 10 }) };
    const box = { style: {}, set: {}, setAttribute(n, v) { this.set[n] = v; }, ...rect({ height, width: 200 }) };
    return { root, box };
}

test('the Select has antd\'s placements, the list as wide as the trigger by default', () => {
    const select = TEMPLATES.get('antd-select');
    assert.deepEqual(select.props.placement.options, ['bottom-left', 'bottom-right', 'top-left', 'top-right']);
    assert.equal(select.props.popupMatchSelectWidth.default, true);
});

test('a top placement opens above while there is room, else below', () => {
    const above = setup('top-left', { top: 300, bottom: 332 });
    placePopup(above.root, above.box);
    assert.equal(above.box.set['data-popup-side'], 'above');
    const cramped = setup('top-left', { top: 20, bottom: 52 });
    placePopup(cramped.root, cramped.box);
    assert.equal(cramped.box.set['data-popup-side'], 'below');
});

test('a right placement lines the box up with the trigger\'s right edge', () => {
    const { root, box } = setup('bottom-right');
    placePopup(root, box);
    assert.equal(box.style.right, '0');
    assert.equal(box.style.left, 'auto');
});
