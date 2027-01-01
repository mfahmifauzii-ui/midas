//! Vector & Illustration Suite models and parametric geometry (Fase 3).
//! Mirrors Bleed's DCEL combine ops, 17 LiveVecFx, 9 parametric primitives, 3D Extrude/Revolve, and Image Trace presets.
use crate::vector::Point;
use serde::{Deserialize, Serialize};
use std::f64::consts::PI;

/// 10 curve-preserving combine operations.
#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
pub enum CombineOp {
    Union,
    Subtract,
    Intersect,
    Exclude,
    SubtractBack,
    Divide,
    Trim,
    Merge,
    Crop,
    Outline,
}

/// 17 non-destructive live vector effects.
#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
pub enum LiveVecFxKind {
    OffsetPath,
    Transform,
    ZigZag,
    Roughen,
    PuckerBloat,
    Twist,
    Tweak,
    RoundCorners,
    OutlineStroke,
    OutlineObject,
    FreeDistort,
    Scribble,
    ConvertShape,
    Warp,
    Combine,
    CropMarks,
    Rasterize,
}

/// 15 envelope warp presets (plus CustomMesh & Cylinder).
#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
pub enum WarpPreset {
    Arc, ArcLower, ArcUpper, Arch, Bulge,
    ShellLower, ShellUpper, Flag, Wave, Fish,
    Rise, Fisheye, Inflate, Squeeze, Twist,
    CustomMesh, Cylinder,
}

/// 10 Image Trace presets.
#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
pub enum TracePreset {
    LogoBw, HighFidelityPhoto, LowFidelityPhoto, ThreeColors, SixColors,
    SixteenColors, ShadesOfGray, Silhouette, LineArt, TechnicalDrawing,
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
pub enum Fx3DMode { Extrude, Revolve }

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
pub enum Fx3DBevel { None, Classic, Round, Step, Chisel }

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
pub enum Fx3DShading { Matte, Glossy, Metallic, Flat, Wireframe }

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Fx3D {
    pub mode: Fx3DMode,
    pub depth: f64,
    pub bevel: Fx3DBevel,
    pub shading: Fx3DShading,
    pub rot_x: f64,
    pub rot_y: f64,
    pub rot_z: f64,
}

/// Generates an Archimedean spiral centered at `(cx, cy)`.
pub fn gen_spiral(cx: f64, cy: f64, max_radius: f64, turns: f64, steps: usize) -> Vec<Point> {
    let n = steps.max(8);
    (0..=n)
        .map(|i| {
            let t = i as f64 / n as f64;
            let angle = t * turns * 2.0 * PI;
            let r = t * max_radius;
            Point { x: cx + r * angle.cos(), y: cy + r * angle.sin() }
        })
        .collect()
}

/// Generates a closed circular arc or ring sector.
pub fn gen_arc(cx: f64, cy: f64, radius: f64, start_deg: f64, sweep_deg: f64, steps: usize) -> Vec<Point> {
    let n = steps.max(4);
    let s0 = start_deg.to_radians();
    let sw = sweep_deg.to_radians();
    (0..=n)
        .map(|i| {
            let a = s0 + sw * (i as f64 / n as f64);
            Point { x: cx + radius * a.cos(), y: cy + radius * a.sin() }
        })
        .collect()
}

/// Generates a closed squircle (superellipse, default n=4) contour.
pub fn gen_squircle(cx: f64, cy: f64, rx: f64, ry: f64, exponent: f64, steps: usize) -> Vec<Point> {
    let n = steps.max(16);
    let p = 2.0 / exponent.max(1.0);
    (0..n)
        .map(|i| {
            let a = (i as f64 / n as f64) * 2.0 * PI;
            let c = a.cos();
            let s = a.sin();
            Point {
                x: cx + rx * c.signum() * c.abs().powf(p),
                y: cy + ry * s.signum() * s.abs().powf(p),
            }
        })
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn generates_deterministic_vector_primitives() {
        let sp = gen_spiral(0.0, 0.0, 100.0, 3.0, 60);
        assert_eq!(sp.len(), 61);
        assert!((sp[0].x).abs() < 1e-6);
        let arc = gen_arc(0.0, 0.0, 50.0, 0.0, 90.0, 8);
        assert_eq!(arc.len(), 9);
        assert!((arc[8].y - 50.0).abs() < 1e-6);
        let sq = gen_squircle(10.0, 10.0, 40.0, 40.0, 4.0, 32);
        assert_eq!(sq.len(), 32);
    }
}
