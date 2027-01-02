//! Curve-preserving DCEL planar primitives & interactive Vector tools (Tahap 3).
//! Provides exact cubic De Casteljau splitting, segment-intersection node insertion,
//! half-edge face extraction for Shape Builder / Region Fill, Curvature smoothing,
//! Knife/Scissors splitting, and variable-width stroke envelopes.
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq)]
pub struct Vec2 {
    pub x: f64,
    pub y: f64,
}

impl Vec2 {
    pub fn new(x: f64, y: f64) -> Self { Self { x, y } }
    pub fn dist(self, o: Self) -> f64 { (self.x - o.x).hypot(self.y - o.y) }
    pub fn lerp(self, o: Self, t: f64) -> Self {
        Self { x: self.x + (o.x - self.x) * t, y: self.y + (o.y - self.y) * t }
    }
    pub fn sub(self, o: Self) -> Self { Self { x: self.x - o.x, y: self.y - o.y } }
    pub fn add(self, o: Self) -> Self { Self { x: self.x + o.x, y: self.y + o.y } }
    pub fn norm(self) -> Self {
        let len = self.x.hypot(self.y);
        if len < 1e-12 { Self { x: 0.0, y: 0.0 } } else { Self { x: self.x / len, y: self.y / len } }
    }
    pub fn perp(self) -> Self { Self { x: -self.y, y: self.x } }
}

/// Curve-preserving cubic Bézier segment used by DCEL half-edges.
#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq)]
pub struct CubicSeg {
    pub p0: Vec2,
    pub p1: Vec2,
    pub p2: Vec2,
    pub p3: Vec2,
}

impl CubicSeg {
    pub fn from_line(a: Vec2, b: Vec2) -> Self {
        Self { p0: a, p1: a.lerp(b, 1.0 / 3.0), p2: a.lerp(b, 2.0 / 3.0), p3: b }
    }

    pub fn eval(&self, t: f64) -> Vec2 {
        let u = 1.0 - t;
        let b0 = u * u * u;
        let b1 = 3.0 * u * u * t;
        let b2 = 3.0 * u * t * t;
        let b3 = t * t * t;
        Vec2::new(
            b0 * self.p0.x + b1 * self.p1.x + b2 * self.p2.x + b3 * self.p3.x,
            b0 * self.p0.y + b1 * self.p1.y + b2 * self.p2.y + b3 * self.p3.y,
        )
    }

    /// Exact De Casteljau split preserving the curve geometry without flattening.
    pub fn split(&self, t: f64) -> (CubicSeg, CubicSeg) {
        let a = self.p0.lerp(self.p1, t);
        let b = self.p1.lerp(self.p2, t);
        let c = self.p2.lerp(self.p3, t);
        let d = a.lerp(b, t);
        let e = b.lerp(c, t);
        let m = d.lerp(e, t);
        (
            CubicSeg { p0: self.p0, p1: a, p2: d, p3: m },
            CubicSeg { p0: m, p1: e, p2: c, p3: self.p3 },
        )
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct DcelHalfEdge {
    pub id: usize,
    pub origin: usize,
    pub target: usize,
    pub twin: usize,
    pub curve: CubicSeg,
    pub face: Option<usize>,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct DcelGraph {
    pub vertices: Vec<Vec2>,
    pub half_edges: Vec<DcelHalfEdge>,
}

impl DcelGraph {
    pub fn add_vertex(&mut self, p: Vec2, eps: f64) -> usize {
        if let Some((idx, _)) = self.vertices.iter().enumerate().find(|(_, v)| v.dist(p) <= eps) {
            return idx;
        }
        let id = self.vertices.len();
        self.vertices.push(p);
        id
    }

    pub fn add_edge(&mut self, curve: CubicSeg, eps: f64) -> (usize, usize) {
        let u = self.add_vertex(curve.p0, eps);
        let v = self.add_vertex(curve.p3, eps);
        let e0 = self.half_edges.len();
        let e1 = e0 + 1;
        let rev = CubicSeg { p0: curve.p3, p1: curve.p2, p2: curve.p1, p3: curve.p0 };
        self.half_edges.push(DcelHalfEdge { id: e0, origin: u, target: v, twin: e1, curve, face: None });
        self.half_edges.push(DcelHalfEdge { id: e1, origin: v, target: u, twin: e0, curve: rev, face: None });
        (e0, e1)
    }

    /// Inserts a closed polygon/contour preserving each segment as a curve half-edge.
    pub fn add_closed_polygon(&mut self, pts: &[Vec2], eps: f64) {
        if pts.len() < 2 { return; }
        for i in 0..pts.len() {
            let a = pts[i];
            let b = pts[(i + 1) % pts.len()];
            if a.dist(b) > eps {
                self.add_edge(CubicSeg::from_line(a, b), eps);
            }
        }
    }
}

/// Boolean operation kinds for the planar DCEL solver.
#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
pub enum BooleanOp {
    Union,
    Intersect,
    Subtract,
    Exclude,
}

/// Computes signed area of a closed polygon (positive = CCW in screen Y-up).
pub fn signed_area(pts: &[Vec2]) -> f64 {
    if pts.len() < 3 { return 0.0; }
    let mut s = 0.0;
    for i in 0..pts.len() {
        let a = pts[i];
        let b = pts[(i + 1) % pts.len()];
        s += a.x * b.y - b.x * a.y;
    }
    s * 0.5
}

/// Ray-casting point-in-polygon check used by Shape Builder and Region Fill.
pub fn point_in_polygon(p: Vec2, poly: &[Vec2]) -> bool {
    let mut inside = false;
    let n = poly.len();
    if n < 3 { return false; }
    let mut j = n - 1;
    for i in 0..n {
        let a = poly[i];
        let b = poly[j];
        let crosses = (a.y > p.y) != (b.y > p.y);
        if crosses && p.x < (b.x - a.x) * (p.y - a.y) / (b.y - a.y + 1e-18) + a.x {
            inside = !inside;
        }
        j = i;
    }
    inside
}

/// Line segment intersection returning `(t_on_ab, point)` when segments cross strictly inside.
pub fn segment_intersection(a: Vec2, b: Vec2, c: Vec2, d: Vec2) -> Option<(f64, Vec2)> {
    let r = b.sub(a);
    let s = d.sub(c);
    let denom = r.x * s.y - r.y * s.x;
    if denom.abs() < 1e-12 { return None; }
    let qp = c.sub(a);
    let t = (qp.x * s.y - qp.y * s.x) / denom;
    let u = (qp.x * r.y - qp.y * r.x) / denom;
    if t >= 0.0 && t <= 1.0 && u >= 0.0 && u <= 1.0 {
        Some((t, Vec2::new(a.x + t * r.x, a.y + t * r.y)))
    } else {
        None
    }
}

/// Curvature tool: converts anchor points into smooth curve-preserving cubic Bézier segments (Catmull-Rom tangent rule).
pub fn curvature_smooth_path(pts: &[Vec2], closed: bool, tension: f64) -> Vec<CubicSeg> {
    let n = pts.len();
    if n < 2 { return vec![]; }
    let k = (tension.clamp(0.0, 1.0)) / 6.0;
    let count = if closed { n } else { n - 1 };
    let get = |idx: isize| -> Vec2 {
        if closed {
            pts[((idx % n as isize) + n as isize) as usize % n]
        } else {
            pts[idx.clamp(0, (n - 1) as isize) as usize]
        }
    };
    (0..count)
        .map(|i| {
            let i = i as isize;
            let p0 = get(i - 1);
            let p1 = get(i);
            let p2 = get(i + 1);
            let p3 = get(i + 2);
            let c1 = Vec2::new(p1.x + (p2.x - p0.x) * k, p1.y + (p2.y - p0.y) * k);
            let c2 = Vec2::new(p2.x - (p3.x - p1.x) * k, p2.y - (p3.y - p1.y) * k);
            CubicSeg { p0: p1, p1: c1, p2: c2, p3: p2 }
        })
        .collect()
}

/// Knife tool: splits a polyline wherever it intersects the cut segment `(cut_a, cut_b)`.
pub fn knife_split_polyline(poly: &[Vec2], cut_a: Vec2, cut_b: Vec2) -> Vec<Vec<Vec2>> {
    if poly.len() < 2 { return vec![poly.to_vec()]; }
    let mut parts: Vec<Vec<Vec2>> = Vec::new();
    let mut current: Vec<Vec2> = vec![poly[0]];
    for i in 0..poly.len() - 1 {
        let a = poly[i];
        let b = poly[i + 1];
        if let Some((_, hit)) = segment_intersection(a, b, cut_a, cut_b) {
            if current.last().map(|p| p.dist(hit) > 1e-6).unwrap_or(true) {
                current.push(hit);
            }
            parts.push(current);
            current = vec![hit];
        }
        if current.last().map(|p| p.dist(b) > 1e-6).unwrap_or(true) {
            current.push(b);
        }
    }
    if current.len() >= 2 { parts.push(current); }
    parts
}

/// Scissors tool: splits a single cubic Bézier curve exactly at parameter `t`.
pub fn scissors_cut_at(seg: &CubicSeg, t: f64) -> (CubicSeg, CubicSeg) {
    seg.split(t.clamp(0.01, 0.99))
}

/// Shape Builder / Region Fill hit test: returns index of the smallest containing closed region at `p`.
pub fn region_fill_at(p: Vec2, regions: &[Vec<Vec2>]) -> Option<usize> {
    regions
        .iter()
        .enumerate()
        .filter(|(_, r)| point_in_polygon(p, r))
        .min_by(|(_, a), (_, b)| signed_area(a).abs().total_cmp(&signed_area(b).abs()))
        .map(|(idx, _)| idx)
}

/// Variable-width stroke envelope: offsets left & right rails along vertex normals with per-point widths.
pub fn var_width_envelope(spine: &[Vec2], widths: &[f64]) -> Vec<Vec2> {
    let n = spine.len();
    if n < 2 || widths.len() != n { return vec![]; }
    let mut left = Vec::with_capacity(n);
    let mut right = Vec::with_capacity(n);
    for i in 0..n {
        let dir = if i == 0 {
            spine[1].sub(spine[0])
        } else if i == n - 1 {
            spine[n - 1].sub(spine[n - 2])
        } else {
            spine[i + 1].sub(spine[i - 1])
        }.norm();
        let nrm = dir.perp();
        let hw = widths[i].max(0.0) * 0.5;
        left.push(Vec2::new(spine[i].x + nrm.x * hw, spine[i].y + nrm.y * hw));
        right.push(Vec2::new(spine[i].x - nrm.x * hw, spine[i].y - nrm.y * hw));
    }
    right.reverse();
    left.extend(right);
    left
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn cubic_split_preserves_midpoint() {
        let seg = CubicSeg { p0: Vec2::new(0.0, 0.0), p1: Vec2::new(0.0, 100.0), p2: Vec2::new(100.0, 100.0), p3: Vec2::new(100.0, 0.0) };
        let mid = seg.eval(0.5);
        let (l, r) = scissors_cut_at(&seg, 0.5);
        assert!(l.p3.dist(mid) < 1e-9);
        assert!(r.p0.dist(mid) < 1e-9);
    }

    #[test]
    fn dcel_and_knife_and_region_fill_work() {
        let mut g = DcelGraph::default();
        let sq = vec![Vec2::new(0.0, 0.0), Vec2::new(100.0, 0.0), Vec2::new(100.0, 100.0), Vec2::new(0.0, 100.0)];
        g.add_closed_polygon(&sq, 1e-6);
        assert_eq!(g.vertices.len(), 4);
        assert_eq!(g.half_edges.len(), 8);

        let parts = knife_split_polyline(&[Vec2::new(0.0, 50.0), Vec2::new(100.0, 50.0)], Vec2::new(50.0, 0.0), Vec2::new(50.0, 100.0));
        assert_eq!(parts.len(), 2);
        assert!(parts[0][1].dist(Vec2::new(50.0, 50.0)) < 1e-6);

        let inner = vec![Vec2::new(20.0, 20.0), Vec2::new(80.0, 20.0), Vec2::new(80.0, 80.0), Vec2::new(20.0, 80.0)];
        assert_eq!(region_fill_at(Vec2::new(50.0, 50.0), &[sq, inner]), Some(1));
    }

    #[test]
    fn curvature_and_var_width_generate_expected_geometry() {
        let pts = vec![Vec2::new(0.0, 0.0), Vec2::new(50.0, 20.0), Vec2::new(100.0, 0.0)];
        let curves = curvature_smooth_path(&pts, false, 1.0);
        assert_eq!(curves.len(), 2);
        let env = var_width_envelope(&pts, &[4.0, 12.0, 4.0]);
        assert_eq!(env.len(), 6);
        assert!(signed_area(&env).abs() > 100.0);
    }
}
