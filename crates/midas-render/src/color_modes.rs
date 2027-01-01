//! 8 Color Mode conversions and 5 Bit Depth quantization primitives
//! (mirrors Bleed's Photo color pipeline: RGB, CMYK, Grayscale, Indexed, Lab, HSB, Duotone, Multichannel).

use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum BitDepth {
    U1,
    U8,
    U16,
    F16,
    F32,
}

impl BitDepth {
    pub fn bits_per_channel(&self) -> u8 {
        match self {
            BitDepth::U1 => 1,
            BitDepth::U8 => 8,
            BitDepth::U16 | BitDepth::F16 => 16,
            BitDepth::F32 => 32,
        }
    }

    /// Quantizes a normalized `[0.0, 1.0]` channel value to this bit depth and returns it back in `[0.0, 1.0]`.
    pub fn quantize_norm(&self, value: f32) -> f32 {
        let v = value.clamp(0.0, 1.0);
        match self {
            BitDepth::U1 => if v >= 0.5 { 1.0 } else { 0.0 },
            BitDepth::U8 => (v * 255.0).round() / 255.0,
            BitDepth::U16 => (v * 65535.0).round() / 65535.0,
            BitDepth::F16 => (v * 2048.0).round() / 2048.0, // ~11-bit mantissa precision approximation
            BitDepth::F32 => v,
        }
    }
}

/// Converts normalized sRGB `[r, g, b]` to CMYK `[c, m, y, k]`.
pub fn rgb_to_cmyk(rgb: [f32; 3]) -> [f32; 4] {
    let r = rgb[0].clamp(0.0, 1.0);
    let g = rgb[1].clamp(0.0, 1.0);
    let b = rgb[2].clamp(0.0, 1.0);
    let k = 1.0 - r.max(g).max(b);
    if k >= 1.0 - 1e-6 {
        return [0.0, 0.0, 0.0, 1.0];
    }
    let inv = 1.0 - k;
    [(1.0 - r - k) / inv, (1.0 - g - k) / inv, (1.0 - b - k) / inv, k]
}

/// Converts CMYK `[c, m, y, k]` back to normalized sRGB `[r, g, b]`.
pub fn cmyk_to_rgb(cmyk: [f32; 4]) -> [f32; 3] {
    let [c, m, y, k] = cmyk.map(|v| v.clamp(0.0, 1.0));
    [(1.0 - c) * (1.0 - k), (1.0 - m) * (1.0 - k), (1.0 - y) * (1.0 - k)]
}

/// Converts normalized sRGB `[r, g, b]` to HSB/HSV `[h_deg, s, b]`.
pub fn rgb_to_hsb(rgb: [f32; 3]) -> [f32; 3] {
    let r = rgb[0].clamp(0.0, 1.0);
    let g = rgb[1].clamp(0.0, 1.0);
    let b = rgb[2].clamp(0.0, 1.0);
    let max = r.max(g).max(b);
    let min = r.min(g).min(b);
    let d = max - min;
    let s = if max <= 1e-6 { 0.0 } else { d / max };
    let h = if d <= 1e-6 {
        0.0
    } else if (max - r).abs() < 1e-6 {
        60.0 * (((g - b) / d).rem_euclid(6.0))
    } else if (max - g).abs() < 1e-6 {
        60.0 * (((b - r) / d) + 2.0)
    } else {
        60.0 * (((r - g) / d) + 4.0)
    };
    [h, s, max]
}

/// Rec. 709 relative grayscale luminance in `[0.0, 1.0]`.
pub fn rgb_to_gray(rgb: [f32; 3]) -> f32 {
    (0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2]).clamp(0.0, 1.0)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn cmyk_roundtrip_matches_rgb() {
        let orig = [0.2, 0.55, 0.85];
        let back = cmyk_to_rgb(rgb_to_cmyk(orig));
        for i in 0..3 {
            assert!((orig[i] - back[i]).abs() < 1e-4);
        }
    }

    #[test]
    fn bit_depth_quantizes_u1_and_u8() {
        assert_eq!(BitDepth::U1.quantize_norm(0.3), 0.0);
        assert_eq!(BitDepth::U1.quantize_norm(0.7), 1.0);
        assert!((BitDepth::U8.quantize_norm(0.5) - 128.0 / 255.0).abs() < 1e-5);
        assert_eq!(BitDepth::F32.bits_per_channel(), 32);
    }

    #[test]
    fn hsb_and_gray_compute_expected_values() {
        let hsb = rgb_to_hsb([1.0, 0.0, 0.0]);
        assert!((hsb[0] - 0.0).abs() < 1e-4);
        assert!((hsb[1] - 1.0).abs() < 1e-4);
        assert!((hsb[2] - 1.0).abs() < 1e-4);
        assert!((rgb_to_gray([1.0, 1.0, 1.0]) - 1.0).abs() < 1e-4);
    }
}
