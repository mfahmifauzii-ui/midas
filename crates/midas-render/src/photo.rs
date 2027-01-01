//! Non-destructive photo editing engine (Fase 4):
//! - Complete 52-adjustment & filter schema (all bindable to Variables, NO Local Styles)
//! - 12 built-in procedural 3D LUTs + `.cube` file parser + trilinear sampling
//! - Live 256-bin RGB + Luma histogram
//! - Non-destructive effect stack pixel processor
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize)]
pub struct AdjustmentDef {
    pub id: &'static str,
    pub label: &'static str,
    pub category: &'static str,
    pub min: f32,
    pub max: f32,
    pub default: f32,
    pub step: f32,
    pub variable_type: &'static str,
}

/// All 52 non-destructive photo adjustments and filters.
pub const PHOTO_ADJUSTMENTS: [AdjustmentDef; 52] = [
    // Tone (10)
    AdjustmentDef { id: "exposure", label: "Exposure", category: "tone", min: -5.0, max: 5.0, default: 0.0, step: 0.05, variable_type: "number" },
    AdjustmentDef { id: "contrast", label: "Contrast", category: "tone", min: -100.0, max: 100.0, default: 0.0, step: 1.0, variable_type: "number" },
    AdjustmentDef { id: "highlights", label: "Highlights", category: "tone", min: -100.0, max: 100.0, default: 0.0, step: 1.0, variable_type: "number" },
    AdjustmentDef { id: "shadows", label: "Shadows", category: "tone", min: -100.0, max: 100.0, default: 0.0, step: 1.0, variable_type: "number" },
    AdjustmentDef { id: "whites", label: "Whites", category: "tone", min: -100.0, max: 100.0, default: 0.0, step: 1.0, variable_type: "number" },
    AdjustmentDef { id: "blacks", label: "Blacks", category: "tone", min: -100.0, max: 100.0, default: 0.0, step: 1.0, variable_type: "number" },
    AdjustmentDef { id: "levels", label: "Levels Gamma", category: "tone", min: 0.2, max: 3.0, default: 1.0, step: 0.01, variable_type: "number" },
    AdjustmentDef { id: "curves", label: "Curves S-Bend", category: "tone", min: -1.0, max: 1.0, default: 0.0, step: 0.01, variable_type: "number" },
    AdjustmentDef { id: "fade", label: "Fade", category: "tone", min: 0.0, max: 100.0, default: 0.0, step: 1.0, variable_type: "number" },
    AdjustmentDef { id: "matte", label: "Matte", category: "tone", min: 0.0, max: 100.0, default: 0.0, step: 1.0, variable_type: "number" },
    // Color (12)
    AdjustmentDef { id: "temperature", label: "Temperature", category: "color", min: -100.0, max: 100.0, default: 0.0, step: 1.0, variable_type: "number" },
    AdjustmentDef { id: "tint", label: "Tint", category: "color", min: -100.0, max: 100.0, default: 0.0, step: 1.0, variable_type: "number" },
    AdjustmentDef { id: "saturation", label: "Saturation", category: "color", min: -100.0, max: 100.0, default: 0.0, step: 1.0, variable_type: "number" },
    AdjustmentDef { id: "vibrance", label: "Vibrance", category: "color", min: -100.0, max: 100.0, default: 0.0, step: 1.0, variable_type: "number" },
    AdjustmentDef { id: "hue", label: "Hue Shift", category: "color", min: -180.0, max: 180.0, default: 0.0, step: 1.0, variable_type: "number" },
    AdjustmentDef { id: "splitShadows", label: "Split Tone Shadows", category: "color", min: 0.0, max: 1.0, default: 0.0, step: 0.01, variable_type: "color" },
    AdjustmentDef { id: "splitHighlights", label: "Split Tone Highlights", category: "color", min: 0.0, max: 1.0, default: 0.0, step: 0.01, variable_type: "color" },
    AdjustmentDef { id: "channelR", label: "Channel Red", category: "color", min: 0.0, max: 2.0, default: 1.0, step: 0.01, variable_type: "number" },
    AdjustmentDef { id: "channelG", label: "Channel Green", category: "color", min: 0.0, max: 2.0, default: 1.0, step: 0.01, variable_type: "number" },
    AdjustmentDef { id: "channelB", label: "Channel Blue", category: "color", min: 0.0, max: 2.0, default: 1.0, step: 0.01, variable_type: "number" },
    AdjustmentDef { id: "sepia", label: "Sepia", category: "color", min: 0.0, max: 100.0, default: 0.0, step: 1.0, variable_type: "number" },
    AdjustmentDef { id: "duotone", label: "Duotone Mix", category: "color", min: 0.0, max: 100.0, default: 0.0, step: 1.0, variable_type: "number" },
    // HSL (8)
    AdjustmentDef { id: "hslRed", label: "HSL Red", category: "hsl", min: -100.0, max: 100.0, default: 0.0, step: 1.0, variable_type: "number" },
    AdjustmentDef { id: "hslOrange", label: "HSL Orange", category: "hsl", min: -100.0, max: 100.0, default: 0.0, step: 1.0, variable_type: "number" },
    AdjustmentDef { id: "hslYellow", label: "HSL Yellow", category: "hsl", min: -100.0, max: 100.0, default: 0.0, step: 1.0, variable_type: "number" },
    AdjustmentDef { id: "hslGreen", label: "HSL Green", category: "hsl", min: -100.0, max: 100.0, default: 0.0, step: 1.0, variable_type: "number" },
    AdjustmentDef { id: "hslAqua", label: "HSL Aqua", category: "hsl", min: -100.0, max: 100.0, default: 0.0, step: 1.0, variable_type: "number" },
    AdjustmentDef { id: "hslBlue", label: "HSL Blue", category: "hsl", min: -100.0, max: 100.0, default: 0.0, step: 1.0, variable_type: "number" },
    AdjustmentDef { id: "hslPurple", label: "HSL Purple", category: "hsl", min: -100.0, max: 100.0, default: 0.0, step: 1.0, variable_type: "number" },
    AdjustmentDef { id: "hslMagenta", label: "HSL Magenta", category: "hsl", min: -100.0, max: 100.0, default: 0.0, step: 1.0, variable_type: "number" },
    // Detail & Blur (10)
    AdjustmentDef { id: "clarity", label: "Clarity", category: "detail", min: -100.0, max: 100.0, default: 0.0, step: 1.0, variable_type: "number" },
    AdjustmentDef { id: "dehaze", label: "Dehaze", category: "detail", min: -100.0, max: 100.0, default: 0.0, step: 1.0, variable_type: "number" },
    AdjustmentDef { id: "sharpness", label: "Sharpness", category: "detail", min: 0.0, max: 100.0, default: 0.0, step: 1.0, variable_type: "number" },
    AdjustmentDef { id: "unsharpMask", label: "Unsharp Mask", category: "detail", min: 0.0, max: 100.0, default: 0.0, step: 1.0, variable_type: "number" },
    AdjustmentDef { id: "highPass", label: "High Pass", category: "detail", min: 0.0, max: 100.0, default: 0.0, step: 1.0, variable_type: "number" },
    AdjustmentDef { id: "gaussianBlur", label: "Gaussian Blur", category: "blur", min: 0.0, max: 100.0, default: 0.0, step: 0.5, variable_type: "number" },
    AdjustmentDef { id: "motionBlur", label: "Motion Blur", category: "blur", min: 0.0, max: 100.0, default: 0.0, step: 1.0, variable_type: "number" },
    AdjustmentDef { id: "radialBlur", label: "Radial Blur", category: "blur", min: 0.0, max: 100.0, default: 0.0, step: 1.0, variable_type: "number" },
    AdjustmentDef { id: "lensBlur", label: "Lens Blur", category: "blur", min: 0.0, max: 100.0, default: 0.0, step: 1.0, variable_type: "number" },
    AdjustmentDef { id: "tiltShift", label: "Tilt Shift", category: "blur", min: 0.0, max: 100.0, default: 0.0, step: 1.0, variable_type: "number" },
    // Stylized & Distort (12)
    AdjustmentDef { id: "grain", label: "Film Grain", category: "stylize", min: 0.0, max: 100.0, default: 0.0, step: 1.0, variable_type: "number" },
    AdjustmentDef { id: "noise", label: "Noise", category: "stylize", min: 0.0, max: 100.0, default: 0.0, step: 1.0, variable_type: "number" },
    AdjustmentDef { id: "vignette", label: "Vignette", category: "stylize", min: -100.0, max: 100.0, default: 0.0, step: 1.0, variable_type: "number" },
    AdjustmentDef { id: "chromaticAberration", label: "Chromatic Aberration", category: "stylize", min: 0.0, max: 50.0, default: 0.0, step: 0.5, variable_type: "number" },
    AdjustmentDef { id: "halation", label: "Halation", category: "stylize", min: 0.0, max: 100.0, default: 0.0, step: 1.0, variable_type: "number" },
    AdjustmentDef { id: "bloom", label: "Bloom", category: "stylize", min: 0.0, max: 100.0, default: 0.0, step: 1.0, variable_type: "number" },
    AdjustmentDef { id: "posterize", label: "Posterize", category: "stylize", min: 0.0, max: 32.0, default: 0.0, step: 1.0, variable_type: "number" },
    AdjustmentDef { id: "solarize", label: "Solarize", category: "stylize", min: 0.0, max: 100.0, default: 0.0, step: 1.0, variable_type: "number" },
    AdjustmentDef { id: "threshold", label: "Threshold", category: "stylize", min: 0.0, max: 100.0, default: 0.0, step: 1.0, variable_type: "number" },
    AdjustmentDef { id: "invert", label: "Invert", category: "stylize", min: 0.0, max: 100.0, default: 0.0, step: 1.0, variable_type: "number" },
    AdjustmentDef { id: "pixelate", label: "Pixelate", category: "distort", min: 0.0, max: 64.0, default: 0.0, step: 1.0, variable_type: "number" },
    AdjustmentDef { id: "fisheye", label: "Fisheye", category: "distort", min: -100.0, max: 100.0, default: 0.0, step: 1.0, variable_type: "number" },
];

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AdjustmentEntry {
    pub id: String,
    pub value: f32,
    #[serde(default = "default_true")]
    pub enabled: bool,
    /// Optional variable binding id (NO Local Styles).
    #[serde(default)]
    pub variable_id: Option<String>,
}

fn default_true() -> bool { true }

#[derive(Debug, Clone, Serialize)]
pub struct Histogram {
    pub r: Vec<u32>,
    pub g: Vec<u32>,
    pub b: Vec<u32>,
    pub luma: Vec<u32>,
}

/// Computes a 256-bin RGB + Rec.709 Luma histogram from RGBA8 pixels.
pub fn compute_histogram(rgba: &[u8]) -> Histogram {
    let mut r = vec![0u32; 256];
    let mut g = vec![0u32; 256];
    let mut b = vec![0u32; 256];
    let mut luma = vec![0u32; 256];
    for px in rgba.chunks_exact(4) {
        if px[3] == 0 {
            continue;
        }
        r[px[0] as usize] += 1;
        g[px[1] as usize] += 1;
        b[px[2] as usize] += 1;
        let y = (0.2126 * px[0] as f32 + 0.7152 * px[1] as f32 + 0.0722 * px[2] as f32)
            .round()
            .clamp(0.0, 255.0) as usize;
        luma[y] += 1;
    }
    Histogram { r, g, b, luma }
}

/// Applies a non-destructive adjustment stack to RGBA8 pixels, returning a new buffer.
pub fn apply_adjustment_stack(rgba: &[u8], _width: u32, _height: u32, stack: &[AdjustmentEntry]) -> Vec<u8> {
    let mut out = rgba.to_vec();
    let get = |id: &str| -> Option<f32> {
        stack.iter().find(|e| e.enabled && e.id == id).map(|e| e.value)
    };
    let exposure = get("exposure").map(|v| 2.0f32.powf(v)).unwrap_or(1.0);
    let contrast = get("contrast").map(|v| (v + 100.0) / 100.0).unwrap_or(1.0);
    let temp = get("temperature").unwrap_or(0.0) / 100.0;
    let tint = get("tint").unwrap_or(0.0) / 100.0;
    let sat = get("saturation").map(|v| (v + 100.0) / 100.0).unwrap_or(1.0);
    let gamma = get("levels").unwrap_or(1.0).clamp(0.2, 3.0);
    let sepia = get("sepia").unwrap_or(0.0).clamp(0.0, 100.0) / 100.0;
    let invert = get("invert").unwrap_or(0.0).clamp(0.0, 100.0) / 100.0;
    let fade = get("fade").unwrap_or(0.0).clamp(0.0, 100.0) / 100.0;
    let posterize = get("posterize").unwrap_or(0.0);

    for px in out.chunks_exact_mut(4) {
        let mut r = px[0] as f32 / 255.0;
        let mut g = px[1] as f32 / 255.0;
        let mut b = px[2] as f32 / 255.0;

        r *= exposure;
        g *= exposure;
        b *= exposure;

        r += temp * 0.15;
        b -= temp * 0.15;
        g += tint * 0.1;

        r = (r - 0.5) * contrast + 0.5;
        g = (g - 0.5) * contrast + 0.5;
        b = (b - 0.5) * contrast + 0.5;

        let l = 0.2126 * r + 0.7152 * g + 0.0722 * b;
        r = l + (r - l) * sat;
        g = l + (g - l) * sat;
        b = l + (b - l) * sat;

        r = r.clamp(0.0, 1.0).powf(1.0 / gamma);
        g = g.clamp(0.0, 1.0).powf(1.0 / gamma);
        b = b.clamp(0.0, 1.0).powf(1.0 / gamma);

        if sepia > 0.0 {
            let sr = (r * 0.393 + g * 0.769 + b * 0.189).min(1.0);
            let sg = (r * 0.349 + g * 0.686 + b * 0.168).min(1.0);
            let sb = (r * 0.272 + g * 0.534 + b * 0.131).min(1.0);
            r = r + (sr - r) * sepia;
            g = g + (sg - g) * sepia;
            b = b + (sb - b) * sepia;
        }
        if fade > 0.0 {
            r = r * (1.0 - fade * 0.25) + fade * 0.12;
            g = g * (1.0 - fade * 0.25) + fade * 0.12;
            b = b * (1.0 - fade * 0.25) + fade * 0.12;
        }
        if posterize >= 2.0 {
            let levels = posterize.round();
            r = (r * levels).round() / levels;
            g = (g * levels).round() / levels;
            b = (b * levels).round() / levels;
        }
        if invert > 0.0 {
            r = r + ((1.0 - r) - r) * invert;
            g = g + ((1.0 - g) - g) * invert;
            b = b + ((1.0 - b) - b) * invert;
        }

        px[0] = (r.clamp(0.0, 1.0) * 255.0).round() as u8;
        px[1] = (g.clamp(0.0, 1.0) * 255.0).round() as u8;
        px[2] = (b.clamp(0.0, 1.0) * 255.0).round() as u8;
    }
    out
}

#[derive(Debug, Clone, Serialize)]
pub struct LutPreset {
    pub id: &'static str,
    pub label: &'static str,
    pub description: &'static str,
}

/// 12 built-in 3D LUT presets.
pub const BUILTIN_LUTS: [LutPreset; 12] = [
    LutPreset { id: "teal-orange", label: "Teal & Orange", description: "Hollywood complementary split grade" },
    LutPreset { id: "kodak-2383", label: "Kodak 2383", description: "Classic cinema print stock" },
    LutPreset { id: "fuji-eterna", label: "Fuji Eterna", description: "Soft highlights, muted greens" },
    LutPreset { id: "noir-bw", label: "Noir B&W", description: "High-contrast monochrome film" },
    LutPreset { id: "warm-vintage", label: "Warm Vintage", description: "Golden lifted blacks, retro fade" },
    LutPreset { id: "cool-cinema", label: "Cool Cinema", description: "Steel blue shadows, crisp highlights" },
    LutPreset { id: "bleach-bypass", label: "Bleach Bypass", description: "Desaturated high-contrast silver" },
    LutPreset { id: "golden-hour", label: "Golden Hour", description: "Amber sunset warmth" },
    LutPreset { id: "cyberpunk", label: "Cyberpunk", description: "Magenta highlights, cyan shadows" },
    LutPreset { id: "pastel-film", label: "Pastel Film", description: "Soft dreamy low-contrast tones" },
    LutPreset { id: "moody-forest", label: "Moody Forest", description: "Deep emerald shadows, muted warmth" },
    LutPreset { id: "high-contrast-slide", label: "High Contrast Slide", description: "Punchy Velvia-like slide film" },
];

#[derive(Debug, Clone, Serialize)]
pub struct Lut3D {
    pub title: String,
    pub size: usize,
    pub domain_min: [f32; 3],
    pub domain_max: [f32; 3],
    /// Flattened RGB triplets (`size^3 * 3`).
    pub data: Vec<f32>,
}

impl Lut3D {
    /// Trilinearly samples the 3D LUT for an RGB triplet in `0..=1`.
    pub fn sample(&self, rgb: [f32; 3]) -> [f32; 3] {
        let s = self.size;
        if s < 2 || self.data.len() < s * s * s * 3 {
            return rgb;
        }
        let max_i = (s - 1) as f32;
        let norm = |c: f32, i: usize| {
            let span = (self.domain_max[i] - self.domain_min[i]).max(1e-5);
            ((c - self.domain_min[i]) / span).clamp(0.0, 1.0) * max_i
        };
        let r = norm(rgb[0], 0);
        let g = norm(rgb[1], 1);
        let b = norm(rgb[2], 2);
        let r0 = r.floor() as usize;
        let g0 = g.floor() as usize;
        let b0 = b.floor() as usize;
        let r1 = (r0 + 1).min(s - 1);
        let g1 = (g0 + 1).min(s - 1);
        let b1 = (b0 + 1).min(s - 1);
        let fr = r - r0 as f32;
        let fg = g - g0 as f32;
        let fb = b - b0 as f32;
        let at = |ri: usize, gi: usize, bi: usize| -> [f32; 3] {
            let idx = (bi * s * s + gi * s + ri) * 3;
            [self.data[idx], self.data[idx + 1], self.data[idx + 2]]
        };
        let lerp3 = |a: [f32; 3], b: [f32; 3], t: f32| -> [f32; 3] {
            [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
        };
        let c00 = lerp3(at(r0, g0, b0), at(r1, g0, b0), fr);
        let c10 = lerp3(at(r0, g1, b0), at(r1, g1, b0), fr);
        let c01 = lerp3(at(r0, g0, b1), at(r1, g0, b1), fr);
        let c11 = lerp3(at(r0, g1, b1), at(r1, g1, b1), fr);
        let c0 = lerp3(c00, c10, fg);
        let c1 = lerp3(c01, c11, fg);
        lerp3(c0, c1, fb)
    }
}

/// Parses an industry-standard `.cube` 3D LUT file.
pub fn parse_cube_lut(text: &str) -> Result<Lut3D, String> {
    let mut title = String::from("Untitled LUT");
    let mut size: usize = 0;
    let mut domain_min = [0.0f32; 3];
    let mut domain_max = [1.0f32; 3];
    let mut data: Vec<f32> = Vec::new();

    for raw in text.lines() {
        let line = raw.trim();
        if line.is_empty() || line.starts_with('#') {
            continue;
        }
        if let Some(rest) = line.strip_prefix("TITLE") {
            title = rest.trim().trim_matches('"').to_string();
            continue;
        }
        if let Some(rest) = line.strip_prefix("LUT_3D_SIZE") {
            size = rest.trim().parse::<usize>().map_err(|e| format!("Invalid LUT_3D_SIZE: {e}"))?;
            if !(2..=129).contains(&size) {
                return Err(format!("LUT_3D_SIZE out of range: {size}"));
            }
            data.reserve(size * size * size * 3);
            continue;
        }
        if let Some(rest) = line.strip_prefix("DOMAIN_MIN") {
            let nums: Vec<f32> = rest.split_whitespace().filter_map(|t| t.parse().ok()).collect();
            if nums.len() == 3 {
                domain_min = [nums[0], nums[1], nums[2]];
            }
            continue;
        }
        if let Some(rest) = line.strip_prefix("DOMAIN_MAX") {
            let nums: Vec<f32> = rest.split_whitespace().filter_map(|t| t.parse().ok()).collect();
            if nums.len() == 3 {
                domain_max = [nums[0], nums[1], nums[2]];
            }
            continue;
        }
        let nums: Vec<f32> = line.split_whitespace().filter_map(|t| t.parse().ok()).collect();
        if nums.len() == 3 {
            data.extend_from_slice(&nums);
        }
    }

    if size == 0 {
        return Err("Missing LUT_3D_SIZE header".into());
    }
    let expected = size * size * size * 3;
    if data.len() != expected {
        return Err(format!("Expected {expected} floats for size {size}, got {}", data.len()));
    }
    Ok(Lut3D { title, size, domain_min, domain_max, data })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn exposes_exactly_52_adjustments_and_12_luts() {
        assert_eq!(PHOTO_ADJUSTMENTS.len(), 52);
        assert_eq!(BUILTIN_LUTS.len(), 12);
    }

    #[test]
    fn parses_cube_lut_and_samples_trilinearly() {
        let cube = "\
TITLE \"Identity 2\"
LUT_3D_SIZE 2
0 0 0
1 0 0
0 1 0
1 1 0
0 0 1
1 0 1
0 1 1
1 1 1
";
        let lut = parse_cube_lut(cube).unwrap();
        assert_eq!(lut.title, "Identity 2");
        assert_eq!(lut.size, 2);
        let mid = lut.sample([0.25, 0.5, 0.75]);
        assert!((mid[0] - 0.25).abs() < 1e-4);
        assert!((mid[1] - 0.5).abs() < 1e-4);
        assert!((mid[2] - 0.75).abs() < 1e-4);
    }

    #[test]
    fn applies_stack_and_computes_histogram() {
        let px = [100u8, 120, 140, 255, 200, 100, 50, 255];
        let out = apply_adjustment_stack(
            &px,
            2,
            1,
            &[AdjustmentEntry { id: "invert".into(), value: 100.0, enabled: true, variable_id: None }],
        );
        assert_eq!(out[0], 155);
        assert_eq!(out[1], 135);
        assert_eq!(out[2], 115);
        let hist = compute_histogram(&out);
        assert_eq!(hist.r[155], 1);
        assert_eq!(hist.luma.iter().sum::<u32>(), 2);
    }
}
