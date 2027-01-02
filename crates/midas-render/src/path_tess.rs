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

/// Ear-clips a simple 2D polygon into a triangle list with premultiplied RGBA color.
pub fn tessellate_polygon_fill(points: &[[f32; 2]], color: [f32; 4]) -> PathMesh {
    let mut mesh = PathMesh::default();
    if points.len() < 3 {
        return mesh;
    }

    // Deduplicate consecutive identical points and closing duplicate.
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
    if ring.len() < 3 {
        return mesh;
    }

    let area = signed_area(&ring);
    if area.abs() < 1e-6 {
        return mesh;
    }
    // Ensure CCW winding for ear clipping.
    if area < 0.0 {
        ring.reverse();
    }

    let pm = [color[0] * color[3], color[1] * color[3], color[2] * color[3], color[3]];
    mesh.vertices = ring.iter().map(|&pos| GpuPathVertex { pos, color: pm }).collect();

    let mut remaining: Vec<usize> = (0..ring.len()).collect();
    let mut guard = remaining.len() * remaining.len() + 16;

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
                idx != i_prev
                    && idx != i_curr
                    && idx != i_next
                    && point_in_triangle(ring[idx], a, b, c)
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
}
