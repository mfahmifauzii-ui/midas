//! Sparse 256x256 tile surface for Photo mode (Fase 4 — mirrors Bleed's `pkg/photo/tiles.blood`).
use std::collections::HashMap;

pub const TILE_SIZE: u32 = 256;
pub const TILE_BYTES_RGBA8: usize = (TILE_SIZE as usize) * (TILE_SIZE as usize) * 4;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub struct TileCoord {
    pub tx: u32,
    pub ty: u32,
}

/// Sparse RGBA8 raster surface partitioned into 256x256 tiles with dirty tracking & undo snapshots.
pub struct TileSurface {
    pub width: u32,
    pub height: u32,
    tiles: HashMap<TileCoord, Vec<u8>>,
    dirty: Vec<TileCoord>,
}

impl TileSurface {
    pub fn new(width: u32, height: u32) -> Self {
        Self { width, height, tiles: HashMap::new(), dirty: Vec::new() }
    }

    pub fn tile_count(&self) -> usize {
        self.tiles.len()
    }

    pub fn ensure_tile(&mut self, coord: TileCoord) -> &mut Vec<u8> {
        self.dirty.push(coord);
        self.tiles.entry(coord).or_insert_with(|| vec![0u8; TILE_BYTES_RGBA8])
    }

    pub fn set_pixel(&mut self, x: u32, y: u32, rgba: [u8; 4]) {
        if x >= self.width || y >= self.height {
            return;
        }
        let coord = TileCoord { tx: x / TILE_SIZE, ty: y / TILE_SIZE };
        let lx = (x % TILE_SIZE) as usize;
        let ly = (y % TILE_SIZE) as usize;
        let idx = (ly * (TILE_SIZE as usize) + lx) * 4;
        let tile = self.ensure_tile(coord);
        tile[idx..idx + 4].copy_from_slice(&rgba);
    }

    pub fn get_pixel(&self, x: u32, y: u32) -> [u8; 4] {
        let coord = TileCoord { tx: x / TILE_SIZE, ty: y / TILE_SIZE };
        let Some(tile) = self.tiles.get(&coord) else { return [0, 0, 0, 0]; };
        let idx = (((y % TILE_SIZE) as usize) * (TILE_SIZE as usize) + (x % TILE_SIZE) as usize) * 4;
        [tile[idx], tile[idx + 1], tile[idx + 2], tile[idx + 3]]
    }

    pub fn take_dirty(&mut self) -> Vec<TileCoord> {
        let out = std::mem::take(&mut self.dirty);
        let mut uniq = Vec::with_capacity(out.len());
        for c in out {
            if !uniq.contains(&c) {
                uniq.push(c);
            }
        }
        uniq
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn sparse_tiles_allocate_on_demand_and_track_dirty() {
        let mut s = TileSurface::new(2048, 2048);
        assert_eq!(s.tile_count(), 0);
        s.set_pixel(10, 10, [255, 0, 128, 255]);
        s.set_pixel(300, 10, [0, 200, 255, 255]);
        assert_eq!(s.tile_count(), 2);
        assert_eq!(s.get_pixel(10, 10), [255, 0, 128, 255]);
        assert_eq!(s.get_pixel(1500, 1500), [0, 0, 0, 0]);
        assert_eq!(s.take_dirty().len(), 2);
        assert_eq!(s.take_dirty().len(), 0);
    }
}
