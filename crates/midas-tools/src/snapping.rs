//! Smart Guides & sub-pixel snapping engine (Fase 5).
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq)]
pub struct Rect {
    pub x: f64,
    pub y: f64,
    pub w: f64,
    pub h: f64,
}

#[derive(Debug, Clone, Copy, Serialize, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum GuideAxis {
    X,
    Y,
}

#[derive(Debug, Clone, Copy, Serialize, PartialEq)]
pub struct SnapGuide {
    pub axis: GuideAxis,
    /// Guide coordinate in world space.
    pub pos: f64,
    /// Start/end extent along the perpendicular axis.
    pub start: f64,
    pub end: f64,
}

#[derive(Debug, Clone, Serialize, PartialEq)]
pub struct SnapResult {
    pub dx: f64,
    pub dy: f64,
    pub guides: Vec<SnapGuide>,
}

/// Computes sub-pixel snap deltas and alignment guides against sibling bounds.
pub fn compute_snap(target: Rect, siblings: &[Rect], threshold: f64) -> SnapResult {
    let thresh = threshold.max(0.5);
    let mut best_dx: Option<(f64, SnapGuide)> = None;
    let mut best_dy: Option<(f64, SnapGuide)> = None;

    let t_xs = [target.x, target.x + target.w * 0.5, target.x + target.w];
    let t_ys = [target.y, target.y + target.h * 0.5, target.y + target.h];

    for sib in siblings {
        let s_xs = [sib.x, sib.x + sib.w * 0.5, sib.x + sib.w];
        let s_ys = [sib.y, sib.y + sib.h * 0.5, sib.y + sib.h];

        for &tx in &t_xs {
            for &sx in &s_xs {
                let d = sx - tx;
                if d.abs() <= thresh && best_dx.as_ref().is_none_or(|(b, _)| d.abs() < b.abs()) {
                    let start = target.y.min(sib.y);
                    let end = (target.y + target.h).max(sib.y + sib.h);
                    best_dx = Some((d, SnapGuide { axis: GuideAxis::X, pos: sx, start, end }));
                }
            }
        }
        for &ty in &t_ys {
            for &sy in &s_ys {
                let d = sy - ty;
                if d.abs() <= thresh && best_dy.as_ref().is_none_or(|(b, _)| d.abs() < b.abs()) {
                    let start = target.x.min(sib.x);
                    let end = (target.x + target.w).max(sib.x + sib.w);
                    best_dy = Some((d, SnapGuide { axis: GuideAxis::Y, pos: sy, start, end }));
                }
            }
        }
    }

    let mut guides = Vec::new();
    let dx = best_dx.map(|(d, g)| { guides.push(g); d }).unwrap_or(0.0);
    let dy = best_dy.map(|(d, g)| { guides.push(g); d }).unwrap_or(0.0);
    SnapResult { dx, dy, guides }
}
