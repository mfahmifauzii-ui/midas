//! 10 non-destructive Layer Styles (mirrors Bleed's Photo Layer Styles engine)
//! with Global Light projection and CSS/GPU filter parameter compilation.

use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum LayerStyleKind {
    DropShadow,
    InnerShadow,
    OuterGlow,
    InnerGlow,
    BevelEmboss,
    Satin,
    ColorOverlay,
    GradientOverlay,
    PatternOverlay,
    Stroke,
}

pub const ALL_LAYER_STYLES: [LayerStyleKind; 10] = [
    LayerStyleKind::DropShadow,
    LayerStyleKind::InnerShadow,
    LayerStyleKind::OuterGlow,
    LayerStyleKind::InnerGlow,
    LayerStyleKind::BevelEmboss,
    LayerStyleKind::Satin,
    LayerStyleKind::ColorOverlay,
    LayerStyleKind::GradientOverlay,
    LayerStyleKind::PatternOverlay,
    LayerStyleKind::Stroke,
];

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LayerStyle {
    pub kind: LayerStyleKind,
    pub enabled: bool,
    pub opacity: f32,
    pub color_hex: String,
    pub size: f32,
    pub distance: f32,
    pub angle_deg: f32,
    pub use_global_light: bool,
}

impl LayerStyle {
    /// Projects `(dx, dy)` offset using either `global_angle_deg` or this style's own `angle_deg`.
    pub fn offset_xy(&self, global_angle_deg: f32) -> (f32, f32) {
        let deg = if self.use_global_light { global_angle_deg } else { self.angle_deg };
        let rad = deg.to_radians();
        (-rad.cos() * self.distance, rad.sin() * self.distance)
    }

    /// Serializes shadow/glow styles to CSS `box-shadow` declarations for Play/HTML parity.
    pub fn to_css_shadow(&self, global_angle_deg: f32) -> Option<String> {
        if !self.enabled {
            return None;
        }
        let (dx, dy) = self.offset_xy(global_angle_deg);
        match self.kind {
            LayerStyleKind::DropShadow => {
                Some(format!("{dx:.2}px {dy:.2}px {:.2}px {}", self.size, self.color_hex))
            }
            LayerStyleKind::InnerShadow => {
                Some(format!("inset {dx:.2}px {dy:.2}px {:.2}px {}", self.size, self.color_hex))
            }
            LayerStyleKind::OuterGlow => {
                Some(format!("0px 0px {:.2}px {}", self.size, self.color_hex))
            }
            LayerStyleKind::InnerGlow => {
                Some(format!("inset 0px 0px {:.2}px {}", self.size, self.color_hex))
            }
            _ => None,
        }
    }
}

/// Evaluates the combined bounding-box expansion padding required to render all enabled styles.
pub fn style_bounds_expansion(styles: &[LayerStyle], global_angle_deg: f32) -> f32 {
    styles
        .iter()
        .filter(|s| s.enabled)
        .map(|s| match s.kind {
            LayerStyleKind::DropShadow | LayerStyleKind::OuterGlow => {
                let (dx, dy) = s.offset_xy(global_angle_deg);
                dx.abs().max(dy.abs()) + s.size * 2.0
            }
            LayerStyleKind::Stroke => s.size,
            _ => 0.0,
        })
        .fold(0.0_f32, f32::max)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn layer_styles_cover_all_10_kinds() {
        assert_eq!(ALL_LAYER_STYLES.len(), 10);
    }

    #[test]
    fn drop_shadow_uses_global_light_and_expands_bounds() {
        let s = LayerStyle {
            kind: LayerStyleKind::DropShadow,
            enabled: true,
            opacity: 0.5,
            color_hex: "#00000080".into(),
            size: 8.0,
            distance: 4.0,
            angle_deg: 0.0,
            use_global_light: true,
        };
        let (dx, dy) = s.offset_xy(90.0);
        assert!(dx.abs() < 1e-4);
        assert!((dy - 4.0).abs() < 1e-4);
        assert!(s.to_css_shadow(90.0).unwrap().contains("4.00px 8.00px"));
        assert!((style_bounds_expansion(&[s], 90.0) - 20.0).abs() < 1e-4);
    }
}
