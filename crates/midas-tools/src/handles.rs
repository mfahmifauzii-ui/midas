//! Interactive on-canvas handles for gradients, image crop/transform, and live shader parameters (Fase 5).
use crate::vector::Point;
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct CanvasHandle {
    pub id: String,
    pub kind: String,
    pub pos: Point,
    pub label: String,
}

/// Computes normalized gradient handles for linear/radial/angular/diamond paints in a box `[x, y, w, h]`.
pub fn gradient_handles(kind: &str, x: f64, y: f64, w: f64, h: f64, angle_deg: f64) -> Vec<CanvasHandle> {
    let cx = x + w * 0.5;
    let cy = y + h * 0.5;
    let rad = angle_deg.to_radians();
    let dx = rad.cos() * w * 0.45;
    let dy = rad.sin() * h * 0.45;
    match kind {
        "radial" | "diamond" | "angular" => vec![
            CanvasHandle { id: "center".into(), kind: kind.into(), pos: Point { x: cx, y: cy }, label: "Center".into() },
            CanvasHandle { id: "radius".into(), kind: kind.into(), pos: Point { x: cx + dx, y: cy + dy }, label: "Radius".into() },
        ],
        _ => vec![
            CanvasHandle { id: "start".into(), kind: "linear".into(), pos: Point { x: cx - dx, y: cy - dy }, label: "Start".into() },
            CanvasHandle { id: "end".into(), kind: "linear".into(), pos: Point { x: cx + dx, y: cy + dy }, label: "End".into() },
        ],
    }
}

/// Maps a normalized `[0..=1]` shader handle drag position into `[min, max]`.
pub fn shader_handle_value(t: f64, min: f64, max: f64) -> f64 {
    min + (max - min) * t.clamp(0.0, 1.0)
}
