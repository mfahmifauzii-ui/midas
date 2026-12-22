// Watermark: the tile of its text props is the root's repeated background in Play and in the export, typed and untyped.
import test from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { validateTemplateSchema } from '../src/behavior-engine/validate-schema.js';
import { fieldStyleOf } from '../src/behavior-engine/display.js';
import { generateComponent, componentNameOf } from '../src/behavior-engine/codegen.js';
import { modelFor } from './helpers/box-template.js';
import { resolveProps } from '../src/behavior-engine/instance-props.js';

const t = TEMPLATES.get('antd-watermark');

test('the Watermark validates, and a text tile naming a prop that is not a text prop is refused', () => {
    assert.deepEqual(validateTemplateSchema(t, { templateIds: new Set(TEMPLATES.keys()), schemas: TEMPLATES }), []);
    const bad = structuredClone(t);
    bad.textTile = { ...bad.textTile, text: 'fontSize', gapX: 'text' };
    const problems = validateTemplateSchema(bad, { templateIds: new Set(TEMPLATES.keys()), schemas: TEMPLATES }).join('\n');
    assert.match(problems, /textTile text "fontSize" is not a text prop/);
    assert.match(problems, /textTile gapX "text" is not a number prop/);
});

test('Play gets the tile as custom properties on the root, none while the text is empty', () => {
    const props = resolveProps(t, {});
    const { vars } = fieldStyleOf(t, props);
    assert.match(vars['--antd-watermark-tile'], /^url\("data:image\/svg\+xml/);
    assert.match(vars['--antd-watermark-tile-size'], /^\d+px \d+px$/);
    assert.deepEqual(fieldStyleOf(t, { ...props, text: '' }).vars, {});
});

test('the export draws the tile from its props: the helper is embedded, the stylesheet repeats it, typed and untyped', () => {
    const model = modelFor(t);
    const out = generateComponent(t, model.binding, model.variables, componentNameOf(t), model.frame, id => model.created.filter(n => n.parentId === id));
    assert.deepEqual(out.problems, []);
    const js = Object.entries(out.files).find(([name]) => /\.(tsx|jsx)$/.test(name))[1], css = Object.entries(out.files).find(([name]) => name.endsWith('.css'))[1];
    assert.match(js, /function textTileOf\(/);
    assert.match(js, /const tile = textTileOf\(text, fontSize, tilt, opacity, gapX, gapY, color\);/);
    assert.match(js, /'--antd-watermark-tile': tile \?/);
    assert.match(css, /\.antd-watermark \{\n  background-image: var\(--antd-watermark-tile\);\n  background-repeat: repeat;\n  background-size: var\(--antd-watermark-tile-size\);/);
    if (/\.tsx$/.test(Object.keys(out.files).find(n => /\.(tsx|jsx)$/.test(n)))) assert.match(js, /function textTileOf\(text: string,/);
});
