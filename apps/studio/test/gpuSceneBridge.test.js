import test from 'node:test';
import assert from 'node:assert/strict';
import { openDocument, selectRenderBackend, renderShaderWgsl, shapeText } from '@midas/builder-core';
import { decodeMrnd } from '../src/engine/gpuSceneBridge.js';

test('selectRenderBackend prefers webgpu then webgl2 and rejects cpu', () => {
    assert.equal(selectRenderBackend(true, true), 'webgpu');
    assert.equal(selectRenderBackend(false, true), 'webgl2');
    assert.throws(() => selectRenderBackend(false, false));
});

test('renderShaderWgsl exposes rect, shadow, and glyph shaders', () => {
    assert.match(renderShaderWgsl('rect'), /sdf_rounded_box/);
    assert.match(renderShaderWgsl('shadow'), /fs_shadow_approx/);
    assert.match(renderShaderWgsl('glyph'), /fs_glyph/);
});

test('shapeText wraps lines and emits glyph atlas keys via Rust', () => {
    const shaped = shapeText('Hello world from Midas GPU text', 120, { font_family: 'Inter', font_size: 16, font_weight: 600, line_height: 22, letter_spacing: 0 });
    assert.ok(shaped.lines.length >= 2);
    assert.ok(shaped.lines[0].glyphs.length > 0);
    assert.ok(shaped.height >= 44);
});

test('openDocument.buildSceneBin decodes cleanly via decodeMrnd (zero JSON)', () => {
    const handle = openDocument(JSON.stringify({
        pages: [{
            id: 'p1',
            nodes: [
                {
                    id: 'card',
                    type: 'frame',
                    parentId: null,
                    x: 10,
                    y: 20,
                    w: 200,
                    h: 120,
                    radius: 8,
                    clip: true,
                    fills: [{ type: 'solid', color: '#1677ff', opacity: 1 }],
                    effects: [{ type: 'drop', x: 0, y: 4, blur: 8, spread: 0, color: '#000000', opacity: 0.25 }],
                },
                {
                    id: 'pill',
                    type: 'rect',
                    parentId: 'card',
                    x: 16,
                    y: 16,
                    w: 60,
                    h: 24,
                    radius: 12,
                    fills: [{ type: 'linear', stops: [{ pos: 0, color: '#ff0000' }, { pos: 1, color: '#0000ff' }] }],
                },
            ],
        }],
    }));
    const bytes = handle.buildSceneBin('p1', { x: 0, y: 0, zoom: 1, viewport_w: 1280, viewport_h: 720 });
    const scene = decodeMrnd(bytes);
    assert.equal(scene.version, 1);
    assert.equal(scene.rectCount, 2);
    assert.equal(scene.shadowCount, 1);
    assert.equal(scene.clipCount, 1);
    assert.equal(scene.stopCount, 2);
    assert.equal(scene.rects[0], 10);
    assert.equal(scene.rects[1], 20);
    assert.equal(scene.rects[24], 26); // child world x = 10 + 16
    assert.equal(scene.rects[25], 36); // child world y = 20 + 16
    handle.free();
});
