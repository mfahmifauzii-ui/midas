# Fase 3 — Full WebGPU Renderer + WebGL2 Fallback (`crates/midas-render`)

Status: **Fondasi Rust/WASM selesai (2027-01-01); integrasi live `wgpu` canvas + penghapusan jalur raster CPU Canvas 2D masih tahap berikutnya.**

## Yang sudah dibangun & diverifikasi
1. **Crate baru `crates/midas-render`** (ditambahkan ke `Cargo.toml` workspace):
   - `src/backend.rs`: `select_backend(has_webgpu, has_webgl2)` — WebGPU utama, WebGL2 fallback otomatis, menolak fallback Canvas 2D CPU.
   - `src/scene.rs`: `Camera`, `PaintKind`, `GpuRectInstance`, `GpuShadowInstance`, `GpuClipRect`, `GpuGradientStop` (`bytemuck::Pod` + `Zeroable`), `build_scene(doc, page_id, camera)` dengan viewport culling, clip hierarchy, corner radii, fills/gradients, strokes, drop/inner shadows, dan encoder biner `MRND` zero-JSON.
   - `src/atlas.rs`: `GlyphAtlas` shelf-packed dinamis (`GlyphKey`, `AtlasRegion`, `evict_stale`) yang tidak mereset seluruh cache saat font baru datang.
   - `src/shaders.rs`: shader WGSL (`RECT_SHADER_WGSL`, `SHADOW_SHADER_WGSL`, `GLYPH_SHADER_WGSL`).
2. **Binding WASM & Bridge:**
   - `crates/midas-wasm/src/lib.rs`: `select_render_backend`, `render_shader_wgsl`, dan `DocumentHandle::build_scene_bin`.
   - `packages/builder-core/src/core/index.js`: `selectRenderBackend`, `renderShaderWgsl`, dan `handle.buildSceneBin(pageId, camera)`.

## Verifikasi
- `cargo test -p midas-render --release`: **5/5 pass dalam 0.02s** (termasuk batching 5.000 layer + encode biner `MRND`).
- `cargo test -p midas-wasm`: **6/6 pass**.
