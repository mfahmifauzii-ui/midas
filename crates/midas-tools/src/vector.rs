//! Vector, Pen/Bezier path, Pencil simplification, and Boolean live ops (Fase 5).
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq)]
pub struct Point {
    pub x: f64,
    pub y: f64,
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq)]
pub struct BezierNode {
    pub anchor: Point,
    pub handle_in: Option<Point>,
    pub handle_out: Option<Point>,
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum BooleanOpKind {
    Union,
    Subtract,
    Intersect,
    Exclude,
}

fn perp_dist(p: Point, a: Point, b: Point) -> f64 {
    let dx = b.x - a.x;
    let dy = b.y - a.y;
    let len = (dx * dx + dy * dy).sqrt();
    if len < 1e-9 {
        return ((p.x - a.x).powi(2) + (p.y - a.y).powi(2)).sqrt();
    }
    ((dy * p.x - dx * p.y + b.x * a.y - b.y * a.x).abs()) / len
}

/// Ramer-Douglas-Peucker simplification for Pencil freehand strokes.
pub fn simplify_polyline(points: &[Point], epsilon: f64) -> Vec<Point> {
    if points.len() <= 2 {
        return points.to_vec();
    }
    let eps = epsilon.max(0.0);
    let first = points[0];
    let last = *points.last().unwrap();
    let mut max_d = 0.0;
    let mut max_i = 0;
    for (i, &p) in points.iter().enumerate().skip(1).take(points.len() - 2) {
        let d = perp_dist(p, first, last);
        if d > max_d {
            max_d = d;
            max_i = i;
        }
    }
    if max_d > eps {
        let mut left = simplify_polyline(&points[..=max_i], eps);
        let right = simplify_polyline(&points[max_i..], eps);
        left.pop();
        left.extend(right);
        left
    } else {
        vec![first, last]
    }
}
