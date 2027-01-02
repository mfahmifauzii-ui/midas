// Native WGSL shader modules for Midas visual effects (3D Lighting, Warp, Squircle SDF, Pattern, Blend If).
// Compiles cleanly when WebGPU (`navigator.gpu`) is available; Canvas2D overlay remains the fallback.

export const WGSL_EFFECT_SHADERS = {
    squircleSdf: /* wgsl */ `
struct Params { size: vec2<f32>, radius: f32, smoothing: f32 };
@group(0) @binding(0) var<uniform> p: Params;

fn sdSquircle(pos: vec2<f32>, halfSize: vec2<f32>, r: f32, n: f32) -> f32 {
    let q = max(abs(pos) - halfSize + vec2<f32>(r), vec2<f32>(0.0));
    let lp = pow(pow(q.x, n) + pow(q.y, n), 1.0 / n);
    return lp - r;
}

@fragment
fn fs_main(@location(0) uv: vec2<f32>) -> @location(0) vec4<f32> {
    let pos = (uv - 0.5) * p.size;
    let exponent = mix(2.0, 5.0, clamp(p.smoothing / 100.0, 0.0, 1.0));
    let d = sdSquircle(pos, p.size * 0.5, p.radius, exponent);
    let alpha = 1.0 - smoothstep(-0.75, 0.75, d);
    return vec4<f32>(0.086, 0.467, 1.0, alpha);
}
`,
    blendIfLuminance: /* wgsl */ `
struct BlendParams { minL: f32, maxL: f32, feather: f32, _pad: f32 };
@group(0) @binding(0) var<uniform> b: BlendParams;

@fragment
fn fs_main(@location(0) color: vec4<f32>) -> @location(0) vec4<f32> {
    let lum = dot(color.rgb, vec3<f32>(0.2126, 0.7152, 0.0722));
    let lo = smoothstep(b.minL - b.feather, b.minL + b.feather, lum);
    let hi = 1.0 - smoothstep(b.maxL - b.feather, b.maxL + b.feather, lum);
    return vec4<f32>(color.rgb, color.a * lo * hi);
}
`,
    warpUv: /* wgsl */ `
struct WarpParams { bend: f32, style: f32, _p0: f32, _p1: f32 };
@group(0) @binding(0) var<uniform> w: WarpParams;

@fragment
fn fs_main(@location(0) uv: vec2<f32>) -> @location(0) vec2<f32> {
    let cx = uv.x - 0.5;
    let arc = (1.0 - 4.0 * cx * cx) * (w.bend / 100.0) * 0.35;
    if (w.style > 0.5) {
        return vec2<f32>(uv.x, uv.y + sin(uv.x * 6.2831853) * (w.bend / 100.0) * 0.15);
    }
    return vec2<f32>(uv.x, uv.y - arc);
}
`,
    patternTile: /* wgsl */ `
struct PatParams { scale: f32, gap: f32, mode: f32, _pad: f32 };
@group(0) @binding(0) var<uniform> pat: PatParams;

@fragment
fn fs_main(@location(0) uv: vec2<f32>) -> @location(0) vec4<f32> {
    let scaled = uv * max(1.0, pat.scale);
    let row = floor(scaled.y);
    let stagger = select(0.0, 0.5, pat.mode > 0.5 && (i32(row) % 2 == 1));
    let cell = fract(vec2<f32>(scaled.x + stagger, scaled.y));
    let inside = step(pat.gap, cell.x) * step(pat.gap, cell.y);
    return vec4<f32>(0.086, 0.467, 1.0, inside * 0.25);
}
`,
    lighting3d: /* wgsl */ `
struct LightParams { dir: vec3<f32>, intensity: f32 };
@group(0) @binding(0) var<uniform> lp: LightParams;

@fragment
fn fs_main(@location(0) normal: vec3<f32>, @location(1) albedo: vec3<f32>) -> @location(0) vec4<f32> {
    let ndl = max(dot(normalize(normal), normalize(lp.dir)), 0.0);
    let shade = 0.28 + ndl * lp.intensity;
    return vec4<f32>(albedo * shade, 1.0);
}
`,
};

let gpuState = { checked: false, supported: false, modules: {} };

/**
 * Probes WebGPU (`navigator.gpu`) and compiles the WGSL effect shaders when available.
 */
export async function initEffectsGpuShaders() {
    if (gpuState.checked) return gpuState;
    gpuState.checked = true;
    if (typeof navigator === 'undefined' || !navigator.gpu) {
        return gpuState;
    }
    try {
        const adapter = await navigator.gpu.requestAdapter();
        if (!adapter) return gpuState;
        const device = await adapter.requestDevice();
        if (!device) return gpuState;
        for (const [name, code] of Object.entries(WGSL_EFFECT_SHADERS)) {
            gpuState.modules[name] = device.createShaderModule({ label: `midas-${name}`, code });
        }
        gpuState.supported = true;
    } catch {
        gpuState.supported = false;
    }
    return gpuState;
}

export function getEffectsGpuStatus() {
    return {
        checked: gpuState.checked,
        supported: gpuState.supported,
        compiledShaders: Object.keys(gpuState.modules),
        availableShaders: Object.keys(WGSL_EFFECT_SHADERS),
    };
}
