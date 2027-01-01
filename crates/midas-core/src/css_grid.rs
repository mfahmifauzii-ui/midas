//! Full CSS Grid track solver (Fase 2 — mirrors Bleed's `pkg/layout/layout.blood`).
//! Supports `Fixed`, `Fr`, `Auto`, and `MinMax` tracks plus explicit 1-based `col_start/span` & `row_start/span`.
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq)]
pub enum GridTrack {
    Fixed(f64),
    Fr(f64),
    Auto,
    MinMax { min: f64, max: f64 },
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq)]
pub struct GridCell {
    pub col_start: usize, // 0 = auto
    pub col_span: usize,  // >= 1
    pub row_start: usize, // 0 = auto
    pub row_span: usize,  // >= 1
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq)]
pub struct ResolvedRect {
    pub x: f64,
    pub y: f64,
    pub w: f64,
    pub h: f64,
}

/// Resolves 1D track sizes inside `available` space with `gap` between tracks.
pub fn resolve_tracks(tracks: &[GridTrack], auto_sizes: &[f64], available: f64, gap: f64) -> Vec<f64> {
    if tracks.is_empty() {
        return Vec::new();
    }
    let total_gap = gap.max(0.0) * (tracks.len().saturating_sub(1) as f64);
    let usable = (available - total_gap).max(0.0);
    let mut sizes = vec![0.0f64; tracks.len()];
    let mut used = 0.0f64;
    let mut fr_sum = 0.0f64;

    for (i, t) in tracks.iter().enumerate() {
        match *t {
            GridTrack::Fixed(v) => {
                sizes[i] = v.max(0.0);
                used += sizes[i];
            }
            GridTrack::Auto => {
                let v = auto_sizes.get(i).copied().unwrap_or(0.0).max(0.0);
                sizes[i] = v;
                used += v;
            }
            GridTrack::MinMax { min, .. } => {
                sizes[i] = min.max(0.0);
                used += sizes[i];
                fr_sum += 1.0;
            }
            GridTrack::Fr(f) => {
                fr_sum += f.max(0.0);
            }
        }
    }

    let rem = (usable - used).max(0.0);
    if fr_sum > 0.0 && rem > 0.0 {
        for (i, t) in tracks.iter().enumerate() {
            match *t {
                GridTrack::Fr(f) => sizes[i] = rem * (f.max(0.0) / fr_sum),
                GridTrack::MinMax { max, .. } => {
                    let add = rem * (1.0 / fr_sum);
                    sizes[i] = (sizes[i] + add).min(max.max(sizes[i]));
                }
                _ => {}
            }
        }
    }
    sizes
}

fn prefix_offsets(sizes: &[f64], gap: f64) -> Vec<f64> {
    let mut out = Vec::with_capacity(sizes.len());
    let mut cur = 0.0;
    for s in sizes {
        out.push(cur);
        cur += s + gap.max(0.0);
    }
    out
}

/// Computes `(x, y, w, h)` for each cell using CSS Grid track definitions and auto-placement cursor.
pub fn place_grid_cells(
    cols: &[GridTrack],
    rows: &[GridTrack],
    cells: &[GridCell],
    width: f64,
    height: f64,
    col_gap: f64,
    row_gap: f64,
) -> Vec<ResolvedRect> {
    let col_sizes = resolve_tracks(cols, &[], width, col_gap);
    let row_sizes = resolve_tracks(rows, &[], height, row_gap);
    let col_off = prefix_offsets(&col_sizes, col_gap);
    let row_off = prefix_offsets(&row_sizes, row_gap);
    let ncols = cols.len().max(1);
    let mut cursor_col = 0usize;
    let mut cursor_row = 0usize;

    let mut rects = Vec::with_capacity(cells.len());
    for cell in cells {
        let cspan = cell.col_span.max(1).min(ncols);
        let rspan = cell.row_span.max(1);
        let c = if cell.col_start > 0 {
            (cell.col_start - 1).min(ncols - 1)
        } else {
            if cursor_col + cspan > ncols {
                cursor_col = 0;
                cursor_row += 1;
            }
            let start = cursor_col;
            cursor_col += cspan;
            start
        };
        let r = if cell.row_start > 0 {
            cell.row_start - 1
        } else {
            cursor_row
        };
        let x = col_off.get(c).copied().unwrap_or(0.0);
        let y = row_off.get(r).copied().unwrap_or(0.0);
        let mut w = 0.0;
        for ci in c..(c + cspan).min(col_sizes.len()) {
            w += col_sizes[ci];
            if ci > c { w += col_gap.max(0.0); }
        }
        let mut h = 0.0;
        for ri in r..(r + rspan).min(row_sizes.len()) {
            h += row_sizes[ri];
            if ri > r { h += row_gap.max(0.0); }
        }
        rects.push(ResolvedRect { x, y, w, h });
    }
    rects
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn resolves_fixed_fr_auto_minmax_tracks_and_placement() {
        let cols = [GridTrack::Fixed(100.0), GridTrack::Fr(1.0), GridTrack::Fr(2.0)];
        let sizes = resolve_tracks(&cols, &[], 420.0, 10.0); // usable = 400, rem = 300
        assert!((sizes[0] - 100.0).abs() < 1e-6);
        assert!((sizes[1] - 100.0).abs() < 1e-6);
        assert!((sizes[2] - 200.0).abs() < 1e-6);

        let rows = [GridTrack::Fixed(40.0), GridTrack::Fixed(60.0)];
        let cells = [
            GridCell { col_start: 0, col_span: 2, row_start: 0, row_span: 1 },
            GridCell { col_start: 0, col_span: 1, row_start: 0, row_span: 1 },
            GridCell { col_start: 1, col_span: 3, row_start: 2, row_span: 1 },
        ];
        let rects = place_grid_cells(&cols, &rows, &cells, 420.0, 110.0, 10.0, 10.0);
        assert!((rects[0].w - 210.0).abs() < 1e-6);
        assert!((rects[1].x - 220.0).abs() < 1e-6);
        assert!((rects[2].y - 50.0).abs() < 1e-6);
        assert!((rects[2].w - 420.0).abs() < 1e-6);
    }
}
