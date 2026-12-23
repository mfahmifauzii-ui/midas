// Layout (antd Layout): a shell of four slots, each taking its own template (Header, Menu, Content, Footer). Content lays its children on the 12 column grid.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { generateComponent } from '../src/behavior-engine/codegen.js';
import { validateTemplateSchema } from '../src/behavior-engine/validate-schema.js';
import { templateDependencies } from '../src/behavior-engine/design-system.js';
import { modelFor } from './helpers/box-template.js';

const get = id => TEMPLATES.get(id);
const exportOf = (template, name) => {
    const model = modelFor(template);
    return generateComponent(template, model.binding, model.variables, name, model.frame, id => model.created.filter(n => n.parentId === id)).files;
};

test('the four schemas are valid and the Layout has no variable of its own', () => {
    for (const id of ['antd-layout', 'antd-page-header', 'antd-content', 'antd-footer']) assert.deepEqual(validateTemplateSchema(get(id)), [], id);
    assert.deepEqual(Object.values(get('antd-layout').props).filter(p => p.source === 'variable'), []);
    assert.deepEqual(get('antd-layout').tokens, {});
});

test('each slot of the Layout takes its own template only, and starts with it', () => {
    const slots = Object.fromEntries(get('antd-layout').slots.map(s => [s.id, s]));
    assert.deepEqual(Object.fromEntries(Object.entries(slots).map(([id, s]) => [id, s.accepts])), { header: ['antd-page-header'], sider: ['antd-menu'], content: ['antd-content'], footer: ['antd-footer'] });
    for (const s of Object.values(slots)) {
        assert.equal(s.onlyAccepts, true);
        assert.equal(s.max, 1);
        assert.equal(s.seedOnCreate, true);
        assert.deepEqual(s.seed, [{ template: s.accepts[0] }]);
    }
    assert.deepEqual(templateDependencies(get('antd-layout'), [...TEMPLATES.values()]).sort(), ['antd-content', 'antd-footer', 'antd-menu', 'antd-page-header']);
});

test('the header, the sider and the footer are shown by a switch, all on to start; the content is always there', () => {
    const layout = get('antd-layout');
    assert.deepEqual(['hasHeader', 'hasSider', 'hasFooter'].map(p => layout.props[p].default), [true, true, true]);
    const shown = id => layout.anatomy.find(s => s.id === id).shownWhen?.prop;
    assert.deepEqual(['headerBox', 'siderBox', 'footerBox', 'mainBox'].map(shown), ['hasHeader', 'hasSider', 'hasFooter', undefined]);
});

test('the Content is a grid of equal columns: its box is a grid frame and its export says so', () => {
    assert.equal(get('antd-content').anatomy[0].layout, 'grid');
    const css = exportOf(get('antd-content'), 'Content')['Content.css'];
    assert.match(css, /display: grid;/);
    assert.match(css, /grid-template-columns: repeat\(24, minmax\(0, 1fr\)\);/);
});

test('the Header and the Footer are bars with their own border side, and export as header and footer elements', () => {
    assert.equal(get('antd-page-header').anatomy[0].strokeSides, 'bottom');
    assert.equal(get('antd-footer').anatomy[0].strokeSides, 'top');
    assert.match(Object.values(exportOf(get('antd-page-header'), 'PageHeader')).join(''), /<header/);
    assert.match(exportOf(get('antd-footer'), 'Footer')['Footer.jsx'] ?? exportOf(get('antd-footer'), 'Footer')['Footer.tsx'], /<footer/);
});

test('PageHeader holds the title over a breadcrumb slot (Breadcrumb only, seeded) and an actions slot of buttons at the right end, and a menu button before the title', () => {
    const header = get('antd-page-header');
    const slot = id => header.slots.find(s => s.id === id);
    assert.deepEqual([slot('breadcrumb').accepts, slot('breadcrumb').parent, slot('breadcrumb').seedOnCreate], [['antd-breadcrumb'], 'titleBox', true]);
    assert.deepEqual([slot('actions').accepts, slot('actions').parent], [['button', 'icon-button', 'antd-profile'], 'headBox']);
    assert.equal(header.anatomy.find(a => a.id === 'titleBox').fill, true);
    assert.deepEqual(slot('actions').seed.map(s => s.template), ['antd-profile']);
    assert.deepEqual(templateDependencies(header, [...TEMPLATES.values()]), ['icon-button', 'antd-breadcrumb', 'button', 'antd-profile']);
    const menu = slot('menuButton');
    assert.deepEqual([menu.accepts, menu.parent, menu.seed[0].icon], [['icon-button'], 'menuBox', 'menu']);
});

test('SectionHeader is a bar whose root draws its bottom line only: the master starts with strokeSides bottom and the export takes that side out of its padding', () => {
    const header = get('antd-section-header');
    assert.equal(header.rootStrokeSides, 'bottom');
    assert.deepEqual(validateTemplateSchema(header), []);
    const css = exportOf(header, 'SectionHeader')['SectionHeader.css'];
    assert.match(css, /border-bottom-width: \d+px;/);
    assert.match(css, /padding-block-end: max\(0px, calc\(var\(--antd-section-header-padding-y\) - \d+px\)\);/);
    assert.doesNotMatch(css, /\n  border-width: \d+px;/);
});

test('SideNavbar holds the app name over Nav Items that start in the solid Variant, three of them, the first active, on the brand panel', () => {
    const nav = get('antd-side-navbar');
    assert.deepEqual(validateTemplateSchema(nav), []);
    const items = nav.slots[0];
    assert.deepEqual([items.accepts, items.start, items.selected, items.seed[0].modes], [['antd-nav-item'], 3, 'active', { variant: 'solid' }]);
    assert.equal(nav.tokenRoles.bg, 'brand-active');
    assert.deepEqual(templateDependencies(nav, [...TEMPLATES.values()]), ['antd-nav-item']);
});

test('FileUpload holds a drop area, a hint and the File Cards (File Cards only); a File Card shows a Progress while it uploads', () => {
    const upload = get('antd-file-upload'), card = get('antd-file-card');
    assert.deepEqual([validateTemplateSchema(upload), validateTemplateSchema(card)], [[], []]);
    assert.deepEqual([upload.slots[0].accepts, upload.slots[0].box], [['antd-file-card'], 'cardsBox']);
    assert.deepEqual([card.slots[0].accepts, card.slots[0].shownWhen], [['antd-progress'], { prop: 'uploading', is: true }]);
    assert.deepEqual(templateDependencies(upload, [...TEMPLATES.values()]), ['antd-file-card']);
    const css = exportOf(upload, 'FileUpload')['FileUpload.css'];
    assert.match(css, /\[data-error\]/);
});

test('ChipInput is the Input family with the chips (Tags only, two to start) before the text, and no clear icon or counter', () => {
    const chip = get('antd-chip-input');
    assert.deepEqual(validateTemplateSchema(chip), []);
    assert.deepEqual([chip.slots[0].accepts, chip.slots[0].box, chip.slots[0].start], [['antd-tag'], 'chipsBox', 2]);
    const ids = chip.anatomy.map(a => a.id);
    assert.ok(ids.indexOf('chipsBox') < ids.indexOf('value'));
    assert.ok(!ids.includes('clear') && !ids.includes('count'));
    assert.deepEqual(templateDependencies(chip, [...TEMPLATES.values()]), ['antd-tag']);
});

test('CellValue shows one form by Kind: text, Tags, a Rating or actions, each a content slot in its own container', () => {
    const cell = get('antd-cell-value');
    assert.deepEqual(validateTemplateSchema(cell), []);
    assert.deepEqual(cell.slots.map(s => [s.id, s.accepts, s.parent]), [['badges', ['antd-tag'], 'badgesBox'], ['rating', ['antd-rating'], 'ratingBox'], ['actions', ['icon-button', 'button', 'antd-dropdown-menu'], 'actionsBox']]);
    assert.deepEqual(templateDependencies(cell, [...TEMPLATES.values()]).sort(), ['antd-dropdown-menu', 'antd-rating', 'antd-tag', 'button', 'icon-button']);
});

test('a Table Cell holds a CellValue instead of its label while Has content is on, and its Row turns that on for body cells only', () => {
    const cell = get('antd-table-cell'), row = get('antd-table-row'), table = get('antd-table');
    assert.deepEqual(validateTemplateSchema(cell), []);
    const slot = cell.slots.find(s => s.id === 'content');
    assert.deepEqual([slot.accepts, slot.onlyAccepts, slot.shownWhen, slot.seed[0].template], [['antd-cell-value'], true, { prop: 'hasContent', is: true }, 'antd-cell-value']);
    assert.deepEqual(cell.anatomy.find(a => a.id === 'label').shownWhen, { all: [{ prop: 'label', empty: false }, { prop: 'hasContent', is: false }, { prop: 'selection', is: false }] });
    assert.equal(cell.props.hasContent.default, false);
    assert.equal(row.props.cellValues.default, true);
    assert.equal(row.slots.find(s => s.id === 'cells').propagate.cellValues, 'hasContent');
    assert.equal(table.slots.find(s => s.id === 'head').seed[0].props.cellValues, false);
    assert.equal(table.slots.find(s => s.id === 'rows').seed[0].props.cellValues, undefined);
    assert.ok(templateDependencies(cell, [...TEMPLATES.values()]).includes('antd-cell-value'));
});
