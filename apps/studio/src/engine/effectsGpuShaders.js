// Native WebGPU GPURenderPipeline module for Midas visual effects:
// (Squircle SDF, Blend If Luminance, Warp UV, Pattern Tile, 3D Lighting).
// Automatically compiles valid vs_main + fs_main pipelines when `navigator.gpu` is available;
// Canvas2D (`liveEffectsOverlay.js`) remains the graceful fallback when WebGPU is unavailable.

const FULLSCREEN_VERT = /* wgsl */ `
struct VertOut {
    @builtin(position) pos: vec4<f32>,
    @location(0) uv: vec2<f32>,
};
@vertex
fn vs_main(@builtin(vertex_index) idx: u32) -> VertOut {
    var positions = array<vec2<f32>, 3>(
        vec2<f32>(-1.0, -1.0),
        vec2<f32>(3.0, -1.0),
        vec2<f32>(-1.0, 3.0),
    );
    var out: VertOut;
    let p = positions[idx];
    out.pos = vec4<f32>(p, 0.0, 1.0);
    out.uv = vec2<f32>(p.x * 0.5 + 0.5, 0.5 - p.y * 0.5);
    return out;
}
`;

export const WGSL_EFFECT_SHADERS = {
    squircleSdf: /* wgsl */ `
${FULLSCREEN_VERT}
struct Params { size: vec2<f32>, radius: f32, smoothing: f32 };
@group(0) @binding(0) var<uniform> p: Params;

fn sdSquircle(pos: vec2<f32>, halfSize: vec2<f32>, r: f32, n: f32) -> f32 {
    let q = max(abs(pos) - halfSize + vec2<f32>(r), vec2<f32>(0.0));
    let lp = pow(pow(q.x, n) + pow(q.y, n), 1.0 / n);
    return lp - r;
}

@fragment
fn fs_main(@location(0) uv: vec2<f32>) -> @location(0) vec4<f32> {
    let pos = (uv - 0.5) * max(p.size, vec2<f32>(1.0));
    let exponent = mix(2.0, 5.0, clamp(p.smoothing / 100.0, 0.0, 1.0));
    let d = sdSquircle(pos, p.size * 0.5, p.radius, exponent);
    let alpha = 1.0 - smoothstep(-0.75, 0.75, d);
    return vec4<f32>(0.086, 0.467, 1.0, alpha);
}
`,
    blendIfLuminance: /* wgsl */ `
${FULLSCREEN_VERT}
struct BlendParams { minL: f32, maxL: f32, feather: f32, _pad: f32 };
@group(0) @binding(0) var<uniform> b: BlendParams;

@fragment
fn fs_main(@location(0) uv: vec2<f32>) -> @location(0) vec4<f32> {
    let lum = clamp(uv.x, 0.0, 1.0);
    let f = max(b.feather, 0.001);
    let lo = smoothstep(b.minL - f, b.minL + f, lum);
    let hi = 1.0 - smoothstep(b.maxL - f, b.maxL + f, lum);
    return vec4<f32>(vec3<f32>(lum), lo * hi);
}
`,
    warpUv: /* wgsl */ `
${FULLSCREEN_VERT}
struct WarpParams { bend: f32, style: f32, _p0: f32, _p1: f32 };
@group(0) @binding(0) var<uniform> w: WarpParams;

@fragment
fn fs_main(@location(0) uv: vec2<f32>) -> @location(0) vec4<f32> {
    let cx = uv.x - 0.5;
    let arc = (1.0 - 4.0 * cx * cx) * (w.bend / 100.0) * 0.35;
    let warpedY = select(uv.y - arc, uv.y + sin(uv.x * 6.2831853) * (w.bend / 100.0) * 0.15, w.style > 0.5);
    return vec4<f32>(uv.x, clamp(warpedY, 0.0, 1.0), 0.5, 1.0);
}
`,
    patternTile: /* wgsl */ `
${FULLSCREEN_VERT}
struct PatParams { scale: f32, gap: f32, mode: f32, _pad: f32 };
@group(0) @binding(0) var<uniform> pat: PatParams;

@fragment
fn fs_main(@location(0) uv: vec2<f32>) -> @location(0) vec4<f32> {
    let scaled = uv * max(1.0, pat.scale);
    let row = floor(scaled.y);
    let stagger = select(0.0, 0.5, pat.mode > 0.5 && (i32(row) % 2 == 1));
    let cell = fract(vec2<f32>(scaled.x + stagger, scaled.y));
    let inside = step(pat.gap, cell.x) * step(pat.gap, cell.y);
    return vec4<f32>(0.086, 0.467, 1.0, inside * 0.35);
}
`,
    lighting3d: /* wgsl */ `
${FULLSCREEN_VERT}
struct LightParams { dir: vec3<f32>, intensity: f32 };
@group(0) @binding(0) var<uniform> lp: LightParams;

@fragment
fn fs_main(@location(0) uv: vec2<f32>) -> @location(0) vec4<f32> {
    let n = normalize(vec3<f32>((uv.x - 0.5) * 2.0, (0.5 - uv.y) * 2.0, 1.0));
    let ndl = max(dot(n, normalize(lp.dir)), 0.0);
    let shade = 0.28 + ndl * lp.intensity;
    return vec4<f32>(vec3<f32>(0.56, 0.74, 0.94) * shade, 1.0);
}
`,
};

let gpuState = {
    checked: false,
    supported: false,
    device: null,
    format: 'bgra8unorm',
    modules: {},
    pipelines: {},
    canvas: null,
    context: null,
};

/**
 * Probes WebGPU (`navigator.gpu`), compiles all 5 WGSL modules, and builds real `GPURenderPipeline` instances.
 */
export async function initEffectsGpuShaders() {
    if (gpuState.checked) return gpuState;
    gpuState.checked = true;
    if (typeof navigator === 'undefined' || !navigator.gpu) return gpuState;
    try {
        const adapter = await navigator.gpu.requestAdapter();
        if (!adapter) return gpuState;
        const device = await adapter.requestDevice();
        if (!device) return gpuState;
        const format = navigator.gpu.getPreferredCanvasFormat?.() || 'bgra8unorm';
        gpuState.device = device;
        gpuState.format = format;

        const canvas = typeof document !== 'undefined' ? document.createElement('canvas') : null;
        const ctx = canvas?.getContext?.('webgpu') || null;
        if (ctx) {
            ctx.configure({ device, format, alphaMode: 'premultiplied' });
            gpuState.canvas = canvas;
            gpuState.context = ctx;
        }

        for (const [name, code] of Object.entries(WGSL_EFFECT_SHADERS)) {
            const module = device.createShaderModule({ label: `midas-${name}`, code });
            gpuState.modules[name] = module;
            gpuState.pipelines[name] = device.createRenderPipeline({
                label: `midas-pipeline-${name}`,
                layout: 'auto',
                vertex: { module, entryPoint: 'vs_main' },
                fragment: { module, entryPoint: 'fs_main', targets: [{ format }] },
                primitive: { topology: 'triangle-list' },
            });
        }
        gpuState.supported = true;
    } catch {
        gpuState.supported = false;
    }
    return gpuState;
}

/**
 * Executes a real WebGPU render pass for a named effect shader onto the offscreen WebGPU canvas.
 * Returns the canvas element on success, or `null` when WebGPU is unavailable (caller uses Canvas2D fallback).
 */
export function renderEffectPass(name, width = 256, height = 256, params = [0, 0, 0, 0]) {
    if (!gpuState.supported || !gpuState.device || !gpuState.context || !gpuState.canvas) return null;
    const pipeline = gpuState.pipelines[name];
    if (!pipeline) return null;

    const { device, context, canvas } = gpuState;
    canvas.width = Math.max(1, Math.round(width));
    canvas.height = Math.max(1, Math.round(height));

    const uniformData = new Float32Array(4);
    for (let i = 0; i < 4; i++) uniformData[i] = Number(params[i] ?? 0);
    const uniformBuf = device.createBuffer({
        size: 16,
        usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
    });
    device.queue.writeBuffer(uniformBuf, 0, uniformData);

    const bindGroup = device.createBindGroup({
        layout: pipeline.getBindGroupLayout(0),
        entries: [{ binding: 0, resource: { buffer: uniformBuf } }],
    });

    const encoder = device.createCommandEncoder();
    const pass = encoder.beginRenderPass({
        colorAttachments: [{
            view: context.getCurrentTexture().createView(),
            clearValue: { r: 0, g: 0, b: 0, a: 0 },
            loadOp: 'clear',
            storeOp: 'store',
        }],
    });
    pass.setPipeline(pipeline);
    pass.setBindGroup(0, bindGroup);
    pass.draw(3, 1, 0, 0);
    pass.end();
    device.queue.submit([encoder.finish()]);
    uniformBuf.destroy();
    return canvas;
}

export function getEffectsGpuStatus() {
    return {
        checked: gpuState.checked,
        supported: gpuState.supported,
        compiledShaders: Object.keys(gpuState.modules),
        builtPipelines: Object.keys(gpuState.pipelines),
        availableShaders: Object.keys(WGSL_EFFECT_SHADERS),
    };
}
