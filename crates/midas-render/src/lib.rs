//! Midas GPU renderer core (Fase 3): instanced WebGPU/WebGL2 scene batcher, WGSL shaders, and dynamic glyph atlas.
//! Pure Rust (`no web-sys` required) so it runs identically on native tests, desktop, and WASM (`midas-wasm`).
pub mod atlas;
pub mod backend;
pub mod bg_remove;
#[cfg(feature = "wgpu-core")]
pub mod ttf_font;
pub mod brush_v2;
pub mod cms;
pub mod color_hdr_sep;
pub mod color_modes;
pub mod develop;
pub mod develop_kernels;
pub mod effects_graph;
pub mod layer_styles;
pub mod live_shaders;
pub mod path_tess;
pub mod photo;
pub mod scene;
pub mod shaders;
pub mod text;
pub mod texture_cache;
pub mod tiles;
pub mod wgpu_backend;
#[cfg(feature = "wgpu-core")]
pub mod wgpu_renderer;

pub use atlas::{AtlasRegion, GlyphAtlas, GlyphKey};
#[cfg(feature = "wgpu-core")]
pub use atlas::GpuGlyphAtlas;
pub use backend::{BackendKind, select_backend};
pub use bg_remove::remove_background_local;
pub use effects_graph::{EffectPass, plan_gaussian_blur};
#[cfg(feature = "wgpu-core")]
pub use effects_graph::{GpuEffectsGraph, compile_builtin_shader_pipeline};
pub use live_shaders::{BUILTIN_SHADERS, BuiltinShader, ShaderValidation, UniformParam, validate_and_extract_uniforms};
pub use path_tess::{
    GpuPathVertex, PathMesh, polygon_to_bez_path, tessellate_bez_path_fill,
    tessellate_bez_path_stroke, tessellate_polygon_fill,
};
pub use photo::{AdjustmentDef, AdjustmentEntry, BUILTIN_LUTS, Histogram, Lut3D, LutPreset, PHOTO_ADJUSTMENTS, apply_adjustment_stack, compute_histogram, parse_cube_lut};
pub use scene::{
    Camera, DrawCmd, GpuClipRect, GpuGradientStop, GpuImageDraw, GpuRectInstance,
    GpuShadowInstance, PaintKind, SceneBatch, SceneStats, build_scene,
};
pub use shaders::{
    GLYPH_SHADER_WGSL, IMAGE_SHADER_WGSL, OVERLAY_SHADER_WGSL, PATH_SHADER_WGSL, RECT_SHADER_WGSL,
    SHADOW_SHADER_WGSL,
};
pub use text::{ShapedGlyph, ShapedLine, ShapedText, TextStyle, shape_text};
pub use texture_cache::{LruTextureTracker, TextureCacheStats};
#[cfg(feature = "wgpu-core")]
pub use texture_cache::{CachedGpuTexture, GpuTextureCache};
pub use wgpu_backend::{PipelineKind, WgpuDrawCall, WgpuFramePlan, build_wgpu_frame_plan};
#[cfg(feature = "wgpu-core")]
pub use wgpu;
#[cfg(feature = "wgpu-core")]
pub use wgpu_renderer::{
    GpuCameraUniform, GpuGlyphInstance, GpuImageInstance, GpuOverlayInstance, WgpuContext,
    WgpuPipelines, WgpuRenderer,
};
#[cfg(all(feature = "wgpu-web", target_arch = "wasm32"))]
pub use wgpu_renderer::WgpuSurfaceRenderer;
