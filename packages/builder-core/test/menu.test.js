// Menu (antd Menu) and Menu Item: a column of items, one selected at a time. The Menu's slot takes Menu Items and starts with three; an item's Selected is exclusive in
// its box and draws the brand text and fill; Theme (light | dark) is the Menu's and its items follow it; Size is the five Midas steps.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { generateComponent } from '../src/behavior-engine/codegen.js';
import { validateTemplateSchema } from '../src/behavior-engine/validate-schema.js';
import { templateDependencies } from '../src/behavior-engine/design-system.js';
import { modelFor } from './helpers/box-template.js';
import { popupAttrsOf, popupBoxOf } from '../src/behavior-engine/display.js';
import { resolveProps } from '../src/behavior-engine/instance-props.js';

const menu = TEMPLATES.get('antd-menu');
const item = TEMPLATES.get('antd-menu-item');
const exportOf = (template, name) => {
    const model = modelFor(template);
    return generateComponent(template, model.binding, model.variables, name, model.frame, id => model.created.filter(n => n.parentId === id)).files;
};

test('both schemas are valid; the Menu holds Menu Items, three to start, the first selected, each following its Theme and Size', () => {
    assert.deepEqual(validateTemplateSchema(menu), []);
    assert.deepEqual(validateTemplateSchema(item), []);
    const slot = menu.slots[0];
    assert.deepEqual(slot.accepts, ['antd-menu-item', 'antd-submenu', 'antd-menu-group', 'antd-divider']);
    assert.equal(slot.onlyAccepts, true);
    assert.equal(slot.start, 3);
    assert.equal(slot.selected, 'selected');
    assert.deepEqual(slot.seed[0].follow, { size: 'size', menuTheme: 'menuTheme' });
    assert.deepEqual(templateDependencies(menu, [...TEMPLATES.values()]).sort(), ['antd-divider', 'antd-menu-group', 'antd-menu-item', 'antd-submenu']);
    assert.equal(TEMPLATES.get('antd-nav-item'), undefined);
    assert.equal(TEMPLATES.get('antd-side-navbar'), undefined);
});

test('a Menu Item takes the brand text and fill while selected, is exclusive in its box, turns red when danger, and disabled wins', () => {
    assert.deepEqual(item.persistentStates.selected.tokens, { bg: 'bg-selected', fg: 'fg-selected', underline: 'underline-selected' });
    assert.deepEqual(Object.keys(item.persistentStates), ['level2', 'level3', 'unselectable', 'collapsed', 'selected', 'dropdown', 'horizontal', 'danger', 'disabled']);
    assert.deepEqual(item.toggle, { prop: 'selected', once: true, exclusive: true, within: ['antd-menu', 'antd-dropdown-menu'], unless: 'unselectable', aria: 'selected' });
    // antd's themes: light is the quiet row, dark the brand panel (white text, brand fill on hover and when selected).
    assert.deepEqual(item.props.menuTheme.modes, ['light', 'dark']);
    assert.equal(item.tokenRoles['fg-selected'].light, 'brand');
    assert.equal(item.tokenRoles['bg-selected'].light, 'brand-bg');
    assert.equal(item.tokenRoles['fg-selected'].dark, 'solid-text');
    assert.equal(item.tokenRoles['bg-selected'].dark, 'brand');
    assert.equal(item.tokenRoles['fg-danger'].light, 'preset-danger-text');
    assert.ok(item.tokens.fromMenuTheme.includes('bg-selected') && !item.tokens.fromSize.includes('bg-selected'));
    assert.deepEqual(menu.tokenRoles.bg, { light: 'bg', dark: 'brand-active', default: 'bg' });
});

test('the Menu Item export is a menuitem with its extra text, whose selected look and fade read the Motion tokens', () => {
    const files = exportOf(item, 'MenuItem');
    const jsx = files['MenuItem.tsx'];
    assert.match(jsx, /role="menuitem"/);
    assert.match(jsx, /\(\(String\(extra \?\? ""\) !== ""\) && \(collapsed === false\)\) && <span className="antd-menu-item-extraText">\{extra\}<\/span>/);
    assert.match(files['MenuItem.css'], /\.antd-menu-item\[data-menuTheme="[^"]+"\]\[data-size="[^"]+"\]\[data-selected\]:not\(\[aria-disabled="true"\]\) \{\n  --antd-menu-item-underline: #[0-9a-f]+;\n  --antd-menu-item-bg: #[0-9a-f]+;/);
    assert.match(files['MenuItem.css'], /transition: background-color var\(--motion-duration-base\) var\(--motion-easing-out\)/);
});

test('the menu export is a nav with the menu role', () => {
    assert.match(exportOf(menu, 'Menu')['Menu.tsx'], /role="menu"/);
});

test('the Layout Sider is antd\'s: a Sider Theme (dark by default) is its fill and its Menu\'s Theme, with a logo slot above the Menu', () => {
    const layout = TEMPLATES.get('antd-layout');
    assert.deepEqual(validateTemplateSchema(layout, { templateIds: new Set(TEMPLATES.keys()), schemas: TEMPLATES }), []);
    assert.equal(layout.props.siderTheme.defaultMode, 'dark');
    assert.deepEqual(layout.slots.find(s => s.id === 'sider').seed, [{ template: 'antd-menu', follow: { menuTheme: 'siderTheme' } }]);
    const logo = layout.slots.find(s => s.id === 'logo');
    assert.equal(logo.parent, 'logoBox');
    const order = layout.anatomy.filter(a => a.parent === 'siderBox').map(a => a.id);
    assert.deepEqual(order, ['logoBox', 'menuBox', 'triggerBox']);
    assert.ok(layout.slots.findIndex(s => s.id === 'logo') < layout.slots.findIndex(s => s.id === 'sider'), 'the logo comes before the menu');
});

test('a SubMenu folds in place while inline and floats otherwise: the placed rules hold only off inline, and its chevron turns only in place', () => {
    const sub = TEMPLATES.get('antd-submenu');
    assert.deepEqual(validateTemplateSchema(sub, { templateIds: new Set(TEMPLATES.keys()), schemas: TEMPLATES }), []);
    assert.deepEqual(sub.popups[0], { slot: 'items', state: 'open', placement: 'popupPlacement', flowWhen: 'inline', triggerBy: 'triggerSubMenuAction', turn: ['chevron'] });
    const css = exportOf(sub, 'SubMenu')['SubMenu.css'];
    assert.match(css, /\.antd-submenu:not\(\[data-inline\]\) \.antd-submenu-itemsBox \{ position: absolute;/);
    assert.match(css, /\.antd-submenu:not\(\[data-inline\]\)\[data-popup-placement="right-top"\] \.antd-submenu-itemsBox \{/);
    assert.match(css, /\.antd-submenu\[data-open\]\[data-inline\] \.antd-submenu-chevron \{ transform: rotate\(180deg\); \}/);
    assert.match(css, /\.antd-submenu:not\(\[data-open\]\) \.antd-submenu-chevron \{ transform: none; \}/);
    // The Menu's mode reaches its sub menus with the side they open on: beside in vertical, under in a horizontal row; a nested one always beside.
    assert.deepEqual(menu.slots[0].propagate.popupPlacement.map, { inline: 'right-top', vertical: 'right-top', horizontal: 'bottom-left' });
    assert.deepEqual(sub.slots[0].propagate.popupPlacement.map, { inline: 'right-top', vertical: 'right-top', horizontal: 'right-top' });
    // A horizontal row hugs its items (antd): the box, the Menu's own layer, takes the width; the items keep theirs.
    assert.deepEqual(menu.props.mode.nodes, [{ key: 'itemsBox', field: 'layout', values: { inline: 'vertical', vertical: 'vertical', horizontal: 'horizontal' } }, { key: 'itemsBox', field: 'widthSizing', values: { inline: 'fill', vertical: 'fill', horizontal: 'hug' } }]);
    assert.deepEqual(validateTemplateSchema({ ...sub, popups: [{ ...sub.popups[0], flowWhen: 'label' }] }, { templateIds: new Set(TEMPLATES.keys()) }).filter(p => /flowWhen/.test(p)).length, 1);
});

test('a floating sub menu opens on hover or on a click, as antd triggerSubMenuAction; an inline one always on a click; the Menu passes it down', () => {
    const sub = TEMPLATES.get('antd-submenu');
    assert.deepEqual(sub.props.triggerSubMenuAction.options, ['hover', 'click']);
    assert.equal(TEMPLATES.get('antd-menu').props.triggerSubMenuAction.default, 'hover');
    assert.deepEqual(TEMPLATES.get('antd-menu').slots[0].propagate.triggerSubMenuAction, { prop: 'triggerSubMenuAction', map: { hover: 'hover', click: 'click' } });
    const box = props => popupAttrsOf(sub, popupBoxOf(sub, sub.popups[0]), props);
    assert.equal(box({ ...resolveProps(sub, {}), mode: 'vertical', inline: false })['data-popup-hover'], '');
    assert.equal(box({ ...resolveProps(sub, {}), mode: 'inline', inline: true })['data-popup-hover'], undefined);
    assert.equal(box({ ...resolveProps(sub, {}), mode: 'vertical', inline: false, triggerSubMenuAction: 'click' })['data-popup-hover'], undefined);
});

test('an inline collapsed Menu: its items show their icons alone, centred, its groups lose their titles, its sub menus float beside with full items; the Menu hugs them', () => {
    const m = TEMPLATES.get('antd-menu'), sub = TEMPLATES.get('antd-submenu'), group = TEMPLATES.get('antd-menu-group');
    assert.deepEqual(m.props.inlineCollapsed.visibleIf, { prop: 'mode', is: 'inline' });
    assert.deepEqual(m.props.inlineCollapsed.nodes, [{ key: 'root', field: 'widthSizing', values: { true: 'hug', false: 'fixed' } }]);
    assert.deepEqual(m.slots[0].propagate.collapsed, { from: 'inlineCollapsed', prop: 'collapsed', map: { true: true, false: false } });
    assert.deepEqual(group.slots[0].propagate.collapsed, { from: 'collapsed', prop: 'collapsed', map: { true: true, false: false } });
    assert.equal(sub.slots[0].propagate.collapsed, undefined, 'the floating panel keeps its labels');
    assert.equal(item.anatomy.find(a => a.id === 'label').hideWhen, 'collapsed');
    assert.equal(sub.anatomy.find(a => a.id === 'label').hideWhen, 'collapsed');
    const subProps = resolveProps(sub, { collapsed: true });
    assert.deepEqual([subProps.inline, subProps.floating, subProps.chevronShown], [false, true, false]);
    assert.deepEqual(sub.slots[0].propagate.mode, { from: 'inline', prop: 'mode', map: { true: 'inline', false: 'vertical' } });
    const files = exportOf(m, 'Menu');
    assert.match(files['Menu.css'], /\.antd-menu\[data-inline-collapsed\] \{\n  flex: none;\n  align-self: auto;\n  width: auto;\n\}/);
    assert.match(exportOf(item, 'MenuItem')['MenuItem.css'], /\.antd-menu-item\[data-collapsed\] \.antd-menu-item-label \{\n  display: none;/);
    for (const t of [m, sub, group, item]) assert.deepEqual(validateTemplateSchema(t, TEMPLATES), [], t.id);
});
