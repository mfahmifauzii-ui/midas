// Dropdown Menu (antd Dropdown with a menu): a trigger Button and a menu of Menu Items, SubMenus, Groups and Dividers that opens as antd's trigger says, at its placement. The schema, the slots and the
// popup rules (the same generic ones as the Select's: popup.js in Play, popupLinesOf in the export).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { generateComponent } from '../src/behavior-engine/codegen.js';
import { validateTemplateSchema } from '../src/behavior-engine/validate-schema.js';
import { templateDependencies } from '../src/behavior-engine/design-system.js';
import { popupBoxOf } from '../src/behavior-engine/display.js';
import { modelFor } from './helpers/box-template.js';

const menu = TEMPLATES.get('antd-dropdown-menu');
const exportOf = () => {
    const model = modelFor(menu);
    return generateComponent(menu, model.binding, model.variables, 'DropdownMenu', model.frame, id => model.created.filter(n => n.parentId === id));
};

test('the schema is valid and the menu depends on the Button and the menu parts', () => {
    assert.deepEqual(validateTemplateSchema(menu, TEMPLATES), []);
    assert.deepEqual(templateDependencies(menu, [...TEMPLATES.values()]).sort(), ['antd-divider', 'antd-menu-group', 'antd-menu-item', 'antd-submenu', 'button', 'icon-button']);
});

test('the trigger takes a Button or an Icon Button and starts with a Button; the items take the menu parts and start with three vertical items', () => {
    const [trigger, items] = menu.slots;
    assert.deepEqual(trigger.accepts, ['button', 'icon-button']);
    assert.equal(trigger.onlyAccepts, true);
    assert.equal(trigger.seedOnCreate, true);
    assert.deepEqual(trigger.seed, [{ template: 'button', follow: { size: 'size' } }]);
    assert.deepEqual(trigger.propagate, { disabled: 'disabled' });
    assert.deepEqual(items.accepts, ['antd-menu-item', 'antd-submenu', 'antd-menu-group', 'antd-divider']);
    assert.equal(items.seed[0].props.mode, 'vertical');
    assert.deepEqual(items.propagate.selectable, { prop: 'selectable', map: { true: true, false: false } });
    assert.equal(items.propagate.mode.map.hover, 'vertical');
    assert.equal(items.onlyAccepts, true);
    assert.equal(items.start, 3);
    assert.equal(items.box, 'menuBox');
});

test('antd Dropdown: hover opens it by default (or a click, or a right click), at bottom-left by default, with an optional arrow; it closes on a pick, and a disabled one opens nothing', () => {
    assert.deepEqual(menu.props.trigger, { source: 'literal', type: 'enum', options: ['hover', 'click', 'contextMenu'], default: 'hover' });
    assert.equal(menu.props.placement.default, 'bottom-left');
    assert.deepEqual(menu.props.placement.options, ['bottom-left', 'bottom', 'bottom-right', 'top-left', 'top', 'top-right', 'auto']);
    assert.equal(menu.props.arrow.default, false);
    assert.equal(menu.props.selectable.default, false, 'antd: a picked item does not stay selected');
    assert.deepEqual(menu.press, [{ slot: 'trigger', toggleState: 'open', disabledBy: 'disabled' }]);
    assert.deepEqual(menu.popups, [{ slot: 'items', state: 'open', closeOnPick: true, placement: 'placement', layer: 'dropdown', arrow: 'arrowSize', arrowIf: 'arrow', triggerBy: 'trigger' }]);
    assert.equal(popupBoxOf(menu, menu.popups[0]), 'menuBox');
    assert.equal(menu.tokenRoles.shadow, 'shadow-float');
    // antd's dropdown panel: no border.
    assert.deepEqual(Object.keys(menu.display.menuBox).sort(), ['fill', 'paddingX', 'paddingY', 'radius', 'shadow']);
    assert.equal(menu.tokenRoles.bg, 'bg-elevated');
});

test('the export holds the open state and the popup listeners, opens on hover or a click as trigger says, and places the box', () => {
    const out = exportOf();
    assert.deepEqual(out.problems, []);
    const jsx = out.files['DropdownMenu.tsx'] ?? out.files['DropdownMenu.tsx'];
    assert.match(jsx, /const \[open, setOpen\] = useState\(false\);/);
    assert.match(jsx, /document\.addEventListener\("pointerdown", onDown\)/);
    assert.match(jsx, /antd-dropdown-menu-menuBox/);
    assert.match(jsx, /onMouseEnter=\{trigger === 'hover' && !disabled \? \(\) => setOpen\(true\) : undefined\}/);
    assert.match(jsx, /onClick=\{\(\) => \{ if \(!\(disabled \|\| trigger !== 'click'\)\) setOpen\(!open\); \}\}/);
    const css = out.files['DropdownMenu.css'];
    assert.match(css, /\.antd-dropdown-menu-menuBox \{ position: absolute; z-index: var\(--z-dropdown\); width: max-content; \}/, 'as wide as its items');
    assert.match(css, /\[data-popup-placement="bottom-left"\] \.antd-dropdown-menu-menuBox \{ top: 100%; left: 0; margin-top: var\(--antd-dropdown-menu-popup-gap\); \}/);
});

test('a Menu Item in a menu that is not selectable takes no selection on a click (antd menu.selectable); a Menu keeps antd\'s selectable default', () => {
    const item = TEMPLATES.get('antd-menu-item');
    assert.equal(TEMPLATES.get('antd-menu').props.selectable.default, true);
    assert.deepEqual(item.toggle, { prop: 'selected', once: true, exclusive: true, within: ['antd-menu', 'antd-dropdown-menu'], unless: 'unselectable', aria: 'selected' });
    assert.deepEqual(item.props.unselectable.derived, { when: { prop: 'selectable', is: false } });
    for (const id of ['antd-submenu', 'antd-menu-group', 'antd-menu']) assert.deepEqual(TEMPLATES.get(id).slots[0].propagate.selectable, { prop: 'selectable', map: { true: true, false: false } }, id);
});
