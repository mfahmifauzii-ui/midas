//! Parametric Develop Pipeline (Fase 4 — mirrors Bleed's `pkg/develop/graph.blood` & `space.blood`).
//! 17 ordered stages operating in scene-linear ROMM RGB (D50).
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
pub enum DevelopStage {
    RawPrep,
    RawCaNr,
    HlRecon,
    Demosaic,
    InputToRomm,
    DcpColor,
    MaskGeom,
    NrDefringe,
    Dehaze,
    LlfTone,
    MaskRange,
    ColorGrade,
    Sharpen,
    WarpGeom,
    LensBlur,
    FinishOut,
    Histogram,
}

/// Ordered 17-stage Develop compute pipeline.
pub const DEVELOP_STAGES: [DevelopStage; 17] = [
    DevelopStage::RawPrep,
    DevelopStage::RawCaNr,
    DevelopStage::HlRecon,
    DevelopStage::Demosaic,
    DevelopStage::InputToRomm,
    DevelopStage::DcpColor,
    DevelopStage::MaskGeom,
    DevelopStage::NrDefringe,
    DevelopStage::Dehaze,
    DevelopStage::LlfTone,
    DevelopStage::MaskRange,
    DevelopStage::ColorGrade,
    DevelopStage::Sharpen,
    DevelopStage::WarpGeom,
    DevelopStage::LensBlur,
    DevelopStage::FinishOut,
    DevelopStage::Histogram,
];

/// Converts scene-linear sRGB (D65) to scene-linear ROMM RGB (D50) using Bradford-adapted 3x3 matrix.
pub fn linear_srgb_to_romm(rgb: [f32; 3]) -> [f32; 3] {
    let [r, g, b] = rgb;
    [
        0.5293 * r + 0.3301 * g + 0.1406 * b,
        0.0984 * r + 0.8735 * g + 0.0282 * b,
        0.0169 * r + 0.1177 * g + 0.8655 * b,
    ]
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn defines_17_stages_and_converts_linear_srgb_to_romm() {
        assert_eq!(DEVELOP_STAGES.len(), 17);
        assert_eq!(DEVELOP_STAGES[0], DevelopStage::RawPrep);
        assert_eq!(DEVELOP_STAGES[16], DevelopStage::Histogram);
        let white = linear_srgb_to_romm([1.0, 1.0, 1.0]);
        for c in white {
            assert!((c - 1.0).abs() < 0.002, "expected ~1.0, got {c}");
        }
    }
}
