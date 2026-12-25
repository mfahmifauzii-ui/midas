// Drawer placement (antd `placement`: right | left | top | bottom): the side the panel slides in from and out to, and which of its sides the Width sets
// (the width beside the window's side edge, the height against its top or bottom edge).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { generateComponent } from '../src/behavior-engine/codegen.js';
import { validateTemplateSchema } from '../src/behavior-engine/validate-schema.js';
import { literalFields, nodeFieldPatch, fieldStyleOf } from '../src/behavior-engine/display.js';
import { resolveProps } from '../src/behavior-engine/instance-props.js';
import { modelFor } from './helpers/box-template.js';

const drawer = TEMPLATES.get('antd-drawer');
const rootWrites = props => literalFields(drawer, resolveProps(drawer, props)).filter(w => w.key === 'root').map(({ field, value }) => [field, value]);
const exported = (() => {
    const model = modelFor(drawer);
    const out = generateComponent(drawer, model.binding, model.variables, 'Drawer', model.frame, id => model.created.filter(n => n.parentId === id));
    assert.deepEqual(out.problems, []);
    return out.files;
})();

test('placement is antd\'s four sides, right by default, said on the root', () => {
    assert.deepEqual(validateTemplateSchema(drawer), []);
    const p = drawer.props.placement;
    assert.deepEqual(p.options, ['right', 'left', 'top', 'bottom']);
    assert.equal(p.default, 'right');
    assert.equal(p.dataAttr, true);
});

test('Width is the width of a side panel and the height of a top or bottom one; the other side stays the node\'s', () => {
    assert.deepEqual(rootWrites({ placement: 'right', width: 'lg' }), [['width', 480]]);
    assert.deepEqual(rootWrites({ placement: 'left', width: 'sm' }), [['width', 320]]);
    assert.deepEqual(rootWrites({ placement: 'top', width: 'md' }), [['height', 400]]);
    assert.deepEqual(rootWrites({ placement: 'bottom', width: 'lg' }), [['height', 480]]);
});

test('a height write fixes the height, and none gives it back to hug', () => {
    assert.deepEqual(nodeFieldPatch('height', 400, 'frame'), { h: 400, layoutSizingV: 'fixed' });
    assert.deepEqual(nodeFieldPatch('height', null, 'frame'), { layoutSizingV: 'hug' });
});

test('Play and the export carry the side\'s size as a custom property, the other one not at all', () => {
    assert.deepEqual(fieldStyleOf(drawer, resolveProps(drawer, { placement: 'right', width: 'md' })).vars, { '--antd-drawer-width': '400px' });
    assert.deepEqual(fieldStyleOf(drawer, resolveProps(drawer, { placement: 'top', width: 'sm' })).vars, { '--antd-drawer-width-height': '320px' });
});

test('the panel slides in from its own side and out to it', () => {
    const css = exported['Drawer.css'];
    assert.match(css, /@keyframes midas-antd-drawer-enter \{\n  from \{\n    transform: translateX\(100%\);/);
    assert.match(css, /@keyframes midas-antd-drawer-enter-left \{\n  from \{\n    transform: translateX\(-100%\);/);
    assert.match(css, /@keyframes midas-antd-drawer-enter-top \{\n  from \{\n    transform: translateY\(-100%\);/);
    assert.match(css, /\.antd-drawer\[data-placement="bottom"\] \{\n  animation-name: midas-antd-drawer-enter-bottom;/);
    assert.match(css, /\.antd-drawer\[data-placement="left"\]\[data-dismissed\] \{\n  transform: translateX\(-100%\);/);
    assert.match(css, /\.antd-drawer \{\n  height: var\(--antd-drawer-width-height, auto\);/);
});

test('the export takes placement and writes it on the root with the height of a top or bottom panel', () => {
    const tsx = exported['Drawer.tsx'];
    assert.match(tsx, /placement\?: 'right' \| 'left' \| 'top' \| 'bottom'/);
    assert.match(tsx, /data-placement=\{placement\}/);
    assert.match(tsx, /'--antd-drawer-width-height'/);
});

test('a motion that names a prop needs a literal enum and options it has', () => {
    const bad = { ...drawer, motion: { ...drawer.motion, enter: { ...drawer.motion.enter, by: { prop: 'nope', from: {} } } } };
    assert.ok(validateTemplateSchema(bad).some(p => /motion enter by/.test(p)));
    const badOption = { ...drawer, motion: { ...drawer.motion, exit: { ...drawer.motion.exit, by: { prop: 'placement', to: { middle: { transform: 'none' } } } } } };
    assert.ok(validateTemplateSchema(badOption).some(p => /motion exit by/.test(p)));
});

test('each side casts antd\'s drawer shadow away from its edge', () => {
    assert.deepEqual(['shadow', 'shadowLeft', 'shadowTop', 'shadowBottom'].map(t => drawer.tokenRoles[t]), ['shadow-drawer-right', 'shadow-drawer-left', 'shadow-drawer-up', 'shadow-drawer-down']);
    const css = exported['Drawer.css'];
    for (const [attr, first] of [['at-left', '6px 0px 16px 0px'], ['at-top', '0px 6px 16px 0px'], ['at-bottom', '0px -6px 16px 0px']]) assert.match(css, new RegExp(`\\[data-${attr}\\] \\{\\n  --antd-drawer-shadow: ${first} #00000014`), attr);
});

test('a top or bottom panel spans its container in the export; a side one keeps its Width', () => {
    const css = exported['Drawer.css'];
    assert.match(css, /\.antd-drawer\[data-placement="top"\],\n\.antd-drawer\[data-placement="bottom"\] \{\n  width: 100%;\n\}/);
    assert.ok(validateTemplateSchema({ ...drawer, props: { ...drawer.props, title: { ...drawer.props.title, node: { ...drawer.props.title.node, fillWhenNone: true } } } }).some(p => /fillWhenNone/.test(p)));
});
