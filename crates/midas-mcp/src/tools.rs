//! Complete MCP tool registry covering design/layout, Variables, Behavior props/slots,
//! photo adjustments & 3D LUTs, live WGSL shaders, comments, and numbered layer previews.

use crate::permissions::AccessLevel;
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct McpToolSpec {
    pub name: &'static str,
    pub category: &'static str,
    pub access: AccessLevel,
    pub description: &'static str,
    pub input_schema: Value,
}

impl McpToolSpec {
    pub fn as_protocol_json(&self) -> Value {
        json!({
            "name": self.name,
            "description": self.description,
            "inputSchema": self.input_schema,
            "annotations": {
                "readOnlyHint": self.access == AccessLevel::Read,
                "destructiveHint": false,
                "accessLevel": self.access.label(),
                "category": self.category,
            }
        })
    }
}

pub fn mcp_tool_registry() -> Vec<McpToolSpec> {
    vec![
        // --- Design & Layout (Read) ---
        McpToolSpec {
            name: "get_file",
            category: "design",
            access: AccessLevel::Read,
            description: "Overview of the active .midas design file: pages, top-level frames, and variable summary.",
            input_schema: json!({ "type": "object", "properties": {} }),
        },
        McpToolSpec {
            name: "get_page",
            category: "design",
            access: AccessLevel::Read,
            description: "Read the layer tree of a page (or subtree from layer_id).",
            input_schema: json!({
                "type": "object",
                "properties": {
                    "page_id": { "type": "string" },
                    "layer_id": { "type": "string" },
                    "depth": { "type": "number", "default": 4 }
                },
                "required": ["page_id"]
            }),
        },
        McpToolSpec {
            name: "get_numbered_preview",
            category: "preview",
            access: AccessLevel::Read,
            description: "Generate a numbered layer preview (#1, #2, ...) mapping visual badges to layer IDs and an SVG overlay for unambiguous AI referencing.",
            input_schema: json!({
                "type": "object",
                "properties": {
                    "page_id": { "type": "string" },
                    "layer_id": { "type": "string" },
                    "max_layers": { "type": "number", "default": 120 }
                },
                "required": ["page_id"]
            }),
        },
        // --- Design & Layout (Edit, wrapped in agentTurn) ---
        McpToolSpec {
            name: "apply_changes",
            category: "design",
            access: AccessLevel::Edit,
            description: "Apply design/layout mutations grouped into one undoable agentTurn transaction.",
            input_schema: json!({
                "type": "object",
                "properties": {
                    "page_id": { "type": "string" },
                    "frame_id": { "type": "string" },
                    "layer_id": { "type": "string" },
                    "summary": { "type": "string" },
                    "commands": { "type": "array", "items": { "type": "object" } }
                },
                "required": ["commands"]
            }),
        },
        McpToolSpec {
            name: "set_layout",
            category: "layout",
            access: AccessLevel::Edit,
            description: "Update auto-layout direction, gap, padding, and alignment on a frame within scope.",
            input_schema: json!({
                "type": "object",
                "properties": {
                    "page_id": { "type": "string" },
                    "frame_id": { "type": "string" },
                    "layer_id": { "type": "string" },
                    "layout": { "type": "string", "enum": ["horizontal", "vertical", "grid", "none"] },
                    "gap": { "type": "number" },
                    "padding": { "type": "array", "items": { "type": "number" } }
                },
                "required": ["page_id", "layer_id"]
            }),
        },
        // --- Variables ---
        McpToolSpec {
            name: "list_variables",
            category: "variables",
            access: AccessLevel::Read,
            description: "List variable collections, modes, and token items (no local styles; Variables are the single source of truth).",
            input_schema: json!({
                "type": "object",
                "properties": {
                    "collection": { "type": "string" }
                }
            }),
        },
        McpToolSpec {
            name: "set_variable_value",
            category: "variables",
            access: AccessLevel::Edit,
            description: "Set a variable value for a specific collection mode inside the current agentTurn.",
            input_schema: json!({
                "type": "object",
                "properties": {
                    "variable_id": { "type": "string" },
                    "mode_id": { "type": "string" },
                    "value": {}
                },
                "required": ["variable_id", "mode_id", "value"]
            }),
        },
        // --- Behavior props & slots ---
        McpToolSpec {
            name: "get_behavior",
            category: "behavior",
            access: AccessLevel::Read,
            description: "Read a component or instance's behavior templateId, props, variants, and slot list.",
            input_schema: json!({
                "type": "object",
                "properties": {
                    "page_id": { "type": "string" },
                    "layer_id": { "type": "string" }
                },
                "required": ["page_id", "layer_id"]
            }),
        },
        McpToolSpec {
            name: "set_behavior_prop",
            category: "behavior",
            access: AccessLevel::Edit,
            description: "Update a Behavior prop or slot item on an instance within scope.",
            input_schema: json!({
                "type": "object",
                "properties": {
                    "page_id": { "type": "string" },
                    "frame_id": { "type": "string" },
                    "layer_id": { "type": "string" },
                    "prop": { "type": "string" },
                    "value": {}
                },
                "required": ["page_id", "layer_id", "prop", "value"]
            }),
        },
        // --- Photo adjustments & 3D LUTs ---
        McpToolSpec {
            name: "list_photo_adjustments",
            category: "photo",
            access: AccessLevel::Read,
            description: "List all 52 non-destructive photo adjustments and 12 built-in 3D LUT presets.",
            input_schema: json!({ "type": "object", "properties": {} }),
        },
        McpToolSpec {
            name: "apply_photo_adjustment",
            category: "photo",
            access: AccessLevel::Edit,
            description: "Add or update a non-destructive photo adjustment or 3D LUT preset on a layer.",
            input_schema: json!({
                "type": "object",
                "properties": {
                    "page_id": { "type": "string" },
                    "frame_id": { "type": "string" },
                    "layer_id": { "type": "string" },
                    "adjustment_id": { "type": "string" },
                    "value": { "type": "number" },
                    "lut_id": { "type": "string" }
                },
                "required": ["page_id", "layer_id"]
            }),
        },
        // --- Live shaders ---
        McpToolSpec {
            name: "list_live_shaders",
            category: "shaders",
            access: AccessLevel::Read,
            description: "List the 14 built-in procedural GPU live shaders.",
            input_schema: json!({ "type": "object", "properties": {} }),
        },
        McpToolSpec {
            name: "apply_live_shader",
            category: "shaders",
            access: AccessLevel::Edit,
            description: "Attach or validate a custom WGSL live shader fill with auto-extracted Params uniforms.",
            input_schema: json!({
                "type": "object",
                "properties": {
                    "page_id": { "type": "string" },
                    "frame_id": { "type": "string" },
                    "layer_id": { "type": "string" },
                    "shader_id": { "type": "string" },
                    "wgsl": { "type": "string" },
                    "uniforms": { "type": "object" }
                },
                "required": ["page_id", "layer_id"]
            }),
        },
        // --- Comments ---
        McpToolSpec {
            name: "list_comments",
            category: "comments",
            access: AccessLevel::Read,
            description: "List comments on the document or filtered by page/layer.",
            input_schema: json!({
                "type": "object",
                "properties": {
                    "page_id": { "type": "string" },
                    "layer_id": { "type": "string" }
                }
            }),
        },
        McpToolSpec {
            name: "add_comment",
            category: "comments",
            access: AccessLevel::Comment,
            description: "Attach a review comment to a page, frame, or layer within the session scope.",
            input_schema: json!({
                "type": "object",
                "properties": {
                    "page_id": { "type": "string" },
                    "frame_id": { "type": "string" },
                    "layer_id": { "type": "string" },
                    "text": { "type": "string" }
                },
                "required": ["page_id", "text"]
            }),
        },
        // --- Parity tools (Lint, A11y, Prepress, Tokens, Vector FX, Photo Color, Typography) ---
        McpToolSpec {
            name: "list_lint_rules",
            category: "lint",
            access: AccessLevel::Read,
            description: "Return the full 160-rule deterministic agent lint catalog (R001-R160).",
            input_schema: json!({ "type": "object", "properties": {} }),
        },
        McpToolSpec {
            name: "check_apca_contrast",
            category: "a11y",
            access: AccessLevel::Read,
            description: "Compute signed APCA Lc perceptual contrast between foreground and background RGB.",
            input_schema: json!({
                "type": "object",
                "properties": {
                    "text_rgb": { "type": "array", "items": { "type": "number" }, "minItems": 3, "maxItems": 3 },
                    "bg_rgb": { "type": "array", "items": { "type": "number" }, "minItems": 3, "maxItems": 3 }
                },
                "required": ["text_rgb", "bg_rgb"]
            }),
        },
        McpToolSpec {
            name: "simulate_cvd",
            category: "a11y",
            access: AccessLevel::Read,
            description: "Simulate protanopia, deuteranopia, or tritanopia color vision deficiency.",
            input_schema: json!({
                "type": "object",
                "properties": {
                    "rgb": { "type": "array", "items": { "type": "number" } },
                    "kind": { "type": "string", "enum": ["protanopia", "deuteranopia", "tritanopia"] }
                },
                "required": ["rgb", "kind"]
            }),
        },
        McpToolSpec {
            name: "compute_css_grid",
            category: "layout",
            access: AccessLevel::Read,
            description: "Resolve CSS Grid Fixed/Fr/Auto/MinMax track sizes for a frame.",
            input_schema: json!({ "type": "object", "properties": { "tracks": { "type": "array" }, "container_px": { "type": "number" } } }),
        },
        McpToolSpec {
            name: "evaluate_prepress",
            category: "prepress",
            access: AccessLevel::Read,
            description: "Validate MediaBox >= BleedBox >= TrimBox and Total Area Coverage (TAC <= 300%).",
            input_schema: json!({ "type": "object", "properties": { "width_pt": { "type": "number" }, "height_pt": { "type": "number" }, "bleed_pt": { "type": "number" } } }),
        },
        McpToolSpec {
            name: "export_pdfx4",
            category: "prepress",
            access: AccessLevel::Read,
            description: "Emit a PDF/X-4 document with Trim/Bleed/Media boxes and CMYK OutputIntent.",
            input_schema: json!({ "type": "object", "properties": { "title": { "type": "string" } } }),
        },
        McpToolSpec {
            name: "import_dtcg_tokens",
            category: "variables",
            access: AccessLevel::Edit,
            description: "Import W3C DTCG JSON design tokens into Midas variables (color/number/string/duration).",
            input_schema: json!({ "type": "object", "properties": { "json": { "type": "string" } }, "required": ["json"] }),
        },
        McpToolSpec {
            name: "list_layer_styles",
            category: "photo",
            access: AccessLevel::Read,
            description: "List the 10 supported non-destructive photo layer styles.",
            input_schema: json!({ "type": "object", "properties": {} }),
        },
        McpToolSpec {
            name: "convert_color_mode",
            category: "photo",
            access: AccessLevel::Read,
            description: "Convert normalized RGB to CMYK, HSB, or Rec.709 Grayscale.",
            input_schema: json!({ "type": "object", "properties": { "rgb": { "type": "array" }, "target": { "type": "string" } } }),
        },
        McpToolSpec {
            name: "hyphenate_word",
            category: "typography",
            access: AccessLevel::Read,
            description: "Compute syllable-safe soft hyphen break offsets for a word.",
            input_schema: json!({ "type": "object", "properties": { "word": { "type": "string" } }, "required": ["word"] }),
        },
        // --- Vector FX, Paint Stack, Typography, Layer Styles, History (25 -> 40) ---
        McpToolSpec {
            name: "fx_zigzag",
            category: "vector_fx",
            access: AccessLevel::Edit,
            description: "Apply a non-destructive ZigZag effect along a vector path.",
            input_schema: json!({ "type": "object", "properties": { "layer_id": { "type": "string" }, "size": { "type": "number" }, "ridges": { "type": "integer" } }, "required": ["layer_id"] }),
        },
        McpToolSpec {
            name: "fx_pucker_bloat",
            category: "vector_fx",
            access: AccessLevel::Edit,
            description: "Apply a Pucker/Bloat radial distortion to a vector path.",
            input_schema: json!({ "type": "object", "properties": { "layer_id": { "type": "string" }, "amount": { "type": "number" } }, "required": ["layer_id"] }),
        },
        McpToolSpec {
            name: "fx_twist",
            category: "vector_fx",
            access: AccessLevel::Edit,
            description: "Twist vertices of a vector path around its center by an angle in degrees.",
            input_schema: json!({ "type": "object", "properties": { "layer_id": { "type": "string" }, "angle_deg": { "type": "number" } }, "required": ["layer_id"] }),
        },
        McpToolSpec {
            name: "fx_envelope_warp",
            category: "vector_fx",
            access: AccessLevel::Edit,
            description: "Apply an Envelope Warp preset (arc/arch/bulge/flag/wave) to a vector layer.",
            input_schema: json!({ "type": "object", "properties": { "layer_id": { "type": "string" }, "preset": { "type": "string" }, "bend": { "type": "number" } }, "required": ["layer_id", "preset"] }),
        },
        McpToolSpec {
            name: "fx_live_blend",
            category: "vector_fx",
            access: AccessLevel::Edit,
            description: "Generate intermediate live-blend shapes between two vector layers.",
            input_schema: json!({ "type": "object", "properties": { "from_id": { "type": "string" }, "to_id": { "type": "string" }, "steps": { "type": "integer" } }, "required": ["from_id", "to_id"] }),
        },
        McpToolSpec {
            name: "eval_gradient_mesh",
            category: "paint",
            access: AccessLevel::Read,
            description: "Evaluate a bilinear Coons gradient mesh patch at (u, v).",
            input_schema: json!({ "type": "object", "properties": { "u": { "type": "number" }, "v": { "type": "number" } }, "required": ["u", "v"] }),
        },
        McpToolSpec {
            name: "solve_pattern_tile",
            category: "paint",
            access: AccessLevel::Read,
            description: "Compute tile offsets for a 5-mode pattern fill (grid/brick/hex/etc.).",
            input_schema: json!({ "type": "object", "properties": { "mode": { "type": "string" }, "width": { "type": "number" }, "height": { "type": "number" } } }),
        },
        McpToolSpec {
            name: "apply_blend_if",
            category: "paint",
            access: AccessLevel::Edit,
            description: "Configure a BlendIf16 luminance ramp on a layer paint stack.",
            input_schema: json!({ "type": "object", "properties": { "layer_id": { "type": "string" }, "low": { "type": "number" }, "high": { "type": "number" } }, "required": ["layer_id"] }),
        },
        McpToolSpec {
            name: "shape_opentype_features",
            category: "typography",
            access: AccessLevel::Edit,
            description: "Enable or disable OpenType feature tags (liga, kern, tnum, smcp) on a text layer.",
            input_schema: json!({ "type": "object", "properties": { "layer_id": { "type": "string" }, "features": { "type": "object" } }, "required": ["layer_id"] }),
        },
        McpToolSpec {
            name: "normalize_var_font_axis",
            category: "typography",
            access: AccessLevel::Read,
            description: "Clamp and normalize a variable font axis value via fvar/avar bounds.",
            input_schema: json!({ "type": "object", "properties": { "axis": { "type": "string" }, "value": { "type": "number" } }, "required": ["axis", "value"] }),
        },
        McpToolSpec {
            name: "place_text_on_path",
            category: "typography",
            access: AccessLevel::Edit,
            description: "Compute arc-length glyph placement along a vector path.",
            input_schema: json!({ "type": "object", "properties": { "text_id": { "type": "string" }, "path_id": { "type": "string" } }, "required": ["text_id", "path_id"] }),
        },
        McpToolSpec {
            name: "compute_global_light_shadow",
            category: "photo",
            access: AccessLevel::Read,
            description: "Project a DropShadow/InnerShadow offset from the document global light angle.",
            input_schema: json!({ "type": "object", "properties": { "angle_deg": { "type": "number" }, "distance": { "type": "number" } } }),
        },
        McpToolSpec {
            name: "quantize_bit_depth",
            category: "photo",
            access: AccessLevel::Read,
            description: "Quantize normalized channel samples to U1, U8, U16, F16, or F32.",
            input_schema: json!({ "type": "object", "properties": { "depth": { "type": "string" }, "value": { "type": "number" } }, "required": ["depth", "value"] }),
        },
        McpToolSpec {
            name: "export_svg_filter",
            category: "export",
            access: AccessLevel::Read,
            description: "Serialize a layer style stack into an SVG <filter> definition.",
            input_schema: json!({ "type": "object", "properties": { "layer_id": { "type": "string" } }, "required": ["layer_id"] }),
        },
        McpToolSpec {
            name: "list_history_dag",
            category: "history",
            access: AccessLevel::Read,
            description: "Inspect branching history DAG nodes and active HEAD for the open document.",
            input_schema: json!({ "type": "object", "properties": {} }),
        },
        // --- Extended Bleed-parity MCP surface (40 -> 102 tools) ---
        McpToolSpec { name: "dcel_boolean_union", category: "vector", access: AccessLevel::Edit, description: "Curve-preserving DCEL union of vector layers.", input_schema: json!({ "type": "object" }) },
        McpToolSpec { name: "dcel_boolean_subtract", category: "vector", access: AccessLevel::Edit, description: "Curve-preserving DCEL subtract.", input_schema: json!({ "type": "object" }) },
        McpToolSpec { name: "dcel_boolean_intersect", category: "vector", access: AccessLevel::Edit, description: "Curve-preserving DCEL intersect.", input_schema: json!({ "type": "object" }) },
        McpToolSpec { name: "dcel_boolean_exclude", category: "vector", access: AccessLevel::Edit, description: "Curve-preserving DCEL exclude.", input_schema: json!({ "type": "object" }) },
        McpToolSpec { name: "dcel_boolean_divide", category: "vector", access: AccessLevel::Edit, description: "Curve-preserving DCEL divide into regions.", input_schema: json!({ "type": "object" }) },
        McpToolSpec { name: "dcel_boolean_trim", category: "vector", access: AccessLevel::Edit, description: "Curve-preserving DCEL trim.", input_schema: json!({ "type": "object" }) },
        McpToolSpec { name: "dcel_boolean_merge", category: "vector", access: AccessLevel::Edit, description: "Curve-preserving DCEL merge.", input_schema: json!({ "type": "object" }) },
        McpToolSpec { name: "dcel_boolean_crop", category: "vector", access: AccessLevel::Edit, description: "Curve-preserving DCEL crop.", input_schema: json!({ "type": "object" }) },
        McpToolSpec { name: "dcel_boolean_outline", category: "vector", access: AccessLevel::Edit, description: "Curve-preserving DCEL outline.", input_schema: json!({ "type": "object" }) },
        McpToolSpec { name: "vector_curvature_smooth", category: "vector", access: AccessLevel::Edit, description: "Smooth path anchors with Catmull-Rom curvature.", input_schema: json!({ "type": "object" }) },
        McpToolSpec { name: "vector_knife_split", category: "vector", access: AccessLevel::Edit, description: "Split vector paths along a knife cut segment.", input_schema: json!({ "type": "object" }) },
        McpToolSpec { name: "vector_scissors_cut", category: "vector", access: AccessLevel::Edit, description: "Exact De Casteljau split at curve parameter t.", input_schema: json!({ "type": "object" }) },
        McpToolSpec { name: "vector_region_fill", category: "vector", access: AccessLevel::Edit, description: "Fill enclosed planar region under a point.", input_schema: json!({ "type": "object" }) },
        McpToolSpec { name: "vector_var_width", category: "vector", access: AccessLevel::Edit, description: "Compute variable-width stroke envelope.", input_schema: json!({ "type": "object" }) },
        McpToolSpec { name: "vector_offset_path", category: "vector", access: AccessLevel::Edit, description: "Offset a closed path inward or outward.", input_schema: json!({ "type": "object" }) },
        McpToolSpec { name: "vector_simplify_rdp", category: "vector", access: AccessLevel::Edit, description: "Simplify polyline using Ramer-Douglas-Peucker.", input_schema: json!({ "type": "object" }) },
        McpToolSpec { name: "vector_image_trace", category: "vector", access: AccessLevel::Edit, description: "Trace raster bitmap into vector contours.", input_schema: json!({ "type": "object" }) },
        McpToolSpec { name: "vector_recolor_artwork", category: "vector", access: AccessLevel::Edit, description: "Remap palette colors across selected vectors.", input_schema: json!({ "type": "object" }) },
        McpToolSpec { name: "vector_live_repeat", category: "vector", access: AccessLevel::Edit, description: "Create radial, grid, or mirror live repeat.", input_schema: json!({ "type": "object" }) },
        McpToolSpec { name: "vector_3d_extrude", category: "vector", access: AccessLevel::Edit, description: "Extrude 2D contour into live 3D bevel mesh.", input_schema: json!({ "type": "object" }) },
        McpToolSpec { name: "develop_parse_dng", category: "develop", access: AccessLevel::Read, description: "Decode DNG 1.7 TIFF/IFD metadata header.", input_schema: json!({ "type": "object" }) },
        McpToolSpec { name: "develop_list_kernels", category: "develop", access: AccessLevel::Read, description: "List all 26 WGSL Develop compute kernels.", input_schema: json!({ "type": "object" }) },
        McpToolSpec { name: "develop_get_wgsl", category: "develop", access: AccessLevel::Read, description: "Fetch WGSL compute shader source for a Develop kernel.", input_schema: json!({ "type": "object" }) },
        McpToolSpec { name: "develop_apply_preset", category: "develop", access: AccessLevel::Edit, description: "Apply parametric Develop adjustments to a photo layer.", input_schema: json!({ "type": "object" }) },
        McpToolSpec { name: "photo_remove_bg", category: "photo", access: AccessLevel::Edit, description: "Remove background locally (WebGPU ML or CPU fallback).", input_schema: json!({ "type": "object" }) },
        McpToolSpec { name: "photo_select_subject", category: "photo", access: AccessLevel::Edit, description: "Generate subject selection mask locally.", input_schema: json!({ "type": "object" }) },
        McpToolSpec { name: "photo_histogram", category: "photo", access: AccessLevel::Read, description: "Compute RGB and luminance histogram buckets.", input_schema: json!({ "type": "object" }) },
        McpToolSpec { name: "photo_parse_cube_lut", category: "photo", access: AccessLevel::Read, description: "Parse a 3D .cube LUT file.", input_schema: json!({ "type": "object" }) },
        McpToolSpec { name: "photo_apply_lut", category: "photo", access: AccessLevel::Edit, description: "Apply a built-in or custom 3D LUT to a layer.", input_schema: json!({ "type": "object" }) },
        McpToolSpec { name: "photo_apply_liquify", category: "photo", access: AccessLevel::Edit, description: "Apply liquify warp mesh displacement.", input_schema: json!({ "type": "object" }) },
        McpToolSpec { name: "photo_feather_selection", category: "photo", access: AccessLevel::Edit, description: "Feather an active selection mask.", input_schema: json!({ "type": "object" }) },
        McpToolSpec { name: "photo_invert_selection", category: "photo", access: AccessLevel::Edit, description: "Invert the active selection mask.", input_schema: json!({ "type": "object" }) },
        McpToolSpec { name: "photo_poisson_heal", category: "photo", access: AccessLevel::Edit, description: "Apply Poisson spot healing blend.", input_schema: json!({ "type": "object" }) },
        McpToolSpec { name: "photo_frequency_separation", category: "photo", access: AccessLevel::Edit, description: "Split layer into low and high frequency bands.", input_schema: json!({ "type": "object" }) },
        McpToolSpec { name: "photo_list_shaders", category: "photo", access: AccessLevel::Read, description: "List built-in live WGSL shader presets.", input_schema: json!({ "type": "object" }) },
        McpToolSpec { name: "photo_validate_wgsl", category: "photo", access: AccessLevel::Read, description: "Validate custom WGSL shader and loop budget.", input_schema: json!({ "type": "object" }) },
        McpToolSpec { name: "color_parse_icc", category: "color", access: AccessLevel::Read, description: "Parse 128-byte ICC v2/v4 color profile header.", input_schema: json!({ "type": "object" }) },
        McpToolSpec { name: "color_soft_proof", category: "color", access: AccessLevel::Read, description: "Evaluate soft-proof gamut warnings for target ICC profile.", input_schema: json!({ "type": "object" }) },
        McpToolSpec { name: "color_ultrahdr_gainmap", category: "color", access: AccessLevel::Read, description: "Compute UltraHDR gain-map boost metadata.", input_schema: json!({ "type": "object" }) },
        McpToolSpec { name: "prepress_separations", category: "prepress", access: AccessLevel::Read, description: "Plan up to 32 CMYK + spot ink separation plates.", input_schema: json!({ "type": "object" }) },
        McpToolSpec { name: "import_pdf", category: "io", access: AccessLevel::Edit, description: "Import PDF vector paths and MediaBox.", input_schema: json!({ "type": "object" }) },
        McpToolSpec { name: "import_ai", category: "io", access: AccessLevel::Edit, description: "Import Adobe Illustrator PDF-compatible paths.", input_schema: json!({ "type": "object" }) },
        McpToolSpec { name: "import_eps", category: "io", access: AccessLevel::Edit, description: "Import EPS BoundingBox and path operators.", input_schema: json!({ "type": "object" }) },
        McpToolSpec { name: "import_dxf", category: "io", access: AccessLevel::Edit, description: "Import AutoCAD ASCII DXF LINE/CIRCLE entities.", input_schema: json!({ "type": "object" }) },
        McpToolSpec { name: "import_svg", category: "io", access: AccessLevel::Edit, description: "Import SVG markup into vector layers.", input_schema: json!({ "type": "object" }) },
        McpToolSpec { name: "import_html_tailwind", category: "io", access: AccessLevel::Edit, description: "Reverse-parse HTML/Tailwind snippet into frames.", input_schema: json!({ "type": "object" }) },
        McpToolSpec { name: "export_react_tsx", category: "export", access: AccessLevel::Read, description: "Export interactive React TSX component code.", input_schema: json!({ "type": "object" }) },
        McpToolSpec { name: "export_tailwind", category: "export", access: AccessLevel::Read, description: "Export Tailwind utility markup.", input_schema: json!({ "type": "object" }) },
        McpToolSpec { name: "export_swiftui", category: "export", access: AccessLevel::Read, description: "Export SwiftUI view hierarchy.", input_schema: json!({ "type": "object" }) },
        McpToolSpec { name: "export_dtcg_tokens", category: "export", access: AccessLevel::Read, description: "Export Midas variables as W3C DTCG JSON.", input_schema: json!({ "type": "object" }) },
        McpToolSpec { name: "layout_tidy_up", category: "layout", access: AccessLevel::Edit, description: "Evenly distribute selected layers along an axis.", input_schema: json!({ "type": "object" }) },
        McpToolSpec { name: "layout_perspective_project", category: "layout", access: AccessLevel::Read, description: "Project coordinates through a 1/2/3-point perspective grid.", input_schema: json!({ "type": "object" }) },
        McpToolSpec { name: "font_vibe_search", category: "typography", access: AccessLevel::Read, description: "Search font families by mood/vibe keywords.", input_schema: json!({ "type": "object" }) },
        McpToolSpec { name: "font_pairings", category: "typography", access: AccessLevel::Read, description: "Suggest harmonious font pairings.", input_schema: json!({ "type": "object" }) },
        McpToolSpec { name: "proto_check_flows", category: "prototype", access: AccessLevel::Read, description: "Diagnose broken targets, self-loops, and dead-end overlays.", input_schema: json!({ "type": "object" }) },
        McpToolSpec { name: "proto_match_morph", category: "prototype", access: AccessLevel::Read, description: "Match layers across frames for Smart Animate morph.", input_schema: json!({ "type": "object" }) },
        McpToolSpec { name: "collab_list_peers", category: "collab", access: AccessLevel::Read, description: "List active multiplayer peers in the room.", input_schema: json!({ "type": "object" }) },
        McpToolSpec { name: "collab_create_drop", category: "collab", access: AccessLevel::Edit, description: "Create a one-time encrypted #drop= link.", input_schema: json!({ "type": "object" }) },
        McpToolSpec { name: "history_create_snapshot", category: "history", access: AccessLevel::Edit, description: "Record a named snapshot in the history DAG.", input_schema: json!({ "type": "object" }) },
        McpToolSpec { name: "storage_scratch_stats", category: "storage", access: AccessLevel::Read, description: "Inspect OPFS scratch tile pager usage.", input_schema: json!({ "type": "object" }) },
        McpToolSpec { name: "workers_pool_status", category: "runtime", access: AccessLevel::Read, description: "Inspect active lanes in the 6-worker lazy WASM pool.", input_schema: json!({ "type": "object" }) },
        McpToolSpec { name: "system_limits_report", category: "runtime", access: AccessLevel::Read, description: "Evaluate layer count and memory budget limits.", input_schema: json!({ "type": "object" }) },
    ]
}

pub fn find_tool(name: &str) -> Option<McpToolSpec> {
    mcp_tool_registry().into_iter().find(|t| t.name == name)
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::collections::BTreeSet;

    #[test]
    fn registry_has_unique_tool_names_and_at_least_100_tools() {
        let reg = mcp_tool_registry();
        assert!(reg.len() >= 100, "expected >=100 tools, got {}", reg.len());
        let unique: BTreeSet<&str> = reg.iter().map(|t| t.name).collect();
        assert_eq!(unique.len(), reg.len(), "duplicate MCP tool name found");
    }
}
