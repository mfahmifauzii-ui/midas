# Fase 4 — Photo Editing Non-Destruktif & Live GPU Shaders

Status: **Done (2027-01-01)**

## Scope & Hasil
1. **Non-Destructive Photo Editing (`crates/midas-render/src/photo.rs`)**
   - 52 adjustment & filter schema (`PHOTO_ADJUSTMENTS`, semua bisa di-bind ke **Variables**, **NO Local Styles**).
   - 12 built-in 3D LUT presets (`BUILTIN_LUTS`) + parser `.cube` (`parse_cube_lut`) + sampling trilinear (`Lut3D::sample`).
   - Live 256-bin RGB + Rec.709 Luma histogram (`compute_histogram`).
   - Processor stack non-destruktif (`apply_adjustment_stack`).
2. **Local Background Removal (`crates/midas-render/src/bg_remove.rs`)**
   - `remove_background_local` berjalan 100% lokal (zero upload) memakai border color modeling, flood fill connected-component, dan soft edge feathering.
3. **Live GPU Shaders (`crates/midas-render/src/live_shaders.rs`)**
   - 14 built-in procedural WGSL shader fills (`BUILTIN_SHADERS`).
   - `validate_and_extract_uniforms` memvalidasi WGSL custom & otomatis mengekstrak field `struct Params` (`@min`/`@max`/`@default`) menjadi descriptor slider UI yang bindable ke Variables.
4. **WASM & Bridge**
   - Diekspos di `crates/midas-wasm/src/lib.rs` dan `packages/builder-core/src/core/index.js`: `photoAdjustments`, `builtinLuts`, `parseCubeLut`, `computeHistogram`, `applyPhotoStack`, `removeBackgroundLocal`, `builtinLiveShaders`, `validateCustomShader`.
