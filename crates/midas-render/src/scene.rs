//! Zero-JSON GPU scene batcher (Fase 3).
//! Walks a typed `midas_core::document::Document` page and emits `bytemuck::Pod`
//! instance buffers ready for direct `GPUBuffer.writeBuffer` / `gl.bufferData` upload.
use bytemuck::{Pod, Zeroable};
use midas_core::document::{Document, Node};
use midas_core::json::Value as RawValue;
use serde::{Deserialize, Serialize};
use std::collections::HashMap;

#[derive(Debug, Clone, Copy, Serialize, Deserialize)]
pub struct Camera {
    pub x: f32,
    pub y: f32,
    pub zoom: f32,
    pub viewport_w: f32,
    pub viewport_h: f32,
}

impl Default for Camera {
    fn default() -> Self {
        Self { x: 0.0, y: 0.0, zoom: 1.0, viewport_w: 1280.0, viewport_h: 720.0 }
    }
}

#[repr(u32)]
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
pub enum PaintKind {
    None = 0,
    Solid = 1,
    LinearGradient = 2,
    RadialGradient = 3,
    AngularGradient = 4,
    DiamondGradient = 5,
    Image = 6,
    Pattern = 7,
    Video = 8,
}

#[repr(C)]
#[derive(Debug, Clone, Copy, Pod, Zeroable, PartialEq)]
pub struct GpuRectInstance {
    /// World-space `[x, y, w, h]`.
    pub bounds: [f32; 4],
    /// Corner radii `[tl, tr, br, bl]`.
    pub radii: [f32; 4],
    /// Straight RGBA fill color `[r, g, b, a]` in `0..=1`.
    pub fill: [f32; 4],
    /// Straight RGBA stroke color `[r, g, b, a]` in `0..=1`.
    pub stroke: [f32; 4],
    /// `[stroke_width, opacity, rotation_rad, paint_kind_as_f32]`.
    pub params: [f32; 4],
    /// `[clip_index (-1 if none), z_order, 0, 0]`.
    pub meta: [f32; 4],
}

#[repr(C)]
#[derive(Debug, Clone, Copy, Pod, Zeroable, PartialEq)]
pub struct GpuShadowInstance {
    /// Offset world-space bounds `[x, y, w, h]`.
    pub bounds: [f32; 4],
    /// Corner radii `[tl, tr, br, bl]`.
    pub radii: [f32; 4],
    /// Straight RGBA color `[r, g, b, a]`.
    pub color: [f32; 4],
    /// `[blur, spread, inset (0.0/1.0), opacity]`.
    pub params: [f32; 4],
}

#[repr(C)]
#[derive(Debug, Clone, Copy, Pod, Zeroable, PartialEq)]
pub struct GpuClipRect {
    pub bounds: [f32; 4],
    pub radii: [f32; 4],
}

#[repr(C)]
#[derive(Debug, Clone, Copy, Pod, Zeroable, PartialEq)]
pub struct GpuGradientStop {
    pub pos: f32,
    pub _pad: [f32; 3],
    pub color: [f32; 4],
}

#[derive(Debug, Clone, Copy, Default, Serialize, PartialEq, Eq)]
pub struct SceneStats {
    pub node_count: usize,
    pub instance_count: usize,
    pub shadow_count: usize,
    pub clip_count: usize,
    pub gradient_stop_count: usize,
    pub culled_count: usize,
}

#[derive(Debug, Clone, PartialEq)]
pub struct GpuTextRun {
    pub x: f32,
    pub y: f32,
    pub w: f32,
    pub h: f32,
    pub font_size: f32,
    pub line_height: f32,
    pub letter_spacing: f32,
    pub font_weight: u16,
    /// `0` = left, `1` = center, `2` = right.
    pub text_align: u8,
    /// `0` = top, `1` = middle, `2` = bottom.
    pub vertical_align: u8,
    /// `0` = none, `1` = underline, `2` = line-through.
    pub text_decoration: u8,
    pub truncate: bool,
    pub color: [f32; 4],
    pub text: String,
}

#[derive(Debug, Clone, PartialEq)]
pub struct GpuImageDraw {
    pub bounds: [f32; 4],
    pub radii: [f32; 4],
    pub uv_rect: [f32; 4],
    pub opacity: f32,
    pub src: String,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum DrawCmd {
    SetScissor { clip_idx: Option<usize> },
    Rect { start: usize, count: usize },
    Path { index: usize },
    Text { index: usize },
    Image { index: usize },
}

#[derive(Debug, Default)]
pub struct SceneBatch {
    pub rects: Vec<GpuRectInstance>,
    pub shadows: Vec<GpuShadowInstance>,
    pub clips: Vec<GpuClipRect>,
    pub gradient_stops: Vec<GpuGradientStop>,
    pub paths: Vec<crate::path_tess::PathMesh>,
    pub text_runs: Vec<GpuTextRun>,
    pub images: Vec<GpuImageDraw>,
    pub commands: Vec<DrawCmd>,
    pub stats: SceneStats,
}

impl SceneBatch {
    /// Encodes the entire scene batch into a single compact little-endian byte buffer:
    /// `[magic: "MRND"][version: u32=1][rect_count: u32][shadow_count: u32][clip_count: u32][stop_count: u32][rects...][shadows...][clips...][stops...]`
    pub fn to_binary(&self) -> Vec<u8> {
        let header_len = 24;
        let rect_bytes = bytemuck::cast_slice::<GpuRectInstance, u8>(&self.rects);
        let shadow_bytes = bytemuck::cast_slice::<GpuShadowInstance, u8>(&self.shadows);
        let clip_bytes = bytemuck::cast_slice::<GpuClipRect, u8>(&self.clips);
        let stop_bytes = bytemuck::cast_slice::<GpuGradientStop, u8>(&self.gradient_stops);
        let mut out = Vec::with_capacity(
            header_len + rect_bytes.len() + shadow_bytes.len() + clip_bytes.len() + stop_bytes.len(),
        );
        out.extend_from_slice(b"MRND");
        out.extend_from_slice(&1u32.to_le_bytes());
        out.extend_from_slice(&(self.rects.len() as u32).to_le_bytes());
        out.extend_from_slice(&(self.shadows.len() as u32).to_le_bytes());
        out.extend_from_slice(&(self.clips.len() as u32).to_le_bytes());
        out.extend_from_slice(&(self.gradient_stops.len() as u32).to_le_bytes());
        out.extend_from_slice(rect_bytes);
        out.extend_from_slice(shadow_bytes);
        out.extend_from_slice(clip_bytes);
        out.extend_from_slice(stop_bytes);
        out
    }
}

fn parse_hex_color(s: &str) -> [f32; 4] {
    let hex = s.trim().strip_prefix('#').unwrap_or(s.trim());
    let byte = |i: usize| u8::from_str_radix(&hex[i..i + 2], 16).unwrap_or(0) as f32 / 255.0;
    match hex.len() {
        3 => {
            let n = |i: usize| {
                let d = u8::from_str_radix(&hex[i..i + 1], 16).unwrap_or(0);
                ((d << 4) | d) as f32 / 255.0
            };
            [n(0), n(1), n(2), 1.0]
        }
        6 => [byte(0), byte(2), byte(4), 1.0],
        8 => [byte(0), byte(2), byte(4), byte(6)],
        _ => [0.0, 0.0, 0.0, 0.0],
    }
}

fn raw_str(v: &RawValue) -> Option<&str> {
    match v {
        RawValue::Str(s) => Some(s.as_str()),
        _ => None,
    }
}

fn raw_num(v: &RawValue) -> Option<f64> {
    match v {
        RawValue::Num(n) => Some(*n),
        _ => None,
    }
}

fn raw_bool(v: &RawValue) -> Option<bool> {
    match v {
        RawValue::Bool(b) => Some(*b),
        _ => None,
    }
}

fn raw_get<'a>(v: &'a RawValue, key: &str) -> Option<&'a RawValue> {
    match v {
        RawValue::Obj(obj) => obj.get(key),
        _ => None,
    }
}

fn radii_of(node: &Node) -> [f32; 4] {
    if node.kind.as_deref() == Some("ellipse") {
        let r = (node.w.unwrap_or(0.0).min(node.h.unwrap_or(0.0)) * 0.5) as f32;
        return [r, r, r, r];
    }
    let uniform = node.radius.unwrap_or(0.0) as f32;
    if let Some(RawValue::Arr(arr)) = node.other("radii") {
        if arr.len() == 4 {
            return [
                raw_num(&arr[0]).unwrap_or(uniform as f64) as f32,
                raw_num(&arr[1]).unwrap_or(uniform as f64) as f32,
                raw_num(&arr[2]).unwrap_or(uniform as f64) as f32,
                raw_num(&arr[3]).unwrap_or(uniform as f64) as f32,
            ];
        }
    }
    [uniform, uniform, uniform, uniform]
}

fn top_fill_of(node: &Node, stops_out: &mut Vec<GpuGradientStop>) -> (PaintKind, [f32; 4], u32, u32, f32) {
    let Some(fills) = node.fills.as_deref() else {
        return (PaintKind::None, [0.0; 4], 0, 0, 0.0);
    };
    for fill in fills.iter().rev() {
        if raw_get(fill, "visible").and_then(raw_bool) == Some(false) {
            continue;
        }
        let op = raw_get(fill, "opacity").and_then(raw_num).unwrap_or(1.0) as f32;
        let kind = match raw_get(fill, "type").and_then(raw_str) {
            Some("solid") | None => PaintKind::Solid,
            Some("linear") => PaintKind::LinearGradient,
            Some("radial") => PaintKind::RadialGradient,
            Some("angular") => PaintKind::AngularGradient,
            Some("diamond") => PaintKind::DiamondGradient,
            Some("image") => PaintKind::Image,
            Some("pattern") => PaintKind::Pattern,
            Some("video") => PaintKind::Video,
            Some(_) => PaintKind::Solid,
        };
        if let Some(RawValue::Arr(stops)) = raw_get(fill, "stops") {
            let start = stops_out.len() as u32;
            let angle_rad = (raw_get(fill, "angle").and_then(raw_num).unwrap_or(180.0) as f32).to_radians();
            for st in stops {
                let pos = raw_get(st, "pos").and_then(raw_num).unwrap_or(0.0) as f32;
                let mut col = raw_get(st, "color").and_then(raw_str).map(parse_hex_color).unwrap_or([0.0; 4]);
                col[3] *= op;
                stops_out.push(GpuGradientStop { pos, _pad: [0.0; 3], color: col });
            }
            let count = stops_out.len() as u32 - start;
            let first = raw_get(stops.first().unwrap_or(fill), "color")
                .and_then(raw_str)
                .map(parse_hex_color)
                .unwrap_or([0.0; 4]);
            return (kind, [first[0], first[1], first[2], first[3] * op], start, count, angle_rad);
        }
        let mut col = raw_get(fill, "color").and_then(raw_str).map(parse_hex_color).unwrap_or([0.0; 4]);
        col[3] *= op;
        return (kind, col, 0, 0, 0.0);
    }
    (PaintKind::None, [0.0; 4], 0, 0, 0.0)
}

fn top_image_fill_of(node: &Node) -> Option<(String, [f32; 4], f32)> {
    let fills = node.fills.as_deref()?;
    for fill in fills.iter().rev() {
        if raw_get(fill, "visible").and_then(raw_bool) == Some(false) {
            continue;
        }
        if raw_get(fill, "type").and_then(raw_str) != Some("image") {
            return None;
        }
        let src = raw_get(fill, "src")
            .or_else(|| raw_get(fill, "url"))
            .and_then(raw_str)?;
        if src.is_empty() {
            return None;
        }
        let op = raw_get(fill, "opacity").and_then(raw_num).unwrap_or(1.0) as f32;
        return Some((src.to_string(), [0.0, 0.0, 1.0, 1.0], op));
    }
    None
}

fn push_shadows(node: &Node, bounds: [f32; 4], radii: [f32; 4], opacity: f32, out: &mut Vec<GpuShadowInstance>) {
    let Some(effects) = node.effects.as_deref() else {
        return;
    };
    for eff in effects {
        if raw_get(eff, "visible").and_then(raw_bool) == Some(false) {
            continue;
        }
        let ty = raw_get(eff, "type").and_then(raw_str);
        if ty != Some("drop") && ty != Some("inner") {
            continue;
        }
        let ox = raw_get(eff, "x").and_then(raw_num).unwrap_or(0.0) as f32;
        let oy = raw_get(eff, "y").and_then(raw_num).unwrap_or(0.0) as f32;
        let blur = raw_get(eff, "blur").and_then(raw_num).unwrap_or(0.0) as f32;
        let spread = raw_get(eff, "spread").and_then(raw_num).unwrap_or(0.0) as f32;
        let op = raw_get(eff, "opacity").and_then(raw_num).unwrap_or(0.25) as f32;
        let color = raw_get(eff, "color").and_then(raw_str).map(parse_hex_color).unwrap_or([0.0, 0.0, 0.0, 1.0]);
        out.push(GpuShadowInstance {
            bounds: [bounds[0] + ox, bounds[1] + oy, bounds[2], bounds[3]],
            radii,
            color: [color[0], color[1], color[2], color[3] * op],
            params: [blur, spread, if ty == Some("inner") { 1.0 } else { 0.0 }, opacity],
        });
    }
}

/// Builds an instanced GPU scene batch for one page of `doc`, culling invisible nodes and nodes outside the camera viewport.
pub fn build_scene(doc: &Document, page_id: &str, camera: Camera) -> SceneBatch {
    let mut batch = SceneBatch::default();
    let Some(page) = doc.pages.iter().flatten().find(|p| p.id.as_deref() == Some(page_id)) else {
        return batch;
    };
    let Some(nodes) = page.nodes.as_deref() else {
        return batch;
    };
    batch.stats.node_count = nodes.len();

    let mut children: HashMap<Option<&str>, Vec<&Node>> = HashMap::with_capacity(nodes.len());
    for n in nodes {
        let pid = n.parent_id.as_ref().and_then(|p| p.as_deref());
        children.entry(pid).or_default().push(n);
    }

    let inv_zoom = 1.0 / camera.zoom.max(0.001);
    let view_min_x = camera.x;
    let view_min_y = camera.y;
    let view_max_x = camera.x + camera.viewport_w * inv_zoom;
    let view_max_y = camera.y + camera.viewport_h * inv_zoom;

    struct Frame<'a> {
        node: &'a Node,
        ox: f32,
        oy: f32,
        opacity: f32,
        clip_idx: i32,
    }

    let mut stack: Vec<Frame<'_>> = Vec::with_capacity(nodes.len());
    if let Some(roots) = children.get(&None) {
        for r in roots.iter().rev() {
            stack.push(Frame { node: r, ox: 0.0, oy: 0.0, opacity: 1.0, clip_idx: -1 });
        }
    }

    let mut active_clip: Option<usize> = None;
    let sync_clip = |next: Option<usize>, active: &mut Option<usize>, cmds: &mut Vec<DrawCmd>| {
        if *active != next {
            cmds.push(DrawCmd::SetScissor { clip_idx: next });
            *active = next;
        }
    };
    while let Some(frame) = stack.pop() {
        let n = frame.node;
        if n.visible == Some(false) {
            batch.stats.culled_count += 1;
            continue;
        }
        let wx = frame.ox + n.x.unwrap_or(0.0) as f32;
        let wy = frame.oy + n.y.unwrap_or(0.0) as f32;
        let w = n.w.unwrap_or(0.0) as f32;
        let h = n.h.unwrap_or(0.0) as f32;
        let op = frame.opacity * n.opacity.unwrap_or(1.0) as f32;
        let radii = radii_of(n);
        let bounds = [wx, wy, w, h];

        let in_view = wx + w >= view_min_x && wx <= view_max_x && wy + h >= view_min_y && wy <= view_max_y;
        let clip_here = if n.clip == Some(true) {
            let clipped = if frame.clip_idx >= 0 {
                let p = batch.clips[frame.clip_idx as usize].bounds;
                let x0 = bounds[0].max(p[0]);
                let y0 = bounds[1].max(p[1]);
                let x1 = (bounds[0] + bounds[2]).min(p[0] + p[2]);
                let y1 = (bounds[1] + bounds[3]).min(p[1] + p[3]);
                [x0, y0, (x1 - x0).max(0.0), (y1 - y0).max(0.0)]
            } else {
                bounds
            };
            let idx = batch.clips.len() as i32;
            batch.clips.push(GpuClipRect { bounds: clipped, radii });
            idx
        } else {
            frame.clip_idx
        };

        let has_active_3d = n
            .other("transform3d")
            .is_some_and(|t3| {
                raw_get(t3, "enabled").and_then(raw_bool) == Some(true)
                    && raw_get(t3, "visible").and_then(raw_bool) != Some(false)
            });

        let node_clip = if frame.clip_idx >= 0 { Some(frame.clip_idx as usize) } else { None };
        if in_view && !has_active_3d && n.kind.as_deref() == Some("text") {
            let text_str = n.text.as_deref().unwrap_or("").to_string();
            if !text_str.is_empty() {
                sync_clip(node_clip, &mut active_clip, &mut batch.commands);
                let (_, mut fill, _, _, _) = top_fill_of(n, &mut batch.gradient_stops);
                if fill[3] <= 0.0 {
                    fill = [0.95, 0.95, 0.97, 1.0];
                }
                fill[3] *= op;
                let font_size = (n.font_size.unwrap_or(13.0) as f32).max(6.0);
                let line_height = match n.other("lineHeight").and_then(raw_num) {
                    Some(v) if v > 0.0 && v <= 4.0 => (v as f32) * font_size,
                    Some(v) if v > 4.0 => v as f32,
                    _ => font_size * 1.4,
                };
                let letter_spacing = n.other("letterSpacing").and_then(raw_num).unwrap_or(0.0) as f32;
                let font_weight = n.other("fontWeight").and_then(raw_num).unwrap_or(400.0) as u16;
                let text_align = match n.text_align.as_deref() {
                    Some("center") => 1,
                    Some("right") => 2,
                    _ => 0,
                };
                let vertical_align = match n.other("verticalAlign").and_then(raw_str) {
                    Some("middle") | Some("center") => 1,
                    Some("bottom") => 2,
                    _ => 0,
                };
                let text_decoration = match n.other("textDecoration").and_then(raw_str) {
                    Some("underline") => 1,
                    Some("line-through") | Some("strikethrough") => 2,
                    _ => 0,
                };
                let truncate = n.other("textTruncate").and_then(raw_bool).unwrap_or(false);
                let idx = batch.text_runs.len();
                batch.text_runs.push(GpuTextRun {
                    x: wx,
                    y: wy,
                    w,
                    h,
                    font_size,
                    line_height,
                    letter_spacing,
                    font_weight,
                    text_align,
                    vertical_align,
                    text_decoration,
                    truncate,
                    color: fill,
                    text: text_str,
                });
                batch.commands.push(DrawCmd::Text { index: idx });
            }
        } else if in_view && !has_active_3d && n.kind.as_deref() == Some("path") {
            let path_w = n.other("pathW").and_then(raw_num).unwrap_or(0.0) as f32;
            let path_h = n.other("pathH").and_then(raw_num).unwrap_or(0.0) as f32;
            let sx = if path_w > 0.0 && w > 0.0 { w / path_w } else { 1.0 };
            let sy = if path_h > 0.0 && h > 0.0 { h / path_h } else { 1.0 };
            let closed = n.other("closed").and_then(raw_bool).unwrap_or(true);
            let extract_pts = |raw: &[RawValue]| -> Vec<crate::path_tess::PathPoint> {
                raw.iter()
                    .filter_map(|p| {
                        let px = raw_get(p, "x").and_then(raw_num)? as f32;
                        let py = raw_get(p, "y").and_then(raw_num)? as f32;
                        let parse_h = |key: &str| {
                            let h = raw_get(p, key)?;
                            let hx = raw_get(h, "x").and_then(raw_num)? as f32;
                            let hy = raw_get(h, "y").and_then(raw_num)? as f32;
                            Some([wx + hx * sx, wy + hy * sy])
                        };
                        Some(crate::path_tess::PathPoint {
                            x: wx + px * sx,
                            y: wy + py * sy,
                            in_handle: parse_h("in"),
                            out_handle: parse_h("out"),
                        })
                    })
                    .collect()
            };

            let outer_path = if let Some(d) = n.other("d").and_then(raw_str) {
                crate::path_tess::parse_svg_path(d).ok().map(|mut p| {
                    p.apply_affine(kurbo::Affine::scale_non_uniform(sx as f64, sy as f64).then_translate(kurbo::Vec2::new(wx as f64, wy as f64)));
                    p
                })
            } else {
                let pts = extract_pts(n.points.as_deref().unwrap_or(&[]));
                if !pts.is_empty() {
                    Some(crate::path_tess::midas_points_to_bez_path(&pts, closed))
                } else {
                    None
                }
            };

            let mut hole_paths = Vec::new();
            if let Some(contours) = n.other("contours").and_then(|v| match v {
                RawValue::Arr(a) => Some(a.as_slice()),
                _ => None,
            }) {
                for c in contours {
                    let c_closed = raw_get(c, "closed").and_then(raw_bool).unwrap_or(true);
                    let raw_c = raw_get(c, "points")
                        .and_then(|v| match v {
                            RawValue::Arr(a) => Some(a.as_slice()),
                            _ => None,
                        })
                        .unwrap_or(&[]);
                    let c_pts = extract_pts(raw_c);
                    if !c_pts.is_empty() {
                        hole_paths.push(crate::path_tess::midas_points_to_bez_path(&c_pts, c_closed));
                    }
                }
            }

            if let Some(outer) = outer_path {
                let (_, mut fill, _, _, _) = top_fill_of(n, &mut batch.gradient_stops);
                fill[3] *= op;
                if fill[3] > 0.0 {
                    let mesh = crate::path_tess::tessellate_bez_paths_evenodd(&outer, &hole_paths, 0.25, fill);
                    if !mesh.is_empty() {
                        sync_clip(node_clip, &mut active_clip, &mut batch.commands);
                        let idx = batch.paths.len();
                        batch.paths.push(mesh);
                        batch.commands.push(DrawCmd::Path { index: idx });
                    }
                }
                let stroke_w = n.stroke_width.unwrap_or(0.0) as f32;
                let mut stroke = n.stroke.as_deref().map(parse_hex_color).unwrap_or([0.0; 4]);
                stroke[3] *= op;
                if stroke_w > 0.0 && stroke[3] > 0.0 {
                    let mut smesh = crate::path_tess::tessellate_bez_path_stroke(&outer, stroke_w, 0.25, stroke);
                    for hp in &hole_paths {
                        smesh.append(&crate::path_tess::tessellate_bez_path_stroke(hp, stroke_w, 0.25, stroke));
                    }
                    if !smesh.is_empty() {
                        sync_clip(node_clip, &mut active_clip, &mut batch.commands);
                        let idx = batch.paths.len();
                        batch.paths.push(smesh);
                        batch.commands.push(DrawCmd::Path { index: idx });
                    }
                }
            }
        } else if in_view && !has_active_3d && n.kind.as_deref() != Some("text") {
            sync_clip(node_clip, &mut active_clip, &mut batch.commands);
            push_shadows(n, bounds, radii, op, &mut batch.shadows);
            let (paint_kind, fill, stop_start, stop_count, grad_angle) = top_fill_of(n, &mut batch.gradient_stops);
            let stroke_w = n.stroke_width.unwrap_or(0.0) as f32;
            let stroke = n.stroke.as_deref().map(parse_hex_color).unwrap_or([0.0; 4]);
            let rot = (n.rotation.unwrap_or(0.0) as f32).to_radians();
            let rect_idx = batch.rects.len();
            batch.rects.push(GpuRectInstance {
                bounds,
                radii,
                fill,
                stroke,
                params: [stroke_w, op, rot, paint_kind as u32 as f32],
                meta: [frame.clip_idx as f32, stop_start as f32, stop_count as f32, grad_angle],
            });
            if let Some(DrawCmd::Rect { start, count }) = batch.commands.last_mut() {
                if *start + *count == rect_idx {
                    *count += 1;
                } else {
                    batch.commands.push(DrawCmd::Rect { start: rect_idx, count: 1 });
                }
            } else {
                batch.commands.push(DrawCmd::Rect { start: rect_idx, count: 1 });
            }
            if let Some((src, uv_rect, img_op)) = top_image_fill_of(n) {
                let img_idx = batch.images.len();
                batch.images.push(GpuImageDraw {
                    bounds,
                    radii,
                    uv_rect,
                    opacity: op * img_op,
                    src,
                });
                batch.commands.push(DrawCmd::Image { index: img_idx });
            }
        } else {
            batch.stats.culled_count += 1;
        }

        if let Some(id) = n.id.as_deref() {
            if let Some(kids) = children.get(&Some(id)) {
                for k in kids.iter().rev() {
                    stack.push(Frame { node: k, ox: wx, oy: wy, opacity: op, clip_idx: clip_here });
                }
            }
        }
    }

    batch.stats.instance_count = batch.rects.len();
    batch.stats.shadow_count = batch.shadows.len();
    batch.stats.clip_count = batch.clips.len();
    batch.stats.gradient_stop_count = batch.gradient_stops.len();
    batch
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::time::Instant;

    #[test]
    fn builds_scene_with_clips_gradients_and_shadows() {
        let json = r##"{
            "pages": [{
                "id": "p1",
                "nodes": [
                    {
                        "id": "root", "type": "frame", "parentId": null,
                        "x": 10, "y": 20, "w": 300, "h": 200, "radius": 8, "clip": true,
                        "fills": [{"type":"linear","stops":[{"pos":0,"color":"#ff0000"},{"pos":1,"color":"#0000ff"}]}],
                        "effects": [{"type":"drop","x":0,"y":4,"blur":8,"spread":0,"color":"#000000","opacity":0.2}]
                    },
                    {
                        "id": "child", "type": "rect", "parentId": "root",
                        "x": 16, "y": 12, "w": 80, "h": 40, "radius": 4,
                        "fills": [{"type":"solid","color":"#00ff00","opacity":0.5}],
                        "stroke": "#112233", "strokeWidth": 2
                    }
                ]
            }]
        }"##;
        let doc = Document::load(json).unwrap();
        let batch = build_scene(&doc, "p1", Camera::default());
        assert_eq!(batch.stats.instance_count, 2);
        assert_eq!(batch.stats.clip_count, 1);
        assert_eq!(batch.stats.shadow_count, 1);
        assert_eq!(batch.stats.gradient_stop_count, 2);
        assert_eq!(batch.rects[1].bounds, [26.0, 32.0, 80.0, 40.0]);
        assert_eq!(batch.rects[1].meta[0], 0.0); // clipped by root
        let bin = batch.to_binary();
        assert_eq!(&bin[0..4], b"MRND");
    }

    #[test]
    fn batches_5000_layers_well_under_one_frame_budget() {
        let mut nodes = String::from("[");
        for i in 0..5000 {
            if i > 0 {
                nodes.push(',');
            }
            let x = (i % 100) * 12;
            let y = (i / 100) * 12;
            nodes.push_str(&format!(
                r##"{{"id":"n{i}","type":"rect","parentId":null,"x":{x},"y":{y},"w":10,"h":10,"radius":2,"fills":[{{"type":"solid","color":"#1677ff"}}]}}"##
            ));
        }
        nodes.push(']');
        let doc = Document::load(&format!(r#"{{"pages":[{{"id":"p1","nodes":{nodes}}}]}}"#)).unwrap();
        let cam = Camera { x: 0.0, y: 0.0, zoom: 1.0, viewport_w: 1920.0, viewport_h: 1080.0 };
        let t0 = Instant::now();
        let batch = build_scene(&doc, "p1", cam);
        let bin = batch.to_binary();
        let elapsed_ms = t0.elapsed().as_secs_f64() * 1000.0;
        assert_eq!(batch.stats.instance_count, 5000);
        assert!(!bin.is_empty());
        assert!(elapsed_ms < 50.0, "5000 layers took {elapsed_ms:.2} ms");
    }

    #[test]
    fn skips_2d_rect_for_nodes_with_active_transform3d() {
        let doc = Document::load(
            r##"{
                "pages": [{
                    "id": "p1",
                    "nodes": [
                        {
                            "id": "flat", "type": "rect", "parentId": null,
                            "x": 0, "y": 0, "w": 50, "h": 50,
                            "fills": [{"type":"solid","color":"#ff0000"}]
                        },
                        {
                            "id": "box3d", "type": "rect", "parentId": null,
                            "x": 60, "y": 0, "w": 50, "h": 50,
                            "fills": [{"type":"solid","color":"#00ff00"}],
                            "transform3d": {"enabled": true, "visible": true, "depth": 48}
                        },
                        {
                            "id": "hidden3d", "type": "rect", "parentId": null,
                            "x": 120, "y": 0, "w": 50, "h": 50,
                            "fills": [{"type":"solid","color":"#0000ff"}],
                            "transform3d": {"enabled": true, "visible": false, "depth": 48}
                        }
                    ]
                }]
            }"##,
        )
        .unwrap();
        let batch = build_scene(&doc, "p1", Camera::default());
        assert_eq!(batch.rects.len(), 2, "flat and hidden-3d rects should render, active 3d rect skipped");
    }
}
