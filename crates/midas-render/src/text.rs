//! Deterministic Rust text shaping, line breaking, and glyph-run layout (Fase 3).
//! Emits `GlyphKey` runs positioned in local text-box space for both `GlyphAtlas`
//! and WebGPU/WebGL2 textured quad pipelines.
use crate::atlas::GlyphKey;
use serde::{Deserialize, Serialize};
use std::collections::hash_map::DefaultHasher;
use std::hash::{Hash, Hasher};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TextStyle {
    pub font_family: String,
    pub font_size: f32,
    pub font_weight: u16,
    /// Line height in px (if <= 0, defaults to `font_size * 1.2`).
    pub line_height: f32,
    pub letter_spacing: f32,
}

impl Default for TextStyle {
    fn default() -> Self {
        Self {
            font_family: "Inter".into(),
            font_size: 14.0,
            font_weight: 400,
            line_height: 0.0,
            letter_spacing: 0.0,
        }
    }
}

#[derive(Debug, Clone, Serialize, PartialEq)]
pub struct ShapedGlyph {
    pub ch: char,
    pub font_hash: u64,
    pub glyph_id: u32,
    pub size_q: u16,
    pub x: f32,
    pub y: f32,
    pub advance: f32,
}

#[derive(Debug, Clone, Serialize, PartialEq)]
pub struct ShapedLine {
    pub text: String,
    pub y: f32,
    pub width: f32,
    pub glyphs: Vec<ShapedGlyph>,
}

#[derive(Debug, Clone, Serialize, PartialEq)]
pub struct ShapedText {
    pub lines: Vec<ShapedLine>,
    pub width: f32,
    pub height: f32,
    pub line_height: f32,
}

impl ShapedGlyph {
    pub fn key(&self) -> GlyphKey {
        GlyphKey { font_hash: self.font_hash, glyph_id: self.glyph_id, size_q: self.size_q }
    }
}

pub fn font_hash_of(style: &TextStyle) -> u64 {
    let mut h = DefaultHasher::new();
    style.font_family.hash(&mut h);
    style.font_weight.hash(&mut h);
    h.finish()
}

/// Quantized character advance width for proportional sans-serif fallback shaping.
fn char_advance(ch: char, size: f32, weight: u16) -> f32 {
    let base = match ch {
        ' ' => 0.27,
        'i' | 'l' | 'I' | '!' | '|' | '.' | ',' | ':' | ';' | '\'' => 0.26,
        'f' | 'j' | 'r' | 't' | '(' | ')' | '[' | ']' => 0.34,
        'm' | 'w' | 'M' | 'W' => 0.82,
        'A'..='Z' => 0.64,
        '0'..='9' => 0.56,
        _ => 0.52,
    };
    let weight_gain = 1.0 + ((weight.saturating_sub(400)) as f32 / 500.0) * 0.06;
    base * size * weight_gain
}

/// Shapes `text` into wrapped lines and positioned `ShapedGlyph` entries.
pub fn shape_text(text: &str, max_width: Option<f32>, style: &TextStyle) -> ShapedText {
    let size = style.font_size.max(1.0);
    let size_q = (size * 4.0).round().clamp(4.0, u16::MAX as f32) as u16;
    let lh = if style.line_height > 0.0 { style.line_height } else { (size * 1.2).round() };
    let font_hash = font_hash_of(style);
    let limit = max_width.filter(|&w| w.is_finite() && w > 0.0);

    let mut lines: Vec<ShapedLine> = Vec::new();
    let mut max_line_w = 0.0f32;

    for raw_para in text.split('\n') {
        let mut current = String::new();
        let mut cur_w = 0.0f32;
        if let Some(max_w) = limit {
            for token in raw_para.split_inclusive(' ') {
                let tok_w: f32 = token
                    .chars()
                    .map(|c| char_advance(c, size, style.font_weight) + style.letter_spacing)
                    .sum();
                if !current.is_empty() && cur_w + tok_w > max_w {
                    let trimmed = current.trim_end_matches(' ').to_string();
                    lines.push(build_line(trimmed, lines.len() as f32 * lh, font_hash, size, size_q, style));
                    max_line_w = max_line_w.max(lines.last().unwrap().width);
                    current.clear();
                    cur_w = 0.0;
                }
                current.push_str(token);
                cur_w += tok_w;
            }
        } else {
            current.push_str(raw_para);
        }
        lines.push(build_line(current, lines.len() as f32 * lh, font_hash, size, size_q, style));
        max_line_w = max_line_w.max(lines.last().unwrap().width);
    }

    let height = (lines.len() as f32) * lh;
    ShapedText { lines, width: max_line_w, height, line_height: lh }
}

fn build_line(text: String, y: f32, font_hash: u64, size: f32, size_q: u16, style: &TextStyle) -> ShapedLine {
    let mut x = 0.0f32;
    let mut glyphs = Vec::with_capacity(text.len());
    for ch in text.chars() {
        let adv = char_advance(ch, size, style.font_weight) + style.letter_spacing;
        glyphs.push(ShapedGlyph {
            ch,
            font_hash,
            glyph_id: ch as u32,
            size_q,
            x,
            y,
            advance: adv,
        });
        x += adv;
    }
    ShapedLine { text, y, width: x, glyphs }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::atlas::GlyphAtlas;

    #[test]
    fn shapes_and_wraps_text_into_atlas_keys() {
        let style = TextStyle { font_family: "Inter".into(), font_size: 16.0, font_weight: 600, line_height: 22.0, letter_spacing: 0.0 };
        let shaped = shape_text("Hello world from Midas GPU text engine", Some(120.0), &style);
        assert!(shaped.lines.len() >= 2);
        assert!(shaped.width > 0.0 && shaped.height >= 44.0);
        let mut atlas = GlyphAtlas::new(256, 256);
        for line in &shaped.lines {
            for g in &line.glyphs {
                assert!(atlas.allocate(g.key(), 8, 12).is_some());
            }
        }
        assert!(atlas.len() > 0);
    }

    #[test]
    fn respects_explicit_newlines() {
        let shaped = shape_text("Line 1\nLine 2\nLine 3", None, &TextStyle::default());
        assert_eq!(shaped.lines.len(), 3);
        assert_eq!(shaped.lines[1].text, "Line 2");
        assert!(shaped.lines[2].y > shaped.lines[1].y);
    }
}
