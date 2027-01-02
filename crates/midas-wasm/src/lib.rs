//! The WASM bindings of `midas-core`, for builder-core (`packages/builder-core/src/core/index.js` types them).
//!
//! Every function takes and returns JSON text; a bad input throws a JS error. [`DocumentHandle`] keeps a document open and takes
//! commands. There is no logic here: the core is pure Rust, and the
//! same core links natively. Built by `scripts/build-core.mjs` with wasm-pack.
use midas_core::{design_system, document, edit, geom, history, layout, paint, stroke, sync, tokens, wire};
use midas_tools::{ALL_TOOLS, EditorMode, ToolEvent, ToolKind, ToolMachine, brush, snapping, vector, selection, handles};
use midas_app::{AppAction, AppShellState, IncrementalPlayCompiler};
use midas_io::{
    export_css, export_dtcg_tokens, export_html, export_pdf, export_psd_bytes, export_react_tsx,
    export_svg, export_swiftui, export_tailwind, import_fig_bytes, import_html_tailwind,
    import_psd_bytes, import_svg, CrdtOp, CrdtState, OfflineSnapshot,
};
use midas_mcp::{
    build_numbered_preview, make_session_token, mcp_tool_registry, AccessLevel, DurationPreset,
    McpServer, McpSession, ResourceScope,
};
use midas_render::{
    AdjustmentEntry, BUILTIN_LUTS, BUILTIN_SHADERS, Camera, GLYPH_SHADER_WGSL, IMAGE_SHADER_WGSL,
    PATH_SHADER_WGSL, PHOTO_ADJUSTMENTS, RECT_SHADER_WGSL, SHADOW_SHADER_WGSL, TextStyle,
    apply_adjustment_stack, build_scene, build_wgpu_frame_plan, compute_histogram, parse_cube_lut,
    remove_background_local, select_backend, shape_text, validate_and_extract_uniforms,
};
use std::cell::RefCell;
use std::collections::HashMap;
use wasm_bindgen::prelude::*;

thread_local! {
    static CACHED_STORE: RefCell<Option<(String, tokens::Store)>> = const { RefCell::new(None) };
}

fn with_cached_store<R>(variables_json: &str, f: impl FnOnce(&tokens::Store) -> R) -> Result<R, JsError> {
    CACHED_STORE.with(|slot| {
        let mut borrow = slot.borrow_mut();
        let needs_rebuild = match borrow.as_ref() {
            Some((prev, _)) => prev != variables_json,
            None => true,
        };
        if needs_rebuild {
            let vars: serde_json::Value = serde_json::from_str(variables_json).map_err(|err| JsError::new(&format!("variables: {err}")))?;
            *borrow = Some((variables_json.to_string(), tokens::Store::new(&vars)));
        }
        Ok(f(&borrow.as_ref().unwrap().1))
    })
}

/// The CSS shadow text of one effect object (drop or inner shadow).
#[wasm_bindgen]
pub fn shadow_css(effect_json: &str) -> Result<String, JsError> {
    let e: serde_json::Value = serde_json::from_str(effect_json).map_err(|err| JsError::new(&format!("shadow_css: {err}")))?;
    Ok(tokens::shadow_css(&e, true))
}

/// The CSS `box-shadow` text of an effect list, or `none`.
#[wasm_bindgen]
pub fn effects_css(effects_json: &str) -> Result<String, JsError> {
    let e: serde_json::Value = serde_json::from_str(effects_json).map_err(|err| JsError::new(&format!("effects_css: {err}")))?;
    Ok(tokens::effects_css(&e).unwrap_or_else(|| "none".into()))
}

/// The CSS `filter` text of drop shadows in an effect list, or `none`.
#[wasm_bindgen]
pub fn drop_shadows_css(effects_json: &str) -> Result<String, JsError> {
    let e: serde_json::Value = serde_json::from_str(effects_json).map_err(|err| JsError::new(&format!("drop_shadows_css: {err}")))?;
    Ok(tokens::drop_shadows_css(&e).unwrap_or_else(|| "none".into()))
}

/// Resolves a single variable's value in the given collection→mode map using a cached Rust `Store`.
#[wasm_bindgen]
pub fn variable_value_json(variables_json: &str, item_id: &str, modes_json: &str) -> Result<String, JsError> {
    let modes: HashMap<String, String> = serde_json::from_str(modes_json).map_err(|err| JsError::new(&format!("variable_value modes: {err}")))?;
    let val = with_cached_store(variables_json, |store| store.variable_value_by_id(item_id, &modes))?;
    serde_json::to_string(&val).map_err(|err| JsError::new(&err.to_string()))
}

/// Resolves a typography variable into `{ style, problems }` using a cached Rust `Store`.
#[wasm_bindgen]
pub fn typography_of_json(variables_json: &str, item_id: &str, modes_json: &str) -> Result<String, JsError> {
    let modes: HashMap<String, String> = serde_json::from_str(modes_json).map_err(|err| JsError::new(&format!("typography_of modes: {err}")))?;
    let out = with_cached_store(variables_json, |store| match store.typography_by_id(item_id, &modes) {
        Ok(style) => serde_json::json!({ "style": style, "problems": [] }),
        Err(msg) => serde_json::json!({ "style": null, "problems": msg.split('\n').collect::<Vec<_>>() }),
    })?;
    Ok(out.to_string())
}

/// Resolves all tokens of a template for one instance using a cached Rust `Store`.
#[wasm_bindgen]
pub fn resolve_tokens_json(variables_json: &str, template_json: &str, binding_json: &str, modes_json: &str) -> Result<String, JsError> {
    let tpl_val: serde_json::Value = serde_json::from_str(template_json).map_err(|err| JsError::new(&format!("resolve_tokens template: {err}")))?;
    let binding: serde_json::Map<String, serde_json::Value> = serde_json::from_str(binding_json).map_err(|err| JsError::new(&format!("resolve_tokens binding: {err}")))?;
    let modes: serde_json::Map<String, serde_json::Value> = serde_json::from_str(modes_json).map_err(|err| JsError::new(&format!("resolve_tokens modes: {err}")))?;
    let tpl = tokens::Template::new(&tpl_val);
    let resolved = with_cached_store(variables_json, |store| store.resolve(&tpl, &binding, &modes))?;
    serde_json::to_string(&resolved).map_err(|err| JsError::new(&err.to_string()))
}

/// Selects the GPU backend (`"webgpu"` or `"webgl2"`), refusing CPU Canvas 2D fallback (Fase 3).
#[wasm_bindgen]
pub fn select_render_backend(has_webgpu: bool, has_webgl2: bool) -> Result<String, JsError> {
    let kind = select_backend(has_webgpu, has_webgl2).map_err(|e| JsError::new(e))?;
    Ok(match kind {
        midas_render::BackendKind::WebGpu => "webgpu".into(),
        midas_render::BackendKind::WebGl2 => "webgl2".into(),
    })
}

/// Returns the WGSL shader source for `"rect"`, `"shadow"`, `"glyph"`, `"path"`, or `"image"` (Fase 3).
#[wasm_bindgen]
pub fn render_shader_wgsl(name: &str) -> Result<String, JsError> {
    match name {
        "rect" => Ok(RECT_SHADER_WGSL.to_string()),
        "shadow" => Ok(SHADOW_SHADER_WGSL.to_string()),
        "glyph" => Ok(GLYPH_SHADER_WGSL.to_string()),
        "path" => Ok(PATH_SHADER_WGSL.to_string()),
        "image" => Ok(IMAGE_SHADER_WGSL.to_string()),
        _ => Err(JsError::new(&format!("unknown shader: {name}"))),
    }
}

/// Shapes text into wrapped lines and positioned `GlyphKey` entries (Fase 3).
#[wasm_bindgen]
pub fn shape_text_json(text: &str, max_width: Option<f32>, style_json: &str) -> Result<String, JsError> {
    let style: TextStyle = serde_json::from_str(style_json).map_err(|e| JsError::new(&format!("shape_text style: {e}")))?;
    serde_json::to_string(&shape_text(text, max_width, &style)).map_err(|e| JsError::new(&e.to_string()))
}

/// Returns the 52 non-destructive photo adjustment definitions (Fase 4).
#[wasm_bindgen]
pub fn photo_adjustments_json() -> String {
    serde_json::to_string(&PHOTO_ADJUSTMENTS[..]).unwrap_or_else(|_| "[]".into())
}

/// Returns the 12 built-in 3D LUT presets (Fase 4).
#[wasm_bindgen]
pub fn builtin_luts_json() -> String {
    serde_json::to_string(&BUILTIN_LUTS).unwrap_or_else(|_| "[]".into())
}

/// Parses a `.cube` 3D LUT file (Fase 4).
#[wasm_bindgen]
pub fn parse_cube_lut_json(text: &str) -> Result<String, JsError> {
    let lut = parse_cube_lut(text).map_err(|e| JsError::new(&e))?;
    serde_json::to_string(&lut).map_err(|e| JsError::new(&e.to_string()))
}

/// Computes a 256-bin RGB + Luma histogram from RGBA8 bytes (Fase 4).
#[wasm_bindgen]
pub fn compute_histogram_json(rgba: &[u8]) -> String {
    serde_json::to_string(&compute_histogram(rgba)).unwrap_or_else(|_| "{}".into())
}

/// Applies a non-destructive adjustment stack to RGBA8 bytes (Fase 4).
#[wasm_bindgen]
pub fn apply_photo_stack(rgba: &[u8], width: u32, height: u32, stack_json: &str) -> Result<Vec<u8>, JsError> {
    let stack: Vec<AdjustmentEntry> = serde_json::from_str(stack_json).map_err(|e| JsError::new(&format!("stack: {e}")))?;
    Ok(apply_adjustment_stack(rgba, width, height, &stack))
}

/// Removes background locally (zero upload) from RGBA8 bytes (Fase 4).
#[wasm_bindgen]
pub fn remove_background_rgba(rgba: &[u8], width: u32, height: u32, tolerance: f32, feather: f32) -> Vec<u8> {
    remove_background_local(rgba, width, height, tolerance, feather)
}

/// Returns the 14 built-in procedural GPU shader fills (Fase 4).
#[wasm_bindgen]
pub fn builtin_live_shaders_json() -> String {
    serde_json::to_string(&BUILTIN_SHADERS).unwrap_or_else(|_| "[]".into())
}

/// Validates a custom WGSL shader and extracts `struct Params` UI slider descriptors (Fase 4).
#[wasm_bindgen]
pub fn validate_custom_shader_json(wgsl: &str) -> String {
    serde_json::to_string(&validate_and_extract_uniforms(wgsl)).unwrap_or_else(|_| "{}".into())
}

/// Returns all 30 Bleed-style tool ids supported by the Rust state machine (Fase 5).
#[wasm_bindgen]
pub fn all_tools_json() -> String {
    serde_json::to_string(&ALL_TOOLS[..]).unwrap_or_else(|_| "[]".into())
}

/// Computes sub-pixel smart guides and snap deltas (Fase 5).
#[wasm_bindgen]
pub fn compute_smart_snap_json(target_json: &str, siblings_json: &str, threshold: f64) -> Result<String, JsError> {
    let target: snapping::Rect = serde_json::from_str(target_json).map_err(|e| JsError::new(&e.to_string()))?;
    let siblings: Vec<snapping::Rect> = serde_json::from_str(siblings_json).map_err(|e| JsError::new(&e.to_string()))?;
    serde_json::to_string(&snapping::compute_snap(target, &siblings, threshold)).map_err(|e| JsError::new(&e.to_string()))
}

/// Simplifies a Pencil freehand stroke with Ramer-Douglas-Peucker (Fase 5).
#[wasm_bindgen]
pub fn simplify_pencil_json(points_json: &str, epsilon: f64) -> Result<String, JsError> {
    let pts: Vec<vector::Point> = serde_json::from_str(points_json).map_err(|e| JsError::new(&e.to_string()))?;
    serde_json::to_string(&vector::simplify_polyline(&pts, epsilon)).map_err(|e| JsError::new(&e.to_string()))
}

/// Feathers an 8-bit selection or layer mask (Fase 5).
#[wasm_bindgen]
pub fn feather_selection_mask(mask: &[u8], width: usize, height: usize, radius: usize) -> Vec<u8> {
    selection::feather_mask(mask, width, height, radius)
}

/// Interpolates evenly spaced brush stroke dabs between two points (Fase 5).
#[wasm_bindgen]
pub fn interpolate_brush_json(from_json: &str, to_json: &str, spacing_px: f64, pressure: f32) -> Result<String, JsError> {
    let from: vector::Point = serde_json::from_str(from_json).map_err(|e| JsError::new(&e.to_string()))?;
    let to: vector::Point = serde_json::from_str(to_json).map_err(|e| JsError::new(&e.to_string()))?;
    serde_json::to_string(&brush::interpolate_stroke(from, to, spacing_px, pressure)).map_err(|e| JsError::new(&e.to_string()))
}

/// Applies one Liquify warp brush dab to a displacement mesh JSON (Fase 5).
#[wasm_bindgen]
pub fn apply_liquify_json(mesh_json: &str, cx: f32, cy: f32, dx: f32, dy: f32, radius: f32, strength: f32, mode: &str) -> Result<String, JsError> {
    let mut mesh: brush::LiquifyMesh = if mesh_json.is_empty() {
        brush::LiquifyMesh::new(8, 8)
    } else {
        serde_json::from_str(mesh_json).map_err(|e| JsError::new(&e.to_string()))?
    };
    let parsed_mode: brush::LiquifyMode = serde_json::from_str(&format!("\"{mode}\"")).map_err(|e| JsError::new(&e.to_string()))?;
    mesh.apply_brush(cx, cy, dx, dy, radius, strength, parsed_mode);
    serde_json::to_string(&mesh).map_err(|e| JsError::new(&e.to_string()))
}

/// Computes on-canvas gradient handles for a paint kind (Fase 5).
#[wasm_bindgen]
pub fn gradient_handles_json(kind: &str, x: f64, y: f64, w: f64, h: f64, angle_deg: f64) -> String {
    serde_json::to_string(&handles::gradient_handles(kind, x, y, w, h, angle_deg)).unwrap_or_else(|_| "[]".into())
}

// --- Batch 2–4 module bindings (typography, paint_stack, vector_fx, layer_styles, color_modes, pdfx, dtcg_import, a11y_color) ---

#[wasm_bindgen]
pub fn hyphenation_breaks_json(word: &str) -> String {
    serde_json::to_string(&midas_core::typography::hyphenation_breaks(word)).unwrap_or_else(|_| "[]".into())
}

#[wasm_bindgen]
pub fn pattern_tile_offset_json(mode: &str, col: i32, row: i32, tile_w: f64, tile_h: f64) -> Result<String, JsError> {
    let parsed: midas_core::paint_stack::PatternTileMode =
        serde_json::from_str(&format!("\"{mode}\"")).map_err(|e| JsError::new(&e.to_string()))?;
    let (dx, dy) = midas_core::paint_stack::pattern_tile_offset(parsed, col, row, tile_w, tile_h);
    Ok(serde_json::json!({ "dx": dx, "dy": dy }).to_string())
}

#[wasm_bindgen]
pub fn vector_fx_zigzag_json(points_json: &str, size: f64, ridges: usize) -> Result<String, JsError> {
    let pts: Vec<(f64, f64)> = serde_json::from_str(points_json).map_err(|e| JsError::new(&e.to_string()))?;
    serde_json::to_string(&midas_tools::vector_fx::fx_zigzag(&pts, size, ridges)).map_err(|e| JsError::new(&e.to_string()))
}

#[wasm_bindgen]
pub fn vector_fx_pucker_bloat_json(points_json: &str, amount: f64) -> Result<String, JsError> {
    let pts: Vec<(f64, f64)> = serde_json::from_str(points_json).map_err(|e| JsError::new(&e.to_string()))?;
    serde_json::to_string(&midas_tools::vector_fx::fx_pucker_bloat(&pts, amount)).map_err(|e| JsError::new(&e.to_string()))
}

#[wasm_bindgen]
pub fn vector_fx_twist_json(points_json: &str, angle_deg: f64) -> Result<String, JsError> {
    let pts: Vec<(f64, f64)> = serde_json::from_str(points_json).map_err(|e| JsError::new(&e.to_string()))?;
    serde_json::to_string(&midas_tools::vector_fx::fx_twist(&pts, angle_deg)).map_err(|e| JsError::new(&e.to_string()))
}

#[wasm_bindgen]
pub fn vector_fx_envelope_warp_json(points_json: &str, preset: &str, bend: f64) -> Result<String, JsError> {
    let pts: Vec<(f64, f64)> = serde_json::from_str(points_json).map_err(|e| JsError::new(&e.to_string()))?;
    let parsed: midas_tools::vector_fx::EnvelopePreset =
        serde_json::from_str(&format!("\"{preset}\"")).map_err(|e| JsError::new(&e.to_string()))?;
    serde_json::to_string(&midas_tools::vector_fx::fx_envelope_warp(&pts, parsed, bend)).map_err(|e| JsError::new(&e.to_string()))
}

#[wasm_bindgen]
pub fn vector_fx_live_blend_json(a_json: &str, b_json: &str, steps: usize) -> Result<String, JsError> {
    let a: Vec<(f64, f64)> = serde_json::from_str(a_json).map_err(|e| JsError::new(&e.to_string()))?;
    let b: Vec<(f64, f64)> = serde_json::from_str(b_json).map_err(|e| JsError::new(&e.to_string()))?;
    serde_json::to_string(&midas_tools::vector_fx::fx_live_blend(&a, &b, steps)).map_err(|e| JsError::new(&e.to_string()))
}

#[wasm_bindgen]
pub fn layer_style_bounds_expansion_json(styles_json: &str, global_angle_deg: f32) -> Result<f32, JsError> {
    let styles: Vec<midas_render::layer_styles::LayerStyle> =
        serde_json::from_str(styles_json).map_err(|e| JsError::new(&e.to_string()))?;
    Ok(midas_render::layer_styles::style_bounds_expansion(&styles, global_angle_deg))
}

#[wasm_bindgen]
pub fn convert_color_mode_json(rgb_json: &str, target: &str) -> Result<String, JsError> {
    let rgb: [f32; 3] = serde_json::from_str(rgb_json).map_err(|e| JsError::new(&e.to_string()))?;
    let out = match target {
        "cmyk" => serde_json::to_value(midas_render::color_modes::rgb_to_cmyk(rgb)),
        "hsb" => serde_json::to_value(midas_render::color_modes::rgb_to_hsb(rgb)),
        "gray" | "grayscale" => serde_json::to_value(midas_render::color_modes::rgb_to_gray(rgb)),
        other => return Err(JsError::new(&format!("unsupported color target: {other}"))),
    }.map_err(|e| JsError::new(&e.to_string()))?;
    Ok(out.to_string())
}

#[wasm_bindgen]
pub fn export_pdfx4_text(title: &str, width_pt: f64, height_pt: f64, bleed_pt: f64, content_stream: &str) -> String {
    use midas_io::prepress::{PdfBox, PrintPageBoxes};
    let boxes = PrintPageBoxes {
        trim: PdfBox { x: bleed_pt, y: bleed_pt, w: width_pt, h: height_pt },
        bleed: PdfBox { x: 0.0, y: 0.0, w: width_pt + bleed_pt * 2.0, h: height_pt + bleed_pt * 2.0 },
        media: PdfBox { x: 0.0, y: 0.0, w: width_pt + bleed_pt * 2.0, h: height_pt + bleed_pt * 2.0 },
    };
    midas_io::pdfx::write_pdfx4(title, boxes, content_stream)
}

#[wasm_bindgen]
pub fn svg_filter_graph_text(id: &str, blur_std_dev: f32, shadow_dx: f32, shadow_dy: f32, shadow_hex: &str) -> String {
    midas_io::pdfx::svg_filter_graph(id, blur_std_dev, shadow_dx, shadow_dy, shadow_hex)
}

#[wasm_bindgen]
pub fn import_dtcg_tokens_json(json_str: &str) -> Result<String, JsError> {
    let tokens = midas_io::dtcg_import::import_dtcg_tokens(json_str).map_err(|e| JsError::new(&e))?;
    serde_json::to_string(&tokens).map_err(|e| JsError::new(&e.to_string()))
}

#[wasm_bindgen]
pub fn apca_contrast_lc_val(fg_json: &str, bg_json: &str) -> Result<f64, JsError> {
    let fg: [u8; 3] = serde_json::from_str(fg_json).map_err(|e| JsError::new(&e.to_string()))?;
    let bg: [u8; 3] = serde_json::from_str(bg_json).map_err(|e| JsError::new(&e.to_string()))?;
    Ok(midas_mcp::a11y_color::apca_contrast_lc(fg, bg))
}

#[wasm_bindgen]
pub fn simulate_cvd_json(rgb_json: &str, kind: &str) -> Result<String, JsError> {
    let rgb: [u8; 3] = serde_json::from_str(rgb_json).map_err(|e| JsError::new(&e.to_string()))?;
    let parsed = match kind {
        "protanopia" => midas_mcp::a11y_color::CvdKind::Protanopia,
        "deuteranopia" => midas_mcp::a11y_color::CvdKind::Deuteranopia,
        "tritanopia" => midas_mcp::a11y_color::CvdKind::Tritanopia,
        other => return Err(JsError::new(&format!("unsupported cvd kind: {other}"))),
    };
    serde_json::to_string(&midas_mcp::a11y_color::simulate_cvd(rgb, parsed)).map_err(|e| JsError::new(&e.to_string()))
}

// --- Tahap 3 module bindings (dcel_vector, develop_kernels, color_hdr_sep, cad_pdf_import) ---

#[wasm_bindgen]
pub fn curvature_smooth_path_json(points_json: &str, closed: bool, tension: f64) -> Result<String, JsError> {
    let pts: Vec<midas_tools::dcel_vector::Vec2> = serde_json::from_str(points_json).map_err(|e| JsError::new(&e.to_string()))?;
    serde_json::to_string(&midas_tools::dcel_vector::curvature_smooth_path(&pts, closed, tension)).map_err(|e| JsError::new(&e.to_string()))
}

#[wasm_bindgen]
pub fn knife_split_polyline_json(poly_json: &str, ax: f64, ay: f64, bx: f64, by: f64) -> Result<String, JsError> {
    let poly: Vec<midas_tools::dcel_vector::Vec2> = serde_json::from_str(poly_json).map_err(|e| JsError::new(&e.to_string()))?;
    let a = midas_tools::dcel_vector::Vec2::new(ax, ay);
    let b = midas_tools::dcel_vector::Vec2::new(bx, by);
    serde_json::to_string(&midas_tools::dcel_vector::knife_split_polyline(&poly, a, b)).map_err(|e| JsError::new(&e.to_string()))
}

#[wasm_bindgen]
pub fn var_width_envelope_json(spine_json: &str, widths_json: &str) -> Result<String, JsError> {
    let spine: Vec<midas_tools::dcel_vector::Vec2> = serde_json::from_str(spine_json).map_err(|e| JsError::new(&e.to_string()))?;
    let widths: Vec<f64> = serde_json::from_str(widths_json).map_err(|e| JsError::new(&e.to_string()))?;
    serde_json::to_string(&midas_tools::dcel_vector::var_width_envelope(&spine, &widths)).map_err(|e| JsError::new(&e.to_string()))
}

#[wasm_bindgen]
pub fn develop_kernels_list_json() -> String {
    serde_json::to_string(&midas_render::develop_kernels::DEVELOP_KERNELS).unwrap_or_else(|_| "[]".into())
}

#[wasm_bindgen]
pub fn develop_kernel_wgsl(id: &str) -> Result<String, JsError> {
    midas_render::develop_kernels::wgsl_for_develop_kernel(id)
        .ok_or_else(|| JsError::new(&format!("unknown develop kernel: {id}")))
}

#[wasm_bindgen]
pub fn parse_dng_header_json(bytes: &[u8]) -> Result<String, JsError> {
    let meta = midas_render::develop_kernels::parse_dng_header(bytes).map_err(|e| JsError::new(&e))?;
    serde_json::to_string(&meta).map_err(|e| JsError::new(&e.to_string()))
}

#[wasm_bindgen]
pub fn parse_icc_header_json(bytes: &[u8]) -> Result<String, JsError> {
    let hdr = midas_render::color_hdr_sep::parse_icc_header(bytes).map_err(|e| JsError::new(&e))?;
    serde_json::to_string(&hdr).map_err(|e| JsError::new(&e.to_string()))
}

#[wasm_bindgen]
pub fn separation_plates_json(spots_json: &str, lpi: f32) -> Result<String, JsError> {
    let spots: Vec<String> = serde_json::from_str(spots_json).map_err(|e| JsError::new(&e.to_string()))?;
    let refs: Vec<&str> = spots.iter().map(|s| s.as_str()).collect();
    let plates = midas_render::color_hdr_sep::build_separation_plates(&refs, lpi).map_err(|e| JsError::new(&e))?;
    serde_json::to_string(&plates).map_err(|e| JsError::new(&e.to_string()))
}

#[wasm_bindgen]
pub fn import_vector_doc_json(format: &str, text: &str) -> Result<String, JsError> {
    let doc = match format.to_ascii_lowercase().as_str() {
        "pdf" | "ai" => midas_io::cad_pdf_import::import_pdf_or_ai(text),
        "eps" => midas_io::cad_pdf_import::import_eps(text),
        "dxf" => midas_io::cad_pdf_import::import_dxf(text),
        other => Err(format!("unsupported vector import format: {other}")),
    }.map_err(|e| JsError::new(&e))?;
    serde_json::to_string(&doc).map_err(|e| JsError::new(&e.to_string()))
}

/// Stateful Rust tool state machine handle (Fase 5).
#[wasm_bindgen]
pub struct ToolMachineHandle {
    inner: ToolMachine,
}

#[wasm_bindgen]
impl ToolMachineHandle {
    #[wasm_bindgen(constructor)]
    pub fn new() -> ToolMachineHandle {
        ToolMachineHandle { inner: ToolMachine::new() }
    }

    pub fn set_mode(&mut self, mode: &str) -> Result<(), JsError> {
        let parsed: EditorMode = serde_json::from_str(&format!("\"{mode}\"")).map_err(|e| JsError::new(&e.to_string()))?;
        self.inner.set_mode(parsed);
        Ok(())
    }

    pub fn set_tool(&mut self, tool: &str) -> Result<(), JsError> {
        let parsed: ToolKind = serde_json::from_str(&format!("\"{tool}\"")).map_err(|e| JsError::new(&e.to_string()))?;
        self.inner.set_tool(parsed);
        Ok(())
    }

    pub fn handle_event(&mut self, event_json: &str) -> Result<String, JsError> {
        let ev: ToolEvent = serde_json::from_str(event_json).map_err(|e| JsError::new(&e.to_string()))?;
        serde_json::to_string(&self.inner.handle(ev)).map_err(|e| JsError::new(&e.to_string()))
    }

    pub fn state_json(&self) -> String {
        serde_json::json!({
            "mode": self.inner.mode,
            "tool": self.inner.tool,
            "phase": self.inner.phase,
            "quickMask": self.inner.quick_mask,
        }).to_string()
    }
}

/// The version of the core the bridge loaded (the smoke test of the WASM bridge).
#[wasm_bindgen]
pub fn core_version() -> String {
    midas_core::VERSION.to_string()
}

/// The area a stroke paints, as `{"d": <svg path data>, "rule": "evenodd" | "nonzero"}`.
/// `commands` is a layer outline (`pathCommands`) or a text layer's glyph outlines as the same commands; `props` is the stroke geometry
/// (`StrokeProps`). The path is in the layer's own space.
pub fn stroke_area_json(commands: &str, props: &str) -> Result<String, String> {
    let cmds: Vec<geom::Cmd> = serde_json::from_str(commands).map_err(|e| format!("stroke_area: commands: {e}"))?;
    let props: stroke::StrokeProps = serde_json::from_str(props).map_err(|e| format!("stroke_area: props: {e}"))?;
    let (path, rule) = stroke::stroke_area(&cmds, &props).map_err(|e| format!("stroke_area: {e}"))?;
    serde_json::to_string(&serde_json::json!({ "d": geom::svg_d(&path), "rule": rule })).map_err(|e| e.to_string())
}

/// The stroke area of a layer (see [`stroke_area_json`]).
#[wasm_bindgen]
pub fn stroke_area(commands: &str, props: &str) -> Result<String, JsError> {
    stroke_area_json(commands, props).map_err(|e| JsError::new(&e))
}

/// The SVG layer of a stroke paint as `{"defs", "content", "flat"}`, or `null` when there is nothing to draw (a solid or hidden paint, or one that cannot be drawn yet).
pub fn paint_layer_json(paint: &str, id: &str, w: f64, h: f64, src: Option<String>) -> Result<String, String> {
    let paint: paint::Paint = serde_json::from_str(paint).map_err(|e| format!("paint_layer: {e}"))?;
    serde_json::to_string(&paint.layer(id, w, h, src.as_deref())).map_err(|e| e.to_string())
}

/// The SVG layer of a paint (see [`paint_layer_json`]). `src` is the asset the paint draws.
#[wasm_bindgen]
pub fn paint_layer(paint: &str, id: &str, w: f64, h: f64, src: Option<String>) -> Result<String, JsError> {
    paint_layer_json(paint, id, w, h, src).map_err(|e| JsError::new(&e))
}

/// Where an image or a video poster is drawn in a box `w` by `h`, as `{"x", "y", "w", "h", "tile", "rotation"}`, or `null` while it cannot be placed. `iw` and `ih` are
/// the picture's measured size (the canvas has the loaded image); without them the paint's own recorded size is used.
pub fn picture_extent_json(paint: &str, w: f64, h: f64, iw: Option<f64>, ih: Option<f64>) -> Result<String, String> {
    let paint: paint::Paint = serde_json::from_str(paint).map_err(|e| format!("picture_extent: {e}"))?;
    serde_json::to_string(&paint.extent(w, h, iw.zip(ih))).map_err(|e| e.to_string())
}

/// The extent of a picture paint (see [`picture_extent_json`]).
#[wasm_bindgen]
pub fn picture_extent(paint: &str, w: f64, h: f64, iw: Option<f64>, ih: Option<f64>) -> Result<String, JsError> {
    picture_extent_json(paint, w, h, iw, ih).map_err(|e| JsError::new(&e))
}

/// A file's text loaded into the typed document model and saved again. A text that is no document, or `behavior` data of another
/// version, is refused with the load error's words.
pub fn document_round_trip_text(text: &str) -> Result<String, String> {
    document::Document::load(text).map(|d| d.save()).map_err(|e| e.to_string())
}

/// Load and save of a document (see [`document_round_trip_text`]).
#[wasm_bindgen]
pub fn document_round_trip(text: &str) -> Result<String, JsError> {
    document_round_trip_text(text).map_err(|e| JsError::new(&e))
}

/// A document kept open for writing: commands go in, the diff a JavaScript mirror applies comes out, and the whole file crosses the
/// bridge only when it is opened and saved. Commands and diffs are JSON text (`edit::parse_commands`, `edit::diff_text`).
#[wasm_bindgen]
pub struct DocumentHandle {
    history: history::History,
    dirty_ids: Vec<String>,
}

impl DocumentHandle {
    pub fn open_text(text: &str) -> Result<DocumentHandle, String> {
        let document = document::Document::load(text).map_err(|e| e.to_string())?;
        Ok(DocumentHandle { history: history::History::new(document), dirty_ids: Vec::new() })
    }

    pub fn apply_text(&mut self, commands: &str) -> Result<String, String> {
        let diff = self.history.apply(edit::parse_commands(commands)?)?;
        self.dirty_ids.extend(sync::touched_node_ids(&diff));
        Ok(edit::diff_text(&diff))
    }

    pub fn apply_unrecorded_text(&mut self, commands: &str) -> Result<String, String> {
        let diff = self.history.apply_unrecorded(edit::parse_commands(commands)?)?;
        Ok(edit::diff_text(&diff))
    }
}

#[wasm_bindgen]
impl DocumentHandle {
    /// Loads a file's text.
    pub fn open(text: &str) -> Result<DocumentHandle, JsError> {
        DocumentHandle::open_text(text).map_err(|e| JsError::new(&e))
    }

    /// Applies a list of commands, all or none, and gives the diff.
    pub fn apply(&mut self, commands: &str) -> Result<String, JsError> {
        self.apply_text(commands).map_err(|e| JsError::new(&e))
    }

    /// Applies writes that are no edit (no step, nothing to undo) and gives the diff.
    pub fn apply_unrecorded(&mut self, commands: &str) -> Result<String, JsError> {
        self.apply_unrecorded_text(commands).map_err(|e| JsError::new(&e))
    }

    pub fn begin(&mut self, label: &str) {
        self.history.begin(label);
    }

    /// `false` when there was no transaction or it changed nothing.
    pub fn commit(&mut self) -> bool {
        self.history.commit()
    }

    pub fn cancel(&mut self) -> String {
        edit::diff_text(&self.history.cancel())
    }

    /// The diff of the step taken back, or nothing with nothing to undo.
    pub fn undo(&mut self) -> Option<String> {
        self.history.undo().map(|(_, diff)| edit::diff_text(&diff))
    }

    pub fn redo(&mut self) -> Option<String> {
        self.history.redo().map(|(_, diff)| edit::diff_text(&diff))
    }

    pub fn undo_count(&self) -> usize {
        self.history.undo_count()
    }

    pub fn redo_count(&self) -> usize {
        self.history.redo_count()
    }

    pub fn pending_label(&self) -> Option<String> {
        self.history.pending_label().map(str::to_string)
    }

    pub fn undo_label(&self) -> Option<String> {
        self.history.undo_label().map(str::to_string)
    }

    pub fn redo_label(&self) -> Option<String> {
        self.history.redo_label().map(str::to_string)
    }

    /// Applies binary-encoded commands (wire format, zero JSON) and returns a binary-encoded diff.
    pub fn apply_bin(&mut self, bytes: &[u8]) -> Result<Vec<u8>, JsError> {
        let cmds = wire::decode_commands(bytes).map_err(|e| JsError::new(&e))?;
        let diff = self.history.apply(cmds).map_err(|e| JsError::new(&e))?;
        self.dirty_ids.extend(sync::touched_node_ids(&diff));
        Ok(wire::encode_diff(&diff))
    }

    /// Applies binary-encoded unrecorded writes (no undo step) and returns a binary-encoded diff.
    pub fn apply_unrecorded_bin(&mut self, bytes: &[u8]) -> Result<Vec<u8>, JsError> {
        let cmds = wire::decode_commands(bytes).map_err(|e| JsError::new(&e))?;
        let diff = self.history.apply_unrecorded(cmds).map_err(|e| JsError::new(&e))?;
        Ok(wire::encode_diff(&diff))
    }

    pub fn cancel_bin(&mut self) -> Vec<u8> {
        wire::encode_diff(&self.history.cancel())
    }

    pub fn undo_bin(&mut self) -> Option<Vec<u8>> {
        self.history.undo().map(|(_, diff)| wire::encode_diff(&diff))
    }

    pub fn redo_bin(&mut self) -> Option<Vec<u8>> {
        self.history.redo().map(|(_, diff)| wire::encode_diff(&diff))
    }

    /// Incremental commit scope (Fase 1d) for the ids touched since the last sync.
    pub fn commit_scope(&self) -> String {
        let scope = sync::compute_commit_scope(self.history.document(), &self.dirty_ids);
        serde_json::json!({
            "affectsComponents": scope.affects_components,
            "dirtyRoots": scope.dirty_roots,
            "dirtyInstances": scope.dirty_instances,
        }).to_string()
    }

    /// Syncs only instances of dirty masters (Fase 1d), returning a binary diff applied unrecorded.
    pub fn sync_dirty_bin(&mut self) -> Result<Vec<u8>, JsError> {
        let cmds = sync::plan_dirty_sync(self.history.document(), &self.dirty_ids);
        if cmds.is_empty() {
            return Ok(wire::encode_diff(&[]));
        }
        let diff = self.history.apply_unrecorded(cmds).map_err(|e| JsError::new(&e))?;
        Ok(wire::encode_diff(&diff))
    }

    /// Runs incremental layout on dirty subtrees only (Fase 1e), returning a binary diff applied unrecorded.
    pub fn layout_dirty_bin(&mut self, text_sizes_json: &str) -> Result<Vec<u8>, JsError> {
        let parsed: HashMap<String, [f64; 2]> = if text_sizes_json.is_empty() {
            HashMap::new()
        } else {
            serde_json::from_str(text_sizes_json).map_err(|e| JsError::new(&e.to_string()))?
        };
        let sizes: HashMap<String, (f64, f64)> = parsed.into_iter().map(|(k, v)| (k, (v[0], v[1]))).collect();
        let cmds = layout::plan_dirty_layout(self.history.document(), &self.dirty_ids, &sizes);
        self.dirty_ids.clear();
        if cmds.is_empty() {
            return Ok(wire::encode_diff(&[]));
        }
        let diff = self.history.apply_unrecorded(cmds).map_err(|e| JsError::new(&e))?;
        Ok(wire::encode_diff(&diff))
    }

    pub fn clear_dirty(&mut self) {
        self.dirty_ids.clear();
    }

    /// Resolves a variable's value using the live in-memory token store (zero reload).
    pub fn variable_value(&mut self, item_id: &str, modes_json: &str) -> Result<String, JsError> {
        let modes: HashMap<String, String> = serde_json::from_str(modes_json).map_err(|err| JsError::new(&format!("variable_value modes: {err}")))?;
        let val = self.history.editor().store().variable_value_by_id(item_id, &modes);
        serde_json::to_string(&val).map_err(|err| JsError::new(&err.to_string()))
    }

    /// Resolves a typography variable using the live in-memory token store (zero reload).
    pub fn typography_of(&mut self, item_id: &str, modes_json: &str) -> Result<String, JsError> {
        let modes: HashMap<String, String> = serde_json::from_str(modes_json).map_err(|err| JsError::new(&format!("typography_of modes: {err}")))?;
        let out = match self.history.editor().store().typography_by_id(item_id, &modes) {
            Ok(style) => serde_json::json!({ "style": style, "problems": [] }),
            Err(msg) => serde_json::json!({ "style": null, "problems": msg.split('\n').collect::<Vec<_>>() }),
        };
        Ok(out.to_string())
    }

    /// Resolves all tokens of a template using the live in-memory token store (zero reload).
    pub fn resolve_tokens(&mut self, template_json: &str, binding_json: &str, modes_json: &str) -> Result<String, JsError> {
        let tpl_val: serde_json::Value = serde_json::from_str(template_json).map_err(|err| JsError::new(&format!("resolve_tokens template: {err}")))?;
        let binding: serde_json::Map<String, serde_json::Value> = serde_json::from_str(binding_json).map_err(|err| JsError::new(&format!("resolve_tokens binding: {err}")))?;
        let modes: serde_json::Map<String, serde_json::Value> = serde_json::from_str(modes_json).map_err(|err| JsError::new(&format!("resolve_tokens modes: {err}")))?;
        let tpl = tokens::Template::new(&tpl_val);
        let resolved = self.history.editor().store().resolve(&tpl, &binding, &modes);
        serde_json::to_string(&resolved).map_err(|err| JsError::new(&err.to_string()))
    }

    /// The number a length token has in its collection's first mode, from the live token store.
    pub fn token_value(&mut self, template_json: &str, binding_json: &str, token: &str) -> Result<Option<f64>, JsError> {
        let tpl_val: serde_json::Value = serde_json::from_str(template_json).map_err(|err| JsError::new(&format!("token_value template: {err}")))?;
        let binding: serde_json::Map<String, serde_json::Value> = serde_json::from_str(binding_json).map_err(|err| JsError::new(&format!("token_value binding: {err}")))?;
        let tpl = tokens::Template::new(&tpl_val);
        Ok(self.history.editor().store().token_value(&tpl, &binding, token))
    }

    /// Plans the Design System page in dependency order using a JSON array of templates (Fase 2).
    pub fn plan_design_system(&self, templates_json: &str, page_id: &str) -> Result<String, JsError> {
        let templates: Vec<serde_json::Value> = serde_json::from_str(templates_json).map_err(|err| JsError::new(&format!("plan_design_system: {err}")))?;
        let plan = design_system::plan_design_system(&templates, self.history.document(), page_id);
        serde_json::to_string(&plan).map_err(|err| JsError::new(&err.to_string()))
    }

    /// Diagnoses component masters in the live document against a JSON array of templates (Fase 2).
    pub fn diagnose_document(&self, templates_json: &str) -> Result<String, JsError> {
        let templates: Vec<serde_json::Value> = serde_json::from_str(templates_json).map_err(|err| JsError::new(&format!("diagnose_document: {err}")))?;
        let diags = design_system::diagnose_document(&templates, self.history.document());
        serde_json::to_string(&diags).map_err(|err| JsError::new(&err.to_string()))
    }

    /// Builds a zero-JSON binary GPU scene batch (`MRND` format) for `page_id` and `camera_json` (Fase 3).
    pub fn build_scene_bin(&self, page_id: &str, camera_json: &str) -> Result<Vec<u8>, JsError> {
        let camera: Camera = serde_json::from_str(camera_json).map_err(|err| JsError::new(&format!("build_scene_bin camera: {err}")))?;
        Ok(build_scene(self.history.document(), page_id, camera).to_binary())
    }

    /// Returns the deterministic WGPU frame execution plan JSON for `page_id` and `camera_json`.
    pub fn wgpu_frame_plan_json(&self, page_id: &str, camera_json: &str) -> Result<String, JsError> {
        let camera: Camera = serde_json::from_str(camera_json).map_err(|err| JsError::new(&format!("wgpu_frame_plan_json camera: {err}")))?;
        let batch = build_scene(self.history.document(), page_id, camera);
        serde_json::to_string(&build_wgpu_frame_plan(&batch)).map_err(|err| JsError::new(&format!("wgpu_frame_plan_json: {err}")))
    }

    /// Generates a numbered layer preview (`#1`, `#2`, ...) and SVG overlay for unambiguous AI referencing (Fase 6).
    pub fn numbered_preview_json(&self, page_id: &str, root_id: Option<String>, max_layers: Option<usize>) -> Result<String, JsError> {
        let prev = build_numbered_preview(self.history.document(), page_id, root_id.as_deref(), max_layers.unwrap_or(120))
            .map_err(|err| JsError::new(&err))?;
        serde_json::to_string(&prev).map_err(|err| JsError::new(&err.to_string()))
    }

    /// Exports one page to SVG (Fase 7).
    pub fn export_svg(&self, page_id: Option<String>) -> Result<String, JsError> {
        export_svg(self.history.document(), page_id.as_deref()).map_err(|e| JsError::new(&e))
    }

    /// Exports one page to PDF 1.4 bytes (Fase 7).
    pub fn export_pdf_bytes(&self, page_id: Option<String>) -> Result<Vec<u8>, JsError> {
        export_pdf(self.history.document(), page_id.as_deref()).map_err(|e| JsError::new(&e))
    }

    /// Exports one page to layered PSD `8BPS` v1 bytes (Fase 7).
    pub fn export_psd_bytes(&self, page_id: Option<String>) -> Result<Vec<u8>, JsError> {
        export_psd_bytes(self.history.document(), page_id.as_deref()).map_err(|e| JsError::new(&e))
    }

    /// Multi-target code export: `html`, `css`, `tailwind`, `react`, `swiftui`, or `dtcg` (Fase 7).
    pub fn export_code(&self, target: &str, page_id: Option<String>, name: Option<String>) -> Result<String, JsError> {
        let doc = self.history.document();
        match target {
            "html" => export_html(doc, page_id.as_deref()),
            "css" => export_css(doc, page_id.as_deref()),
            "tailwind" => export_tailwind(doc, page_id.as_deref()),
            "react" | "tsx" => export_react_tsx(doc, page_id.as_deref(), name.as_deref()),
            "swiftui" => export_swiftui(doc, page_id.as_deref(), name.as_deref()),
            "dtcg" | "tokens" => Ok(export_dtcg_tokens(doc)),
            other => Err(format!("unknown export target '{other}'")),
        }
        .map_err(|e| JsError::new(&e))
    }

    /// Wraps the current document in a checksummed offline local-first snapshot (Fase 7).
    pub fn offline_snapshot_json(&self, doc_id: &str, version: u32, replica_id: &str, now_ms: f64) -> String {
        let snap = OfflineSnapshot::create(doc_id, version as u64, self.history.save(), replica_id, now_ms.max(0.0) as u64);
        serde_json::to_string(&snap).unwrap_or_else(|_| "{}".into())
    }

    /// The file's text.
    pub fn save(&self) -> String {
        self.history.save()
    }
}

/// Rust UI shell state handle (`egui`-ready panel/mode/floating-window controller) (Fase 8).
#[wasm_bindgen]
pub struct AppShellHandle {
    state: AppShellState,
}

#[wasm_bindgen]
impl AppShellHandle {
    #[wasm_bindgen(constructor)]
    pub fn new() -> AppShellHandle {
        Self { state: AppShellState::default() }
    }

    pub fn dispatch(&mut self, action_json: &str) -> Result<String, JsError> {
        let action: AppAction = serde_json::from_str(action_json).map_err(|e| JsError::new(&e.to_string()))?;
        self.state.dispatch(action);
        serde_json::to_string(&self.state).map_err(|e| JsError::new(&e.to_string()))
    }

    pub fn state_json(&self) -> String {
        serde_json::to_string(&self.state).unwrap_or_else(|_| "{}".into())
    }
}

/// Incremental Play Compiler handle returning minimal DOM/CSS `PlayPatch` diffs (Fase 8).
#[wasm_bindgen]
pub struct PlayCompilerHandle {
    compiler: IncrementalPlayCompiler,
}

#[wasm_bindgen]
impl PlayCompilerHandle {
    #[wasm_bindgen(constructor)]
    pub fn new() -> PlayCompilerHandle {
        Self { compiler: IncrementalPlayCompiler::new() }
    }

    pub fn compile_delta(&mut self, doc_handle: &DocumentHandle, page_id: &str) -> Result<String, JsError> {
        let patches = self.compiler.compile_delta(doc_handle.history.document(), page_id).map_err(|e| JsError::new(&e))?;
        serde_json::to_string(&patches).map_err(|e| JsError::new(&e.to_string()))
    }

    pub fn cached_count(&self, page_id: &str) -> u32 {
        self.compiler.cached_count(page_id) as u32
    }

    pub fn clear(&mut self) {
        self.compiler.clear();
    }
}

/// Imports an SVG string into a Midas document JSON string (Fase 7).
#[wasm_bindgen]
pub fn import_svg_json(svg: &str, page_name: &str) -> Result<String, JsError> {
    import_svg(svg, page_name).map(|d| d.save()).map_err(|e| JsError::new(&e))
}

/// Reverse-parses HTML/CSS/Tailwind into a Midas document JSON string (Fase 7).
#[wasm_bindgen]
pub fn import_html_tailwind_json(markup: &str, page_name: &str) -> Result<String, JsError> {
    import_html_tailwind(markup, page_name).map(|d| d.save()).map_err(|e| JsError::new(&e))
}

/// Imports layered PSD bytes into a Midas document JSON string (Fase 7).
#[wasm_bindgen]
pub fn import_psd_json(bytes: &[u8], page_name: &str) -> Result<String, JsError> {
    import_psd_bytes(bytes, page_name).map(|d| d.save()).map_err(|e| JsError::new(&e))
}

/// Imports Figma `.fig` bytes (JSON or `fig-kiwi`) into a Midas document JSON string (Fase 7).
#[wasm_bindgen]
pub fn import_fig_json(bytes: &[u8]) -> Result<String, JsError> {
    import_fig_bytes(bytes).map(|d| d.save()).map_err(|e| JsError::new(&e))
}

/// Deterministic LWW-Map CRDT handle for offline-first & realtime collaboration (Fase 7).
#[wasm_bindgen]
pub struct CrdtStateHandle {
    state: CrdtState,
}

#[wasm_bindgen]
impl CrdtStateHandle {
    #[wasm_bindgen(constructor)]
    pub fn new(replica_id: &str) -> CrdtStateHandle {
        Self { state: CrdtState::new(replica_id) }
    }

    pub fn set_op(&mut self, node_id: &str, field: &str, value_json: &str) -> Result<String, JsError> {
        let val: serde_json::Value = serde_json::from_str(value_json).map_err(|e| JsError::new(&e.to_string()))?;
        let op = self.state.set(node_id, field, val);
        serde_json::to_string(&op).map_err(|e| JsError::new(&e.to_string()))
    }

    pub fn apply_op(&mut self, op_json: &str) -> Result<bool, JsError> {
        let op: CrdtOp = serde_json::from_str(op_json).map_err(|e| JsError::new(&e.to_string()))?;
        Ok(self.state.apply(op))
    }

    pub fn merge_state(&mut self, other_json: &str) -> Result<u32, JsError> {
        let other: CrdtState = serde_json::from_str(other_json).map_err(|e| JsError::new(&e.to_string()))?;
        Ok(self.state.merge(&other) as u32)
    }

    pub fn state_json(&self) -> String {
        serde_json::to_string(&self.state).unwrap_or_else(|_| "{}".into())
    }

    pub fn materialize_json(&self) -> String {
        serde_json::to_string(&self.state.materialize()).unwrap_or_else(|_| "{}".into())
    }
}

/// Returns the full MCP tool registry JSON (Fase 6).
#[wasm_bindgen]
pub fn mcp_tools_json() -> String {
    let tools: Vec<serde_json::Value> = mcp_tool_registry().into_iter().map(|t| t.as_protocol_json()).collect();
    serde_json::to_string(&tools).unwrap_or_else(|_| "[]".into())
}

/// Stateful timed, scoped MCP session wrapper exported to Studio/Node (Fase 6).
#[wasm_bindgen]
pub struct McpSessionHandle {
    server: McpServer,
}

#[wasm_bindgen]
impl McpSessionHandle {
    #[wasm_bindgen(constructor)]
    pub fn new(
        id: &str,
        agent_name: &str,
        access: &str,
        duration: &str,
        scope_json: &str,
        now_ms: f64,
    ) -> Result<McpSessionHandle, JsError> {
        let level = AccessLevel::parse(access).map_err(|e| JsError::new(&e))?;
        let preset = DurationPreset::parse(duration).map_err(|e| JsError::new(&e))?;
        let scope: ResourceScope = if scope_json.trim().is_empty() {
            ResourceScope::unrestricted()
        } else {
            serde_json::from_str(scope_json).map_err(|e| JsError::new(&format!("scope_json: {e}")))?
        };
        let ts = now_ms.max(0.0) as u64;
        let session = McpSession::new(
            id,
            make_session_token(ts ^ 0x51A7, ts),
            agent_name,
            level,
            preset,
            scope,
            ts,
        );
        Ok(Self { server: McpServer::new(session) })
    }

    pub fn status_json(&self, now_ms: f64) -> String {
        let ts = now_ms.max(0.0) as u64;
        serde_json::json!({
            "id": self.server.session.id,
            "token": self.server.session.token,
            "agentName": self.server.session.agent_name,
            "access": self.server.session.access.label(),
            "duration": self.server.session.duration.label(),
            "scope": self.server.session.scope,
            "active": self.server.session.is_active(ts),
            "remainingMs": self.server.session.remaining_ms(ts),
            "revoked": self.server.session.revoked,
            "activeTurn": self.server.turns.active,
            "lastTurn": self.server.turns.last_committed(),
        })
        .to_string()
    }

    pub fn revoke(&mut self, now_ms: f64) {
        self.server.session.revoke(now_ms.max(0.0) as u64);
    }

    pub fn authorize(&self, required_access: &str, page_id: Option<String>, frame_id: Option<String>, layer_id: Option<String>, now_ms: f64) -> Result<bool, JsError> {
        let level = AccessLevel::parse(required_access).map_err(|e| JsError::new(&e))?;
        self.server
            .session
            .authorize(level, page_id.as_deref(), frame_id.as_deref(), layer_id.as_deref(), now_ms.max(0.0) as u64)
            .map(|()| true)
            .map_err(|e| JsError::new(&e))
    }

    pub fn begin_turn(&mut self, summary: &str, now_ms: f64) -> String {
        let rec = self.server.turns.begin(&self.server.session.agent_name, summary, now_ms.max(0.0) as u64);
        serde_json::to_string(&rec).unwrap_or_else(|_| "{}".into())
    }

    pub fn commit_turn(&mut self, now_ms: f64) -> Option<String> {
        self.server.turns.commit(now_ms.max(0.0) as u64).and_then(|r| serde_json::to_string(&r).ok())
    }

    pub fn handle_rpc(&mut self, raw_json: &str, now_ms: f64) -> String {
        self.server.handle_rpc(None, raw_json, now_ms.max(0.0) as u64)
    }

    pub fn handle_rpc_on_doc(&mut self, doc_handle: &mut DocumentHandle, raw_json: &str, now_ms: f64) -> String {
        let mut doc = doc_handle.history.document().clone();
        let resp = self.server.handle_rpc(Some(&mut doc), raw_json, now_ms.max(0.0) as u64);
        let _ = doc;
        resp
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn version_is_the_core_version() {
        assert_eq!(core_version(), "0.1.0");
    }

    #[test]
    fn a_document_round_trips_or_is_refused() {
        assert_eq!(document_round_trip_text(r#"{"pages":[]}"#).unwrap(), r#"{"pages":[]}"#);
        assert!(document_round_trip_text("{").unwrap_err().starts_with("JSON:"));
    }

    #[test]
    fn a_handle_takes_commands_and_gives_diffs() {
        let mut handle = DocumentHandle::open_text(r#"{"pages":[{"id":"p","nodes":[{"id":"a","x":1}]}]}"#).unwrap();
        let diff = handle.apply_text(r#"[{"op":"set","on":["node","a"],"path":["x"],"value":2}]"#).unwrap();
        assert_eq!(diff, r#"[{"op":"set","on":["node","a"],"path":["x"],"value":2}]"#);
        assert_eq!(handle.undo().unwrap(), r#"[{"op":"set","on":["node","a"],"path":["x"],"value":1}]"#);
        assert!(handle.undo().is_none());
        let derived = handle.apply_unrecorded_text(r#"[{"op":"set","on":["node","a"],"path":["x"],"value":3}]"#).unwrap();
        assert_eq!(derived, r#"[{"op":"set","on":["node","a"],"path":["x"],"value":3}]"#);
        assert!(handle.undo().is_none());
        assert!(handle.apply_text("[{}]").unwrap_err().contains("unknown command"));
    }

    #[test]
    fn stroke_area_speaks_json() {
        let out = stroke_area_json(r#"[{"op":"R","w":100,"h":100,"radii":[0,0,0,0]}]"#, r#"{"weight":10,"align":"inside","join":"miter"}"#).unwrap();
        let v: serde_json::Value = serde_json::from_str(&out).unwrap();
        assert_eq!(v["rule"], "evenodd");
        assert!(v["d"].as_str().unwrap().starts_with('M'));
        assert!(stroke_area_json("not json", "{}").unwrap_err().contains("commands"));
        assert!(stroke_area_json("[]", r#"{"align":"sideways"}"#).unwrap_err().contains("props"));
    }

    #[test]
    fn paint_layer_speaks_json() {
        let out = paint_layer_json(r##"{"type":"diamond","stops":[{"pos":0,"color":"#ff0000"},{"pos":1,"color":"#00ff00"}]}"##, "g", 10.0, 10.0, None).unwrap();
        let v: serde_json::Value = serde_json::from_str(&out).unwrap();
        assert_eq!(v["flat"].as_bool(), Some(true));
        assert!(v["content"].as_str().unwrap().contains("#ff0000"));
        assert_eq!(paint_layer_json(r##"{"type":"solid","color":"#000000"}"##, "g", 1.0, 1.0, None).unwrap(), "null");
        assert!(paint_layer_json(r#"{"type":"noise"}"#, "g", 1.0, 1.0, None).unwrap_err().contains("paint_layer"));
    }

    #[test]
    fn picture_extent_speaks_json() {
        let image = r#"{"type":"image","image":"a","mode":"fill"}"#;
        let v: serde_json::Value = serde_json::from_str(&picture_extent_json(image, 120.0, 80.0, Some(16.0), Some(16.0)).unwrap()).unwrap();
        assert_eq!((v["w"].as_f64(), v["h"].as_f64(), v["y"].as_f64(), v["tile"].as_bool()), (Some(120.0), Some(120.0), Some(-20.0), Some(false)));
        assert_eq!(picture_extent_json(image, 120.0, 80.0, None, None).unwrap(), "null", "not measured");
    }
}

/// Optional browser `wgpu::Surface` binding exposed when built with `--features wgpu-web` (Tahap 5).
#[cfg(all(feature = "wgpu-web", target_arch = "wasm32"))]
#[wasm_bindgen]
pub struct WgpuSurfaceHandle {
    inner: midas_render::WgpuSurfaceRenderer,
    cached_doc: std::cell::RefCell<Option<(midas_core::document::Document, String)>>,
}

#[cfg(all(feature = "wgpu-web", target_arch = "wasm32"))]
#[wasm_bindgen]
impl WgpuSurfaceHandle {
    pub async fn create(
        canvas: web_sys::HtmlCanvasElement,
        width: u32,
        height: u32,
    ) -> Result<WgpuSurfaceHandle, JsError> {
        let inner = midas_render::WgpuSurfaceRenderer::new_from_canvas(canvas, width, height)
            .await
            .map_err(|e| JsError::new(&e))?;
        Ok(Self { inner, cached_doc: std::cell::RefCell::new(None) })
    }

    pub fn backend(&self) -> String {
        self.inner.backend_name.to_string()
    }

    pub fn set_font_bytes(&self, bytes: &[u8]) -> Result<(), JsError> {
        self.inner
            .renderer
            .set_font_bytes(bytes.to_vec())
            .map_err(|e| JsError::new(&e))
    }

    pub fn upload_image(&self, key: &str, width: u32, height: u32, rgba: &[u8]) {
        self.inner
            .renderer
            .upload_image_rgba(key.to_string(), width, height, rgba);
    }

    pub fn has_image(&self, key: &str) -> bool {
        self.inner.renderer.has_image(key)
    }

    pub fn resize(&mut self, width: u32, height: u32) {
        self.inner.resize(width, height);
    }

    /// Stores a laid-out, variable-resolved flat document snapshot for cached pan/zoom renders.
    pub fn set_scene_snapshot(&self, doc_json: &str, page_id: &str) -> Result<(), JsError> {
        let doc = midas_core::document::Document::load(doc_json)
            .map_err(|e| JsError::new(&format!("snapshot: {e}")))?;
        *self.cached_doc.borrow_mut() = Some((doc, page_id.to_string()));
        Ok(())
    }

    /// Renders the previously uploaded snapshot with zero JSON parsing on pan/zoom frames.
    pub fn render_cached_scene(&self, camera_json: &str) -> Result<(), JsError> {
        let cam: Camera = serde_json::from_str(camera_json)
            .map_err(|e| JsError::new(&format!("camera: {e}")))?;
        let guard = self.cached_doc.borrow();
        let Some((doc, page_id)) = guard.as_ref() else {
            return Ok(());
        };
        Self::render_doc_inner(&self.inner, doc, page_id, cam)
    }

    fn render_doc_inner(
        inner: &midas_render::WgpuSurfaceRenderer,
        doc: &midas_core::document::Document,
        page_id: &str,
        cam: Camera,
    ) -> Result<(), JsError> {
        let batch = build_scene(doc, page_id, cam);
        let clear = doc
            .pages
            .iter()
            .flatten()
            .find(|p| p.id.as_deref() == Some(page_id))
            .and_then(|p| p.other("bg"))
            .and_then(|v| match v {
                midas_core::json::Value::Str(s) => Some(s.as_str()),
                _ => None,
            })
            .and_then(|hex| {
                let h = hex.trim().strip_prefix('#').unwrap_or(hex.trim());
                if h.len() != 6 {
                    return None;
                }
                let r = u8::from_str_radix(&h[0..2], 16).ok()? as f64 / 255.0;
                let g = u8::from_str_radix(&h[2..4], 16).ok()? as f64 / 255.0;
                let b = u8::from_str_radix(&h[4..6], 16).ok()? as f64 / 255.0;
                Some((r, g, b, 1.0))
            });
        if let Some((r, g, b, a)) = clear {
            inner
                .render_scene(&batch, cam, midas_render::wgpu::Color { r, g, b, a })
                .map_err(|e| JsError::new(&e))
        } else {
            inner
                .render_scene_transparent(&batch, cam)
                .map_err(|e| JsError::new(&e))
        }
    }

    pub fn render_doc_page(
        &self,
        doc: &DocumentHandle,
        page_id: &str,
        camera_json: &str,
    ) -> Result<(), JsError> {
        let cam: Camera = serde_json::from_str(camera_json)
            .map_err(|e| JsError::new(&format!("camera: {e}")))?;
        Self::render_doc_inner(&self.inner, doc.history.document(), page_id, cam)
    }
}
