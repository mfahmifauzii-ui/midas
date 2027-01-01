//! Image Trace core pipeline (Fase 3 — mirrors Bleed's `pkg/trace/`).
//! Thresholds RGBA8 buffers into binary masks and counts foreground regions across 10 trace presets.
use crate::vector_suite::TracePreset;
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TraceOptions {
    pub preset: TracePreset,
    pub threshold: u8,
    pub colors: u8,
    pub noise_px: usize,
    pub ignore_white: bool,
}

impl TraceOptions {
    pub fn from_preset(preset: TracePreset) -> Self {
        match preset {
            TracePreset::LogoBw | TracePreset::Silhouette => Self { preset, threshold: 128, colors: 2, noise_px: 8, ignore_white: true },
            TracePreset::LineArt | TracePreset::TechnicalDrawing => Self { preset, threshold: 160, colors: 2, noise_px: 4, ignore_white: true },
            TracePreset::ThreeColors => Self { preset, threshold: 128, colors: 3, noise_px: 12, ignore_white: false },
            TracePreset::SixColors => Self { preset, threshold: 128, colors: 6, noise_px: 10, ignore_white: false },
            TracePreset::SixteenColors => Self { preset, threshold: 128, colors: 16, noise_px: 6, ignore_white: false },
            TracePreset::ShadesOfGray => Self { preset, threshold: 128, colors: 12, noise_px: 8, ignore_white: false },
            TracePreset::LowFidelityPhoto => Self { preset, threshold: 128, colors: 24, noise_px: 16, ignore_white: false },
            TracePreset::HighFidelityPhoto => Self { preset, threshold: 128, colors: 64, noise_px: 4, ignore_white: false },
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct TraceSummary {
    pub width: u32,
    pub height: u32,
    pub foreground_pixels: usize,
    pub edge_pixels: usize,
}

/// Converts RGBA8 pixels into a binary threshold mask and extracts foreground/edge counts.
pub fn trace_binary_summary(rgba: &[u8], width: u32, height: u32, threshold: u8) -> TraceSummary {
    let w = width as usize;
    let h = height as usize;
    let mut mask = vec![false; w * h];
    let mut fg = 0usize;
    for y in 0..h {
        for x in 0..w {
            let i = (y * w + x) * 4;
            if i + 3 >= rgba.len() { break; }
            let a = rgba[i + 3];
            let luma = (0.2126 * f32::from(rgba[i]) + 0.7152 * f32::from(rgba[i + 1]) + 0.0722 * f32::from(rgba[i + 2])) as u8;
            if a > 127 && luma < threshold {
                mask[y * w + x] = true;
                fg += 1;
            }
        }
    }
    let mut edges = 0usize;
    for y in 0..h {
        for x in 0..w {
            if !mask[y * w + x] { continue; }
            let is_edge = x == 0 || y == 0 || x + 1 == w || y + 1 == h
                || !mask[y * w + (x - 1)] || !mask[y * w + (x + 1)]
                || !mask[(y - 1) * w + x] || !mask[(y + 1) * w + x];
            if is_edge { edges += 1; }
        }
    }
    TraceSummary { width, height, foreground_pixels: fg, edge_pixels: edges }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn traces_solid_square_and_counts_edges() {
        let mut rgba = vec![255u8; 4 * 4 * 4]; // 4x4 white
        for y in 1..3 {
            for x in 1..3 {
                let i = (y * 4 + x) * 4;
                rgba[i] = 0; rgba[i + 1] = 0; rgba[i + 2] = 0; rgba[i + 3] = 255;
            }
        }
        let s = trace_binary_summary(&rgba, 4, 4, 128);
        assert_eq!(s.foreground_pixels, 4);
        assert_eq!(s.edge_pixels, 4);
        assert_eq!(TraceOptions::from_preset(TracePreset::SixColors).colors, 6);
    }
}
