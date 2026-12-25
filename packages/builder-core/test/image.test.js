// Image (antd Image): the picture with antd's width and height, the hover mask over it, and the preview's steps (Play).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { validateTemplateSchema } from '../src/behavior-engine/validate-schema.js';
import { literalFields } from '../src/behavior-engine/display.js';
import { resolveProps } from '../src/behavior-engine/instance-props.js';
import { generateComponent } from '../src/behavior-engine/codegen.js';
import { previewStep, urlOfBackground } from '../src/prototype/image-preview.js';
import { modelFor } from './helpers/box-template.js';

const image = TEMPLATES.get('antd-image');

test('the picture is the root\'s, in antd\'s width and height', () => {
    assert.deepEqual(validateTemplateSchema(image, { templateIds: new Set(TEMPLATES.keys()) }), []);
    assert.deepEqual(image.props.src.node, { key: 'root', field: 'imageFill' });
    const root = literalFields(image, resolveProps(image, { width: 320, height: 180 })).filter(w => w.key === 'root').map(w => [w.field, w.value]);
    assert.deepEqual(root.filter(([f]) => f !== 'imageFill'), [['width', 320], ['height', 180]]);
});

test('the mask covers the picture while it is hovered, and fades', () => {
    const model = modelFor(image);
    const css = generateComponent(image, model.binding, model.variables, 'Image', model.frame, id => model.created.filter(n => n.parentId === id)).files['Image.css'];
    assert.match(css, /\.antd-image-maskBox \{ position: absolute; inset: 0; \}/);
    assert.match(css, /\.antd-image:not\(\[data-hovered\]\) \.antd-image-maskBox \{ display: none; opacity: 0;  pointer-events: none; \}/);
    assert.match(css, /\.antd-image\[data-preview\]:hover \{\n  cursor: pointer;|\.antd-image\[data-preview\] \{\n  cursor: pointer;/);
});

test('the preview zooms by half steps within 1 and 50 and turns by quarters', () => {
    let at = { scale: 1, rotate: 0 };
    at = previewStep(at, 'zoomOut');
    assert.equal(at.scale, 1, 'no smaller than the fitted picture');
    at = previewStep(previewStep(at, 'zoomIn'), 'zoomIn');
    assert.equal(at.scale, 2);
    assert.equal(previewStep(previewStep(at, 'rotateRight'), 'rotateRight').rotate, 180);
    assert.equal(previewStep(at, 'rotateLeft').rotate, -90);
    assert.equal(previewStep({ scale: 50, rotate: 0 }, 'zoomIn').scale, 50);
});

test('the source of a computed background image', () => {
    assert.equal(urlOfBackground('url("data:image/png;base64,AA")'), 'data:image/png;base64,AA');
    assert.equal(urlOfBackground('url(a.png)'), 'a.png');
    assert.equal(urlOfBackground('none'), null);
});

test('the export opens the preview on a click while Preview is on, zooms and turns it, and closes on the mask, close or Escape', () => {
    const model = modelFor(image);
    const { 'Image.tsx': tsx, 'Image.css': css } = generateComponent(image, model.binding, model.variables, 'Image', model.frame, id => model.created.filter(n => n.parentId === id)).files;
    assert.match(tsx, /onClick=\{\(\) => \{ if \(preview\) setPreviewOpen\(true\); \}\}/);
    assert.match(tsx, /aria-label="zoomIn" onClick=\{\(\) => setPreviewAt\(at => \(\{ \.\.\.at, scale: Math\.min\(50, at\.scale \+ 0\.5\) \}\)\)\}/);
    assert.match(tsx, /aria-label="close" onClick=\{\(\) => setPreviewOpen\(false\)\}/);
    assert.match(tsx, /if \(e\.key === "Escape"\) setPreviewOpen\(false\);/);
    assert.match(css, /\.antd-image-preview \{\n  position: fixed;[\s\S]*background: var\(--antd-image-mask-bg\);/);
});
