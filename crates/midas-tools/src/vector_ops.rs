//! Vector path operations (Fase 3): Ramer-Douglas-Peucker simplify & normal-extrusion offset.
use crate::vector::Point;

fn perp_dist(p: Point, a: Point, b: Point) -> f64 {
    let dx = b.x - a.x;
    let dy = b.y - a.y;
    let len_sq = dx * dx + dy * dy;
    if len_sq < 1e-12 {
        return ((p.x - a.x).powi(2) + (p.y - a.y).powi(2)).sqrt();
    }
    let t = (((p.x - a.x) * dx + (p.y - a.y) * dy) / len_sq).clamp(0.0, 1.0);
    let px = a.x + t * dx;
    let py = a.y + t * dy;
    ((p.x - px).powi(2) + (p.y - py).powi(2)).sqrt()
}

/// Simplifies a polyline using Ramer-Douglas-Peucker with tolerance `epsilon` (px).
pub fn simplify_rdp(pts: &[Point], epsilon: f64) -> Vec<Point> {
    if pts.len() <= 2 || epsilon <= 0.0 {
        return pts.to_vec();
    }
    let mut max_d = 0.0;
    let mut idx = 0;
    let first = pts[0];
    let last = pts[pts.len() - 1];
    for (i, &p) in pts.iter().enumerate().skip(1).take(pts.len() - 2) {
        let d = perp_dist(p, first, last);
        if d > max_d {
            max_d = d;
            idx = i;
        }
    }
    if max_d > epsilon {
        let mut left = simplify_rdp(&pts[..=idx], epsilon);
        let right = simplify_rdp(&pts[idx..], epsilon);
        left.pop();
        left.extend(right);
        left
    } else {
        vec![first, last]
    }
}

/// Offsets a closed polygon contour outward by `distance` using averaged vertex normals.
pub fn offset_polygon(pts: &[Point], distance: f64) -> Vec<Point> {
    let n = pts.len();
    if n < 3 {
        return pts.to_vec();
    }
    let mut out = Vec::with_capacity(n);
    for i in 0..n {
        let prev = pts[(i + n - 1) % n];
        let curr = pts[i];
        let next = pts[(i + 1) % n];
        let (dx1, dy1) = (curr.x - prev.x, curr.y - prev.y);
        let (dx2, dy2) = (next.x - curr.x, next.y - curr.y);
        let l1 = (dx1 * dx1 + dy1 * dy1).sqrt().max(1e-9);
        let l2 = (dx2 * dx2 + dy2 * dy2).sqrt().max(1e-9);
        let (nx1, ny1) = (dy1 / l1, -dx1 / l1);
        let (nx2, ny2) = (dy2 / l2, -dx2 / l2);
        let (mut nx, mut ny) = (nx1 + nx2, ny1 + ny2);
        let nl = (nx * nx + ny * ny).sqrt().max(1e-9);
        nx /= nl;
        ny /= nl;
        let dot = (nx * nx1 + ny * ny1).max(0.25);
        let miter = (distance / dot).clamp(-distance.abs() * 4.0, distance.abs() * 4.0);
        out.push(Point { x: curr.x + nx * miter, y: curr.y + ny * miter });
    }
    out
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn simplifies_collinear_points_and_offsets_square() {
        let line = vec![
            Point { x: 0.0, y: 0.0 },
            Point { x: 5.0, y: 0.1 },
            Point { x: 10.0, y: 0.0 },
        ];
        assert_eq!(simplify_rdp(&line, 0.5).len(), 2);

        let sq = vec![
            Point { x: 0.0, y: 0.0 },
            Point { x: 10.0, y: 0.0 },
            Point { x: 10.0, y: 10.0 },
            Point { x: 0.0, y: 10.0 },
        ];
        let grown = offset_polygon(&sq, 2.0);
        assert_eq!(grown.len(), 4);
        assert!((grown[0].x - (-2.0)).abs() < 1e-6 && (grown[0].y - (-2.0)).abs() < 1e-6);
    }
}
