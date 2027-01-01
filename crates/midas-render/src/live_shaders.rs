//! Live GPU Shaders (Fase 4):
//! - 14 built-in procedural WGSL shader fills
//! - Custom WGSL validator + automatic `struct Params` uniform → UI slider extractor
//! - All uniform parameters support binding to Variables (NO Local Styles)
use serde::Serialize;

#[derive(Debug, Clone, Serialize)]
pub struct BuiltinShader {
    pub id: &'static str,
    pub label: &'static str,
    pub category: &'static str,
    pub wgsl: &'static str,
}

macro_rules! shader_entry {
    ($id:expr, $label:expr, $cat:expr, $body:expr) => {
        BuiltinShader {
            id: $id,
            label: $label,
            category: $cat,
            wgsl: concat!(
                "struct Params {\n",
                "    // @min 0.0 @max 10.0 @default 1.0\n",
                "    speed: f32,\n",
                "    // @min 0.1 @max 16.0 @default 4.0\n",
                "    scale: f32,\n",
                "    // @min 0.0 @max 1.0 @default 0.5\n",
                "    intensity: f32,\n",
                "    time: f32,\n",
                "};\n",
                "@group(0) @binding(0) var<uniform> params: Params;\n",
                "@fragment\nfn fs_main(@location(0) uv: vec2<f32>) -> @location(0) vec4<f32> {\n",
                $body,
                "\n}\n"
            ),
        }
    };
}

/// 14 built-in procedural GPU shader fills.
pub const BUILTIN_SHADERS: [BuiltinShader; 14] = [
    shader_entry!("mesh-gradient", "Mesh Gradient", "gradient", "    let w = sin(uv.x * params.scale + params.time * params.speed) * 0.5 + 0.5;\n    return vec4<f32>(w, uv.y, 1.0 - w * 0.5, 1.0);"),
    shader_entry!("aurora", "Aurora", "atmosphere", "    let b = sin(uv.x * params.scale + sin(uv.y * 4.0 + params.time * params.speed)) * 0.5 + 0.5;\n    return vec4<f32>(0.1 * b, 0.85 * b, 0.65, 1.0);"),
    shader_entry!("plasma", "Plasma", "abstract", "    let v = sin(uv.x * params.scale + params.time) + sin(uv.y * params.scale - params.time);\n    return vec4<f32>(0.5 + 0.5 * sin(v), 0.5 + 0.5 * sin(v + 2.0), 0.5 + 0.5 * sin(v + 4.0), 1.0);"),
    shader_entry!("liquid-marble", "Liquid Marble", "organic", "    let t = sin(uv.x * params.scale + cos(uv.y * params.scale + params.time * params.speed));\n    let g = 0.5 + 0.5 * t;\n    return vec4<f32>(g, g * 0.92, g * 0.85, 1.0);"),
    shader_entry!("starfield", "Starfield", "space", "    let h = fract(sin(dot(floor(uv * params.scale * 16.0), vec2<f32>(12.9898, 78.233))) * 43758.5453);\n    let s = smoothstep(0.985, 1.0, h) * params.intensity;\n    return vec4<f32>(vec3<f32>(s) + vec3<f32>(0.02, 0.03, 0.07), 1.0);"),
    shader_entry!("perlin-noise", "Perlin Noise", "noise", "    let n = fract(sin(dot(uv * params.scale, vec2<f32>(127.1, 311.7))) * 43758.5453);\n    return vec4<f32>(vec3<f32>(n * params.intensity), 1.0);"),
    shader_entry!("voronoi", "Voronoi Cells", "geometric", "    let f = fract(uv * params.scale) - vec2<f32>(0.5);\n    let d = length(f);\n    return vec4<f32>(vec3<f32>(smoothstep(0.0, 0.7, d) * params.intensity), 1.0);"),
    shader_entry!("halftone", "Halftone Dots", "pattern", "    let f = fract(uv * params.scale * 6.0) - vec2<f32>(0.5);\n    let dot_m = step(length(f), 0.35 * params.intensity);\n    return vec4<f32>(vec3<f32>(dot_m), 1.0);"),
    shader_entry!("chromatic-waves", "Chromatic Waves", "abstract", "    let r = sin((uv.x + 0.02) * params.scale + params.time) * 0.5 + 0.5;\n    let g = sin(uv.x * params.scale + params.time) * 0.5 + 0.5;\n    let b = sin((uv.x - 0.02) * params.scale + params.time) * 0.5 + 0.5;\n    return vec4<f32>(r, g, b, 1.0);"),
    shader_entry!("caustics", "Caustics", "water", "    let c = abs(sin(uv.x * params.scale + params.time) * cos(uv.y * params.scale - params.time));\n    return vec4<f32>(0.1 + 0.4 * c, 0.5 + 0.45 * c, 0.9, 1.0);"),
    shader_entry!("fractal-grid", "Fractal Grid", "geometric", "    let g = abs(fract(uv * params.scale) - vec2<f32>(0.5));\n    let line = step(0.45, max(g.x, g.y)) * params.intensity;\n    return vec4<f32>(0.08, 0.5 * line, line, 1.0);"),
    shader_entry!("silk-ribbons", "Silk Ribbons", "gradient", "    let s = sin(uv.y * params.scale + sin(uv.x * 3.0 + params.time * params.speed)) * 0.5 + 0.5;\n    return vec4<f32>(0.85 * s, 0.45, 0.95 - 0.4 * s, 1.0);"),
    shader_entry!("grainy-glow", "Grainy Glow", "atmosphere", "    let d = 1.0 - length(uv - vec2<f32>(0.5)) * 1.6;\n    let g = clamp(d, 0.0, 1.0) * params.intensity;\n    return vec4<f32>(g * 0.35, g * 0.55, g, 1.0);"),
    shader_entry!("neon-contours", "Neon Contours", "geometric", "    let r = length(uv - vec2<f32>(0.5)) * params.scale;\n    let ring = abs(sin(r * 3.14159 - params.time * params.speed));\n    let line = smoothstep(0.92, 1.0, ring) * params.intensity;\n    return vec4<f32>(line, 0.2 * line, 0.9 * line + 0.08, 1.0);"),
];

#[derive(Debug, Clone, Serialize, PartialEq)]
pub struct UniformParam {
    pub name: String,
    pub wgsl_type: String,
    pub min: f32,
    pub max: f32,
    pub default: f32,
    pub variable_type: &'static str,
}

#[derive(Debug, Clone, Serialize)]
pub struct ShaderValidation {
    pub valid: bool,
    pub errors: Vec<String>,
    pub uniforms: Vec<UniformParam>,
}

/// Maximum loop iterations allowed inside a user-authored custom WGSL shader (mirrors Bleed safety guard).
pub const CUSTOM_SHADER_LOOP_BUDGET: u32 = 4096;

/// Instruments `for`/`while`/`loop` blocks in custom WGSL with a monotonic guard counter so a GPU hang cannot occur.
pub fn instrument_loop_budget(wgsl: &str) -> String {
    let mut has_loop = false;
    for kw in ["loop {", "loop{", "while ", "while(", "for ", "for("] {
        if wgsl.contains(kw) {
            has_loop = true;
            break;
        }
    }
    if !has_loop {
        return wgsl.to_string();
    }
    let mut out = String::with_capacity(wgsl.len() + 128);
    out.push_str(&format!("const MIDAS_LOOP_BUDGET: u32 = {CUSTOM_SHADER_LOOP_BUDGET}u;\n"));
    let mut guard_idx: u32 = 0;
    for line in wgsl.lines() {
        let trimmed = line.trim_start();
        let is_loop_head = (trimmed.starts_with("for ") || trimmed.starts_with("for(") || trimmed.starts_with("while ") || trimmed.starts_with("while(") || trimmed.starts_with("loop ") || trimmed.starts_with("loop{"))
            && trimmed.contains('{');
        if is_loop_head {
            let var = format!("_mlg_{guard_idx}");
            guard_idx += 1;
            out.push_str(&format!("var {var}: u32 = 0u;\n"));
            if let Some(pos) = line.find('{') {
                out.push_str(&line[..=pos]);
                out.push_str(&format!(" {var} += 1u; if ({var} > MIDAS_LOOP_BUDGET) {{ break; }} "));
                out.push_str(&line[pos + 1..]);
                out.push('\n');
                continue;
            }
        }
        out.push_str(line);
        out.push('\n');
    }
    out
}

/// Validates a custom WGSL shader source and extracts `struct Params { ... }` fields as UI slider descriptors.
pub fn validate_and_extract_uniforms(wgsl: &str) -> ShaderValidation {
    let mut errors = Vec::new();
    let mut uniforms = Vec::new();

    if !wgsl.contains("@fragment") && !wgsl.contains("@vertex") && !wgsl.contains("@compute") {
        errors.push("Shader must declare at least one entry point (@fragment, @vertex, or @compute).".into());
    }
    let open_b = wgsl.chars().filter(|&c| c == '{').count();
    let close_b = wgsl.chars().filter(|&c| c == '}').count();
    if open_b != close_b {
        errors.push(format!("Unbalanced braces: {open_b} '{{' vs {close_b} '}}'."));
    }
    if (wgsl.contains("loop {") || wgsl.contains("loop{")) && !wgsl.contains("break") {
        errors.push("Unbounded `loop { ... }` must include a `break` statement.".into());
    }

    if let Some(start) = wgsl.find("struct Params") {
        if let Some(b_start) = wgsl[start..].find('{') {
            let after = &wgsl[start + b_start + 1..];
            if let Some(b_end) = after.find('}') {
                let (mut min_v, mut max_v, mut def_v) = (0.0f32, 1.0f32, 0.5f32);
                for raw in after[..b_end].lines() {
                    let line = raw.trim();
                    if line.starts_with("//") {
                        let parse_tag = |tag: &str| -> Option<f32> {
                            let idx = line.find(tag)?;
                            line[idx + tag.len()..].split_whitespace().next()?.parse().ok()
                        };
                        if let Some(v) = parse_tag("@min") { min_v = v; }
                        if let Some(v) = parse_tag("@max") { max_v = v; }
                        if let Some(v) = parse_tag("@default") { def_v = v; }
                        continue;
                    }
                    let clean = line.trim_end_matches(',').trim();
                    if clean.is_empty() {
                        continue;
                    }
                    if let Some((name, ty)) = clean.split_once(':') {
                        let name = name.trim().to_string();
                        let ty = ty.trim().to_string();
                        let var_type = if ty.starts_with("vec4") || ty.starts_with("vec3") {
                            "color"
                        } else {
                            "number"
                        };
                        uniforms.push(UniformParam {
                            name,
                            wgsl_type: ty,
                            min: min_v,
                            max: max_v,
                            default: def_v,
                            variable_type: var_type,
                        });
                        min_v = 0.0;
                        max_v = 1.0;
                        def_v = 0.5;
                    }
                }
            }
        }
    }

    ShaderValidation { valid: errors.is_empty(), errors, uniforms }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn exposes_14_builtin_shaders_and_validates_all() {
        assert_eq!(BUILTIN_SHADERS.len(), 14);
        for s in &BUILTIN_SHADERS {
            let v = validate_and_extract_uniforms(s.wgsl);
            assert!(v.valid, "shader {} invalid: {:?}", s.id, v.errors);
            assert!(v.uniforms.len() >= 3, "shader {} missing uniforms", s.id);
        }
    }

    #[test]
    fn rejects_invalid_wgsl_and_extracts_slider_bounds() {
        let bad = validate_and_extract_uniforms("fn nope() {");
        assert!(!bad.valid);
        assert!(bad.errors.len() >= 2);
        let good = validate_and_extract_uniforms(
            "struct Params {\n// @min 0.0 @max 5.0 @default 2.5\namount: f32,\ntint: vec4<f32>,\n};\n@fragment fn fs_main() -> @location(0) vec4<f32> { return vec4<f32>(1.0); }",
        );
        assert!(good.valid);
        assert_eq!(good.uniforms[0].name, "amount");
        assert_eq!(good.uniforms[0].max, 5.0);
        assert_eq!(good.uniforms[0].default, 2.5);
        assert_eq!(good.uniforms[1].variable_type, "color");
    }

    #[test]
    fn rejects_unbounded_loop_and_instruments_budget() {
        let infinite = "@fragment fn fs_main() -> @location(0) vec4<f32> { loop { } return vec4<f32>(1.0); }";
        let v = validate_and_extract_uniforms(infinite);
        assert!(!v.valid);
        assert!(v.errors.iter().any(|e| e.contains("break")));

        let src = "@fragment fn fs_main() -> @location(0) vec4<f32> {\nfor (var i = 0; i < 10; i++) {\n}\nreturn vec4<f32>(1.0);\n}";
        let inst = instrument_loop_budget(src);
        assert!(inst.contains("MIDAS_LOOP_BUDGET: u32 = 4096u;"));
        assert!(inst.contains("if (_mlg_0 > MIDAS_LOOP_BUDGET) { break; }"));
    }
}
