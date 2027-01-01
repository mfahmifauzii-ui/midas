import test from 'node:test';
import assert from 'node:assert/strict';
import {
    photoAdjustments,
    builtinLuts,
    parseCubeLut,
    computeHistogram,
    applyPhotoStack,
    removeBackgroundLocal,
    builtinLiveShaders,
    validateCustomShader,
} from '@midas/builder-core';

test('exposes 52 photo adjustments and 12 built-in 3D LUTs via WASM', () => {
    const adj = photoAdjustments();
    const luts = builtinLuts();
    assert.equal(adj.length, 52);
    assert.equal(luts.length, 12);
    assert.ok(adj.every(a => a.variable_type === 'number' || a.variable_type === 'color'));
});

test('parses .cube 3D LUT and computes live histogram + adjustment stack', () => {
    const cube = 'TITLE "Demo"\nLUT_3D_SIZE 2\n0 0 0\n1 0 0\n0 1 0\n1 1 0\n0 0 1\n1 0 1\n0 1 1\n1 1 1\n';
    const lut = parseCubeLut(cube);
    assert.equal(lut.title, 'Demo');
    assert.equal(lut.size, 2);
    assert.equal(lut.data.length, 24);

    const px = new Uint8Array([100, 120, 140, 255, 200, 100, 50, 255]);
    const out = applyPhotoStack(px, 2, 1, [{ id: 'invert', value: 100, enabled: true }]);
    assert.deepEqual([...out.slice(0, 4)], [155, 135, 115, 255]);
    const hist = computeHistogram(out);
    assert.equal(hist.r[155], 1);
    assert.equal(hist.luma.reduce((a, b) => a + b, 0), 2);
});

test('removes connected background locally with zero upload', () => {
    const rgba = new Uint8Array(4 * 4 * 4);
    for (let y = 0; y < 4; y++) {
        for (let x = 0; x < 4; x++) {
            const i = (y * 4 + x) * 4;
            const inside = x >= 1 && x <= 2 && y >= 1 && y <= 2;
            rgba[i] = inside ? 220 : 250;
            rgba[i + 1] = inside ? 20 : 250;
            rgba[i + 2] = inside ? 20 : 250;
            rgba[i + 3] = 255;
        }
    }
    const out = removeBackgroundLocal(rgba, 4, 4, 0.15, 0.1);
    assert.equal(out[3], 0);
    assert.equal(out[(1 * 4 + 1) * 4 + 3], 255);
});

test('exposes 14 built-in live GPU shaders and validates custom WGSL uniforms', () => {
    const shaders = builtinLiveShaders();
    assert.equal(shaders.length, 14);
    for (const s of shaders) {
        const res = validateCustomShader(s.wgsl);
        assert.equal(res.valid, true, `${s.id}: ${res.errors.join(', ')}`);
        assert.ok(res.uniforms.length >= 3);
    }
    const bad = validateCustomShader('fn broken() {');
    assert.equal(bad.valid, false);
    assert.ok(bad.errors.length >= 2);
});
