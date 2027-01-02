//! Real TTF/OTF glyph rasterizer for `midas-render` powered by `ab_glyph`.
//! Rasterizes smooth 8-bit anti-aliased coverage masks (InterVariable.ttf or any
//! user-supplied font bytes) into `GpuGlyphAtlas` (`R8Unorm`).

use ab_glyph::{Font, FontArc, PxScale, ScaleFont};

#[derive(Debug, Clone)]
pub struct RasterizedGlyph {
    pub width: u32,
    pub height: u32,
    pub offset_x: f32,
    pub offset_y: f32,
    pub advance_w: f32,
    pub mask: Vec<u8>,
}

pub struct TtfFontRasterizer {
    font: FontArc,
}

impl TtfFontRasterizer {
    pub fn from_bytes(bytes: Vec<u8>) -> Result<Self, String> {
        let font = FontArc::try_from_vec(bytes).map_err(|e| format!("invalid TTF font: {e}"))?;
        Ok(Self { font })
    }

    pub fn ascent(&self, px_size: f32) -> f32 {
        self.font.as_scaled(PxScale::from(px_size.max(6.0))).ascent()
    }

    pub fn advance_width(&self, ch: char, px_size: f32) -> f32 {
        let scaled = self.font.as_scaled(PxScale::from(px_size.max(6.0)));
        scaled.h_advance(scaled.glyph_id(ch))
    }

    pub fn rasterize(&self, ch: char, px_size: f32) -> Option<RasterizedGlyph> {
        let scale = PxScale::from(px_size.max(6.0));
        let scaled = self.font.as_scaled(scale);
        let gid = scaled.glyph_id(ch);
        let advance_w = scaled.h_advance(gid);
        let glyph = gid.with_scale_and_position(scale, ab_glyph::point(0.0, 0.0));
        let outlined = self.font.outline_glyph(glyph)?;
        let bounds = outlined.px_bounds();
        let width = bounds.width().ceil().max(1.0) as u32;
        let height = bounds.height().ceil().max(1.0) as u32;
        let mut mask = vec![0u8; (width * height) as usize];
        outlined.draw(|x, y, cov| {
            let idx = (y * width + x) as usize;
            if let Some(px) = mask.get_mut(idx) {
                *px = (cov.clamp(0.0, 1.0) * 255.0).round() as u8;
            }
        });
        Some(RasterizedGlyph {
            width,
            height,
            offset_x: bounds.min.x,
            offset_y: bounds.min.y,
            advance_w,
            mask,
        })
    }
}
