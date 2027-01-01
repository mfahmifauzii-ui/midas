//! Headless software scene rasterizer for `midas --file design.midas render -o out.png`.
//! Uses `midas_render::scene::build_scene` directly so output matches the GPU scene tree.

use crate::png::encode_rgba_png;
use midas_core::document::Document;
use midas_render::scene::{build_scene, Camera};

pub struct RenderOptions {
    pub page_id: Option<String>,
    pub scale: f32,
    pub max_dim: u32,
}

impl Default for RenderOptions {
    fn default() -> Self {
        Self {
            page_id: None,
            scale: 1.0,
            max_dim: 2048,
        }
    }
}

fn blend_pixel(dst: &mut [u8], r: f32, g: f32, b: f32, a: f32) {
    let sa = a.clamp(0.0, 1.0);
    if sa <= 0.0 {
        return;
    }
    let da = dst[3] as f32 / 255.0;
    let out_a = sa + da * (1.0 - sa);
    if out_a <= 0.0 {
        return;
    }
    let sr = (r * 255.0).clamp(0.0, 255.0);
    let sg = (g * 255.0).clamp(0.0, 255.0);
    let sb = (b * 255.0).clamp(0.0, 255.0);
    let dr = dst[0] as f32;
    let dg = dst[1] as f32;
    let db = dst[2] as f32;
    dst[0] = ((sr * sa + dr * da * (1.0 - sa)) / out_a).round() as u8;
    dst[1] = ((sg * sa + dg * da * (1.0 - sa)) / out_a).round() as u8;
    dst[2] = ((sb * sa + db * da * (1.0 - sa)) / out_a).round() as u8;
    dst[3] = (out_a * 255.0).round() as u8;
}

fn rounded_rect_sdf(px: f32, py: f32, cx: f32, cy: f32, hw: f32, hh: f32, r: f32) -> f32 {
    let rad = r.max(0.0).min(hw.min(hh));
    let qx = (px - cx).abs() - (hw - rad);
    let qy = (py - cy).abs() - (hh - rad);
    let out_x = qx.max(0.0);
    let out_y = qy.max(0.0);
    (out_x * out_x + out_y * out_y).sqrt() + qx.max(qy).min(0.0) - rad
}

/// Renders a page of `doc` to RGBA PNG bytes without opening a window.
pub fn render_page_png(doc: &Document, opts: &RenderOptions) -> Result<(u32, u32, Vec<u8>), String> {
    let pages = doc.pages.as_deref().ok_or("document has no pages")?;
    let page = if let Some(pid) = opts.page_id.as_deref() {
        pages
            .iter()
            .find(|p| p.id.as_deref() == Some(pid))
            .ok_or_else(|| format!("page '{pid}' not found"))?
    } else {
        pages.first().ok_or("document has no pages")?
    };
    let page_id = page.id.as_deref().ok_or("page has no id")?;

    let scale = opts.scale.clamp(0.1, 4.0);
    let probe = build_scene(
        doc,
        page_id,
        Camera {
            x: 0.0,
            y: 0.0,
            zoom: 1.0,
            viewport_w: 1920.0,
            viewport_h: 1080.0,
        },
    );

    let mut min_x = f32::INFINITY;
    let mut min_y = f32::INFINITY;
    let mut max_x = f32::NEG_INFINITY;
    let mut max_y = f32::NEG_INFINITY;
    for inst in &probe.rects {
        let [x, y, w, h] = inst.bounds;
        min_x = min_x.min(x);
        min_y = min_y.min(y);
        max_x = max_x.max(x + w.max(1.0));
        max_y = max_y.max(y + h.max(1.0));
    }
    if !min_x.is_finite() {
        min_x = 0.0;
        min_y = 0.0;
        max_x = 640.0;
        max_y = 360.0;
    }

    let pad = 24.0;
    let width = (((max_x - min_x + pad * 2.0) * scale).ceil() as u32).clamp(64, opts.max_dim);
    let height = (((max_y - min_y + pad * 2.0) * scale).ceil() as u32).clamp(64, opts.max_dim);
    let ox = min_x - pad;
    let oy = min_y - pad;

    // Neutral dark canvas background matching Studio.
    let mut rgba = vec![0u8; (width as usize) * (height as usize) * 4];
    for px in rgba.chunks_exact_mut(4) {
        px[0] = 24;
        px[1] = 24;
        px[2] = 27;
        px[3] = 255;
    }

    for inst in &probe.rects {
        let [rx, ry, rw, rh] = inst.bounds;
        if rw <= 0.0 || rh <= 0.0 {
            continue;
        }
        let sx0 = ((rx - ox) * scale).floor().max(0.0) as i32;
        let sy0 = ((ry - oy) * scale).floor().max(0.0) as i32;
        let sx1 = ((rx - ox + rw) * scale).ceil().min(width as f32) as i32;
        let sy1 = ((ry - oy + rh) * scale).ceil().min(height as f32) as i32;
        let cx = rx + rw * 0.5;
        let cy = ry + rh * 0.5;
        let hw = rw * 0.5;
        let hh = rh * 0.5;
        let radius = inst.radii[0];
        let [fr, fg, fb, fa] = inst.fill;
        let [sr, sg, sb, sa] = inst.stroke;
        let sw = inst.params[0];
        let opacity = inst.params[1];

        for py in sy0..sy1 {
            let wy = oy + (py as f32 + 0.5) / scale;
            for px in sx0..sx1 {
                let wx = ox + (px as f32 + 0.5) / scale;
                let dist = rounded_rect_sdf(wx, wy, cx, cy, hw, hh, radius);
                let idx = ((py as usize) * (width as usize) + (px as usize)) * 4;
                if dist <= 0.5 {
                    let aa = (0.5 - dist).clamp(0.0, 1.0);
                    if fa > 0.0 {
                        blend_pixel(&mut rgba[idx..idx + 4], fr, fg, fb, fa * opacity * aa);
                    }
                    if sw > 0.0 && sa > 0.0 && dist > -sw {
                        blend_pixel(&mut rgba[idx..idx + 4], sr, sg, sb, sa * opacity * aa);
                    }
                }
            }
        }
    }

    let png = encode_rgba_png(width, height, &rgba)?;
    Ok((width, height, png))
}
