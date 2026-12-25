// Image (antd Image): the picture with antd's width and height, the hover mask over it, and the preview's steps (Play).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { validateTemplateSchema } from '../src/behavior-engine/validate-schema.js';
import { literalFields } from '../src/behavior-engine/display.js';
import { resolveProps } from '../src/behavior-engine/instance-props.js';
import { generateComponent } from '../src/behavior-engine/codegen.js';
import { PREVIEW_ACTIONS, PREVIEW_REST, groupStep, previewStep, previewTransform, urlOfBackground } from '../src/prototype/image-preview.js';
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

test('the preview zooms by half steps within 1 and 50, turns by quarters and flips each way', () => {
    let at = PREVIEW_REST;
    at = previewStep(at, 'zoomOut');
    assert.equal(at.scale, 1, 'no smaller than the fitted picture');
    at = previewStep(previewStep(at, 'zoomIn'), 'zoomIn');
    assert.equal(at.scale, 2);
    assert.equal(previewStep(previewStep(at, 'rotateRight'), 'rotateRight').rotate, 180);
    assert.equal(previewStep(at, 'rotateLeft').rotate, -90);
    assert.equal(previewStep({ ...PREVIEW_REST, scale: 50 }, 'zoomIn').scale, 50);
    const flipped = previewStep(previewStep(PREVIEW_REST, 'flipX'), 'flipY');
    assert.equal(previewTransform({ ...flipped, scale: 2, rotate: 90 }), 'scale(-2, -2) rotate(90deg)');
    assert.equal(previewTransform(previewStep(flipped, 'flipX')), 'scale(1, -1) rotate(0deg)');
    assert.deepEqual(PREVIEW_ACTIONS.map(([a]) => a), ['flipY', 'flipX', 'rotateLeft', 'rotateRight', 'zoomOut', 'zoomIn', 'close'], "antd's toolbar order");
});

test('the source of a computed background image', () => {
    assert.equal(urlOfBackground('url("data:image/png;base64,AA")'), 'data:image/png;base64,AA');
    assert.equal(urlOfBackground('url(a.png)'), 'a.png');
    assert.equal(urlOfBackground('none'), null);
});

test('the export opens the preview on a click while Preview is on, zooms and turns it, and closes on the mask, close or Escape', () => {
    const model = modelFor(image);
    const { 'Image.tsx': tsx, 'Image.css': css } = generateComponent(image, model.binding, model.variables, 'Image', model.frame, id => model.created.filter(n => n.parentId === id)).files;
    assert.match(tsx, /onClick=\{\(e\) => \{ if \(!preview\) return; const group = e\.currentTarget\.closest\("\[data-image-group\]"\);/);
    assert.match(tsx, /data-preview-src=\{imageShown \|\| undefined\}/);
    assert.match(tsx, /aria-label="zoomIn" onClick=\{\(\) => setPreviewAt\(at => \(\{ \.\.\.at, scale: Math\.min\(50, at\.scale \+ 0\.5\) \}\)\)\}/);
    assert.match(tsx, /aria-label="flipX" onClick=\{\(\) => setPreviewAt\(at => \(\{ \.\.\.at, flipX: !at\.flipX \}\)\)\}/);
    assert.match(tsx, /const PREVIEW_REST = \{ scale: 1, rotate: 0, flipX: false, flipY: false \};/);
    assert.match(tsx, /aria-label="close" onClick=\{\(\) => setPreviewOpen\(false\)\}/);
    assert.match(tsx, /if \(e\.key === "Escape"\) setPreviewOpen\(false\);/);
    assert.match(css, /\.antd-image-preview \{\n  position: fixed;[\s\S]*background: var\(--antd-image-mask-bg\);/);
});

test('the export loads the picture first: the fallback when it fails, the placeholder fill while it loads', () => {
    assert.deepEqual(validateTemplateSchema({ ...image, loading: { ...image.loading, fallback: 'nope' } }).filter(p => /loading must/.test(p)).length, 1);
    const model = modelFor(image);
    const { 'Image.tsx': tsx, 'Image.css': css } = generateComponent(image, model.binding, model.variables, 'Image', model.frame, id => model.created.filter(n => n.parentId === id)).files;
    assert.match(tsx, /probe\.onerror = \(\) => setImageState\('failed'\);/);
    assert.match(tsx, /const imageShown = imageState === 'failed' && fallback \? fallback : src;/);
    assert.match(tsx, /'--antd-image-src': imageShown \? `url\("\$\{imageShown\}"\)` : undefined/);
    assert.match(tsx, /'--antd-image-height': `\$\{height\}px`/);
    assert.match(css, /\.antd-image\[data-image-loading\] \{\n  background-color: var\(--antd-image-placeholder-bg\);/);
});

test('a group\'s preview steps through its pictures, no further than the first or the last', () => {
    const group = TEMPLATES.get('antd-image-group');
    assert.deepEqual(validateTemplateSchema(group, { templateIds: new Set(TEMPLATES.keys()) }), []);
    assert.equal(group.element.attrs['data-image-group'], '');
    assert.deepEqual(group.slots[0].accepts, ['antd-image']);
    assert.equal(groupStep(0, 3, -1), 0);
    assert.equal(groupStep(0, 3, 1), 1);
    assert.equal(groupStep(2, 3, 1), 2);
    const model = modelFor(image);
    const tsx = generateComponent(image, model.binding, model.variables, 'Image', model.frame, id => model.created.filter(n => n.parentId === id)).files['Image.tsx'];
    assert.match(tsx, /\{previewSources\.length > 1 && <><div className="antd-image-preview-count">\{previewIndex \+ 1\} \/ \{previewSources\.length\}<\/div>/);
    assert.match(tsx, /if \(e\.key === "ArrowLeft"\) previewGo\(-1\);/);
});
