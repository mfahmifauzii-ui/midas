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

#[derive(Debug, Clone, PartialEq)]
pub struct LaidOutLine {
    pub text: String,
    pub width: f32,
    pub x: f32,
    pub baseline_y: f32,
}

/// Measures a string width at `px_size` with optional `letter_spacing`.
pub fn measure_text_width<F>(text: &str, letter_spacing: f32, mut adv: F) -> f32
where
    F: FnMut(char) -> f32,
{
    let mut w = 0.0f32;
    let mut count = 0usize;
    for ch in text.chars() {
        w += adv(ch);
        count += 1;
    }
    if count > 1 {
        w += letter_spacing * (count - 1) as f32;
    }
    w
}

/// Splits text into wrapped, aligned lines respecting `max_w`, `line_height`,
/// `letter_spacing`, `text_align` (0=left,1=center,2=right), `vertical_align`
/// (0=top,1=middle,2=bottom), and optional single/last-line ellipsis truncation.
pub fn layout_text_lines<F>(
    text: &str,
    x: f32,
    y: f32,
    max_w: f32,
    box_h: f32,
    ascent: f32,
    line_height: f32,
    letter_spacing: f32,
    text_align: u8,
    vertical_align: u8,
    truncate: bool,
    mut adv: F,
) -> Vec<LaidOutLine>
where
    F: FnMut(char) -> f32,
{
    let lh = line_height.max(6.0);
    let mut raw_lines: Vec<String> = Vec::new();
    for para in text.split('\n') {
        if max_w <= 0.0 || para.is_empty() {
            raw_lines.push(para.to_string());
            continue;
        }
        let mut cur = String::new();
        let mut cur_w = 0.0f32;
        for word in para.split(' ') {
            let sep = if cur.is_empty() { "" } else { " " };
            let candidate_add = if sep.is_empty() { 0.0 } else { adv(' ') + letter_spacing };
            let word_w = measure_text_width(word, letter_spacing, &mut adv);
            if !cur.is_empty() && cur_w + candidate_add + word_w > max_w + 0.5 {
                raw_lines.push(std::mem::take(&mut cur));
                cur.push_str(word);
                cur_w = word_w;
            } else {
                cur.push_str(sep);
                cur.push_str(word);
                cur_w += candidate_add + word_w;
            }
        }
        raw_lines.push(cur);
    }

    if truncate && max_w > 0.0 {
        let ell_w = adv('…');
        for line in &mut raw_lines {
            if measure_text_width(line, letter_spacing, &mut adv) > max_w {
                let mut trimmed = String::new();
                let mut tw = 0.0f32;
                for ch in line.chars() {
                    let cw = adv(ch) + if trimmed.is_empty() { 0.0 } else { letter_spacing };
                    if tw + cw + ell_w > max_w {
                        break;
                    }
                    trimmed.push(ch);
                    tw += cw;
                }
                trimmed.push('…');
                *line = trimmed;
            }
        }
    }

    let total_h = raw_lines.len() as f32 * lh;
    let start_y = match vertical_align {
        1 if box_h > total_h => y + (box_h - total_h) * 0.5,
        2 if box_h > total_h => y + (box_h - total_h),
        _ => y,
    };

    raw_lines
        .into_iter()
        .enumerate()
        .map(|(i, line)| {
            let w = measure_text_width(&line, letter_spacing, &mut adv);
            let lx = match text_align {
                1 if max_w > w => x + (max_w - w) * 0.5,
                2 if max_w > w => x + (max_w - w),
                _ => x,
            };
            LaidOutLine {
                text: line,
                width: w,
                x: lx,
                baseline_y: start_y + i as f32 * lh + ascent,
            }
        })
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn wraps_aligns_and_truncates_multiline_text() {
        let lines = layout_text_lines(
            "Hello world from Midas",
            10.0,
            20.0,
            80.0,
            60.0,
            10.0,
            16.0,
            0.0,
            1, // center
            1, // middle
            false,
            |c| if c == ' ' { 4.0 } else { 8.0 },
        );
        assert!(lines.len() >= 2, "expected wrapping into >=2 lines, got {lines:?}");
        assert!(lines[1].baseline_y > lines[0].baseline_y);
        assert!(lines[0].x > 10.0, "expected centered x > 10.0, got {}", lines[0].x);

        let trunc = layout_text_lines(
            "SuperLongHeadingText",
            0.0,
            0.0,
            50.0,
            20.0,
            10.0,
            14.0,
            0.0,
            0,
            0,
            true,
            |_| 8.0,
        );
        assert!(trunc[0].text.ends_with('…'), "got {:?}", trunc[0].text);
    }
}
