// The look of the remaining components as antd v6 (6.7.5 component styles): the values each template reads.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { modelFor } from './helpers/box-template.js';
import { TEMPLATES, generateComponent, componentNameOf, resolveProps, markRange, applyBindTokens, BASE_SNAPSHOT, planFromSnapshot } from '../src/index.js';

const T = id => TEMPLATES.get(id);
const at = (id, token, mode = 'md') => { const role = T(id).tokenRoles[token]; return typeof role === 'string' ? role : role[mode]; };
const roles = (id, expected) => { for (const [token, role] of Object.entries(expected)) assert.equal(at(id, token), role, `${id} ${token}`); };

test('InputNumber in input mode has no handler column while disabled or read only', () => {
    const { any } = T('inputnumber').props.noStepper.derived.when;
    for (const prop of ['disabled', 'readOnly']) assert.ok(any.some(c => c.all?.[0].prop === 'mode' && c.all[1].prop === prop), prop);
});

test('Slider is antd\'s: a 4px rail, a 14px handle with a 2px light ring, a light track', () => {
    roles('antd-slider', { trackHeight: 'space-4', thumbSize: 'space-14', thumbBorderWidth: 'space-2', track: 'fill-tertiary', fill: 'preset-primary-border', 'thumb-border': 'preset-primary-border', 'thumb-border-active': 'brand', 'fill-active': 'brand-border-hover', 'track-hover': 'fill-secondary', 'dot-border-active': 'preset-primary-border', 'tip-bg': 'bg-spotlight', 'tip-fg': 'solid-text' });
    assert.equal(T('antd-slider').display.thumb.strokeWidth, 'thumbBorderWidth');
});

test('Rate stars are antd\'s: 20px at md, 8 apart, the empty star the content fill', () => {
    roles('antd-rate', { gap: 'gap' });
    roles('antd-rate-star', { iconSize: 'space-20', fgFirst: 'fill-secondary', fgSecond: 'fill-secondary' });
});

test('Segmented is antd\'s: a 2px track, joined items 28 high at md, a raised selected item with hover and press fills', () => {
    roles('antd-segmented', { padding: 'space-2', gap: 'space-0', radius: 'radius' });
    roles('antd-segment', { minHeight: 'space-28', paddingX: 'space-12', paddingY: 'space-0', radius: 'radius-sm', textTypography: 'text-base', gap: 'gap-sm', 'shadow-selected': 'shadow-card-borderless', 'bg-hover': 'fill-secondary', 'bg-active': 'fill' });
    assert.equal(T('antd-segment').persistentStates.selected.tokens.shadow, 'shadow-selected');
    assert.deepEqual(Object.keys(T('antd-segment').previewStates), ['hover', 'active']);
});

test('Input OTP cells are 8 apart and follow the Input variants', () => {
    roles('antd-input-otp', { gap: 'gap' });
    const bg = T('antd-code-cell').tokenRoles.bg;
    assert.equal(bg.filled, './status-fill');
    assert.ok(T('antd-code-cell').previewStates.hover);
});

test('FormItem help and extra are description text at the label\'s size', () => {
    roles('formitem', { 'fg-help': 'fg-tertiary', 'fg-extra': 'fg-tertiary' });
    assert.deepEqual(T('formitem').tokenRoles.descriptionTypography, T('formitem').tokenRoles.labelTypography);
});

test('Tag, Badge and Avatar text is antd\'s size: 12, and 14 for the Badge status and the Avatar', () => {
    roles('antd-tag', { labelTypography: 'text-sm' });
    roles('antd-checkable-tag', { labelTypography: 'text-sm' });
    roles('antd-badge', { countTypography: 'text-sm', labelTypography: 'text-base' });
    roles('antd-avatar', { labelTypography: 'text-base' });
});

test('Card, Statistic and Empty follow antd: corners of 8, description colours, one value size', () => {
    roles('antd-card', { radius: 'radius-lg' });
    roles('antd-statistic', { 'fg-secondary': 'fg-tertiary' });
    assert.deepEqual(T('antd-statistic').tokenRoles.affixTypography, T('antd-statistic').tokenRoles.valueTypography);
    roles('antd-empty', { 'fg-secondary': 'fg-tertiary' });
});

test('Alert, Message, Notification, Dialog and Drawer are antd\'s: 8 corners, elevated floats, text in the text colour', () => {
    roles('antd-alert', { radius: 'radius-lg', fgSecondary: 'fg' });
    roles('antd-message', { bg: 'bg-elevated', iconSize: 'icon-lg' });
    roles('antd-notification', { bg: 'bg-elevated', fgSecondary: 'fg' });
    roles('antd-dialog', { bg: 'bg-elevated', radius: 'radius-lg', paddingY: 'space-20', padding: 'space-24', titleTypography: 'text-lg-strong', bodyTypography: 'text-base', fgSecondary: 'fg' });
    roles('antd-drawer', { bg: 'bg-elevated', padding: 'space-24', titleTypography: 'text-lg-strong' });
});

test('Result, Skeleton and Progress take antd\'s fills and sizes', () => {
    roles('antd-result', { 'fg-secondary': 'fg-tertiary' });
    roles('antd-skeleton', { fill: 'fill-secondary', titleHeight: 'space-16', gap: 'space-16', inputWidth: 'space-160', boxSize: 'space-96' });
    roles('antd-progress', { track: 'fill-secondary' });
});

test('Menu items are antd\'s: 8 corners, a fill hover, the selected item in the brand colour', () => {
    for (const id of ['antd-menu-item', 'antd-submenu']) {
        roles(id, { radius: 'radius-lg' });
        assert.equal(T(id).tokenRoles['bg-hover'].light, 'fill-secondary', id);
        assert.equal(T(id).tokenRoles['fg-selected'].light, 'brand', id);
    }
    assert.equal(T('antd-menu-item').tokenRoles['bg-selected'].light, 'brand-bg');
    assert.equal(T('antd-menu-group').tokenRoles.fg.light, 'fg-tertiary');
    roles('antd-menu-group', { titleTypography: 'text-base' });
});

test('Tabs, Breadcrumb and Anchor colours are antd\'s', () => {
    roles('antd-tab', { fg: 'fg', 'fg-hover': 'brand-hover' });
    roles('antd-breadcrumb', { 'fg-secondary': 'fg-tertiary' });
    roles('antd-breadcrumb-item', { fg: 'fg-tertiary', 'bg-hover': 'fill-secondary' });
    roles('antd-anchor-link', { indicator: 'split', 'fg-active': 'brand' });
});

test('the current Pagination page is outlined in the brand colour, in strong type, not filled', () => {
    roles('antd-pagination-item', { 'page-current': 'bg', 'page-current-fg': 'brand', 'border-current': 'brand', border: 'transparent', pageTypography: 'text-base', activeTypography: 'text-base-strong', 'page-hover': 'fill-secondary' });
    const item = T('antd-pagination-item');
    assert.equal(item.persistentStates.active.tokens.border, 'border-current');
    assert.equal(item.display.root.stroke, 'border');
});

test('Steps are antd\'s filled steps: the current error filled red, rails in the disabled colour, a 16 title', () => {
    roles('antd-step', { 'ind-bg-error': 'preset-danger-solid', 'ind-fg-error': 'bg', 'ind-bg-ring': 'bg', 'tail-bg': 'fg-disabled', titleTypography: 'text-lg', fgTitleWait: 'fg-tertiary', fgText: 'fg-tertiary' });
    assert.equal(T('antd-step').persistentStates.showPercent.tokens['ind-bg'], 'ind-bg-ring');
});

test('List, Descriptions, Collapse, Timeline and Upload text is antd\'s 14 with its description colours', () => {
    roles('antd-list-item', { 'fg-secondary': 'fg-tertiary', descriptionTypography: 'text-base' });
    roles('antd-descriptions', { titleTypography: 'text-lg-strong' });
    roles('antd-descriptions-item', { 'fg-secondary': 'fg-tertiary', labelTypography: 'text-base', contentTypography: 'text-base' });
    roles('antd-collapse-panel', { labelTypography: 'text-base', bodyTypography: 'text-base' });
    roles('antd-timeline-item', { titleTypography: 'text-base', labelTypography: 'text-base', descriptionTypography: 'text-base', dotBorder: 'space-2', 'tail-bg': 'split' });
    roles('antd-upload', { dragTextTypography: 'text-lg', hintTypography: 'text-base', fgSecondary: 'fg-tertiary' });
    roles('antd-upload-item', { nameTypography: 'text-base', glyphFg: 'fg-tertiary', actionFg: 'fg-tertiary' });
});

test('Tree, Typography and Divider follow antd: a brand-tinted selection with plain text, the description colour, split rules', () => {
    roles('antd-tree-node', { 'bg-selected': 'brand-bg', 'fg-selected': 'fg', textTypography: 'text-base', 'bg-hover': 'fill-tertiary' });
    assert.ok(T('antd-tree-node').previewStates.hover);
    assert.equal(T('antd-text').tokenRoles.fg.secondary, 'fg-tertiary');
    roles('antd-divider', { lineColor: 'split', labelTypography: 'text-lg-strong' });
});

test('the translucent fills, the split line and the brand tint have their own Dark values', () => {
    const { variables } = modelFor(T('antd-tree-node'));
    for (const [name, primitive] of [['colorPrimaryBg', 'primary/900'], ['colorFillTertiary', 'white']]) {
        const it = variables.items.find(i => i.name === name);
        const collection = variables.collections.find(c => c.id === it.collectionId);
        const dark = it.values[collection.modes.find(m => m.name === 'Dark').id];
        assert.equal(variables.items.find(i => i.id === dark.alias).name, primitive, name);
    }
});

test('close icons stay quiet, descriptions and marks take antd\'s text colours', () => {
    for (const id of ['antd-alert', 'antd-dialog', 'antd-notification']) roles(id, { closeFg: 'fg-tertiary', fgSecondary: 'fg' });
    roles('antd-drawer', { closeFg: 'fg-tertiary' });
    roles('antd-tree-node', { 'bg-hover': 'fill-tertiary' });
    roles('antd-slider', { markFg: 'fg-tertiary', 'fill-disabled': 'bg-disabled', tipTypography: 'text-base' });
    roles('antd-step', { 'ind-bg': 'fill-secondary', descriptionTypography: 'text-base' });
    assert.equal(T('antd-step').tokenRoles.descriptionTypography.sm ?? T('antd-step').tokenRoles.descriptionTypography.small, 'text-base');
    roles('antd-card-meta', { fgSecondary: 'fg-tertiary' });
    assert.equal(T('antd-menu-item').tokenRoles['fg-extra'].light, 'fg-tertiary');
    roles('antd-timeline-item', { fgText: 'fg' });
    roles('antd-descriptions-item', { 'fg-secondary': 'fg-tertiary', 'fg-secondaryBordered': 'fg-secondary' });
    roles('antd-card', { bodyTypography: 'text-base' });
    assert.equal(T('antd-card').tokenRoles.bodyTypography.sm, 'text-base');
});

test('a Dropdown\'s items are antd Dropdown\'s: radius 4 at md and the light hover fill, sub menus and groups passing it on', () => {
    const slot = T('antd-dropdown-menu').slots.find(s => s.id === 'items');
    assert.equal(slot.propagate.inDropdown.value, true);
    for (const id of ['antd-submenu', 'antd-menu-group']) assert.equal(T(id).slots.find(s => s.id === 'items').propagate.inDropdown.prop, 'inDropdown', id);
    for (const id of ['antd-menu-item', 'antd-submenu']) {
        assert.deepEqual(T(id).persistentStates.dropdown.tokens, { radius: 'radiusDropdown', 'bg-hover': 'bg-hover-dropdown' }, id);
        roles(id, { radiusDropdown: 'radius-sm' });
        assert.equal(T(id).tokenRoles['bg-hover-dropdown'].light, 'fill-tertiary', id);
    }
});

test('a Table header cell has antd\'s split at its end, 1.6em high and centred, none on the last cell', () => {
    const cell = T('antd-table-cell');
    const split = cell.anatomy.find(a => a.id === 'splitBox');
    assert.deepEqual([split.edge, split.centred], ['right', true]);
    assert.deepEqual(split.shownWhen, { all: [{ prop: 'header', is: true }, { prop: 'lastCell', is: false }] });
    assert.deepEqual(cell.display.splitBox, { fill: 'borderRow', width: 'borderWidthRow', height: 'splitHeight' });
    roles('antd-table-cell', { splitHeight: 'space-20' });
    assert.equal(T('antd-table-row').slots.find(s => s.id === 'cells').lastBy.prop, 'lastCell');
    const m = modelFor(cell);
    const { files } = generateComponent(m.template, m.binding, m.variables, 'TableCell', m.frame, id => m.created.filter(n => n.parentId === id));
    const css = Object.entries(files).find(([name]) => name.endsWith('.css'))[1];
    assert.match(css, /\.antd-table-cell-splitBox \{[^}]*position: absolute;\s+top: 50%;\s+transform: translateY\(-50%\);\s+right: 0;/);
    assert.match(css, /\.antd-table-cell \{[^}]*position: relative;/);
});

test('a Badge\'s count and dot have antd\'s 1px ring in the container colour, darker in Dark', () => {
    const badge = T('antd-badge');
    roles('antd-badge', { ring: 'shadow-badge-ring' });
    assert.deepEqual([badge.display.pill.shadow, badge.display.dot.shadow, badge.display.statusDot.shadow], ['ring', 'ring', undefined]);
    const items = planFromSnapshot(BASE_SNAPSHOT).items;
    const ring = items.find(i => i.collection === 'Semantic' && i.name === 'boxShadowBadgeRing');
    assert.deepEqual(Object.values(ring.values).map(v => v.alias.name), ['shadow/badge-ring', 'shadow/badge-ring-dark']);
});

const cssOfTemplate = template => {
    const m = modelFor(template);
    const { files } = generateComponent(m.template, m.binding, m.variables, componentNameOf(template), m.frame, id => m.created.filter(n => n.parentId === id), { composed: id => modelFor(T(id)).binding });
    return Object.entries(files).find(([name]) => name.endsWith('.css'))[1];
};

test('a held Slider handle grows 2px (antd handleSizeHover) inside the same footprint, with a 6px halo of the primary at 20%', () => {
    const slider = T('antd-slider');
    assert.deepEqual(slider.slider.hold, { size: 'thumbHoldSize', halo: 'thumb-halo', haloWidth: 'thumbHaloWidth' });
    roles('antd-slider', { 'thumb-halo': 'outline', thumbHaloWidth: 'space-6' });
    const css = cssOfTemplate(slider);
    assert.match(css, /\.antd-slider-thumb:hover,[^{]*\{\n  width: var\(--antd-slider-thumb-hold-size\);\n  height: var\(--antd-slider-thumb-hold-size\);\n  margin: calc\(\(var\(--antd-slider-thumb-size\) - var\(--antd-slider-thumb-hold-size\)\) \/ 2\);\n  outline: var\(--antd-slider-thumb-halo-width\) solid var\(--antd-slider-thumb-halo\);/);
});

test('a Rate star scales 1.1 under the pointer (antd starHoverScale), not on a disabled Rate', () => {
    const css = cssOfTemplate(T('antd-rate-star'));
    assert.match(css, /\.antd-rate-star:hover \{\n  scale: 1\.1;/);
    assert.match(css, /\.antd-rate\[data-disabled\] \.antd-rate-star:hover \{\n  scale: none;/);
    assert.equal(T('antd-rate').statePseudo.disabled, '[data-disabled]');
});

test('InputNumber: a hovered handler takes 60% of the column, and a value outside min and max is red', () => {
    const num = T('inputnumber');
    assert.deepEqual(num.press.filter(p => p.grow !== undefined).map(p => [p.slot, p.grow]), [['stepUpBox', 1.5], ['stepDownBox', 1.5]]);
    roles('inputnumber', { 'fg-out': 'danger' });
    const out = v => resolveProps(num, { value: v, min: 0, max: 10 });
    assert.deepEqual([out('5').overMax, out('10').overMax, out('11').overMax, out('0').underMin, out('-1').underMin], [false, false, true, false, true]);
    const css = cssOfTemplate(num);
    assert.match(css, /\.inputnumber-stepUpBox:hover \{\n  flex-grow: 1\.5;/);
    assert.match(css, /\.inputnumber[^\n]*:has\(\[data-over-max\]\)/);
});

test('a state the root says as an attribute recolours from the root itself, and typing past a limit says it', () => {
    assert.match(cssOfTemplate(T('inputnumber')), /\.inputnumber[^\n,]*\[data-at-max\]:not\(:has\(:disabled\)\)/);
    const attrs = new Set(), root = { setAttribute: n => attrs.add(n), removeAttribute: n => attrs.delete(n) };
    const input = value => ({ value, closest: () => root, getAttribute: n => ({ 'data-num-min': '0', 'data-num-max': '10' })[n] ?? null });
    markRange(input('12')); assert.deepEqual([...attrs], ['data-over-max']);
    markRange(input('5')); assert.deepEqual([...attrs], []);
});

test('the Layout Footer has antd\'s padding, 24 by 48 at md (antd 50 is no size step)', () => {
    assert.deepEqual([T('antd-footer').tokenRoles.paddingX.md, T('antd-footer').tokenRoles.paddingY.md], ['space-48', 'space-24']);
});

test('a Notification\'s progress bar is antd\'s gradient, from the primary border hover to the primary, on the canvas and in the export', () => {
    const notice = T('antd-notification');
    assert.deepEqual([notice.display.progressBar.gradientFrom, notice.display.progressBar.gradientTo, notice.display.progressBar.fill], ['progressFrom', 'progress', undefined]);
    roles('antd-notification', { progressFrom: 'brand-border-hover' });
    assert.match(cssOfTemplate(notice), /\.antd-notification-progressBar \{\n  background-image: linear-gradient\(90deg, var\(--antd-notification-progress-from\), var\(--antd-notification-progress\)\);/);
    const node = { fills: [], vars: {} };
    applyBindTokens([{ key: 'progressBar', node }], [{ key: 'progressBar', varKey: 'fills.0.stop.0', itemId: 'a' }, { key: 'progressBar', varKey: 'fills.0.stop.1', itemId: 'b' }]);
    assert.deepEqual([node.fills.length, node.fills[0].type, node.fills[0].angle, node.fills[0].stops.map(s => s.pos)], [1, 'linear', 0, [0, 1]]);
});

test('a Layout\'s header is dark by default, as antd\'s: it takes the Semantic collection\'s Dark mode, so everything in it follows', () => {
    const layout = T('antd-layout');
    assert.deepEqual([layout.props.headerTheme.options, layout.props.headerTheme.default], [['light', 'dark'], 'light']);
    assert.equal(layout.slots.find(s => s.id === 'header').themeBy, 'headerTheme');
});

test('Empty\'s picture is a placeholder the designer replaces: a content slot seeded with a rectangle, no icon', () => {
    const empty = T('antd-empty');
    assert.deepEqual([empty.icons, empty.props.icon], [[], undefined]);
    const slot = empty.slots.find(sl => sl.id === 'picture');
    assert.deepEqual([slot.holds, slot.box, slot.seedOnCreate, slot.seed[0].shape, slot.seed[0].h], ['content', 'pictureBox', true, 'rect', undefined]);
});
