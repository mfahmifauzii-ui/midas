// Live GPU scene bridge (Fase 3): consumes the zero-JSON `MRND` binary buffer
// emitted by `crates/midas-render` (`doc._handle.buildSceneBin`), selects the GPU
// backend via `selectRenderBackend`, and provides a WebGL2 instanced fallback
// renderer covering shadows, rounded/per-corner rects, strokes, multi-stop
// gradients (linear/radial/angular/diamond), clip rects, and textured glyph/image quads.
import { selectRenderBackend, renderShaderWgsl } from '@midas/builder-core';

const MRND_MAGIC = 0x444e524d; // "MRND" little-endian
const HEADER_BYTES = 24;
const RECT_STRIDE_FLOATS = 24; // 6 x vec4<f32> = 96 bytes
const SHADOW_STRIDE_FLOATS = 16; // 4 x vec4<f32> = 64 bytes
const CLIP_STRIDE_FLOATS = 8; // 2 x vec4<f32> = 32 bytes
const STOP_STRIDE_FLOATS = 8; // 2 x vec4<f32> = 32 bytes

/**
 * Decodes an `MRND` binary scene batch into zero-copy typed array views.
 * @param {Uint8Array} bytes
 */
export function decodeMrnd(bytes) {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    if (bytes.byteLength < HEADER_BYTES || view.getUint32(0, true) !== MRND_MAGIC) {
        throw new Error('Invalid MRND scene buffer');
    }
    const version = view.getUint32(4, true);
    if (version !== 1) throw new Error(`Unsupported MRND version: ${version}`);
    const rectCount = view.getUint32(8, true);
    const shadowCount = view.getUint32(12, true);
    const clipCount = view.getUint32(16, true);
    const stopCount = view.getUint32(20, true);

    let offset = HEADER_BYTES;
    const take = (count, strideFloats) => {
        const len = count * strideFloats;
        const arr = new Float32Array(bytes.buffer, bytes.byteOffset + offset, len);
        offset += len * 4;
        return arr;
    };
    return {
        version,
        rectCount,
        shadowCount,
        clipCount,
        stopCount,
        rects: take(rectCount, RECT_STRIDE_FLOATS),
        shadows: take(shadowCount, SHADOW_STRIDE_FLOATS),
        clips: take(clipCount, CLIP_STRIDE_FLOATS),
        gradientStops: take(stopCount, STOP_STRIDE_FLOATS),
    };
}

/**
 * Detects the active GPU backend using the Rust rule (`webgpu` -> `webgl2`, no CPU fallback).
 * @param {HTMLCanvasElement | null} [probeCanvas]
 * @returns {'webgpu' | 'webgl2'}
 */
export function detectGpuBackend(probeCanvas = null) {
    const hasWebGpu = typeof navigator !== 'undefined' && !!navigator.gpu;
    let hasWebGl2 = false;
    if (typeof document !== 'undefined') {
        const c = probeCanvas ?? document.createElement('canvas');
        hasWebGl2 = !!c.getContext('webgl2');
    }
    return selectRenderBackend(hasWebGpu, hasWebGl2);
}

/**
 * Returns true when the studio is launched with `?renderer=wgpu`, persisting the
 * choice in `sessionStorage` so client-side route updates (`history.replaceState`)
 * do not strip it. Pass `?renderer=default` (or `?renderer=js`) to clear it.
 * @param {string} [search]
 */
const WGPU_PREF_KEY = 'midas.renderer';
// Capture `?renderer=wgpu` immediately at module load, before the client router
// replaces the query string via `history.replaceState`.
if (typeof location !== 'undefined') {
    try {
        const initParam = new URLSearchParams(location.search).get('renderer');
        if (initParam === 'wgpu') sessionStorage.setItem(WGPU_PREF_KEY, 'wgpu');
        else if (initParam === 'default' || initParam === 'js' || initParam === 'canvas') sessionStorage.removeItem(WGPU_PREF_KEY);
    } catch { /* ignore */ }
}
export function isWgpuRendererEnabled(search = typeof location !== 'undefined' ? location.search : '') {
    try {
        const param = new URLSearchParams(search).get('renderer');
        if (param === 'wgpu') {
            try { sessionStorage.setItem(WGPU_PREF_KEY, 'wgpu'); } catch { /* ignore */ }
            return true;
        }
        if (param === 'default' || param === 'js' || param === 'canvas') {
            try { sessionStorage.removeItem(WGPU_PREF_KEY); } catch { /* ignore */ }
            return false;
        }
        try { return sessionStorage.getItem(WGPU_PREF_KEY) === 'wgpu'; } catch { return false; }
    } catch {
        return false;
    }
}

const SHADOW_VERT = `#version 300 es
precision highp float;
uniform vec2 u_viewport;
uniform vec2 u_pan;
uniform float u_zoom;
layout(location = 0) in vec4 a_bounds;
layout(location = 1) in vec4 a_radii;
layout(location = 2) in vec4 a_color;
layout(location = 3) in vec4 a_params; // blur, spread, inset, opacity
out vec2 v_local;
out vec2 v_size;
out vec4 v_radii;
out vec4 v_color;
out vec4 v_params;
void main() {
    vec2 corners[6] = vec2[6](
        vec2(0.0, 0.0), vec2(1.0, 0.0), vec2(1.0, 1.0),
        vec2(0.0, 0.0), vec2(1.0, 1.0), vec2(0.0, 1.0)
    );
    float blur = max(a_params.x, 0.0);
    float spread = a_params.y;
    float pad = blur * 2.0 + abs(spread) + 2.0;
    vec2 uv = corners[gl_VertexID];
    vec2 size = a_bounds.zw;
    vec2 local = uv * (size + vec2(pad * 2.0)) - vec2(pad);
    vec2 world = a_bounds.xy + local;
    vec2 screen = (world - u_pan) * u_zoom;
    vec2 ndc = vec2((screen.x / u_viewport.x) * 2.0 - 1.0, 1.0 - (screen.y / u_viewport.y) * 2.0);
    gl_Position = vec4(ndc, 0.0, 1.0);
    v_local = local;
    v_size = size;
    v_radii = a_radii;
    v_color = a_color;
    v_params = a_params;
}`;

const SHADOW_FRAG = `#version 300 es
precision highp float;
in vec2 v_local;
in vec2 v_size;
in vec4 v_radii;
in vec4 v_color;
in vec4 v_params; // blur, spread, inset, opacity
out vec4 fragColor;
float sdfRoundedBox(vec2 p, vec2 b, vec4 r) {
    vec2 rx = p.y > 0.0 ? r.wz : r.xy;
    float radius = p.x > 0.0 ? rx.y : rx.x;
    vec2 q = abs(p) - b + vec2(radius);
    return min(max(q.x, q.y), 0.0) + length(max(q, vec2(0.0))) - radius;
}
void main() {
    vec2 halfSize = v_size * 0.5;
    float blur = max(v_params.x, 0.5);
    float spread = v_params.y;
    float inset = v_params.z;
    float d = sdfRoundedBox(v_local - halfSize, halfSize, v_radii);
    float a = 0.0;
    if (inset > 0.5) {
        if (d > 0.0) discard;
        float sd = -d - spread;
        a = clamp(1.0 - smoothstep(-blur, blur, sd), 0.0, 1.0) * v_color.a;
    } else {
        float sd = d - spread;
        a = clamp(1.0 - smoothstep(-blur * 0.5, blur * 1.5, sd), 0.0, 1.0) * v_color.a;
    }
    fragColor = vec4(v_color.rgb * a, a);
}`;

const RECT_VERT = `#version 300 es
precision highp float;
uniform vec2 u_viewport;
uniform vec2 u_pan;
uniform float u_zoom;
layout(location = 0) in vec4 a_bounds;
layout(location = 1) in vec4 a_radii;
layout(location = 2) in vec4 a_fill;
layout(location = 3) in vec4 a_stroke;
layout(location = 4) in vec4 a_params; // stroke_w, opacity, rot, paint_kind
layout(location = 5) in vec4 a_meta;   // clip_idx, z_order, 0, 0
out vec2 v_local;
out vec2 v_world;
out vec2 v_size;
out vec4 v_radii;
out vec4 v_fill;
out vec4 v_stroke;
out vec4 v_params;
out vec4 v_meta;
void main() {
    vec2 corners[6] = vec2[6](
        vec2(0.0, 0.0), vec2(1.0, 0.0), vec2(1.0, 1.0),
        vec2(0.0, 0.0), vec2(1.0, 1.0), vec2(0.0, 1.0)
    );
    float pad = max(a_params.x, 1.5);
    vec2 uv = corners[gl_VertexID];
    vec2 size = a_bounds.zw;
    vec2 local = uv * (size + vec2(pad * 2.0)) - vec2(pad);
    vec2 center = a_bounds.xy + size * 0.5;
    vec2 rel = local - size * 0.5;
    float c = cos(a_params.z);
    float s = sin(a_params.z);
    vec2 world = center + vec2(rel.x * c - rel.y * s, rel.x * s + rel.y * c);
    vec2 screen = (world - u_pan) * u_zoom;
    vec2 ndc = vec2((screen.x / u_viewport.x) * 2.0 - 1.0, 1.0 - (screen.y / u_viewport.y) * 2.0);
    gl_Position = vec4(ndc, 0.0, 1.0);
    v_local = local;
    v_world = world;
    v_size = size;
    v_radii = a_radii;
    v_fill = a_fill;
    v_stroke = a_stroke;
    v_params = a_params;
    v_meta = a_meta;
}`;

const RECT_FRAG = `#version 300 es
precision highp float;
uniform int u_stop_count;
uniform vec4 u_stop_colors[16];
uniform float u_stop_pos[16];
uniform int u_clip_count;
uniform vec4 u_clip_bounds[16];
uniform vec4 u_clip_radii[16];
in vec2 v_local;
in vec2 v_world;
in vec2 v_size;
in vec4 v_radii;
in vec4 v_fill;
in vec4 v_stroke;
in vec4 v_params; // stroke_w, opacity, rot, paint_kind
in vec4 v_meta;   // clip_idx, z_order, 0, 0
out vec4 fragColor;
float sdfRoundedBox(vec2 p, vec2 b, vec4 r) {
    vec2 rx = p.y > 0.0 ? r.wz : r.xy;
    float radius = p.x > 0.0 ? rx.y : rx.x;
    vec2 q = abs(p) - b + vec2(radius);
    return min(max(q.x, q.y), 0.0) + length(max(q, vec2(0.0))) - radius;
}
vec4 sampleGradient(float t) {
    if (u_stop_count <= 0) return v_fill;
    if (u_stop_count == 1) return u_stop_colors[0];
    float tc = clamp(t, 0.0, 1.0);
    vec4 prev = u_stop_colors[0];
    float prevP = u_stop_pos[0];
    if (tc <= prevP) return prev;
    for (int i = 1; i < 16; i++) {
        if (i >= u_stop_count) break;
        vec4 cur = u_stop_colors[i];
        float curP = u_stop_pos[i];
        if (tc <= curP) {
            float span = max(curP - prevP, 0.0001);
            return mix(prev, cur, (tc - prevP) / span);
        }
        prev = cur;
        prevP = curP;
    }
    return prev;
}
vec4 evalFill(vec2 uv) {
    int kind = int(v_params.w + 0.5);
    if (kind == 2) return sampleGradient(uv.x);                                    // linear
    if (kind == 3) return sampleGradient(length(uv - vec2(0.5)) * 2.0);            // radial
    if (kind == 4) {                                                               // angular
        vec2 p = uv - vec2(0.5);
        return sampleGradient(atan(p.y, p.x) / 6.28318530718 + 0.5);
    }
    if (kind == 5) {                                                               // diamond
        vec2 p = abs(uv - vec2(0.5));
        return sampleGradient((p.x + p.y) * 2.0);
    }
    return v_fill;
}
void main() {
    float clipMask = 1.0;
    int clipIdx = v_meta.x < -0.5 ? -1 : int(v_meta.x + 0.5);
    if (clipIdx >= 0 && clipIdx < u_clip_count && clipIdx < 16) {
        vec4 cb = u_clip_bounds[clipIdx];
        vec2 ch = cb.zw * 0.5;
        float cd = sdfRoundedBox(v_world - (cb.xy + ch), ch, u_clip_radii[clipIdx]);
        clipMask = clamp(0.5 - cd / max(fwidth(cd), 0.75), 0.0, 1.0);
        if (clipMask <= 0.0) discard;
    }
    vec2 halfSize = v_size * 0.5;
    float d = sdfRoundedBox(v_local - halfSize, halfSize, v_radii);
    float aa = max(fwidth(d), 0.75);
    vec2 uv = clamp(v_local / max(v_size, vec2(1.0)), 0.0, 1.0);
    vec4 baseFill = evalFill(uv);
    float fillA = clamp(0.5 - d / aa, 0.0, 1.0) * baseFill.a * v_params.y * clipMask;
    vec4 col = vec4(baseFill.rgb * fillA, fillA);
    float sw = v_params.x;
    if (sw > 0.0 && v_stroke.a > 0.0) {
        float sd = abs(d + sw * 0.5) - sw * 0.5;
        float strokeA = clamp(0.5 - sd / aa, 0.0, 1.0) * v_stroke.a * v_params.y * clipMask;
        vec4 sCol = vec4(v_stroke.rgb * strokeA, strokeA);
        col = sCol + col * (1.0 - sCol.a);
    }
    fragColor = col;
}`;

const TEX_VERT = `#version 300 es
precision highp float;
uniform vec2 u_viewport;
uniform vec2 u_pan;
uniform float u_zoom;
uniform vec4 u_bounds; // x, y, w, h
out vec2 v_uv;
void main() {
    vec2 corners[6] = vec2[6](
        vec2(0.0, 0.0), vec2(1.0, 0.0), vec2(1.0, 1.0),
        vec2(0.0, 0.0), vec2(1.0, 1.0), vec2(0.0, 1.0)
    );
    vec2 uv = corners[gl_VertexID];
    vec2 world = u_bounds.xy + uv * u_bounds.zw;
    vec2 screen = (world - u_pan) * u_zoom;
    vec2 ndc = vec2((screen.x / u_viewport.x) * 2.0 - 1.0, 1.0 - (screen.y / u_viewport.y) * 2.0);
    gl_Position = vec4(ndc, 0.0, 1.0);
    v_uv = uv;
}`;

const TEX_FRAG = `#version 300 es
precision highp float;
uniform sampler2D u_tex;
uniform float u_opacity;
in vec2 v_uv;
out vec4 fragColor;
void main() {
    vec4 t = texture(u_tex, v_uv);
    fragColor = t * u_opacity;
}`;

/**
 * Multi-pass WebGL2 instanced renderer driven directly by `MRND` buffers:
 * 1) Drop/inner shadows pass (`SHADOW_VERT`/`SHADOW_FRAG`)
 * 2) Rounded/per-corner rects, strokes, multi-stop gradients, clip masks (`RECT_VERT`/`RECT_FRAG`)
 * 3) Textured glyph/image/pattern quad helper (`drawTextureQuad`)
 */
export class WebGl2SceneRenderer {
    /** @param {HTMLCanvasElement} canvas @param {{ preserveDrawingBuffer?: boolean }} [opts] */
    constructor(canvas, opts = {}) {
        const gl = canvas.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: !!opts.preserveDrawingBuffer });
        if (!gl) throw new Error('WebGL2 unavailable');
        this.gl = gl;

        // Shadow pipeline
        this.shadowProg = this._link(SHADOW_VERT, SHADOW_FRAG);
        this.shadowVao = gl.createVertexArray();
        this.shadowBuf = gl.createBuffer();
        this.sViewport = gl.getUniformLocation(this.shadowProg, 'u_viewport');
        this.sPan = gl.getUniformLocation(this.shadowProg, 'u_pan');
        this.sZoom = gl.getUniformLocation(this.shadowProg, 'u_zoom');
        gl.bindVertexArray(this.shadowVao);
        gl.bindBuffer(gl.ARRAY_BUFFER, this.shadowBuf);
        for (let loc = 0; loc < 4; loc++) {
            gl.enableVertexAttribArray(loc);
            gl.vertexAttribPointer(loc, 4, gl.FLOAT, false, SHADOW_STRIDE_FLOATS * 4, loc * 16);
            gl.vertexAttribDivisor(loc, 1);
        }

        // Rect/gradient/clip pipeline
        this.rectProg = this._link(RECT_VERT, RECT_FRAG);
        this.rectVao = gl.createVertexArray();
        this.rectBuf = gl.createBuffer();
        this.rViewport = gl.getUniformLocation(this.rectProg, 'u_viewport');
        this.rPan = gl.getUniformLocation(this.rectProg, 'u_pan');
        this.rZoom = gl.getUniformLocation(this.rectProg, 'u_zoom');
        this.rStopCount = gl.getUniformLocation(this.rectProg, 'u_stop_count');
        this.rStopColors = gl.getUniformLocation(this.rectProg, 'u_stop_colors[0]');
        this.rStopPos = gl.getUniformLocation(this.rectProg, 'u_stop_pos[0]');
        this.rClipCount = gl.getUniformLocation(this.rectProg, 'u_clip_count');
        this.rClipBounds = gl.getUniformLocation(this.rectProg, 'u_clip_bounds[0]');
        this.rClipRadii = gl.getUniformLocation(this.rectProg, 'u_clip_radii[0]');
        gl.bindVertexArray(this.rectVao);
        gl.bindBuffer(gl.ARRAY_BUFFER, this.rectBuf);
        for (let loc = 0; loc < 6; loc++) {
            gl.enableVertexAttribArray(loc);
            gl.vertexAttribPointer(loc, 4, gl.FLOAT, false, RECT_STRIDE_FLOATS * 4, loc * 16);
            gl.vertexAttribDivisor(loc, 1);
        }

        // Textured quad pipeline (glyphs / images / patterns)
        this.texProg = this._link(TEX_VERT, TEX_FRAG);
        this.texVao = gl.createVertexArray();
        this.tViewport = gl.getUniformLocation(this.texProg, 'u_viewport');
        this.tPan = gl.getUniformLocation(this.texProg, 'u_pan');
        this.tZoom = gl.getUniformLocation(this.texProg, 'u_zoom');
        this.tBounds = gl.getUniformLocation(this.texProg, 'u_bounds');
        this.tOpacity = gl.getUniformLocation(this.texProg, 'u_opacity');
        this.tSampler = gl.getUniformLocation(this.texProg, 'u_tex');

        gl.bindVertexArray(null);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        this.lastDrawCalls = 0;
        this.frame = 0;
        /** @type {Map<string, { tex: WebGLTexture, key: string, w: number, h: number, lastFrame: number }>} */
        this.texCache = new Map();
    }

    _compile(type, source) {
        const gl = this.gl;
        const shader = gl.createShader(type);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
            const log = gl.getShaderInfoLog(shader);
            gl.deleteShader(shader);
            throw new Error(`WebGL2 shader compile error: ${log}`);
        }
        return shader;
    }

    _link(vs, fs) {
        const gl = this.gl;
        const prog = gl.createProgram();
        gl.attachShader(prog, this._compile(gl.VERTEX_SHADER, vs));
        gl.attachShader(prog, this._compile(gl.FRAGMENT_SHADER, fs));
        gl.linkProgram(prog);
        if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
            const log = gl.getProgramInfoLog(prog);
            gl.deleteProgram(prog);
            throw new Error(`WebGL2 link error: ${log}`);
        }
        return prog;
    }

    /**
     * Draws an entire `MRND` scene batch (shadows + rects/gradients/clips) in up to 2 instanced draw calls.
     * @param {ReturnType<typeof decodeMrnd>} scene
     * @param {{ x: number, y: number, zoom: number, viewport_w: number, viewport_h: number }} camera
     */
    draw(scene, camera) {
        const gl = this.gl;
        let draws = 0;
        gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);

        if (scene.shadowCount > 0) {
            gl.useProgram(this.shadowProg);
            gl.uniform2f(this.sViewport, camera.viewport_w, camera.viewport_h);
            gl.uniform2f(this.sPan, camera.x, camera.y);
            gl.uniform1f(this.sZoom, camera.zoom);
            gl.bindVertexArray(this.shadowVao);
            gl.bindBuffer(gl.ARRAY_BUFFER, this.shadowBuf);
            gl.bufferData(gl.ARRAY_BUFFER, scene.shadows, gl.STREAM_DRAW);
            gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, scene.shadowCount);
            draws++;
        }

        if (scene.rectCount > 0) {
            gl.useProgram(this.rectProg);
            gl.uniform2f(this.rViewport, camera.viewport_w, camera.viewport_h);
            gl.uniform2f(this.rPan, camera.x, camera.y);
            gl.uniform1f(this.rZoom, camera.zoom);

            const stopCount = Math.min(scene.stopCount, 16);
            gl.uniform1i(this.rStopCount, stopCount);
            if (stopCount > 0) {
                const colors = new Float32Array(stopCount * 4);
                const pos = new Float32Array(stopCount);
                for (let i = 0; i < stopCount; i++) {
                    const base = i * STOP_STRIDE_FLOATS;
                    pos[i] = scene.gradientStops[base];
                    colors[i * 4] = scene.gradientStops[base + 4];
                    colors[i * 4 + 1] = scene.gradientStops[base + 5];
                    colors[i * 4 + 2] = scene.gradientStops[base + 6];
                    colors[i * 4 + 3] = scene.gradientStops[base + 7];
                }
                gl.uniform4fv(this.rStopColors, colors);
                gl.uniform1fv(this.rStopPos, pos);
            }

            const clipCount = Math.min(scene.clipCount, 16);
            gl.uniform1i(this.rClipCount, clipCount);
            if (clipCount > 0) {
                const bounds = new Float32Array(clipCount * 4);
                const radii = new Float32Array(clipCount * 4);
                for (let i = 0; i < clipCount; i++) {
                    const base = i * CLIP_STRIDE_FLOATS;
                    bounds.set(scene.clips.subarray(base, base + 4), i * 4);
                    radii.set(scene.clips.subarray(base + 4, base + 8), i * 4);
                }
                gl.uniform4fv(this.rClipBounds, bounds);
                gl.uniform4fv(this.rClipRadii, radii);
            }

            gl.bindVertexArray(this.rectVao);
            gl.bindBuffer(gl.ARRAY_BUFFER, this.rectBuf);
            gl.bufferData(gl.ARRAY_BUFFER, scene.rects, gl.STREAM_DRAW);
            gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, scene.rectCount);
            draws++;
        }

        gl.bindVertexArray(null);
        this.lastDrawCalls = draws;
    }

    /**
     * Draws a textured quad (glyph atlas page, rasterized vector, image, or pattern tile) in world space.
     * @param {WebGLTexture} texture
     * @param {[number, number, number, number]} bounds `[x, y, w, h]`
     * @param {{ x: number, y: number, zoom: number, viewport_w: number, viewport_h: number }} camera
     * @param {number} [opacity]
     */
    drawTextureQuad(texture, bounds, camera, opacity = 1.0) {
        const gl = this.gl;
        gl.useProgram(this.texProg);
        gl.uniform2f(this.tViewport, camera.viewport_w, camera.viewport_h);
        gl.uniform2f(this.tPan, camera.x, camera.y);
        gl.uniform1f(this.tZoom, camera.zoom);
        gl.uniform4f(this.tBounds, bounds[0], bounds[1], bounds[2], bounds[3]);
        gl.uniform1f(this.tOpacity, opacity);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.uniform1i(this.tSampler, 0);
        gl.bindVertexArray(this.texVao);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
        gl.bindVertexArray(null);
        this.lastDrawCalls++;
    }

    /**
     * Uploads an offscreen canvas into a cached WebGL2 texture (reuses the texture when `key` is unchanged).
     * @param {string} id
     * @param {string} key
     * @param {HTMLCanvasElement | OffscreenCanvas} source
     * @returns {WebGLTexture}
     */
    uploadCanvas(id, key, source) {
        const gl = this.gl;
        const existing = this.texCache.get(id);
        if (existing && existing.key === key) {
            existing.lastFrame = this.frame;
            return existing.tex;
        }
        const tex = existing ? existing.tex : gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
        gl.bindTexture(gl.TEXTURE_2D, null);
        this.texCache.set(id, { tex, key, w: source.width, h: source.height, lastFrame: this.frame });
        return tex;
    }

    /** Evicts cached textures unused for at least `maxAgeFrames`. */
    pruneTextures(maxAgeFrames = 60) {
        const cutoff = this.frame - maxAgeFrames;
        for (const [id, entry] of this.texCache) {
            if (entry.lastFrame < cutoff) {
                this.gl.deleteTexture(entry.tex);
                this.texCache.delete(id);
            }
        }
    }

    dispose() {
        const gl = this.gl;
        for (const entry of this.texCache.values()) gl.deleteTexture(entry.tex);
        this.texCache.clear();
        gl.deleteBuffer(this.shadowBuf);
        gl.deleteVertexArray(this.shadowVao);
        gl.deleteProgram(this.shadowProg);
        gl.deleteBuffer(this.rectBuf);
        gl.deleteVertexArray(this.rectVao);
        gl.deleteProgram(this.rectProg);
        gl.deleteVertexArray(this.texVao);
        gl.deleteProgram(this.texProg);
    }
}

/**
 * Initializes the optional pure Rust `wgpu::Surface` renderer bound to `canvas`
 * when the WASM package was built with `--features wgpu-web` (`node scripts/build-core.mjs --wgpu`).
 * Returns `null` if the WASM module does not export `WgpuSurfaceHandle`.
 * @param {HTMLCanvasElement} canvas
 * @param {any} wasmModule
 */
export async function createWgpuSurfaceBridge(canvas, wasmModule) {
    const Handle = wasmModule?.WgpuSurfaceHandle;
    if (!Handle || typeof Handle.create !== 'function') return null;
    const width = Math.max(1, Math.floor(canvas.width || canvas.clientWidth || 1));
    const height = Math.max(1, Math.floor(canvas.height || canvas.clientHeight || 1));
    const handle = await Handle.create(canvas, width, height);
    if (typeof handle.set_font_bytes === 'function') {
        try {
            const res = await fetch('/fonts/InterVariable.ttf');
            if (res.ok) {
                const buf = new Uint8Array(await res.arrayBuffer());
                handle.set_font_bytes(buf);
            }
        } catch {
            // Font fetch is best-effort; caller may supply font bytes later.
        }
    }
    const pendingImages = new Set();
    return {
        backend: 'wgpu-rust',
        backendName: typeof handle.backend === 'function' ? handle.backend() : 'webgpu',
        resize(w, h) {
            handle.resize(Math.max(1, Math.floor(w)), Math.max(1, Math.floor(h)));
        },
        hasImage(key) {
            return typeof handle.has_image === 'function' ? handle.has_image(key) : false;
        },
        uploadImage(key, w, h, rgba) {
            if (typeof handle.upload_image === 'function') {
                handle.upload_image(key, w, h, rgba);
            }
        },
        async preloadImage(src) {
            if (!src || pendingImages.has(src)) return false;
            if (typeof handle.has_image === 'function' && handle.has_image(src)) return true;
            if (typeof handle.upload_image !== 'function') return false;
            pendingImages.add(src);
            try {
                const res = await fetch(src);
                if (!res.ok) return false;
                const blob = await res.blob();
                const bmp = await createImageBitmap(blob);
                const off = new OffscreenCanvas(bmp.width, bmp.height);
                const ctx = off.getContext('2d');
                if (!ctx) return false;
                ctx.drawImage(bmp, 0, 0);
                const imgData = ctx.getImageData(0, 0, bmp.width, bmp.height);
                handle.upload_image(src, bmp.width, bmp.height, new Uint8Array(imgData.data.buffer));
                bmp.close?.();
                return true;
            } catch {
                return false;
            } finally {
                pendingImages.delete(src);
            }
        },
        setSceneSnapshot(docJson, pageId) {
            if (typeof handle.set_scene_snapshot === 'function') {
                handle.set_scene_snapshot(docJson, pageId);
                return true;
            }
            return false;
        },
        renderCached(camera) {
            if (typeof handle.render_cached_scene === 'function') {
                handle.render_cached_scene(JSON.stringify(camera));
                return true;
            }
            return false;
        },
        render(docHandle, pageId, camera) {
            handle.render_doc_page(docHandle, pageId, JSON.stringify(camera));
        },
        dispose() {
            pendingImages.clear();
            if (typeof handle.free === 'function') handle.free();
        },
    };
}

export { renderShaderWgsl };
