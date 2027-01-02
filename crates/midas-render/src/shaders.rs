//! WGSL shaders for WebGPU (primary) and naga-transpiled WebGL2 (fallback) pipelines (Fase 3).

/// Instanced SDF rounded/smoothed rectangle + gradient + stroke shader.
pub const RECT_SHADER_WGSL: &str = r#"
struct Camera {
    viewport: vec2<f32>,
    pan: vec2<f32>,
    zoom: f32,
    _pad: f32,
    _pad2: vec2<f32>,
};

@group(0) @binding(0) var<uniform> cam: Camera;

struct GradStop {
    stop_pos: vec4<f32>,   // x = stop pos (0..1)
    color: vec4<f32>,      // r, g, b, a (straight)
};

struct GradUniform {
    stops: array<GradStop, 256>,
};

@group(1) @binding(0) var<uniform> grads: GradUniform;

struct RectInstance {
    @location(0) bounds: vec4<f32>,     // x, y, w, h in world space
    @location(1) radii: vec4<f32>,      // tl, tr, br, bl
    @location(2) fill: vec4<f32>,       // r, g, b, a (straight)
    @location(3) stroke: vec4<f32>,     // r, g, b, a
    @location(4) params: vec4<f32>,     // stroke_width, opacity, rotation_rad, paint_kind
    @location(5) rmeta: vec4<f32>,      // clip_index, stop_start, stop_count, grad_angle_rad
};

struct VsOut {
    @builtin(position) pos: vec4<f32>,
    @location(0) local: vec2<f32>,
    @location(1) size: vec2<f32>,
    @location(2) radii: vec4<f32>,
    @location(3) fill: vec4<f32>,
    @location(4) stroke: vec4<f32>,
    @location(5) params: vec4<f32>,
    @location(6) rmeta: vec4<f32>,
};

@vertex
fn vs_main(@builtin(vertex_index) vid: u32, inst: RectInstance) -> VsOut {
    let corners = array<vec2<f32>, 6>(
        vec2<f32>(0.0, 0.0), vec2<f32>(1.0, 0.0), vec2<f32>(1.0, 1.0),
        vec2<f32>(0.0, 0.0), vec2<f32>(1.0, 1.0), vec2<f32>(0.0, 1.0),
    );
    let pad = max(inst.params.x, 1.5);
    let uv = corners[vid];
    let size = inst.bounds.zw;
    let local = uv * (size + vec2<f32>(pad * 2.0)) - vec2<f32>(pad);
    let center = inst.bounds.xy + size * 0.5;
    let rel = local - size * 0.5;
    let c = cos(inst.params.z);
    let s = sin(inst.params.z);
    let world = center + vec2<f32>(rel.x * c - rel.y * s, rel.x * s + rel.y * c);
    let screen = (world - cam.pan) * cam.zoom;
    let ndc = vec2<f32>(
        (screen.x / cam.viewport.x) * 2.0 - 1.0,
        1.0 - (screen.y / cam.viewport.y) * 2.0,
    );
    var out: VsOut;
    out.pos = vec4<f32>(ndc, 0.0, 1.0);
    out.local = local;
    out.size = size;
    out.radii = inst.radii;
    out.fill = inst.fill;
    out.stroke = inst.stroke;
    out.params = inst.params;
    out.rmeta = inst.rmeta;
    return out;
}

fn sdf_rounded_box(p: vec2<f32>, b: vec2<f32>, r: vec4<f32>) -> f32 {
    let rx = select(r.xy, r.wz, p.y > 0.0);
    let radius = clamp(select(rx.x, rx.y, p.x > 0.0), 0.0, min(b.x, b.y));
    let q = abs(p) - b + vec2<f32>(radius);
    return min(max(q.x, q.y), 0.0) + length(max(q, vec2<f32>(0.0))) - radius;
}

fn sample_gradient(start_i: u32, count_i: u32, t_raw: f32) -> vec4<f32> {
    let t = clamp(t_raw, 0.0, 1.0);
    let first = grads.stops[start_i];
    if (count_i <= 1u || t <= first.stop_pos.x) {
        return first.color;
    }
    var prev = first;
    for (var i: u32 = 1u; i < 16u; i = i + 1u) {
        if (i >= count_i) {
            break;
        }
        let cur = grads.stops[start_i + i];
        if (t <= cur.stop_pos.x) {
            let span = max(cur.stop_pos.x - prev.stop_pos.x, 0.0001);
            return mix(prev.color, cur.color, (t - prev.stop_pos.x) / span);
        }
        prev = cur;
    }
    return prev.color;
}

@fragment
fn fs_main(in: VsOut) -> @location(0) vec4<f32> {
    let half = in.size * 0.5;
    let d = sdf_rounded_box(in.local - half, half, in.radii);
    let aa = max(fwidth(d), 0.75);
    var fill_src = in.fill;
    let pkind = u32(in.params.w + 0.5);
    let stop_count = u32(max(in.rmeta.z, 0.0) + 0.5);
    if (stop_count > 0u && pkind >= 2u && pkind <= 5u) {
        let stop_start = u32(max(in.rmeta.y, 0.0) + 0.5);
        let uv = clamp(in.local / max(in.size, vec2<f32>(1.0)), vec2<f32>(0.0), vec2<f32>(1.0));
        let rel = uv - vec2<f32>(0.5);
        let ang = in.rmeta.w;
        var t = 0.0;
        if (pkind == 2u) {
            let dir = vec2<f32>(cos(ang), sin(ang));
            t = dot(rel, dir) + 0.5;
        } else if (pkind == 3u) {
            t = length(rel) * 2.0;
        } else if (pkind == 4u) {
            t = fract(atan2(rel.y, rel.x) / 6.2831853 + ang / 6.2831853 + 1.0);
        } else {
            t = (abs(rel.x) + abs(rel.y)) * 2.0;
        }
        fill_src = sample_gradient(stop_start, stop_count, t);
    }
    let fill_a = clamp(0.5 - d / aa, 0.0, 1.0) * fill_src.a * in.params.y;
    var col = vec4<f32>(fill_src.rgb * fill_a, fill_a);
    let sw = in.params.x;
    if (sw > 0.0 && in.stroke.a > 0.0) {
        let sd = abs(d + sw * 0.5) - sw * 0.5;
        let stroke_a = clamp(0.5 - sd / aa, 0.0, 1.0) * in.stroke.a * in.params.y;
        let s_col = vec4<f32>(in.stroke.rgb * stroke_a, stroke_a);
        col = s_col + col * (1.0 - s_col.a);
    }
    return col;
}
"#;

/// Instanced SDF drop/inner shadow shader.
pub const SHADOW_SHADER_WGSL: &str = r#"
struct Camera {
    viewport: vec2<f32>,
    pan: vec2<f32>,
    zoom: f32,
    _pad: f32,
    _pad2: vec2<f32>,
};

@group(0) @binding(0) var<uniform> cam: Camera;

struct ShadowInstance {
    @location(0) bounds: vec4<f32>,
    @location(1) radii: vec4<f32>,
    @location(2) color: vec4<f32>,
    @location(3) params: vec4<f32>, // blur, spread, inset(0/1), opacity
};

struct VsOut {
    @builtin(position) pos: vec4<f32>,
    @location(0) local: vec2<f32>,
    @location(1) size: vec2<f32>,
    @location(2) radii: vec4<f32>,
    @location(3) color: vec4<f32>,
    @location(4) params: vec4<f32>,
};

@vertex
fn vs_main(@builtin(vertex_index) vid: u32, inst: ShadowInstance) -> VsOut {
    let corners = array<vec2<f32>, 6>(
        vec2<f32>(0.0, 0.0), vec2<f32>(1.0, 0.0), vec2<f32>(1.0, 1.0),
        vec2<f32>(0.0, 0.0), vec2<f32>(1.0, 1.0), vec2<f32>(0.0, 1.0),
    );
    let blur = max(inst.params.x, 0.0);
    let spread = inst.params.y;
    let pad = blur * 2.0 + max(spread, 0.0) + 2.0;
    let uv = corners[vid];
    let size = inst.bounds.zw;
    let local = uv * (size + vec2<f32>(pad * 2.0)) - vec2<f32>(pad);
    let world = inst.bounds.xy + local;
    let screen = (world - cam.pan) * cam.zoom;
    let ndc = vec2<f32>(
        (screen.x / cam.viewport.x) * 2.0 - 1.0,
        1.0 - (screen.y / cam.viewport.y) * 2.0,
    );
    var out: VsOut;
    out.pos = vec4<f32>(ndc, 0.0, 1.0);
    out.local = local;
    out.size = size;
    out.radii = inst.radii;
    out.color = inst.color;
    out.params = inst.params;
    return out;
}

fn sdf_rounded_box(p: vec2<f32>, b: vec2<f32>, r: vec4<f32>) -> f32 {
    let rx = select(r.xy, r.wz, p.y > 0.0);
    let radius = clamp(select(rx.x, rx.y, p.x > 0.0), 0.0, min(b.x, b.y));
    let q = abs(p) - b + vec2<f32>(radius);
    return min(max(q.x, q.y), 0.0) + length(max(q, vec2<f32>(0.0))) - radius;
}

@fragment
fn fs_main(in: VsOut) -> @location(0) vec4<f32> {
    let half = in.size * 0.5;
    let spread = in.params.y;
    let dist = sdf_rounded_box(in.local - half, half + vec2<f32>(spread), in.radii);
    let sigma = max(in.params.x * 0.5, 0.5);
    let a = clamp(0.5 - dist / (sigma * 2.0), 0.0, 1.0) * in.color.a * in.params.w;
    return vec4<f32>(in.color.rgb * a, a);
}
"#;

/// Dynamic glyph atlas textured quad shader (premultiplied alpha).
pub const GLYPH_SHADER_WGSL: &str = r#"
struct Camera {
    viewport: vec2<f32>,
    pan: vec2<f32>,
    zoom: f32,
    _pad: f32,
    _pad2: vec2<f32>,
};

@group(0) @binding(0) var<uniform> cam: Camera;
@group(1) @binding(0) var glyph_tex: texture_2d<f32>;
@group(1) @binding(1) var glyph_samp: sampler;

struct GlyphInstance {
    @location(0) bounds: vec4<f32>,   // x, y, w, h in world space
    @location(1) uv_rect: vec4<f32>,  // u0, v0, u1, v1 in atlas space
    @location(2) color: vec4<f32>,    // r, g, b, a (straight)
};

struct VsOut {
    @builtin(position) pos: vec4<f32>,
    @location(0) uv: vec2<f32>,
    @location(1) color: vec4<f32>,
};

@vertex
fn vs_main(@builtin(vertex_index) vid: u32, inst: GlyphInstance) -> VsOut {
    let corners = array<vec2<f32>, 6>(
        vec2<f32>(0.0, 0.0), vec2<f32>(1.0, 0.0), vec2<f32>(1.0, 1.0),
        vec2<f32>(0.0, 0.0), vec2<f32>(1.0, 1.0), vec2<f32>(0.0, 1.0),
    );
    let corner = corners[vid];
    let world = inst.bounds.xy + corner * inst.bounds.zw;
    let screen = (world - cam.pan) * cam.zoom;
    let ndc = vec2<f32>(
        (screen.x / cam.viewport.x) * 2.0 - 1.0,
        1.0 - (screen.y / cam.viewport.y) * 2.0,
    );
    var out: VsOut;
    out.pos = vec4<f32>(ndc, 0.0, 1.0);
    out.uv = mix(inst.uv_rect.xy, inst.uv_rect.zw, corner);
    out.color = inst.color;
    return out;
}

@fragment
fn fs_main(in: VsOut) -> @location(0) vec4<f32> {
    let mask = textureSample(glyph_tex, glyph_samp, in.uv).r;
    let a = mask * in.color.a;
    return vec4<f32>(in.color.rgb * a, a);
}
"#;

/// Tessellated vector path / stroke shader (premultiplied vertex colors).
pub const PATH_SHADER_WGSL: &str = r#"
struct Camera {
    viewport: vec2<f32>,
    pan: vec2<f32>,
    zoom: f32,
    _pad: f32,
    _pad2: vec2<f32>,
};

@group(0) @binding(0) var<uniform> cam: Camera;

struct PathVertex {
    @location(0) pos: vec2<f32>,
    @location(1) color: vec4<f32>,
};

struct VsOut {
    @builtin(position) pos: vec4<f32>,
    @location(0) color: vec4<f32>,
};

@vertex
fn vs_main(v: PathVertex) -> VsOut {
    let screen = (v.pos - cam.pan) * cam.zoom;
    let ndc = vec2<f32>(
        (screen.x / cam.viewport.x) * 2.0 - 1.0,
        1.0 - (screen.y / cam.viewport.y) * 2.0,
    );
    var out: VsOut;
    out.pos = vec4<f32>(ndc, 0.0, 1.0);
    out.color = v.color;
    return out;
}

@fragment
fn fs_main(in: VsOut) -> @location(0) vec4<f32> {
    return in.color;
}
"#;

/// Instanced textured image quad shader (straight RGB sampled, premultiplied output).
pub const IMAGE_SHADER_WGSL: &str = r#"
struct Camera {
    viewport: vec2<f32>,
    pan: vec2<f32>,
    zoom: f32,
    _pad: f32,
    _pad2: vec2<f32>,
};

@group(0) @binding(0) var<uniform> cam: Camera;
@group(1) @binding(0) var img_tex: texture_2d<f32>;
@group(1) @binding(1) var img_samp: sampler;

struct ImageInstance {
    @location(0) bounds: vec4<f32>,   // x, y, w, h in world space
    @location(1) uv_rect: vec4<f32>,  // u0, v0, u1, v1
    @location(2) tint: vec4<f32>,     // r, g, b, opacity
};

struct VsOut {
    @builtin(position) pos: vec4<f32>,
    @location(0) uv: vec2<f32>,
    @location(1) tint: vec4<f32>,
};

@vertex
fn vs_main(@builtin(vertex_index) vid: u32, inst: ImageInstance) -> VsOut {
    let corners = array<vec2<f32>, 6>(
        vec2<f32>(0.0, 0.0), vec2<f32>(1.0, 0.0), vec2<f32>(1.0, 1.0),
        vec2<f32>(0.0, 0.0), vec2<f32>(1.0, 1.0), vec2<f32>(0.0, 1.0),
    );
    let corner = corners[vid];
    let world = inst.bounds.xy + corner * inst.bounds.zw;
    let screen = (world - cam.pan) * cam.zoom;
    let ndc = vec2<f32>(
        (screen.x / cam.viewport.x) * 2.0 - 1.0,
        1.0 - (screen.y / cam.viewport.y) * 2.0,
    );
    var out: VsOut;
    out.pos = vec4<f32>(ndc, 0.0, 1.0);
    out.uv = mix(inst.uv_rect.xy, inst.uv_rect.zw, corner);
    out.tint = inst.tint;
    return out;
}

@fragment
fn fs_main(in: VsOut) -> @location(0) vec4<f32> {
    let tex = textureSample(img_tex, img_samp, in.uv);
    let rgb = tex.rgb * in.tint.rgb;
    let a = tex.a * in.tint.a;
    return vec4<f32>(rgb * a, a);
}
"#;

/// Instanced editor overlay shader (selection boxes, handles, snap guides, rulers).
pub const OVERLAY_SHADER_WGSL: &str = r#"
struct Camera {
    viewport: vec2<f32>,
    pan: vec2<f32>,
    zoom: f32,
    _pad: f32,
    _pad2: vec2<f32>,
};

@group(0) @binding(0) var<uniform> cam: Camera;

struct OverlayInstance {
    @location(0) bounds: vec4<f32>,   // x, y, w, h in world space
    @location(1) color: vec4<f32>,    // r, g, b, a (straight)
    @location(2) params: vec4<f32>,   // stroke_px, radius_px, filled(0/1), opacity
};

struct VsOut {
    @builtin(position) pos: vec4<f32>,
    @location(0) local_px: vec2<f32>,
    @location(1) size_px: vec2<f32>,
    @location(2) color: vec4<f32>,
    @location(3) params: vec4<f32>,
};

@vertex
fn vs_main(@builtin(vertex_index) vid: u32, inst: OverlayInstance) -> VsOut {
    let corners = array<vec2<f32>, 6>(
        vec2<f32>(0.0, 0.0), vec2<f32>(1.0, 0.0), vec2<f32>(1.0, 1.0),
        vec2<f32>(0.0, 0.0), vec2<f32>(1.0, 1.0), vec2<f32>(0.0, 1.0),
    );
    let uv = corners[vid];
    let size_px = max(inst.bounds.zw * cam.zoom, vec2<f32>(1.0));
    let pad = max(inst.params.x, 1.0);
    let local_px = uv * (size_px + vec2<f32>(pad * 2.0)) - vec2<f32>(pad);
    let origin_px = (inst.bounds.xy - cam.pan) * cam.zoom;
    let screen = origin_px + local_px;
    let ndc = vec2<f32>(
        (screen.x / cam.viewport.x) * 2.0 - 1.0,
        1.0 - (screen.y / cam.viewport.y) * 2.0,
    );
    var out: VsOut;
    out.pos = vec4<f32>(ndc, 0.0, 1.0);
    out.local_px = local_px;
    out.size_px = size_px;
    out.color = inst.color;
    out.params = inst.params;
    return out;
}

@fragment
fn fs_main(in: VsOut) -> @location(0) vec4<f32> {
    let half = in.size_px * 0.5;
    let r = min(in.params.y, min(half.x, half.y));
    let q = abs(in.local_px - half) - half + vec2<f32>(r);
    let d = min(max(q.x, q.y), 0.0) + length(max(q, vec2<f32>(0.0))) - r;
    let aa = max(fwidth(d), 0.75);
    let filled = in.params.z > 0.5;
    var cov = 0.0;
    if (filled) {
        cov = clamp(0.5 - d / aa, 0.0, 1.0);
    } else {
        let sw = max(in.params.x, 1.0);
        let sd = abs(d + sw * 0.5) - sw * 0.5;
        cov = clamp(0.5 - sd / aa, 0.0, 1.0);
    }
    let a = cov * in.color.a * in.params.w;
    return vec4<f32>(in.color.rgb * a, a);
}
"#;
