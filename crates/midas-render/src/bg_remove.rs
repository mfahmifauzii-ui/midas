//! Local zero-upload background removal (Fase 4).
//! Runs 100% locally in Rust/WASM using border color modeling, perceptual RGB distance,
//! connected-component flood fill from image edges, and soft alpha feathering.
use std::collections::VecDeque;

/// Removes background pixels connected to the image border, returning a new RGBA8 buffer.
/// `tolerance` is in `0..=1` (typical `0.12..0.28`), `feather` is soft edge width in `0..=1`.
pub fn remove_background_local(rgba: &[u8], width: u32, height: u32, tolerance: f32, feather: f32) -> Vec<u8> {
    let w = width as usize;
    let h = height as usize;
    if w == 0 || h == 0 || rgba.len() < w * h * 4 {
        return rgba.to_vec();
    }
    let tol = tolerance.clamp(0.01, 1.0) * 441.67; // max RGB Euclidean distance = sqrt(3*255^2)
    let soft = feather.clamp(0.0, 1.0) * tol * 0.6;

    // Sample average background color from the four corners + border midpoints.
    let samples = [
        (0, 0),
        (w - 1, 0),
        (0, h - 1),
        (w - 1, h - 1),
        (w / 2, 0),
        (w / 2, h - 1),
        (0, h / 2),
        (w - 1, h / 2),
    ];
    let (mut sr, mut sg, mut sb) = (0.0f32, 0.0f32, 0.0f32);
    for (x, y) in samples {
        let i = (y * w + x) * 4;
        sr += rgba[i] as f32;
        sg += rgba[i + 1] as f32;
        sb += rgba[i + 2] as f32;
    }
    let n = samples.len() as f32;
    let bg = [sr / n, sg / n, sb / n];

    let dist = |i: usize| -> f32 {
        let dr = rgba[i] as f32 - bg[0];
        let dg = rgba[i + 1] as f32 - bg[1];
        let db = rgba[i + 2] as f32 - bg[2];
        (dr * dr + dg * dg + db * db).sqrt()
    };

    let mut out = rgba.to_vec();
    let mut visited = vec![false; w * h];
    let mut queue = VecDeque::new();

    for x in 0..w {
        for y in [0, h - 1] {
            let idx = y * w + x;
            if !visited[idx] && dist(idx * 4) <= tol + soft {
                visited[idx] = true;
                queue.push_back((x, y));
            }
        }
    }
    for y in 0..h {
        for x in [0, w - 1] {
            let idx = y * w + x;
            if !visited[idx] && dist(idx * 4) <= tol + soft {
                visited[idx] = true;
                queue.push_back((x, y));
            }
        }
    }

    while let Some((x, y)) = queue.pop_front() {
        let idx = y * w + x;
        let i = idx * 4;
        let d = dist(i);
        if d <= tol {
            out[i + 3] = 0;
        } else if soft > 0.0 {
            let t = ((d - tol) / soft).clamp(0.0, 1.0);
            out[i + 3] = (out[i + 3] as f32 * t).round() as u8;
        }
        for (nx, ny) in [
            (x.wrapping_sub(1), y),
            (x + 1, y),
            (x, y.wrapping_sub(1)),
            (x, y + 1),
        ] {
            if nx >= w || ny >= h {
                continue;
            }
            let nidx = ny * w + nx;
            if !visited[nidx] && dist(nidx * 4) <= tol + soft {
                visited[nidx] = true;
                queue.push_back((nx, ny));
            }
        }
    }

    out
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn removes_connected_border_background_and_preserves_subject() {
        // 4x4 white background with a 2x2 red subject in the center.
        let mut rgba = Vec::with_capacity(4 * 4 * 4);
        for y in 0..4 {
            for x in 0..4 {
                let inside = (1..=2).contains(&x) && (1..=2).contains(&y);
                if inside {
                    rgba.extend_from_slice(&[220, 20, 20, 255]);
                } else {
                    rgba.extend_from_slice(&[250, 250, 250, 255]);
                }
            }
        }
        let res = remove_background_local(&rgba, 4, 4, 0.15, 0.1);
        assert_eq!(res[3], 0); // corner removed
        assert_eq!(res[(1 * 4 + 1) * 4 + 3], 255); // center subject preserved
    }
}
