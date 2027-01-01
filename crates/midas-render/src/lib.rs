//! Midas GPU renderer core (Fase 3): instanced WebGPU/WebGL2 scene batcher, WGSL shaders, and dynamic glyph atlas.
//! Pure Rust (`no web-sys` required) so it runs identically on native tests, desktop, and WASM (`midas-wasm`).
pub mod atlas;
pub mod backend;
pub mod scene;
pub mod shaders;
pub mod text;

pub use atlas::{AtlasRegion, GlyphAtlas, GlyphKey};
pub use backend::{BackendKind, select_backend};
pub use scene::{
    Camera, GpuClipRect, GpuGradientStop, GpuRectInstance, GpuShadowInstance, PaintKind,
    SceneBatch, SceneStats, build_scene,
};
pub use shaders::{GLYPH_SHADER_WGSL, RECT_SHADER_WGSL, SHADOW_SHADER_WGSL};
pub use text::{ShapedGlyph, ShapedLine, ShapedText, TextStyle, shape_text};
