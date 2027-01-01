//! Dynamic shelf-packed GPU glyph atlas (Fase 3).
//! Inserts new glyphs incrementally without wiping existing glyphs when a late font loads.
use std::collections::HashMap;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub struct GlyphKey {
    pub font_hash: u64,
    pub glyph_id: u32,
    /// Font size quantized to 0.25 px steps so zoom transitions stay sharp without exploding cache size.
    pub size_q: u16,
}

#[derive(Debug, Clone, Copy, PartialEq)]
pub struct AtlasRegion {
    pub x: u32,
    pub y: u32,
    pub w: u32,
    pub h: u32,
    pub u0: f32,
    pub v0: f32,
    pub u1: f32,
    pub v1: f32,
    pub last_frame: u64,
}

pub struct GlyphAtlas {
    width: u32,
    height: u32,
    cursor_x: u32,
    cursor_y: u32,
    shelf_h: u32,
    padding: u32,
    frame: u64,
    entries: HashMap<GlyphKey, AtlasRegion>,
}

impl GlyphAtlas {
    pub fn new(width: u32, height: u32) -> Self {
        Self {
            width: width.max(64),
            height: height.max(64),
            cursor_x: 1,
            cursor_y: 1,
            shelf_h: 0,
            padding: 1,
            frame: 0,
            entries: HashMap::new(),
        }
    }

    pub fn next_frame(&mut self) {
        self.frame += 1;
    }

    pub fn len(&self) -> usize {
        self.entries.len()
    }

    pub fn is_empty(&self) -> bool {
        self.entries.is_empty()
    }

    pub fn get(&mut self, key: &GlyphKey) -> Option<AtlasRegion> {
        let entry = self.entries.get_mut(key)?;
        entry.last_frame = self.frame;
        Some(*entry)
    }

    /// Allocates a region for `key` with pixel size `(w, h)`.
    /// Returns `None` if the glyph exceeds atlas dimensions or the atlas is full (caller can evict or grow).
    pub fn allocate(&mut self, key: GlyphKey, w: u32, h: u32) -> Option<AtlasRegion> {
        if let Some(hit) = self.get(&key) {
            return Some(hit);
        }
        let pw = w.saturating_add(self.padding);
        let ph = h.saturating_add(self.padding);
        if pw >= self.width || ph >= self.height {
            return None;
        }
        if self.cursor_x + pw > self.width {
            self.cursor_x = 1;
            self.cursor_y = self.cursor_y.saturating_add(self.shelf_h);
            self.shelf_h = 0;
        }
        if self.cursor_y + ph > self.height {
            return None;
        }
        let x = self.cursor_x;
        let y = self.cursor_y;
        self.cursor_x += pw;
        self.shelf_h = self.shelf_h.max(ph);
        let inv_w = 1.0 / self.width as f32;
        let inv_h = 1.0 / self.height as f32;
        let region = AtlasRegion {
            x,
            y,
            w,
            h,
            u0: x as f32 * inv_w,
            v0: y as f32 * inv_h,
            u1: (x + w) as f32 * inv_w,
            v1: (y + h) as f32 * inv_h,
            last_frame: self.frame,
        };
        self.entries.insert(key, region);
        Some(region)
    }

    /// Evicts glyphs unused for at least `max_age_frames` without wiping active glyphs from other fonts.
    pub fn evict_stale(&mut self, max_age_frames: u64) -> usize {
        let cutoff = self.frame.saturating_sub(max_age_frames);
        let before = self.entries.len();
        self.entries.retain(|_, r| r.last_frame >= cutoff);
        before - self.entries.len()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn packs_glyphs_across_multiple_fonts_without_resetting() {
        let mut atlas = GlyphAtlas::new(256, 256);
        let k1 = GlyphKey { font_hash: 1, glyph_id: 65, size_q: 64 };
        let k2 = GlyphKey { font_hash: 2, glyph_id: 65, size_q: 64 };
        let r1 = atlas.allocate(k1, 16, 20).unwrap();
        atlas.next_frame();
        let r2 = atlas.allocate(k2, 18, 22).unwrap();
        assert_ne!((r1.x, r1.y), (r2.x, r2.y));
        assert_eq!(atlas.len(), 2);
        // Existing glyph stays cached when second font arrives.
        assert_eq!(atlas.get(&k1).unwrap().x, r1.x);
    }

    #[test]
    fn evicts_only_stale_glyphs() {
        let mut atlas = GlyphAtlas::new(128, 128);
        let old = GlyphKey { font_hash: 1, glyph_id: 1, size_q: 48 };
        let fresh = GlyphKey { font_hash: 1, glyph_id: 2, size_q: 48 };
        atlas.allocate(old, 10, 10).unwrap();
        for _ in 0..10 {
            atlas.next_frame();
        }
        atlas.allocate(fresh, 10, 10).unwrap();
        let removed = atlas.evict_stale(5);
        assert_eq!(removed, 1);
        assert!(atlas.get(&old).is_none());
        assert!(atlas.get(&fresh).is_some());
    }
}
