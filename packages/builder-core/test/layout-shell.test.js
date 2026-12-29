// Layout (antd Layout): a shell of four slots, each taking its own template (Header, Menu, Content, Footer). Content lays its children on the 12 column grid.
import { nodeFieldPatch } from '../src/behavior-engine/display.js';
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

test('the four schemas are valid and the Layout\'s one variable is its Sider Theme (antd Layout.Sider), the fill of the sider', () => {
    for (const id of ['antd-layout', 'antd-page-header', 'antd-content', 'antd-footer']) assert.deepEqual(validateTemplateSchema(get(id)), [], id);
    assert.deepEqual(Object.entries(get('antd-layout').props).filter(([, p]) => p.source === 'variable').map(([name]) => name), ['siderTheme']);
    assert.deepEqual(get('antd-layout').tokens, { fromSiderTheme: ['siderBg', 'logoPadding', 'logoHeight', 'logoRadius', 'logoPlaceholder', 'triggerFg', 'triggerHeight', 'triggerIcon'] });
    assert.deepEqual(get('antd-layout').display.siderBox, { fill: 'siderBg' });
});

test('each slot of the Layout takes its own templates only, and starts with the first', () => {
    const slots = Object.fromEntries(get('antd-layout').slots.filter(s => s.id !== 'logo').map(s => [s.id, s]));
    assert.deepEqual(Object.fromEntries(Object.entries(slots).map(([id, s]) => [id, s.accepts])), { header: ['antd-page-header', 'antd-menu'], sider: ['antd-menu'], content: ['antd-content', 'antd-layout'], footer: ['antd-footer'] });
    for (const s of Object.values(slots)) {
        assert.equal(s.onlyAccepts, true);
        assert.equal(s.max, 1);
        assert.equal(s.seedOnCreate, true);
        assert.deepEqual(s.seed, [{ template: s.accepts[0], ...(s.id === 'sider' ? { follow: { menuTheme: 'siderTheme' } } : {}) }]);
    }
    // A Layout in a Layout is no dependency of its own.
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

test('Upload holds a Button trigger or a drop area, then its Upload Items; an item shows a Progress while it uploads', () => {
    const upload = get('antd-upload'), item = get('antd-upload-item');
    assert.deepEqual([validateTemplateSchema(upload), validateTemplateSchema(item)], [[], []]);
    const list = upload.slots.find(s => s.id === 'fileList');
    assert.deepEqual([list.accepts, list.box, list.propagate], [['antd-upload-item'], 'listBox', { listType: 'listType', disabled: 'disabled', showPreviewIcon: 'showPreviewIcon', showDownloadIcon: 'showDownloadIcon', showRemoveIcon: 'showRemoveIcon' }]);
    assert.deepEqual(upload.slots.find(s => s.id === 'trigger').seed[0].props, { label: 'Click to Upload', hasIcon: true });
    assert.deepEqual([item.slots[0].accepts, item.slots[0].shownWhen], [['antd-progress'], { prop: 'status', is: 'uploading' }]);
    assert.deepEqual(templateDependencies(upload, [...TEMPLATES.values()]).sort(), ['antd-upload-item', 'button']);
    const css = exportOf(upload, 'Upload')['Upload.css'];
    assert.match(css, /outline: var\(--antd-upload-border-width\) dashed var\(--antd-upload-border\);/);
});

test('Upload picture-card and picture-circle: the files are cards in a wrapping row, the trigger a dashed card after them; each card shows its picture and, on hover, its actions', async () => {
    const { resolveProps } = await import('../src/behavior-engine/instance-props.js');
    const { pressAttrsOf } = await import('../src/behavior-engine/display.js');
    const { modelFor, instanceFor } = await import('./helpers/box-template.js');
    const upload = get('antd-upload'), item = get('antd-upload-item');
    const layersOf = (t, props) => instanceFor(modelFor(t), props).slice(1).map(n => n.behavior?.slot ?? n.behavior?.group ?? n.name);
    const card = layersOf(upload, { listType: 'picture-card' });
    assert.ok(card.includes('cardBox') && card.includes('cardIcon') && card.includes('cardText') && !card.includes('selectBox'), 'the card trigger stands for the Button');
    assert.ok(!layersOf(upload, {}).includes('cardBox'));
    assert.equal(resolveProps(upload, { listType: 'picture-circle' }).isCard, true);
    assert.deepEqual(upload.props.isCard.nodes.map(n => `${n.key}.${n.field}`), ['root.layoutWrap', 'listBox.layout', 'listBox.widthSizing']);
    assert.deepEqual(upload.slots.find(s => s.id === 'fileList').upload.area, ['selectBox', 'dragBox', 'cardBox']);
    const asCard = layersOf(item, { listType: 'picture-card', showDownloadIcon: true });
    for (const id of ['cardThumb', 'maskBox', 'previewBox', 'cardDownloadBox', 'cardRemoveBox']) assert.ok(asCard.includes(id), id);
    assert.ok(!asCard.includes('removeBox') && !asCard.includes('downloadBox'), 'a card has its actions on the mask');
    assert.equal(item.anatomy.find(a => a.id === 'lineBox').hideWhen, 'isCard');
    assert.deepEqual(item.persistentStates.isCard.tokens.rootMin, 'cardSize');
    assert.deepEqual(item.persistentStates.isCircle.tokens, { radius: 'radiusFull' });
    assert.deepEqual([item.anatomy.find(a => a.id === 'maskBox').parent, item.tokenRoles.maskBg, item.previewStates.hover.maskBg], ['cardThumb', 'transparent', 'mask-bg-hover'], 'the mask is clear until the pointer is over the card');
    const list = layersOf(item, { showDownloadIcon: true });
    assert.ok(list.includes('downloadBox') && list.includes('removeBox') && !list.includes('previewBox'), 'a list item downloads beside its remove');
    assert.ok(!layersOf(item, { showRemoveIcon: false }).includes('removeBox'));
    assert.deepEqual(pressAttrsOf(item, 'downloadBox'), { 'data-press': 'report' });
    assert.deepEqual(pressAttrsOf(item, 'previewBox'), { 'data-press': 'report', 'data-press-preview': 'antd-upload-item-cardThumb', 'data-press-preview-vars': '--antd-upload-item-mask-bg-hover --antd-upload-item-mask-fg-hover --antd-upload-item-mask-icon-size --antd-upload-item-mask-gap' });
    const tsx = exportOf(item, 'UploadItem')['UploadItem.tsx'];
    assert.match(tsx, /onPreview\?: \(\) => void;/);
    assert.match(tsx, /onDownload\?: \(\) => void;/);
    assert.match(tsx, /onDownload\?\.\(\);/);
});

test('CellValue shows one form by Kind: text, Tags, a Rating or actions, each a content slot in its own container', () => {
    const cell = get('antd-cell-value');
    assert.deepEqual(validateTemplateSchema(cell), []);
    assert.deepEqual(cell.slots.map(s => [s.id, s.accepts, s.parent]), [['badges', ['antd-tag'], 'badgesBox'], ['rating', ['antd-rate'], 'ratingBox'], ['actions', ['icon-button', 'button', 'antd-dropdown-menu'], 'actionsBox']]);
    assert.deepEqual(templateDependencies(cell, [...TEMPLATES.values()]).sort(), ['antd-dropdown-menu', 'antd-rate', 'antd-tag', 'button', 'icon-button']);
});

test('a Table Cell holds a CellValue instead of its label while Has content is on, and its Row turns that on for body cells only', () => {
    const cell = get('antd-table-cell'), row = get('antd-table-row'), table = get('antd-table');
    assert.deepEqual(validateTemplateSchema(cell), []);
    const slot = cell.slots.find(s => s.id === 'content');
    assert.deepEqual([slot.accepts, slot.onlyAccepts, slot.shownWhen, slot.seed[0].template], [['antd-cell-value'], true, { prop: 'hasContent', is: true }, 'antd-cell-value']);
    assert.deepEqual(cell.anatomy.find(a => a.id === 'label').shownWhen, { all: [{ prop: 'label', empty: false }, { prop: 'hasContent', is: false }, { prop: 'selection', is: false }, { prop: 'expander', is: false }] });
    assert.equal(cell.props.hasContent.default, false);
    assert.equal(row.props.cellValues.default, true);
    assert.equal(row.slots.find(s => s.id === 'cells').propagate.cellValues, 'hasContent');
    assert.equal(table.slots.find(s => s.id === 'head').seed[0].props.cellValues, false);
    assert.equal(table.slots.find(s => s.id === 'rows').seed[0].props.cellValues, undefined);
    assert.ok(templateDependencies(cell, [...TEMPLATES.values()]).includes('antd-cell-value'));
});

test('a fixed width writer leaves a filled width filled: a Menu across a header stays across it', () => {
    assert.deepEqual(nodeFieldPatch('widthSizing', 'fixed', 'frame', { layoutSizingH: 'fill', w: 600 }), {});
    // A layer of the anatomy (a Skeleton block, a Tab's indicator) takes what its prop writes, a fill included.
    for (const behavior of [{ group: 'buttonBlock' }, { part: 'indicator' }])
        assert.deepEqual(nodeFieldPatch('widthSizing', 'fixed', 'frame', { layoutSizingH: 'fill', behavior }), { layoutSizingH: 'fixed' });
    assert.deepEqual(nodeFieldPatch('widthSizing', 'fixed', 'frame', { layoutSizingH: 'hug', fixedW: 240 }), { layoutSizingH: 'fixed', w: 240, fixedW: undefined });
});

test('a Layout nested in a Layout keeps its own side and header: the outer root\'s attributes reach its own boxes only', () => {
    const css = exportOf(get('antd-layout'), 'Layout')['Layout.css'];
    assert.match(css, /\.antd-layout\[data-[^\]]*\][^{]*antd-layout-bodyBox/);
    const loose = css.split('\n').filter(line => /\.antd-layout\[data-[^\]]*\](\[[^\]]*\])* \.antd-layout-/.test(line));
    assert.deepEqual(loose, []);
});

test('a right sider folds like antd\'s with reverseArrow: the arrow is not turned twice, and a zero width trigger stands on its inner side', () => {
    const files = exportOf(get('antd-layout'), 'Layout');
    assert.match(files['Layout.tsx'], /!!reverseArrow && siderPosition !== 'right'/);
    assert.match(files['Layout.css'], /\.antd-layout\[data-siderPosition="right"\] > \.antd-layout-bodyBox > \[data-zero-width\] > \.antd-layout-triggerBox \{\n {2}left: auto;\n {2}right: 100%;/);
});
