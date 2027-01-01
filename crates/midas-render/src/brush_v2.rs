//! Brush Engine v2 Symmetry & Dynamics core (Fase 4 — mirrors Bleed's `pkg/photo/brush_v2.blood`).
//! Expands a single stroke dab `(x, y)` across 11 symmetry modes.
use serde::{Deserialize, Serialize};
use std::f64::consts::PI;

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
pub enum SymmetryMode {
    None,
    Vertical,
    Horizontal,
    Both,
    Diagonal,
    Wavy,
    Circle,
    Spiral,
    Parallel,
    Radial(u8),
    Mandala(u8),
}

/// Expands dab point `(x, y)` around center `(cx, cy)` according to `mode`.
pub fn expand_symmetry_points(x: f64, y: f64, cx: f64, cy: f64, mode: SymmetryMode) -> Vec<(f64, f64)> {
    let dx = x - cx;
    let dy = y - cy;
    match mode {
        SymmetryMode::None => vec![(x, y)],
        SymmetryMode::Vertical => vec![(x, y), (cx - dx, y)],
        SymmetryMode::Horizontal => vec![(x, y), (x, cy - dy)],
        SymmetryMode::Both => vec![(x, y), (cx - dx, y), (x, cy - dy), (cx - dx, cy - dy)],
        SymmetryMode::Diagonal => vec![(x, y), (cx + dy, cy + dx)],
        SymmetryMode::Parallel => vec![(x, y), (x + 64.0, y)],
        SymmetryMode::Wavy => vec![(x, y), (cx - dx, y + (dx * 0.1).sin() * 12.0)],
        SymmetryMode::Circle => (0..4).map(|i| {
            let a = (i as f64) * (PI / 2.0);
            (cx + dx * a.cos() - dy * a.sin(), cy + dx * a.sin() + dy * a.cos())
        }).collect(),
        SymmetryMode::Spiral => (0..6).map(|i| {
            let a = (i as f64) * (PI / 3.0);
            let scale = 1.0 - (i as f64) * 0.08;
            (cx + (dx * a.cos() - dy * a.sin()) * scale, cy + (dx * a.sin() + dy * a.cos()) * scale)
        }).collect(),
        SymmetryMode::Radial(k) => {
            let n = k.max(2) as usize;
            (0..n).map(|i| {
                let a = (i as f64) * (2.0 * PI / n as f64);
                (cx + dx * a.cos() - dy * a.sin(), cy + dx * a.sin() + dy * a.cos())
            }).collect()
        }
        SymmetryMode::Mandala(k) => {
            let n = k.max(2) as usize;
            let mut out = Vec::with_capacity(n * 2);
            for i in 0..n {
                let a = (i as f64) * (2.0 * PI / n as f64);
                let (ca, sa) = (a.cos(), a.sin());
                out.push((cx + dx * ca - dy * sa, cy + dx * sa + dy * ca));
                out.push((cx + (-dx) * ca - dy * sa, cy + (-dx) * sa + dy * ca));
            }
            out
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn expands_radial_mandala_and_axis_symmetry_points() {
        assert_eq!(expand_symmetry_points(110.0, 100.0, 100.0, 100.0, SymmetryMode::None).len(), 1);
        assert_eq!(expand_symmetry_points(110.0, 100.0, 100.0, 100.0, SymmetryMode::Vertical), vec![(110.0, 100.0), (90.0, 100.0)]);
        assert_eq!(expand_symmetry_points(110.0, 100.0, 100.0, 100.0, SymmetryMode::Both).len(), 4);
        assert_eq!(expand_symmetry_points(110.0, 100.0, 100.0, 100.0, SymmetryMode::Radial(6)).len(), 6);
        assert_eq!(expand_symmetry_points(110.0, 100.0, 100.0, 100.0, SymmetryMode::Mandala(6)).len(), 12);
    }
}
