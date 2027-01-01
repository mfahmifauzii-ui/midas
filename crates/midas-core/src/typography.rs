//! Typography parity primitives (mirrors Bleed's OpenType, Variable Fonts, Text-on-Path,
//! Vertical Writing, and hyphenation core models).

use serde::{Deserialize, Serialize};

/// OpenType feature flag toggle (e.g. `liga`, `dlig`, `smcp`, `tnum`, `ss01`).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct OpenTypeFeature {
    pub tag: [u8; 4],
    pub enabled: bool,
}

impl OpenTypeFeature {
    pub fn from_tag(tag: &str, enabled: bool) -> Option<Self> {
        let bytes = tag.as_bytes();
        if bytes.len() != 4 || !bytes.iter().all(|b| b.is_ascii_graphic()) {
            return None;
        }
        Some(Self { tag: [bytes[0], bytes[1], bytes[2], bytes[3]], enabled })
    }

    pub fn tag_str(&self) -> &str {
        std::str::from_utf8(&self.tag).unwrap_or("????")
    }

    pub fn to_css_entry(&self) -> String {
        format!("\"{}\" {}", self.tag_str(), if self.enabled { 1 } else { 0 })
    }
}

/// Variable font axis descriptor (`fvar` range + default value).
#[derive(Debug, Clone, Copy, PartialEq, Serialize, Deserialize)]
pub struct VarFontAxis {
    pub tag: [u8; 4],
    pub min: f32,
    pub default: f32,
    pub max: f32,
}

impl VarFontAxis {
    pub fn clamp(&self, value: f32) -> f32 {
        value.clamp(self.min.min(self.max), self.max.max(self.min))
    }

    /// Normalized design-space coordinate in `[-1.0, 1.0]` around `default`.
    pub fn normalize(&self, value: f32) -> f32 {
        let v = self.clamp(value);
        if (v - self.default).abs() < f32::EPSILON {
            0.0
        } else if v < self.default {
            let span = (self.default - self.min).max(f32::EPSILON);
            -((self.default - v) / span).clamp(0.0, 1.0)
        } else {
            let span = (self.max - self.default).max(f32::EPSILON);
            ((v - self.default) / span).clamp(0.0, 1.0)
        }
    }
}

/// Writing direction for horizontal and vertical CJK/editorial layouts.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "kebab-case")]
pub enum WritingMode {
    HorizontalTb,
    VerticalRl,
    VerticalLr,
}

/// Placement result for one glyph along a polyline path.
#[derive(Debug, Clone, Copy, PartialEq, Serialize, Deserialize)]
pub struct PathGlyphPlacement {
    pub x: f64,
    pub y: f64,
    pub angle_rad: f64,
    pub distance: f64,
}

/// Places glyphs given their advance widths along a polyline path starting at `start_offset`.
pub fn place_glyphs_on_path(
    path: &[(f64, f64)],
    advances: &[f64],
    start_offset: f64,
) -> Vec<PathGlyphPlacement> {
    if path.len() < 2 || advances.is_empty() {
        return Vec::new();
    }
    let mut seg_lens = Vec::with_capacity(path.len() - 1);
    let mut total_len = 0.0;
    for w in path.windows(2) {
        let l = (w[1].0 - w[0].0).hypot(w[1].1 - w[0].1);
        seg_lens.push(l);
        total_len += l;
    }
    if total_len <= f64::EPSILON {
        return Vec::new();
    }

    let sample = |dist: f64| -> (f64, f64, f64) {
        let d = dist.clamp(0.0, total_len);
        let mut acc = 0.0;
        for (i, &len) in seg_lens.iter().enumerate() {
            if d <= acc + len || i + 1 == seg_lens.len() {
                let t = if len > f64::EPSILON { ((d - acc) / len).clamp(0.0, 1.0) } else { 0.0 };
                let (x0, y0) = path[i];
                let (x1, y1) = path[i + 1];
                return (x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, (y1 - y0).atan2(x1 - x0));
            }
            acc += len;
        }
        let last = *path.last().unwrap();
        (last.0, last.1, 0.0)
    };

    let mut out = Vec::with_capacity(advances.len());
    let mut cursor = start_offset;
    for &adv in advances {
        let mid = cursor + adv * 0.5;
        let (x, y, angle_rad) = sample(mid);
        out.push(PathGlyphPlacement { x, y, angle_rad, distance: mid });
        cursor += adv;
    }
    out
}

/// Computes syllable-safe soft hyphen break indices (byte offsets) for a word.
/// Simple deterministic heuristic supporting min-prefix/suffix guards (3 chars min).
pub fn hyphenation_breaks(word: &str) -> Vec<usize> {
    let chars: Vec<(usize, char)> = word.char_indices().collect();
    if chars.len() < 6 {
        return Vec::new();
    }
    let is_vowel = |c: char| matches!(c.to_ascii_lowercase(), 'a' | 'e' | 'i' | 'o' | 'u' | 'y');
    let mut breaks = Vec::new();
    for i in 2..(chars.len() - 2) {
        let prev = chars[i - 1].1;
        let curr = chars[i].1;
        let next = chars[i + 1].1;
        // Break between VC|CV or after V before CV when not adjacent to an existing break.
        let valid = (!is_vowel(prev) && !is_vowel(curr) && prev.is_ascii_alphabetic() && curr.is_ascii_alphabetic())
            || (is_vowel(prev) && !is_vowel(curr) && is_vowel(next));
        if valid && breaks.last().map_or(true, |&last| chars[i].0 >= last + 2) {
            breaks.push(chars[i].0);
        }
    }
    breaks
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn opentype_feature_formats_css() {
        let f = OpenTypeFeature::from_tag("smcp", true).unwrap();
        assert_eq!(f.to_css_entry(), "\"smcp\" 1");
        assert!(OpenTypeFeature::from_tag("bad", true).is_none());
    }

    #[test]
    fn var_font_axis_clamps_and_normalizes() {
        let wght = VarFontAxis { tag: *b"wght", min: 100.0, default: 400.0, max: 900.0 };
        assert!((wght.normalize(400.0) - 0.0).abs() < 1e-6);
        assert!((wght.normalize(900.0) - 1.0).abs() < 1e-6);
        assert!((wght.normalize(50.0) - -1.0).abs() < 1e-6);
        assert_eq!(wght.clamp(1200.0), 900.0);
    }

    #[test]
    fn text_on_path_places_along_segment() {
        let pts = vec![(0.0, 0.0), (100.0, 0.0)];
        let placed = place_glyphs_on_path(&pts, &[20.0, 20.0], 10.0);
        assert_eq!(placed.len(), 2);
        assert!((placed[0].x - 20.0).abs() < 1e-6);
        assert!((placed[1].x - 40.0).abs() < 1e-6);
        assert!((placed[0].angle_rad - 0.0).abs() < 1e-6);
    }

    #[test]
    fn hyphenation_finds_interior_breaks() {
        let b = hyphenation_breaks("typography");
        assert!(!b.is_empty());
        assert!(b.iter().all(|&i| i >= 2 && i <= 8));
        assert!(hyphenation_breaks("short").is_empty());
    }
}
