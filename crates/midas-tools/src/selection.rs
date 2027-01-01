//! Photo selection & masking tools (Fase 5): Marquee, Lasso, Magic/Subject Selection,
//! Quick Mask, Layer & Vector masking, and Feather / Refine Edge.
use crate::vector::Point;
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum SelectionMode {
    Replace,
    Add,
    Subtract,
    Intersect,
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq)]
pub struct MarqueeRect {
    pub x: f64,
    pub y: f64,
    pub w: f64,
    pub h: f64,
    pub elliptical: bool,
}

/// Tests if `(x, y)` lies inside a polygon (used by Lasso selection).
pub fn point_in_polygon(pt: Point, poly: &[Point]) -> bool {
    if poly.len() < 3 {
        return false;
    }
    let mut inside = false;
    let mut j = poly.len() - 1;
    for i in 0..poly.len() {
        let pi = poly[i];
        let pj = poly[j];
        let crosses = (pi.y > pt.y) != (pj.y > pt.y);
        if crosses && pt.x < (pj.x - pi.x) * (pt.y - pi.y) / (pj.y - pi.y) + pi.x {
            inside = !inside;
        }
        j = i;
    }
    inside
}

/// Separable box-blur feathering for an 8-bit selection/layer mask (`w * h` bytes).
pub fn feather_mask(mask: &[u8], w: usize, h: usize, radius: usize) -> Vec<u8> {
    if radius == 0 || w == 0 || h == 0 || mask.len() < w * h {
        return mask.to_vec();
    }
    let r = radius.min(64);
    let mut horiz = vec![0f32; w * h];
    let mut out = vec![0u8; w * h];
    let win = (r * 2 + 1) as f32;

    for y in 0..h {
        for x in 0..w {
            let mut sum = 0f32;
            for k in x.saturating_sub(r)..=(x + r).min(w - 1) {
                sum += mask[y * w + k] as f32;
            }
            let count = ((x + r).min(w - 1) - x.saturating_sub(r) + 1) as f32;
            horiz[y * w + x] = sum / count.max(1.0).min(win);
        }
    }
    for y in 0..h {
        for x in 0..w {
            let mut sum = 0f32;
            for k in y.saturating_sub(r)..=(y + r).min(h - 1) {
                sum += horiz[k * w + x];
            }
            let count = ((y + r).min(h - 1) - y.saturating_sub(r) + 1) as f32;
            out[y * w + x] = (sum / count.max(1.0)).round().clamp(0.0, 255.0) as u8;
        }
    }
    out
}
