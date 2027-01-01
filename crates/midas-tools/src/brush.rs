//! GPU Brush, Eraser, Dodge/Burn, Healing/Clone Stamp & real-time Liquify mesh warp (Fase 5).
use crate::vector::Point;
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq)]
pub struct BrushSettings {
    pub radius: f32,
    pub hardness: f32,
    pub opacity: f32,
    pub flow: f32,
    pub spacing: f32,
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq)]
pub struct StrokeDab {
    pub x: f64,
    pub y: f64,
    pub pressure: f32,
}

/// Interpolates evenly-spaced brush dabs between two pointer positions.
pub fn interpolate_stroke(from: Point, to: Point, spacing_px: f64, pressure: f32) -> Vec<StrokeDab> {
    let step = spacing_px.max(1.0);
    let dx = to.x - from.x;
    let dy = to.y - from.y;
    let dist = (dx * dx + dy * dy).sqrt();
    let count = (dist / step).floor().max(1.0) as usize;
    (1..=count)
        .map(|i| {
            let t = i as f64 / count as f64;
            StrokeDab { x: from.x + dx * t, y: from.y + dy * t, pressure }
        })
        .collect()
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq)]
pub struct CloneState {
    pub source_x: f64,
    pub source_y: f64,
    pub aligned: bool,
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum LiquifyMode {
    Push,
    Bloat,
    Pinch,
    Twirl,
    Reconstruct,
}

/// Real-time 2D displacement mesh for GPU Liquify warping.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LiquifyMesh {
    pub cols: usize,
    pub rows: usize,
    /// Per-vertex `[dx, dy]` displacement in normalized `0..=1` UV space.
    pub offsets: Vec<[f32; 2]>,
}

impl LiquifyMesh {
    pub fn new(cols: usize, rows: usize) -> Self {
        let c = cols.max(2);
        let r = rows.max(2);
        Self { cols: c, rows: r, offsets: vec![[0.0, 0.0]; c * r] }
    }

    pub fn apply_brush(&mut self, cx: f32, cy: f32, dx: f32, dy: f32, radius: f32, strength: f32, mode: LiquifyMode) {
        let r = radius.max(0.01);
        let r2 = r * r;
        let s = strength.clamp(0.0, 1.0);
        for gy in 0..self.rows {
            let v = gy as f32 / (self.rows - 1) as f32;
            for gx in 0..self.cols {
                let u = gx as f32 / (self.cols - 1) as f32;
                let vx = u - cx;
                let vy = v - cy;
                let d2 = vx * vx + vy * vy;
                if d2 > r2 {
                    continue;
                }
                let falloff = (1.0 - (d2.sqrt() / r)).powi(2) * s;
                let off = &mut self.offsets[gy * self.cols + gx];
                match mode {
                    LiquifyMode::Push => {
                        off[0] += dx * falloff;
                        off[1] += dy * falloff;
                    }
                    LiquifyMode::Bloat => {
                        off[0] -= vx * falloff * 0.25;
                        off[1] -= vy * falloff * 0.25;
                    }
                    LiquifyMode::Pinch => {
                        off[0] += vx * falloff * 0.25;
                        off[1] += vy * falloff * 0.25;
                    }
                    LiquifyMode::Twirl => {
                        let a = falloff * 0.35;
                        let (sa, ca) = a.sin_cos();
                        off[0] += vx * (ca - 1.0) - vy * sa;
                        off[1] += vx * sa + vy * (ca - 1.0);
                    }
                    LiquifyMode::Reconstruct => {
                        off[0] *= 1.0 - falloff;
                        off[1] *= 1.0 - falloff;
                    }
                }
            }
        }
    }
}
