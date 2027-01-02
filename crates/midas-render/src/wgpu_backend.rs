//! Zero-copy WGPU pipeline & buffer planning layer for `midas-render`.
//! Prepares byte slices and draw-call descriptors directly from `SceneBatch`
//! matching the `MRND` binary format so both native `wgpu` (`midas-cli` / desktop)
//! and browser WebGPU/WebGL2 consume identical GPU buffers.

use bytemuck::cast_slice;
use serde::Serialize;

use crate::scene::SceneBatch;
use crate::shaders::{
    GLYPH_SHADER_WGSL, IMAGE_SHADER_WGSL, OVERLAY_SHADER_WGSL, PATH_SHADER_WGSL, RECT_SHADER_WGSL,
    SHADOW_SHADER_WGSL,
};

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "snake_case")]
pub enum PipelineKind {
    Shadow,
    Rect,
    Glyph,
    Path,
    Image,
    Overlay,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct WgpuDrawCall {
    pub pipeline: PipelineKind,
    pub vertex_count: u32,
    pub instance_count: u32,
    pub buffer_bytes: usize,
}

#[derive(Debug, Clone, Serialize)]
pub struct WgpuFramePlan {
    pub shader_labels: [&'static str; 6],
    pub total_buffer_bytes: usize,
    pub draws: Vec<WgpuDrawCall>,
    pub clip_count: usize,
    pub stop_count: usize,
}

impl WgpuFramePlan {
    pub fn rect_bytes(batch: &SceneBatch) -> &[u8] {
        cast_slice(&batch.rects)
    }

    pub fn shadow_bytes(batch: &SceneBatch) -> &[u8] {
        cast_slice(&batch.shadows)
    }

    pub fn clip_bytes(batch: &SceneBatch) -> &[u8] {
        cast_slice(&batch.clips)
    }

    pub fn stop_bytes(batch: &SceneBatch) -> &[u8] {
        cast_slice(&batch.gradient_stops)
    }

    pub fn shader_sources() -> [(&'static str, &'static str); 6] {
        [
            ("shadow", SHADOW_SHADER_WGSL),
            ("rect", RECT_SHADER_WGSL),
            ("glyph", GLYPH_SHADER_WGSL),
            ("path", PATH_SHADER_WGSL),
            ("image", IMAGE_SHADER_WGSL),
            ("overlay", OVERLAY_SHADER_WGSL),
        ]
    }
}

/// Builds a deterministic, zero-copy WGPU frame execution plan from a `SceneBatch`.
/// Draws shadows first, then instanced rects/gradients/strokes in strict painter order.
pub fn build_wgpu_frame_plan(batch: &SceneBatch) -> WgpuFramePlan {
    let shadow_bytes = WgpuFramePlan::shadow_bytes(batch).len();
    let rect_bytes = WgpuFramePlan::rect_bytes(batch).len();
    let clip_bytes = WgpuFramePlan::clip_bytes(batch).len();
    let stop_bytes = WgpuFramePlan::stop_bytes(batch).len();

    let mut draws = Vec::with_capacity(2);
    if !batch.shadows.is_empty() {
        draws.push(WgpuDrawCall {
            pipeline: PipelineKind::Shadow,
            vertex_count: 6,
            instance_count: batch.shadows.len() as u32,
            buffer_bytes: shadow_bytes,
        });
    }
    if !batch.rects.is_empty() {
        draws.push(WgpuDrawCall {
            pipeline: PipelineKind::Rect,
            vertex_count: 6,
            instance_count: batch.rects.len() as u32,
            buffer_bytes: rect_bytes,
        });
    }

    WgpuFramePlan {
        shader_labels: ["shadow", "rect", "glyph", "path", "image", "overlay"],
        total_buffer_bytes: shadow_bytes + rect_bytes + clip_bytes + stop_bytes,
        draws,
        clip_count: batch.clips.len(),
        stop_count: batch.gradient_stops.len(),
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::scene::{Camera, build_scene};
    use midas_core::document::Document;

    #[test]
    fn builds_zero_copy_wgpu_frame_plan() {
        let doc = Document::load(
            r##"{
                "pages": [{
                    "id": "p1",
                    "nodes": [{
                        "id": "r1",
                        "type": "rect",
                        "name": "Box",
                        "x": 10, "y": 20, "w": 120, "h": 80,
                        "fills": [{"type": "solid", "color": "#1677ff"}],
                        "effects": [{"type": "drop", "x": 0, "y": 4, "blur": 12, "color": "#000000", "opacity": 0.2}]
                    }]
                }]
            }"##,
        )
        .unwrap();
        let batch = build_scene(&doc, "p1", Camera::default());
        let plan = build_wgpu_frame_plan(&batch);

        assert_eq!(plan.shader_labels, ["shadow", "rect", "glyph", "path", "image", "overlay"]);
        assert_eq!(plan.draws.len(), 2);
        assert_eq!(plan.draws[0].pipeline, PipelineKind::Shadow);
        assert_eq!(plan.draws[1].pipeline, PipelineKind::Rect);
        assert!(plan.total_buffer_bytes > 0);
        for (label, wgsl) in WgpuFramePlan::shader_sources() {
            assert!(!label.is_empty());
            assert!(wgsl.contains("@vertex") || wgsl.contains("@fragment"));
        }
    }
}
