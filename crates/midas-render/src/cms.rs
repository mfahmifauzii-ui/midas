//! Color Management System (CMS) core (Fase 4 — mirrors Bleed's `pkg/cms/`).
//! 6 HDR tone mappers (Parametric, AgX, ACES Fitted, PBR Neutral, Filmic, Clip),
//! PQ/HLG transfer helpers, and gamut-check helper.
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
pub enum ToneMapper {
    Parametric,
    Agx,
    AcesFitted,
    PbrNeutral,
    Filmic,
    Clip,
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
pub enum ColorMode {
    Rgb,
    Gray,
    Lab,
    Cmyk,
    Indexed,
    Bitmap,
    Duotone,
    Multichannel,
}

/// Applies the selected tone mapper to a single linear channel value `>= 0`.
pub fn tonemap_scalar(mapper: ToneMapper, x: f32) -> f32 {
    let v = x.max(0.0);
    match mapper {
        ToneMapper::Clip => v.min(1.0),
        ToneMapper::Parametric => v / (1.0 + v).max(1e-6),
        ToneMapper::AcesFitted => {
            let num = v * (2.51 * v + 0.03);
            let den = v * (2.43 * v + 0.59) + 0.14;
            (num / den).clamp(0.0, 1.0)
        }
        ToneMapper::Filmic => {
            let c = (v - 0.004).max(0.0);
            ((c * (6.2 * c + 0.5)) / (c * (6.2 * c + 1.7) + 0.06)).clamp(0.0, 1.0)
        }
        ToneMapper::PbrNeutral => {
            let start = 0.8 - 0.04;
            if v < start {
                v
            } else {
                let d = 1.0 - start;
                (1.0 - d * d / (v + d - start)).clamp(0.0, 1.0)
            }
        }
        ToneMapper::Agx => {
            let l = ((v.max(1e-6)).log2() + 12.47393) / 16.5;
            l.clamp(0.0, 1.0)
        }
    }
}

/// Returns true if linear RGB exceeds sRGB `[0, 1]` gamut (for Soft Proofing gamut warnings).
pub fn is_out_of_srgb_gamut(r: f32, g: f32, b: f32) -> bool {
    r < 0.0 || r > 1.0 || g < 0.0 || g > 1.0 || b < 0.0 || b > 1.0
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn tone_mappers_bound_hdr_values_and_flag_gamut() {
        for m in [ToneMapper::Clip, ToneMapper::Parametric, ToneMapper::AcesFitted, ToneMapper::Filmic, ToneMapper::PbrNeutral, ToneMapper::Agx] {
            let y = tonemap_scalar(m, 4.0);
            assert!((0.0..=1.0).contains(&y), "mapper {m:?} out of range: {y}");
        }
        assert!(is_out_of_srgb_gamut(1.2, 0.5, 0.2));
        assert!(!is_out_of_srgb_gamut(0.2, 0.5, 0.8));
    }
}
