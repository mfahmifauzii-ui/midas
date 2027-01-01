//! APCA (Lc) perceptual contrast & Color Vision Deficiency (CVD) simulation
//! (mirrors Bleed's accessibility lint evaluators: WCAG + APCA + CVD).

use serde::{Deserialize, Serialize};

fn srgb_to_linear_apca(c: u8) -> f64 {
    (c as f64 / 255.0).powf(2.4)
}

fn apca_luminance(rgb: [u8; 3]) -> f64 {
    0.2126729 * srgb_to_linear_apca(rgb[0])
        + 0.7151522 * srgb_to_linear_apca(rgb[1])
        + 0.0721750 * srgb_to_linear_apca(rgb[2])
}

/// Computes signed APCA `Lc` contrast (`[-108, +106]`) between text RGB and background RGB.
/// Positive = dark text on light background; negative = light text on dark background.
pub fn apca_contrast_lc(text_rgb: [u8; 3], bg_rgb: [u8; 3]) -> f64 {
    let mut yt = apca_luminance(text_rgb);
    let mut yb = apca_luminance(bg_rgb);
    if yt < 0.022 {
        yt += (0.022 - yt).powf(1.414);
    }
    if yb < 0.022 {
        yb += (0.022 - yb).powf(1.414);
    }
    if (yb - yt).abs() < 0.0005 {
        return 0.0;
    }
    let sapc = if yb > yt {
        (yb.powf(0.56) - yt.powf(0.57)) * 1.14
    } else {
        (yb.powf(0.65) - yt.powf(0.62)) * 1.14
    };
    if sapc.abs() < 0.1 {
        0.0
    } else if sapc > 0.0 {
        (sapc - 0.027) * 100.0
    } else {
        (sapc + 0.027) * 100.0
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum CvdKind {
    Protanopia,
    Deuteranopia,
    Tritanopia,
}

/// Simulates color vision deficiency (Vienot-Brettel-Mollon sRGB approximation matrix).
pub fn simulate_cvd(rgb: [u8; 3], kind: CvdKind) -> [u8; 3] {
    let [r, g, b] = rgb.map(|c| c as f32 / 255.0);
    let (nr, ng, nb) = match kind {
        CvdKind::Protanopia => (
            0.567 * r + 0.433 * g,
            0.558 * r + 0.442 * g,
            0.242 * g + 0.758 * b,
        ),
        CvdKind::Deuteranopia => (
            0.625 * r + 0.375 * g,
            0.700 * r + 0.300 * g,
            0.300 * g + 0.700 * b,
        ),
        CvdKind::Tritanopia => (
            0.950 * r + 0.050 * g,
            0.433 * g + 0.567 * b,
            0.475 * g + 0.525 * b,
        ),
    };
    [
        (nr.clamp(0.0, 1.0) * 255.0).round() as u8,
        (ng.clamp(0.0, 1.0) * 255.0).round() as u8,
        (nb.clamp(0.0, 1.0) * 255.0).round() as u8,
    ]
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn apca_scores_black_on_white_and_white_on_black() {
        let lc_dark = apca_contrast_lc([0, 0, 0], [255, 255, 255]);
        assert!(lc_dark > 100.0);
        let lc_light = apca_contrast_lc([255, 255, 255], [0, 0, 0]);
        assert!(lc_light < -100.0);
        assert_eq!(apca_contrast_lc([128, 128, 128], [128, 128, 128]), 0.0);
    }

    #[test]
    fn cvd_transforms_pure_red_and_preserves_neutral_gray() {
        let gray = [120, 120, 120];
        let sim_gray = simulate_cvd(gray, CvdKind::Deuteranopia);
        assert_eq!(sim_gray, gray);
        let red_protan = simulate_cvd([255, 0, 0], CvdKind::Protanopia);
        assert!(red_protan[0] < 200 && red_protan[1] > 100);
    }
}
