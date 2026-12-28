import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import { hoverPopup } from '../src/prototype/popup.js';
import { TOOLTIP } from '../src/templates/tooltip.js';
import { POPOVER } from '../src/templates/popover.js';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { validateTemplateSchema } from '../src/behavior-engine/validate-schema.js';
import { generateComponent } from '../src/behavior-engine/codegen.js';
import { modelFor } from './helpers/box-template.js';

test('antd mouseEnterDelay and mouseLeaveDelay: 0.1 s by default, on the Tooltip and the Popover', () => {
    for (const t of [TOOLTIP, POPOVER]) {
        assert.deepEqual(validateTemplateSchema(t, { templateIds: new Set(TEMPLATES.keys()) }), [], t.id);
        assert.equal(t.props.mouseEnterDelay.default, 0.1);
        assert.equal(t.props.mouseLeaveDelay.default, 0.1);
        assert.deepEqual(t.popups[0].delays, { enter: 'mouseEnterDelay', leave: 'mouseLeaveDelay' });
    }
});

test('the export waits the delay before a hover opens or closes the popup', () => {
    const tpl = TEMPLATES.get('antd-tooltip'), m = modelFor(tpl);
    const out = generateComponent(tpl, m.binding, m.variables, 'Tooltip', m.frame, x => m.created.filter(n => n.parentId === x));
    const tsx = out.files['Tooltip.tsx'];
    assert.match(tsx, /onMouseEnter=\{[^\n]*popupAfter\(mouseEnterDelay, \(\) => setOpen\(true\)\)/);
    assert.match(tsx, /onMouseLeave=\{[^\n]*popupAfter\(mouseLeaveDelay, \(\) => setOpen\(false\)\)/);
});

test('Play waits the delay, and a leave before it opens nothing', () => {
    mock.timers.enable({ apis: ['setTimeout'] });
    const attrs = new Set();
    const root = { hasAttribute: a => attrs.has(a), setAttribute: a => attrs.add(a), removeAttribute: a => attrs.delete(a), contains: () => false, parentElement: null, closest: () => null };
    const box = { getAttribute: a => ({ 'data-popup': 'data-open', 'data-popup-delay': '0.2,0.3' })[a] ?? null, closest: () => root, hasAttribute: () => false, style: {}, ownerDocument: { defaultView: null }, setAttribute: () => {}, removeAttribute: () => {}, getBoundingClientRect: () => ({ x: 0, y: 0, width: 0, height: 0, top: 0, left: 0, right: 0, bottom: 0 }) };
    root.querySelectorAll = () => [box];
    root.getBoundingClientRect = box.getBoundingClientRect;
    const target = { closest: () => root };

    hoverPopup(target, null, true);
    mock.timers.tick(100);
    hoverPopup(target, null, false);
    mock.timers.tick(500);
    assert.equal(attrs.has('data-open'), false, 'left before the delay');

    hoverPopup(target, null, true);
    mock.timers.tick(199);
    assert.equal(attrs.has('data-open'), false);
    mock.timers.tick(1);
    assert.equal(attrs.has('data-open'), true);

    hoverPopup(target, null, false);
    mock.timers.tick(299);
    assert.equal(attrs.has('data-open'), true);
    mock.timers.tick(1);
    assert.equal(attrs.has('data-open'), false);
    mock.timers.reset();
});
