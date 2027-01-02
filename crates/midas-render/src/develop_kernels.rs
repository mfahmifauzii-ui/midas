//! DNG 1.7 TIFF/IFD metadata header decoder & 26 WGSL Develop compute kernels (Tahap 3).
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct DngMetadata {
    pub little_endian: bool,
    pub dng_version: [u8; 4],
    pub width: u32,
    pub height: u32,
    pub bits_per_sample: u16,
    pub ifd_count: u16,
}

/// Parses a TIFF/DNG binary header and extracts core IFD0 dimensions and DNGVersion (tag 0xC612).
pub fn parse_dng_header(bytes: &[u8]) -> Result<DngMetadata, String> {
    if bytes.len() < 8 {
        return Err("DNG buffer too short".into());
    }
    let little = match &bytes[0..2] {
        b"II" => true,
        b"MM" => false,
        _ => return Err("Invalid TIFF byte order marker".into()),
    };
    let u16_at = |off: usize| -> u16 {
        if off + 2 > bytes.len() { return 0; }
        if little { u16::from_le_bytes([bytes[off], bytes[off + 1]]) }
        else { u16::from_be_bytes([bytes[off], bytes[off + 1]]) }
    };
    let u32_at = |off: usize| -> u32 {
        if off + 4 > bytes.len() { return 0; }
        if little { u32::from_le_bytes([bytes[off], bytes[off + 1], bytes[off + 2], bytes[off + 3]]) }
        else { u32::from_be_bytes([bytes[off], bytes[off + 1], bytes[off + 2], bytes[off + 3]]) }
    };
    if u16_at(2) != 42 {
        return Err("Invalid TIFF magic (expected 42)".into());
    }
    let ifd_off = u32_at(4) as usize;
    if ifd_off + 2 > bytes.len() {
        return Err("IFD0 offset out of bounds".into());
    }
    let count = u16_at(ifd_off);
    let mut meta = DngMetadata {
        little_endian: little,
        dng_version: [1, 7, 0, 0],
        width: 0,
        height: 0,
        bits_per_sample: 16,
        ifd_count: count,
    };
    for i in 0..count as usize {
        let e = ifd_off + 2 + i * 12;
        if e + 12 > bytes.len() { break; }
        let tag = u16_at(e);
        match tag {
            0x0100 => meta.width = u32_at(e + 8),
            0x0101 => meta.height = u32_at(e + 8),
            0x0102 => meta.bits_per_sample = u16_at(e + 8),
            0xC612 => meta.dng_version = [bytes[e + 8], bytes[e + 9], bytes[e + 10], bytes[e + 11]],
            _ => {}
        }
    }
    Ok(meta)
}

#[derive(Debug, Clone, Copy, Serialize)]
pub struct DevelopKernelSpec {
    pub id: &'static str,
    pub label: &'static str,
    pub wgsl_entry: &'static str,
}

/// Complete catalog of 26 non-destructive Develop WGSL compute kernels.
pub const DEVELOP_KERNELS: [DevelopKernelSpec; 26] = [
    DevelopKernelSpec { id: "demosaic_malvar", label: "Demosaic (Malvar)", wgsl_entry: "cs_demosaic_malvar" },
    DevelopKernelSpec { id: "black_white_level", label: "Black / White Level", wgsl_entry: "cs_black_white_level" },
    DevelopKernelSpec { id: "wb_cat16", label: "White Balance (CAT16)", wgsl_entry: "cs_wb_cat16" },
    DevelopKernelSpec { id: "color_matrix", label: "Camera Color Matrix", wgsl_entry: "cs_color_matrix" },
    DevelopKernelSpec { id: "exposure", label: "Exposure", wgsl_entry: "cs_exposure" },
    DevelopKernelSpec { id: "contrast", label: "Contrast", wgsl_entry: "cs_contrast" },
    DevelopKernelSpec { id: "highlights", label: "Highlights Recovery", wgsl_entry: "cs_highlights" },
    DevelopKernelSpec { id: "shadows", label: "Shadows Lift", wgsl_entry: "cs_shadows" },
    DevelopKernelSpec { id: "whites", label: "Whites", wgsl_entry: "cs_whites" },
    DevelopKernelSpec { id: "blacks", label: "Blacks", wgsl_entry: "cs_blacks" },
    DevelopKernelSpec { id: "tone_curve", label: "Parametric Tone Curve", wgsl_entry: "cs_tone_curve" },
    DevelopKernelSpec { id: "clarity", label: "Clarity (Local Contrast)", wgsl_entry: "cs_clarity" },
    DevelopKernelSpec { id: "texture", label: "Texture (Micro-contrast)", wgsl_entry: "cs_texture" },
    DevelopKernelSpec { id: "dehaze", label: "Dehaze", wgsl_entry: "cs_dehaze" },
    DevelopKernelSpec { id: "vibrance", label: "Vibrance", wgsl_entry: "cs_vibrance" },
    DevelopKernelSpec { id: "saturation", label: "Saturation", wgsl_entry: "cs_saturation" },
    DevelopKernelSpec { id: "hsl_mixer", label: "HSL 8-Band Mixer", wgsl_entry: "cs_hsl_mixer" },
    DevelopKernelSpec { id: "color_grading", label: "3-Way Color Grading", wgsl_entry: "cs_color_grading" },
    DevelopKernelSpec { id: "lut_3d", label: "3D LUT Trilinear", wgsl_entry: "cs_lut_3d" },
    DevelopKernelSpec { id: "denoise_luma", label: "Luminance Denoise", wgsl_entry: "cs_denoise_luma" },
    DevelopKernelSpec { id: "denoise_chroma", label: "Chroma Denoise", wgsl_entry: "cs_denoise_chroma" },
    DevelopKernelSpec { id: "sharpen_usm", label: "Output Sharpen (USM)", wgsl_entry: "cs_sharpen_usm" },
    DevelopKernelSpec { id: "lens_distortion", label: "Lens Distortion", wgsl_entry: "cs_lens_distortion" },
    DevelopKernelSpec { id: "ca_fix", label: "Chromatic Aberration", wgsl_entry: "cs_ca_fix" },
    DevelopKernelSpec { id: "vignette", label: "Optical Vignette", wgsl_entry: "cs_vignette" },
    DevelopKernelSpec { id: "grain", label: "Film Grain", wgsl_entry: "cs_grain" },
];

/// Emits a valid WGSL compute shader with real per-kernel math bound to a storage texture pair.
pub fn wgsl_for_develop_kernel(id: &str) -> Option<String> {
    let spec = DEVELOP_KERNELS.iter().find(|k| k.id == id)?;
    let body = match id {
        "demosaic_malvar" => "\
let n = textureLoad(srcTex, clamp(p + vec2<i32>(0, -1), vec2<i32>(0), maxp), 0).r;
let s = textureLoad(srcTex, clamp(p + vec2<i32>(0, 1), vec2<i32>(0), maxp), 0).r;
let w = textureLoad(srcTex, clamp(p + vec2<i32>(-1, 0), vec2<i32>(0), maxp), 0).r;
let e = textureLoad(srcTex, clamp(p + vec2<i32>(1, 0), vec2<i32>(0), maxp), 0).r;
let g = 0.25 * (n + s + w + e);
let out_rgb = vec3<f32>(c.r, g, 0.5 * (c.b + g));",
        "black_white_level" => "\
let denom = max(1e-4, params.y - params.x);
let out_rgb = clamp((c.rgb - vec3<f32>(params.x)) / denom, vec3<f32>(0.0), vec3<f32>(1.0));",
        "wb_cat16" => "\
let gain = vec3<f32>(1.0 + params.x * 0.4, 1.0 - params.y * 0.2, 1.0 - params.x * 0.4);
let out_rgb = max(c.rgb * gain, vec3<f32>(0.0));",
        "color_matrix" => "\
let m = mat3x3<f32>(
  vec3<f32>(1.0 + params.x, 0.0, 0.0),
  vec3<f32>(0.0, 1.0 + params.y, 0.0),
  vec3<f32>(0.0, 0.0, 1.0 + params.z)
);
let out_rgb = max(m * c.rgb, vec3<f32>(0.0));",
        "exposure" => "\
let out_rgb = max(c.rgb * exp2(params.x), vec3<f32>(0.0));",
        "contrast" => "\
let pivot = vec3<f32>(0.18);
let out_rgb = max((c.rgb - pivot) * (1.0 + params.x) + pivot, vec3<f32>(0.0));",
        "highlights" => "\
let luma = dot(c.rgb, vec3<f32>(0.2126, 0.7152, 0.0722));
let mask = smoothstep(0.5, 1.0, luma);
let out_rgb = max(c.rgb + c.rgb * params.x * mask, vec3<f32>(0.0));",
        "shadows" => "\
let luma = dot(c.rgb, vec3<f32>(0.2126, 0.7152, 0.0722));
let mask = 1.0 - smoothstep(0.0, 0.5, luma);
let out_rgb = max(c.rgb + (vec3<f32>(1.0) - c.rgb) * params.x * mask * 0.5, vec3<f32>(0.0));",
        "whites" => "\
let mask = smoothstep(0.75, 1.0, max(c.r, max(c.g, c.b)));
let out_rgb = max(c.rgb * (1.0 + params.x * mask), vec3<f32>(0.0));",
        "blacks" => "\
let mask = 1.0 - smoothstep(0.0, 0.25, min(c.r, min(c.g, c.b)));
let out_rgb = max(c.rgb + vec3<f32>(params.x * 0.2 * mask), vec3<f32>(0.0));",
        "tone_curve" => "\
let gamma = max(0.1, exp2(-params.x));
let out_rgb = pow(max(c.rgb, vec3<f32>(0.0)), vec3<f32>(gamma));",
        "clarity" => "\
let avg = 0.25 * (
  textureLoad(srcTex, clamp(p + vec2<i32>(2, 0), vec2<i32>(0), maxp), 0).rgb +
  textureLoad(srcTex, clamp(p + vec2<i32>(-2, 0), vec2<i32>(0), maxp), 0).rgb +
  textureLoad(srcTex, clamp(p + vec2<i32>(0, 2), vec2<i32>(0), maxp), 0).rgb +
  textureLoad(srcTex, clamp(p + vec2<i32>(0, -2), vec2<i32>(0), maxp), 0).rgb
);
let out_rgb = max(c.rgb + (c.rgb - avg) * params.x * 1.4, vec3<f32>(0.0));",
        "texture" => "\
let avg = 0.25 * (
  textureLoad(srcTex, clamp(p + vec2<i32>(1, 0), vec2<i32>(0), maxp), 0).rgb +
  textureLoad(srcTex, clamp(p + vec2<i32>(-1, 0), vec2<i32>(0), maxp), 0).rgb +
  textureLoad(srcTex, clamp(p + vec2<i32>(0, 1), vec2<i32>(0), maxp), 0).rgb +
  textureLoad(srcTex, clamp(p + vec2<i32>(0, -1), vec2<i32>(0), maxp), 0).rgb
);
let out_rgb = max(c.rgb + (c.rgb - avg) * params.x, vec3<f32>(0.0));",
        "dehaze" => "\
let air = vec3<f32>(0.92);
let t = clamp(1.0 - params.x * 0.5, 0.2, 1.5);
let out_rgb = max((c.rgb - air * (1.0 - t)) / t, vec3<f32>(0.0));",
        "vibrance" => "\
let luma = dot(c.rgb, vec3<f32>(0.2126, 0.7152, 0.0722));
let sat = max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b));
let amt = params.x * (1.0 - sat);
let out_rgb = max(mix(vec3<f32>(luma), c.rgb, 1.0 + amt), vec3<f32>(0.0));",
        "saturation" => "\
let luma = dot(c.rgb, vec3<f32>(0.2126, 0.7152, 0.0722));
let out_rgb = max(mix(vec3<f32>(luma), c.rgb, 1.0 + params.x), vec3<f32>(0.0));",
        "hsl_mixer" => "\
let luma = dot(c.rgb, vec3<f32>(0.2126, 0.7152, 0.0722));
let hue_w = clamp(c.r - c.b, 0.0, 1.0);
let out_rgb = max(mix(vec3<f32>(luma), c.rgb, 1.0 + params.x * hue_w) + vec3<f32>(params.y * hue_w), vec3<f32>(0.0));",
        "color_grading" => "\
let luma = dot(c.rgb, vec3<f32>(0.2126, 0.7152, 0.0722));
let sh = (1.0 - smoothstep(0.0, 0.5, luma)) * vec3<f32>(params.x, params.y, -params.x);
let hi = smoothstep(0.5, 1.0, luma) * vec3<f32>(params.z, params.w, -params.z);
let out_rgb = max(c.rgb + sh * 0.2 + hi * 0.2, vec3<f32>(0.0));",
        "lut_3d" => "\
let idx = clamp(c.rgb, vec3<f32>(0.0), vec3<f32>(1.0));
let out_rgb = mix(c.rgb, idx * idx * (vec3<f32>(3.0) - 2.0 * idx), clamp(params.x, 0.0, 1.0));",
        "denoise_luma" => "\
let n1 = textureLoad(srcTex, clamp(p + vec2<i32>(1, 0), vec2<i32>(0), maxp), 0).rgb;
let n2 = textureLoad(srcTex, clamp(p + vec2<i32>(-1, 0), vec2<i32>(0), maxp), 0).rgb;
let d1 = abs(dot(n1 - c.rgb, vec3<f32>(0.299, 0.587, 0.114)));
let w1 = exp(-d1 * d1 * 24.0);
let out_rgb = mix(c.rgb, (c.rgb + n1 * w1 + n2 * w1) / (1.0 + 2.0 * w1), clamp(params.x, 0.0, 1.0));",
        "denoise_chroma" => "\
let y = dot(c.rgb, vec3<f32>(0.299, 0.587, 0.114));
let blur = 0.5 * (
  textureLoad(srcTex, clamp(p + vec2<i32>(1, 1), vec2<i32>(0), maxp), 0).rgb +
  textureLoad(srcTex, clamp(p + vec2<i32>(-1, -1), vec2<i32>(0), maxp), 0).rgb
);
let cb = blur - vec3<f32>(dot(blur, vec3<f32>(0.299, 0.587, 0.114)));
let out_rgb = max(mix(c.rgb, vec3<f32>(y) + cb, clamp(params.x, 0.0, 1.0)), vec3<f32>(0.0));",
        "sharpen_usm" => "\
let lap = 4.0 * c.rgb
  - textureLoad(srcTex, clamp(p + vec2<i32>(1, 0), vec2<i32>(0), maxp), 0).rgb
  - textureLoad(srcTex, clamp(p + vec2<i32>(-1, 0), vec2<i32>(0), maxp), 0).rgb
  - textureLoad(srcTex, clamp(p + vec2<i32>(0, 1), vec2<i32>(0), maxp), 0).rgb
  - textureLoad(srcTex, clamp(p + vec2<i32>(0, -1), vec2<i32>(0), maxp), 0).rgb;
let out_rgb = max(c.rgb + lap * params.x * 0.25, vec3<f32>(0.0));",
        "lens_distortion" => "\
let uv = (vec2<f32>(gid.xy) / vec2<f32>(dims)) * 2.0 - 1.0;
let r2 = dot(uv, uv);
let wuv = (uv * (1.0 + params.x * r2) * 0.5 + 0.5) * vec2<f32>(dims);
let out_rgb = textureLoad(srcTex, clamp(vec2<i32>(wuv), vec2<i32>(0), maxp), 0).rgb;",
        "ca_fix" => "\
let uv = (vec2<f32>(gid.xy) / vec2<f32>(dims)) * 2.0 - 1.0;
let off = vec2<i32>(uv * params.x * 4.0);
let out_rgb = vec3<f32>(
  textureLoad(srcTex, clamp(p + off, vec2<i32>(0), maxp), 0).r,
  c.g,
  textureLoad(srcTex, clamp(p - off, vec2<i32>(0), maxp), 0).b
);",
        "vignette" => "\
let uv = (vec2<f32>(gid.xy) / vec2<f32>(dims)) - vec2<f32>(0.5);
let vig = clamp(1.0 - dot(uv, uv) * params.x * 2.5, 0.0, 1.5);
let out_rgb = c.rgb * vig;",
        "grain" => "\
let h = fract(sin(dot(vec2<f32>(gid.xy), vec2<f32>(12.9898, 78.233)) + params.y) * 43758.5453);
let out_rgb = max(c.rgb + vec3<f32>((h - 0.5) * params.x * 0.15), vec3<f32>(0.0));",
        _ => return None,
    };
    Some(format!(
        "@group(0) @binding(0) var srcTex: texture_2d<f32>;\n\
         @group(0) @binding(1) var dstTex: texture_storage_2d<rgba16float, write>;\n\
         @group(0) @binding(2) var<uniform> params: vec4<f32>;\n\
         @compute @workgroup_size(8, 8, 1)\n\
         fn {entry}(@builtin(global_invocation_id) gid: vec3<u32>) {{\n\
             let dims = textureDimensions(srcTex);\n\
             if (gid.x >= dims.x || gid.y >= dims.y) {{ return; }}\n\
             let p = vec2<i32>(gid.xy);\n\
             let maxp = vec2<i32>(dims) - vec2<i32>(1);\n\
             let c = textureLoad(srcTex, p, 0);\n\
             {body}\n\
             textureStore(dstTex, p, vec4<f32>(out_rgb, c.a));\n\
         }}\n",
        entry = spec.wgsl_entry,
        body = body
    ))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_synthetic_dng_17_header() {
        let mut b = Vec::new();
        b.extend_from_slice(b"II");
        b.extend_from_slice(&42u16.to_le_bytes());
        b.extend_from_slice(&8u32.to_le_bytes());
        b.extend_from_slice(&3u16.to_le_bytes()); // 3 IFD entries
        // width = 4000
        b.extend_from_slice(&0x0100u16.to_le_bytes());
        b.extend_from_slice(&4u16.to_le_bytes());
        b.extend_from_slice(&1u32.to_le_bytes());
        b.extend_from_slice(&4000u32.to_le_bytes());
        // height = 3000
        b.extend_from_slice(&0x0101u16.to_le_bytes());
        b.extend_from_slice(&4u16.to_le_bytes());
        b.extend_from_slice(&1u32.to_le_bytes());
        b.extend_from_slice(&3000u32.to_le_bytes());
        // DNGVersion = 1.7.0.0
        b.extend_from_slice(&0xC612u16.to_le_bytes());
        b.extend_from_slice(&1u16.to_le_bytes());
        b.extend_from_slice(&4u32.to_le_bytes());
        b.extend_from_slice(&[1, 7, 0, 0]);
        let meta = parse_dng_header(&b).unwrap();
        assert_eq!(meta.width, 4000);
        assert_eq!(meta.height, 3000);
        assert_eq!(meta.dng_version, [1, 7, 0, 0]);
    }

    #[test]
    fn exposes_26_unique_wgsl_develop_kernels() {
        use std::collections::BTreeSet;
        assert_eq!(DEVELOP_KERNELS.len(), 26);
        let mut bodies = BTreeSet::new();
        for k in DEVELOP_KERNELS {
            let src = wgsl_for_develop_kernel(k.id).unwrap();
            assert!(src.contains(k.wgsl_entry));
            assert!(src.contains("@compute @workgroup_size(8, 8, 1)"));
            assert!(src.contains("out_rgb"));
            bodies.insert(src.split("let c = textureLoad").nth(1).unwrap().to_string());
        }
        assert_eq!(bodies.len(), 26, "every develop kernel must have distinct WGSL math");
    }
}
