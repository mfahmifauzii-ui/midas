//! Interleaved PaintStack, 16-bit Blend-If ramps, Coons Gradient Mesh, and 5-mode Pattern Tile solver
//! (mirrors Bleed's appearance & gradient engine without adding Local Styles).

use serde::{Deserialize, Serialize};

/// Single entry in an interleaved appearance stack (fills, strokes, effects in arbitrary z-order).
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(tag = "kind", rename_all = "camelCase")]
pub enum PaintStackItem {
    Fill { color_hex: String, opacity: f32, visible: bool },
    Stroke { color_hex: String, width: f32, opacity: f32, visible: bool },
    Effect { name: String, radius: f32, opacity: f32, visible: bool },
}

/// Ordered list of fills/strokes/effects rendered bottom-to-top.
#[derive(Debug, Clone, Default, PartialEq, Serialize, Deserialize)]
pub struct PaintStack {
    pub items: Vec<PaintStackItem>,
}

impl PaintStack {
    pub fn visible_count(&self) -> usize {
        self.items.iter().filter(|item| match item {
            PaintStackItem::Fill { visible, .. }
            | PaintStackItem::Stroke { visible, .. }
            | PaintStackItem::Effect { visible, .. } => *visible,
        }).count()
    }

    pub fn reorder(&mut self, from: usize, to: usize) -> bool {
        if from >= self.items.len() || to >= self.items.len() {
            return false;
        }
        let item = self.items.remove(from);
        self.items.insert(to, item);
        true
    }
}

/// 16-bit Blend-If luminance ramp (split black/white points for smooth feathering).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub struct BlendIf16 {
    pub black_start: u16,
    pub black_end: u16,
    pub white_start: u16,
    pub white_end: u16,
}

impl Default for BlendIf16 {
    fn default() -> Self {
        Self { black_start: 0, black_end: 0, white_start: 65535, white_end: 65535 }
    }
}

impl BlendIf16 {
    pub fn alpha_for_luma(&self, luma: u16) -> f32 {
        let low = if luma <= self.black_start {
            0.0
        } else if luma >= self.black_end || self.black_end <= self.black_start {
            1.0
        } else {
            (luma - self.black_start) as f32 / (self.black_end - self.black_start) as f32
        };
        let high = if luma >= self.white_end {
            0.0
        } else if luma <= self.white_start || self.white_end <= self.white_start {
            1.0
        } else {
            (self.white_end - luma) as f32 / (self.white_end - self.white_start) as f32
        };
        (low * high).clamp(0.0, 1.0)
    }
}

/// Bilinear RGBA corner patch for Gradient Mesh evaluation.
#[derive(Debug, Clone, Copy, PartialEq, Serialize, Deserialize)]
pub struct GradientMeshPatch {
    pub c00: [f32; 4],
    pub c10: [f32; 4],
    pub c01: [f32; 4],
    pub c11: [f32; 4],
}

impl GradientMeshPatch {
    pub fn sample(&self, u: f32, v: f32) -> [f32; 4] {
        let u = u.clamp(0.0, 1.0);
        let v = v.clamp(0.0, 1.0);
        let mut out = [0.0f32; 4];
        for i in 0..4 {
            let top = self.c00[i] * (1.0 - u) + self.c10[i] * u;
            let bot = self.c01[i] * (1.0 - u) + self.c11[i] * u;
            out[i] = top * (1.0 - v) + bot * v;
        }
        out
    }
}

/// Pattern Maker tile layout mode (5 modes matching Bleed).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "kebab-case")]
pub enum PatternTileMode {
    Grid,
    BrickByRow,
    BrickByCol,
    HexByRow,
    HexByCol,
}

/// Returns tile center offset `(dx, dy)` for a given grid cell `(col, row)`.
pub fn pattern_tile_offset(mode: PatternTileMode, col: i32, row: i32, tile_w: f64, tile_h: f64) -> (f64, f64) {
    match mode {
        PatternTileMode::Grid => (col as f64 * tile_w, row as f64 * tile_h),
        PatternTileMode::BrickByRow => {
            let shift = if row.rem_euclid(2) == 1 { tile_w * 0.5 } else { 0.0 };
            (col as f64 * tile_w + shift, row as f64 * tile_h)
        }
        PatternTileMode::BrickByCol => {
            let shift = if col.rem_euclid(2) == 1 { tile_h * 0.5 } else { 0.0 };
            (col as f64 * tile_w, row as f64 * tile_h + shift)
        }
        PatternTileMode::HexByRow => {
            let shift = if row.rem_euclid(2) == 1 { tile_w * 0.5 } else { 0.0 };
            (col as f64 * tile_w + shift, row as f64 * tile_h * 0.75)
        }
        PatternTileMode::HexByCol => {
            let shift = if col.rem_euclid(2) == 1 { tile_h * 0.5 } else { 0.0 };
            (col as f64 * tile_w * 0.75, row as f64 * tile_h + shift)
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn paint_stack_reorder_and_visibility() {
        let mut s = PaintStack {
            items: vec![
                PaintStackItem::Fill { color_hex: "#111".into(), opacity: 1.0, visible: true },
                PaintStackItem::Stroke { color_hex: "#fff".into(), width: 2.0, opacity: 1.0, visible: false },
                PaintStackItem::Effect { name: "blur".into(), radius: 4.0, opacity: 0.8, visible: true },
            ],
        };
        assert_eq!(s.visible_count(), 2);
        assert!(s.reorder(2, 0));
        assert!(matches!(s.items[0], PaintStackItem::Effect { .. }));
    }

    #[test]
    fn blend_if_16_ramps_smoothly() {
        let b = BlendIf16 { black_start: 1000, black_end: 2000, white_start: 60000, white_end: 65000 };
        assert_eq!(b.alpha_for_luma(500), 0.0);
        assert!((b.alpha_for_luma(1500) - 0.5).abs() < 0.01);
        assert_eq!(b.alpha_for_luma(32000), 1.0);
        assert!((b.alpha_for_luma(62500) - 0.5).abs() < 0.01);
        assert_eq!(b.alpha_for_luma(65500), 0.0);
    }

    #[test]
    fn gradient_mesh_samples_center() {
        let patch = GradientMeshPatch {
            c00: [0.0, 0.0, 0.0, 1.0],
            c10: [1.0, 0.0, 0.0, 1.0],
            c01: [0.0, 1.0, 0.0, 1.0],
            c11: [1.0, 1.0, 0.0, 1.0],
        };
        let mid = patch.sample(0.5, 0.5);
        assert!((mid[0] - 0.5).abs() < 1e-6);
        assert!((mid[1] - 0.5).abs() < 1e-6);
    }

    #[test]
    fn pattern_tile_offsets_brick_and_hex() {
        assert_eq!(pattern_tile_offset(PatternTileMode::BrickByRow, 1, 1, 100.0, 50.0), (150.0, 50.0));
        assert_eq!(pattern_tile_offset(PatternTileMode::HexByRow, 0, 2, 100.0, 80.0), (0.0, 120.0));
    }
}
