// Menu (antd Menu) and Menu Item: a column of items, one selected at a time. The Menu's slot takes Menu Items and starts with three; an item's Selected is exclusive in
// its box and draws the brand text and fill; Theme (light | dark) is the Menu's and its items follow it; Size is the five Midas steps.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { generateComponent } from '../src/behavior-engine/codegen.js';
import { validateTemplateSchema } from '../src/behavior-engine/validate-schema.js';
import { templateDependencies } from '../src/behavior-engine/design-system.js';
import { modelFor } from './helpers/box-template.js';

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
    assert.deepEqual(item.persistentStates.selected.tokens, { bg: 'bg-selected', fg: 'fg-selected' });
    assert.deepEqual(Object.keys(item.persistentStates), ['level2', 'level3', 'selected', 'danger', 'disabled']);
    assert.deepEqual(item.toggle, { prop: 'selected', once: true, exclusive: true, within: 'antd-menu', aria: 'selected' });
    // antd's themes: light is the quiet row, dark the brand panel (white text, brand fill on hover and when selected).
    assert.deepEqual(item.props.menuTheme.modes, ['light', 'dark']);
    assert.equal(item.tokenRoles['fg-selected'].light, 'preset-primary-text');
    assert.equal(item.tokenRoles['bg-selected'].light, 'preset-primary-subtle');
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
    assert.match(jsx, /\(String\(extra \?\? ""\) !== ""\) && <span className="antd-menu-item-extraText">\{extra\}<\/span>/);
    assert.match(files['MenuItem.css'], /\.antd-menu-item\[data-menuTheme="[^"]+"\]\[data-size="[^"]+"\]\[data-selected\]:not\(\[aria-disabled="true"\]\) \{\n  --antd-menu-item-bg: #[0-9a-f]+;/);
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
    assert.deepEqual(order, ['logoBox']);
    assert.ok(layout.slots.findIndex(s => s.id === 'logo') < layout.slots.findIndex(s => s.id === 'sider'), 'the logo comes before the menu');
});
