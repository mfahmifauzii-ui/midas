//! Live Vector FX evaluators (ZigZag, Pucker/Bloat, Twist, Envelope Warp, Live Blend)
//! complementing `vector_suite.rs` and `vector_ops.rs`.

use serde::{Deserialize, Serialize};
use std::f64::consts::PI;

/// Applies a deterministic ZigZag displacement along segment normals.
pub fn fx_zigzag(points: &[(f64, f64)], size: f64, ridges: usize) -> Vec<(f64, f64)> {
    if points.len() < 2 || ridges == 0 {
        return points.to_vec();
    }
    let mut out = Vec::new();
    for (si, w) in points.windows(2).enumerate() {
        let (x0, y0) = w[0];
        let (x1, y1) = w[1];
        let dx = x1 - x0;
        let dy = y1 - y0;
        let len = dx.hypot(dy).max(1e-9);
        let nx = -dy / len;
        let ny = dx / len;
        if si == 0 {
            out.push((x0, y0));
        }
        let steps = ridges * 2;
        for i in 1..=steps {
            let t = i as f64 / steps as f64;
            let amp = if i == steps { 0.0 } else if i % 2 == 1 { size } else { -size };
            out.push((x0 + dx * t + nx * amp, y0 + dy * t + ny * amp));
        }
    }
    out
}

/// Applies radial Pucker (amount < 0) or Bloat (amount > 0) around the bounding centroid.
pub fn fx_pucker_bloat(points: &[(f64, f64)], amount: f64) -> Vec<(f64, f64)> {
    if points.is_empty() {
        return Vec::new();
    }
    let (cx, cy) = points.iter().fold((0.0, 0.0), |(ax, ay), &(x, y)| (ax + x, ay + y));
    let n = points.len() as f64;
    let cx = cx / n;
    let cy = cy / n;
    let factor = (1.0 + amount.clamp(-0.95, 2.0)).max(0.05);
    points.iter().map(|&(x, y)| (cx + (x - cx) * factor, cy + (y - cy) * factor)).collect()
}

/// Rotates vertices proportionally to distance from centroid (`angle_deg` at max radius).
pub fn fx_twist(points: &[(f64, f64)], angle_deg: f64) -> Vec<(f64, f64)> {
    if points.is_empty() {
        return Vec::new();
    }
    let (cx, cy) = points.iter().fold((0.0, 0.0), |(ax, ay), &(x, y)| (ax + x, ay + y));
    let n = points.len() as f64;
    let cx = cx / n;
    let cy = cy / n;
    let max_r = points.iter().map(|&(x, y)| (x - cx).hypot(y - cy)).fold(1e-9_f64, f64::max);
    let max_rad = angle_deg * PI / 180.0;
    points
        .iter()
        .map(|&(x, y)| {
            let dx = x - cx;
            let dy = y - cy;
            let r = dx.hypot(dy);
            let theta = max_rad * (r / max_r);
            let (s, c) = theta.sin_cos();
            (cx + dx * c - dy * s, cy + dx * s + dy * c)
        })
        .collect()
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "kebab-case")]
pub enum EnvelopePreset {
    Arc,
    Arch,
    Bulge,
    Flag,
    Wave,
}

/// Warps normalized points inside `[min_x..max_x, min_y..max_y]` using an Envelope preset.
pub fn fx_envelope_warp(points: &[(f64, f64)], preset: EnvelopePreset, bend: f64) -> Vec<(f64, f64)> {
    if points.len() < 2 {
        return points.to_vec();
    }
    let min_x = points.iter().map(|p| p.0).fold(f64::INFINITY, f64::min);
    let max_x = points.iter().map(|p| p.0).fold(f64::NEG_INFINITY, f64::max);
    let min_y = points.iter().map(|p| p.1).fold(f64::INFINITY, f64::min);
    let max_y = points.iter().map(|p| p.1).fold(f64::NEG_INFINITY, f64::max);
    let w = (max_x - min_x).max(1e-9);
    let h = (max_y - min_y).max(1e-9);
    let amp = h * 0.5 * bend.clamp(-1.0, 1.0);

    points
        .iter()
        .map(|&(x, y)| {
            let u = (x - min_x) / w;
            let v = (y - min_y) / h - 0.5;
            let dy = match preset {
                EnvelopePreset::Arc => -amp * (u * PI).sin(),
                EnvelopePreset::Arch => -amp * (1.0 - (2.0 * u - 1.0).powi(2)),
                EnvelopePreset::Bulge => amp * (u * PI).sin() * v * 2.0,
                EnvelopePreset::Flag => amp * (u * 2.0 * PI).sin(),
                EnvelopePreset::Wave => amp * (u * 3.0 * PI).sin(),
            };
            (x, y + dy)
        })
        .collect()
}

/// Linearly interpolates `steps` intermediate paths between `a` and `b` (same vertex count).
pub fn fx_live_blend(a: &[(f64, f64)], b: &[(f64, f64)], steps: usize) -> Vec<Vec<(f64, f64)>> {
    if a.len() != b.len() || a.is_empty() || steps == 0 {
        return Vec::new();
    }
    (1..=steps)
        .map(|s| {
            let t = s as f64 / (steps + 1) as f64;
            a.iter()
                .zip(b.iter())
                .map(|(&(ax, ay), &(bx, by))| (ax + (bx - ax) * t, ay + (by - ay) * t))
                .collect()
        })
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn zigzag_adds_ridge_vertices() {
        let out = fx_zigzag(&[(0.0, 0.0), (100.0, 0.0)], 10.0, 3);
        assert_eq!(out.len(), 7);
        assert!((out[1].1 - 10.0).abs() < 1e-6);
        assert!((out[2].1 + 10.0).abs() < 1e-6);
    }

    #[test]
    fn pucker_bloat_scales_from_centroid() {
        let sq = vec![(0.0, 0.0), (10.0, 0.0), (10.0, 10.0), (0.0, 10.0)];
        let bloated = fx_pucker_bloat(&sq, 0.5);
        assert!(bloated[1].0 > 10.0);
        let puckered = fx_pucker_bloat(&sq, -0.5);
        assert!(puckered[1].0 < 10.0);
    }

    #[test]
    fn twist_preserves_centroid() {
        let pts = vec![(-10.0, 0.0), (10.0, 0.0)];
        let tw = fx_twist(&pts, 90.0);
        assert!((tw[0].0.abs()) < 1e-6);
        assert!((tw[0].1 + 10.0).abs() < 1e-6);
    }

    #[test]
    fn envelope_and_live_blend_work() {
        let line = vec![(0.0, 0.0), (50.0, 0.0), (100.0, 0.0), (100.0, 100.0)];
        let warped = fx_envelope_warp(&line, EnvelopePreset::Arc, 0.5);
        assert!(warped[1].1 < 0.0);
        let mid = fx_live_blend(&[(0.0, 0.0)], &[(100.0, 200.0)], 1);
        assert_eq!(mid, vec![vec![(50.0, 100.0)]]);
    }
}
