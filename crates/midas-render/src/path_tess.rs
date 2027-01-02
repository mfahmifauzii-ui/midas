//! Vector path tessellation for `midas-render` (Tahap 2).
//! Flattens `kurbo::BezPath` curves and triangulates simple polygons (convex or
//! concave) via ear clipping, plus stroke polyline expansion into triangle meshes.

use bytemuck::{Pod, Zeroable};
use kurbo::{BezPath, PathEl, Point};

#[repr(C)]
#[derive(Debug, Clone, Copy, Pod, Zeroable, PartialEq)]
pub struct GpuPathVertex {
    pub pos: [f32; 2],
    pub color: [f32; 4],
}

#[derive(Debug, Clone, Default, PartialEq)]
pub struct PathMesh {
    pub vertices: Vec<GpuPathVertex>,
    pub indices: Vec<u32>,
}

impl PathMesh {
    pub fn is_empty(&self) -> bool {
        self.indices.is_empty()
    }

    pub fn append(&mut self, other: &PathMesh) {
        let base = self.vertices.len() as u32;
        self.vertices.extend_from_slice(&other.vertices);
        self.indices.extend(other.indices.iter().map(|i| i + base));
    }
}

fn signed_area(pts: &[[f32; 2]]) -> f32 {
    let mut area = 0.0f32;
    let n = pts.len();
    for i in 0..n {
        let a = pts[i];
        let b = pts[(i + 1) % n];
        area += a[0] * b[1] - b[0] * a[1];
    }
    area * 0.5
}

fn cross(o: [f32; 2], a: [f32; 2], b: [f32; 2]) -> f32 {
    (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
}

fn point_in_triangle(p: [f32; 2], a: [f32; 2], b: [f32; 2], c: [f32; 2]) -> bool {
    let c1 = cross(a, b, p);
    let c2 = cross(b, c, p);
    let c3 = cross(c, a, p);
    c1 >= -1e-6 && c2 >= -1e-6 && c3 >= -1e-6
}

/// A vector vertex with optional absolute cubic Bezier handles (Midas node format).
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct PathPoint {
    pub x: f32,
    pub y: f32,
    pub in_handle: Option<[f32; 2]>,
    pub out_handle: Option<[f32; 2]>,
}

/// Converts Midas `points` (with optional cubic `in`/`out` handles) into a `kurbo::BezPath`.
pub fn midas_points_to_bez_path(points: &[PathPoint], closed: bool) -> BezPath {
    let mut path = BezPath::new();
    if points.is_empty() {
        return path;
    }
    path.move_to(Point::new(points[0].x as f64, points[0].y as f64));
    let n = points.len();
    let seg_count = if closed { n } else { n.saturating_sub(1) };
    for i in 0..seg_count {
        let a = points[i];
        let b = points[(i + 1) % n];
        if a.out_handle.is_some() || b.in_handle.is_some() {
            let c1 = a.out_handle.unwrap_or([a.x, a.y]);
            let c2 = b.in_handle.unwrap_or([b.x, b.y]);
            path.curve_to(
                Point::new(c1[0] as f64, c1[1] as f64),
                Point::new(c2[0] as f64, c2[1] as f64),
                Point::new(b.x as f64, b.y as f64),
            );
        } else {
            path.line_to(Point::new(b.x as f64, b.y as f64));
        }
    }
    if closed {
        path.close_path();
    }
    path
}

/// Parses an SVG path `d` string (`M/L/H/V/C/S/Q/T/A/Z`) into a `kurbo::BezPath`.
pub fn parse_svg_path(d: &str) -> Result<BezPath, String> {
    BezPath::from_svg(d).map_err(|e| e.to_string())
}

fn clean_ring(points: &[[f32; 2]]) -> Vec<[f32; 2]> {
    let mut ring: Vec<[f32; 2]> = Vec::with_capacity(points.len());
    for &p in points {
        if let Some(&prev) = ring.last() {
            if (p[0] - prev[0]).abs() < 1e-5 && (p[1] - prev[1]).abs() < 1e-5 {
                continue;
            }
        }
        ring.push(p);
    }
    if ring.len() >= 2 {
        let first = ring[0];
        let last = *ring.last().unwrap();
        if (first[0] - last[0]).abs() < 1e-5 && (first[1] - last[1]).abs() < 1e-5 {
            ring.pop();
        }
    }
    ring
}

fn point_in_ring(p: [f32; 2], ring: &[[f32; 2]]) -> bool {
    let mut inside = false;
    let n = ring.len();
    let mut j = n.saturating_sub(1);
    for i in 0..n {
        let a = ring[i];
        let b = ring[j];
        let intersects = ((a[1] > p[1]) != (b[1] > p[1]))
            && (p[0] < (b[0] - a[0]) * (p[1] - a[1]) / ((b[1] - a[1]).abs().max(1e-12) * (b[1] - a[1]).signum()) + a[0]);
        if intersects {
            inside = !inside;
        }
        j = i;
    }
    inside
}

/// Bridges a CW hole ring into a CCW outer ring by finding a mutually visible vertex.
fn bridge_hole_into_outer(outer: &mut Vec<[f32; 2]>, hole: &[[f32; 2]]) {
    if hole.len() < 3 || outer.len() < 3 {
        return;
    }
    // Rightmost vertex of the hole.
    let mut hole_idx = 0usize;
    for i in 1..hole.len() {
        if hole[i][0] > hole[hole_idx][0] {
            hole_idx = i;
        }
    }
    let m = hole[hole_idx];

    // Cast horizontal ray +x from `m` to find closest intersection with outer edges.
    let mut best_x = f32::INFINITY;
    let mut edge_candidate: Option<usize> = None;
    let n = outer.len();
    for i in 0..n {
        let a = outer[i];
        let b = outer[(i + 1) % n];
        if (a[1] <= m[1] && b[1] > m[1]) || (b[1] <= m[1] && a[1] > m[1]) {
            let t = (m[1] - a[1]) / (b[1] - a[1]);
            let ix = a[0] + t * (b[0] - a[0]);
            if ix >= m[0] && ix < best_x {
                best_x = ix;
                edge_candidate = Some(if a[0] >= b[0] { i } else { (i + 1) % n });
            }
        }
    }

    // Fallback: closest outer vertex with x >= m.x (or simply closest overall).
    let mut best_outer = match edge_candidate {
        Some(idx) => idx,
        None => {
            let mut best = 0usize;
            let mut best_d = f32::INFINITY;
            for (i, &p) in outer.iter().enumerate() {
                let d = (p[0] - m[0]).powi(2) + (p[1] - m[1]).powi(2);
                if d < best_d {
                    best_d = d;
                    best = i;
                }
            }
            best
        }
    };

    // If a reflex vertex lies strictly inside the triangle (m, (best_x, m.y), outer[best_outer]),
    // pick the one with the smallest angle to the +x ray so the bridge cannot cross an edge.
    let ray_pt = [if best_x.is_finite() { best_x } else { outer[best_outer][0] }, m[1]];
    let p_cur = outer[best_outer];
    let mut best_tan = (p_cur[1] - m[1]).abs() / (p_cur[0] - m[0]).abs().max(1e-6);
    for (i, &v) in outer.iter().enumerate() {
        if v[0] < m[0] || i == best_outer {
            continue;
        }
        let tri = if p_cur[1] >= m[1] {
            point_in_triangle(v, m, ray_pt, p_cur)
        } else {
            point_in_triangle(v, m, p_cur, ray_pt)
        };
        if tri {
            let tan = (v[1] - m[1]).abs() / (v[0] - m[0]).abs().max(1e-6);
            if tan < best_tan {
                best_tan = tan;
                best_outer = i;
            }
        }
    }

    // Splice: outer[0..=best_outer] + hole[hole_idx..end..=hole_idx] + outer[best_outer..end].
    let mut merged = Vec::with_capacity(outer.len() + hole.len() + 2);
    merged.extend_from_slice(&outer[..=best_outer]);
    for k in 0..=hole.len() {
        merged.push(hole[(hole_idx + k) % hole.len()]);
    }
    merged.extend_from_slice(&outer[best_outer..]);
    *outer = merged;
}

/// Triangulates a simple outer polygon with zero or more interior holes into a transparent-hole mesh.
pub fn tessellate_polygon_with_holes(
    outer_pts: &[[f32; 2]],
    holes: &[Vec<[f32; 2]>],
    color: [f32; 4],
) -> PathMesh {
    let mut outer = clean_ring(outer_pts);
    if outer.len() < 3 || signed_area(&outer).abs() < 1e-6 {
        return PathMesh::default();
    }
    if signed_area(&outer) < 0.0 {
        outer.reverse();
    }

    let mut clean_holes: Vec<Vec<[f32; 2]>> = holes
        .iter()
        .filter_map(|h| {
            let mut r = clean_ring(h);
            if r.len() < 3 || signed_area(&r).abs() < 1e-6 {
                return None;
            }
            if signed_area(&r) > 0.0 {
                r.reverse(); // Holes must be CW.
            }
            if !point_in_ring(r[0], &outer) {
                return None;
            }
            Some(r)
        })
        .collect();

    // Sort holes by rightmost X descending (required for valid bridging order).
    clean_holes.sort_by(|a, b| {
        let max_a = a.iter().map(|p| p[0]).fold(f32::NEG_INFINITY, f32::max);
        let max_b = b.iter().map(|p| p[0]).fold(f32::NEG_INFINITY, f32::max);
        max_b.partial_cmp(&max_a).unwrap_or(std::cmp::Ordering::Equal)
    });

    for hole in &clean_holes {
        bridge_hole_into_outer(&mut outer, hole);
    }

    tessellate_ear_clip_ring(&outer, color)
}

fn tessellate_ear_clip_ring(ring: &[[f32; 2]], color: [f32; 4]) -> PathMesh {
    let mut mesh = PathMesh::default();
    if ring.len() < 3 {
        return mesh;
    }
    let pm = [color[0] * color[3], color[1] * color[3], color[2] * color[3], color[3]];
    mesh.vertices = ring.iter().map(|&pos| GpuPathVertex { pos, color: pm }).collect();

    let mut remaining: Vec<usize> = (0..ring.len()).collect();
    let mut guard = remaining.len() * remaining.len() + 32;

    while remaining.len() > 3 && guard > 0 {
        guard -= 1;
        let len = remaining.len();
        let mut clipped = false;
        for i in 0..len {
            let i_prev = remaining[(i + len - 1) % len];
            let i_curr = remaining[i];
            let i_next = remaining[(i + 1) % len];
            let a = ring[i_prev];
            let b = ring[i_curr];
            let c = ring[i_next];

            if cross(a, b, c) <= 1e-6 {
                continue;
            }

            let contains_other = remaining.iter().any(|&idx| {
                if idx == i_prev || idx == i_curr || idx == i_next {
                    return false;
                }
                let p = ring[idx];
                // Ignore duplicate bridge vertices sitting directly on an ear vertex.
                if (p[0] - a[0]).abs() < 1e-5 && (p[1] - a[1]).abs() < 1e-5 {
                    return false;
                }
                if (p[0] - b[0]).abs() < 1e-5 && (p[1] - b[1]).abs() < 1e-5 {
                    return false;
                }
                if (p[0] - c[0]).abs() < 1e-5 && (p[1] - c[1]).abs() < 1e-5 {
                    return false;
                }
                point_in_triangle(p, a, b, c)
            });
            if !contains_other {
                mesh.indices.extend_from_slice(&[i_prev as u32, i_curr as u32, i_next as u32]);
                remaining.remove(i);
                clipped = true;
                break;
            }
        }
        if !clipped {
            break;
        }
    }

    if remaining.len() == 3 {
        mesh.indices.extend_from_slice(&[
            remaining[0] as u32,
            remaining[1] as u32,
            remaining[2] as u32,
        ]);
    }

    mesh
}

/// Ear-clips a simple 2D polygon into a triangle list with premultiplied RGBA color.
pub fn tessellate_polygon_fill(points: &[[f32; 2]], color: [f32; 4]) -> PathMesh {
    let mut ring = clean_ring(points);
    if ring.len() < 3 {
        return PathMesh::default();
    }
    let area = signed_area(&ring);
    if area.abs() < 1e-6 {
        return PathMesh::default();
    }
    if area < 0.0 {
        ring.reverse();
    }
    tessellate_ear_clip_ring(&ring, color)
}

fn flatten_subpaths(path: &BezPath, tolerance: f64) -> Vec<(Vec<[f32; 2]>, bool)> {
    let mut subpaths: Vec<(Vec<[f32; 2]>, bool)> = Vec::new();
    let mut current: Vec<[f32; 2]> = Vec::new();

    kurbo::flatten(path.iter(), tolerance.max(0.05), |el| match el {
        PathEl::MoveTo(p) => {
            if !current.is_empty() {
                subpaths.push((std::mem::take(&mut current), false));
            }
            current.push([p.x as f32, p.y as f32]);
        }
        PathEl::LineTo(p) => {
            current.push([p.x as f32, p.y as f32]);
        }
        PathEl::ClosePath => {
            if !current.is_empty() {
                subpaths.push((std::mem::take(&mut current), true));
            }
        }
        PathEl::QuadTo(c, p) => {
            current.push([c.x as f32, c.y as f32]);
            current.push([p.x as f32, p.y as f32]);
        }
        PathEl::CurveTo(c1, c2, p) => {
            current.push([c1.x as f32, c1.y as f32]);
            current.push([c2.x as f32, c2.y as f32]);
            current.push([p.x as f32, p.y as f32]);
        }
    });

    if !current.is_empty() {
        subpaths.push((current, false));
    }
    subpaths
}

/// Flattens a `kurbo::BezPath` and triangulates each subpath's filled interior.
pub fn tessellate_bez_path_fill(path: &BezPath, tolerance: f64, color: [f32; 4]) -> PathMesh {
    let mut out = PathMesh::default();
    for (pts, _closed) in flatten_subpaths(path, tolerance) {
        let sub = tessellate_polygon_fill(&pts, color);
        out.append(&sub);
    }
    out
}

/// Flattens an outer `BezPath` plus zero or more hole `BezPath`s and triangulates
/// them with true transparent even-odd holes.
pub fn tessellate_bez_paths_evenodd(
    outer: &BezPath,
    holes: &[BezPath],
    tolerance: f64,
    color: [f32; 4],
) -> PathMesh {
    let outer_subs = flatten_subpaths(outer, tolerance);
    if outer_subs.is_empty() {
        return PathMesh::default();
    }
    let hole_rings: Vec<Vec<[f32; 2]>> = holes
        .iter()
        .flat_map(|h| flatten_subpaths(h, tolerance))
        .map(|(pts, _)| pts)
        .filter(|pts| pts.len() >= 3)
        .collect();

    if outer_subs.len() == 1 {
        return tessellate_polygon_with_holes(&outer_subs[0].0, &hole_rings, color);
    }

    // Multiple subpaths inside `outer` (e.g. from an SVG `d` string):
    // separate rings that are inside another ring as holes.
    let mut all_rings: Vec<Vec<[f32; 2]>> = outer_subs
        .into_iter()
        .map(|(pts, _)| clean_ring(&pts))
        .filter(|r| r.len() >= 3 && signed_area(r).abs() > 1e-6)
        .collect();
    all_rings.extend(hole_rings);

    let mut out = PathMesh::default();
    let n = all_rings.len();
    let mut depth = vec![0usize; n];
    for i in 0..n {
        let p = all_rings[i][0];
        for j in 0..n {
            if i != j && point_in_ring(p, &all_rings[j]) {
                depth[i] += 1;
            }
        }
    }
    // Even depth = outer filled ring; attach odd-depth children directly inside it as holes.
    for i in 0..n {
        if depth[i] % 2 != 0 {
            continue;
        }
        let child_holes: Vec<Vec<[f32; 2]>> = (0..n)
            .filter(|&j| depth[j] == depth[i] + 1 && point_in_ring(all_rings[j][0], &all_rings[i]))
            .map(|j| all_rings[j].clone())
            .collect();
        out.append(&tessellate_polygon_with_holes(&all_rings[i], &child_holes, color));
    }
    out
}

/// Flattens a `kurbo::BezPath` and expands each segment into a solid-color stroke quad strip.
pub fn tessellate_bez_path_stroke(
    path: &BezPath,
    stroke_width: f32,
    tolerance: f64,
    color: [f32; 4],
) -> PathMesh {
    let mut out = PathMesh::default();
    if stroke_width <= 0.0 {
        return out;
    }
    let half_w = stroke_width * 0.5;
    let pm = [color[0] * color[3], color[1] * color[3], color[2] * color[3], color[3]];

    for (pts, closed) in flatten_subpaths(path, tolerance) {
        if pts.len() < 2 {
            continue;
        }
        let seg_count = if closed { pts.len() } else { pts.len() - 1 };
        for i in 0..seg_count {
            let a = pts[i];
            let b = pts[(i + 1) % pts.len()];
            let dx = b[0] - a[0];
            let dy = b[1] - a[1];
            let len = (dx * dx + dy * dy).sqrt();
            if len < 1e-5 {
                continue;
            }
            let nx = (-dy / len) * half_w;
            let ny = (dx / len) * half_w;
            let base = out.vertices.len() as u32;
            out.vertices.extend_from_slice(&[
                GpuPathVertex { pos: [a[0] + nx, a[1] + ny], color: pm },
                GpuPathVertex { pos: [a[0] - nx, a[1] - ny], color: pm },
                GpuPathVertex { pos: [b[0] - nx, b[1] - ny], color: pm },
                GpuPathVertex { pos: [b[0] + nx, b[1] + ny], color: pm },
            ]);
            out.indices.extend_from_slice(&[base, base + 1, base + 2, base, base + 2, base + 3]);
        }
    }
    out
}

/// Convenience helper: builds a `kurbo::BezPath` from a list of polygon points.
pub fn polygon_to_bez_path(points: &[[f32; 2]], closed: bool) -> BezPath {
    let mut path = BezPath::new();
    for (i, &[x, y]) in points.iter().enumerate() {
        let pt = Point::new(x as f64, y as f64);
        if i == 0 {
            path.move_to(pt);
        } else {
            path.line_to(pt);
        }
    }
    if closed && !points.is_empty() {
        path.close_path();
    }
    path
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn triangulates_convex_and_concave_polygons() {
        // Square -> 2 triangles (6 indices)
        let sq = [[0.0, 0.0], [10.0, 0.0], [10.0, 10.0], [0.0, 10.0]];
        let m_sq = tessellate_polygon_fill(&sq, [1.0, 0.0, 0.0, 1.0]);
        assert_eq!(m_sq.vertices.len(), 4);
        assert_eq!(m_sq.indices.len(), 6);

        // Concave L-shape (6 vertices) -> 4 triangles (12 indices)
        let l_shape = [
            [0.0, 0.0],
            [20.0, 0.0],
            [20.0, 8.0],
            [8.0, 8.0],
            [8.0, 20.0],
            [0.0, 20.0],
        ];
        let m_l = tessellate_polygon_fill(&l_shape, [0.0, 1.0, 0.0, 0.5]);
        assert_eq!(m_l.vertices.len(), 6);
        assert_eq!(m_l.indices.len(), 12);
        // Premultiplied alpha check
        assert!((m_l.vertices[0].color[1] - 0.5).abs() < 1e-5);
    }

    #[test]
    fn tessellates_bez_path_stroke_and_curve_fill() {
        let mut p = BezPath::new();
        p.move_to((0.0, 0.0));
        p.quad_to((10.0, -8.0), (20.0, 0.0));
        p.line_to((20.0, 10.0));
        p.line_to((0.0, 10.0));
        p.close_path();

        let fill = tessellate_bez_path_fill(&p, 0.5, [0.0, 0.0, 1.0, 1.0]);
        assert!(fill.indices.len() >= 6);
        assert_eq!(fill.indices.len() % 3, 0);

        let stroke = tessellate_bez_path_stroke(&p, 2.0, 0.5, [1.0, 1.0, 1.0, 1.0]);
        assert!(stroke.indices.len() >= 12);
        assert_eq!(stroke.indices.len() % 6, 0);
    }

    fn mesh_total_area(mesh: &PathMesh) -> f32 {
        let mut area = 0.0f32;
        for tri in mesh.indices.chunks_exact(3) {
            let a = mesh.vertices[tri[0] as usize].pos;
            let b = mesh.vertices[tri[1] as usize].pos;
            let c = mesh.vertices[tri[2] as usize].pos;
            area += cross(a, b, c).abs() * 0.5;
        }
        area
    }

    #[test]
    fn tessellates_cubic_bezier_circle_and_evenodd_holes() {
        // 20x20 circle using cubic Bezier handles (same shape as antd alert-info icon)
        let circle = midas_points_to_bez_path(
            &[
                PathPoint { x: 10.0, y: 0.0, in_handle: Some([4.477, 0.0]), out_handle: Some([15.523, 0.0]) },
                PathPoint { x: 20.0, y: 10.0, in_handle: Some([20.0, 4.477]), out_handle: Some([20.0, 15.523]) },
                PathPoint { x: 10.0, y: 20.0, in_handle: Some([15.523, 20.0]), out_handle: Some([4.477, 20.0]) },
                PathPoint { x: 0.0, y: 10.0, in_handle: Some([0.0, 15.523]), out_handle: Some([0.0, 4.477]) },
            ],
            true,
        );
        let hole_dot = polygon_to_bez_path(&[[8.8, 4.5], [11.2, 4.5], [11.2, 7.0], [8.8, 7.0]], true);
        let hole_stem = polygon_to_bez_path(&[[8.8, 8.7], [11.2, 8.7], [11.2, 15.5], [8.8, 15.5]], true);

        let solid = tessellate_bez_paths_evenodd(&circle, &[], 0.25, [0.0, 0.5, 1.0, 1.0]);
        let cut = tessellate_bez_paths_evenodd(&circle, &[hole_dot, hole_stem], 0.25, [0.0, 0.5, 1.0, 1.0]);
        let solid_area = mesh_total_area(&solid);
        let cut_area = mesh_total_area(&cut);
        // Circle area ~ pi * 10^2 = 314.16
        assert!((solid_area - std::f32::consts::PI * 100.0).abs() < 8.0, "solid_area={solid_area}");
        // Two holes area = (2.4*2.5) + (2.4*6.8) = 6.0 + 16.32 = 22.32
        let expected_cut = solid_area - 22.32;
        assert!((cut_area - expected_cut).abs() < 2.0, "cut_area={cut_area}, expected={expected_cut}");
    }

    #[test]
    fn parses_svg_path_with_curves_and_holes() {
        let path = parse_svg_path("M 0 0 L 20 0 L 20 20 L 0 20 Z M 6 6 L 14 6 L 14 14 L 6 14 Z").unwrap();
        let mesh = tessellate_bez_paths_evenodd(&path, &[], 0.25, [1.0, 0.0, 0.0, 1.0]);
        let area = mesh_total_area(&mesh);
        assert!((area - (400.0 - 64.0)).abs() < 1.0, "area={area}");
    }
}
