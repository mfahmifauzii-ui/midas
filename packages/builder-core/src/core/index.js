// The bridge to the Rust core (crates/midas-core, built to ./pkg by scripts/build-core.mjs). The core is loaded once, when this module is first
// imported, so every export below is synchronous: a top-level await, in Node (tests, the server) from the file next to this one, and in the
// browser through the bundler's own URL for the .wasm. A failed load stops the import with the loader's error; there is no JS fallback.
import init, * as wasmPkg from './pkg/midas_core.js';
const {
    initSync, core_version, stroke_area, paint_layer, picture_extent, document_round_trip,
    shadow_css, effects_css, drop_shadows_css, variable_value_json, typography_of_json, resolve_tokens_json,
    select_render_backend, render_shader_wgsl, shape_text_json,
    photo_adjustments_json, builtin_luts_json, parse_cube_lut_json, compute_histogram_json,
    apply_photo_stack, remove_background_rgba, builtin_live_shaders_json, validate_custom_shader_json,
    all_tools_json, compute_smart_snap_json, simplify_pencil_json, feather_selection_mask, gradient_handles_json,
    interpolate_brush_json, apply_liquify_json,
    ToolMachineHandle,
    mcp_tools_json, McpSessionHandle,
    import_svg_json, import_html_tailwind_json, import_psd_json, import_fig_json, CrdtStateHandle,
    AppShellHandle, PlayCompilerHandle,
    DocumentHandle
} = wasmPkg;
/** Present only when WASM is built with `--features wgpu-web` (`node scripts/build-core.mjs --wgpu`). */
export const WgpuSurfaceHandle = wasmPkg.WgpuSurfaceHandle ?? null;

if (typeof window === 'undefined' && typeof process !== 'undefined' && process.versions?.node) {
    // Node has no fetch for file: URLs; the bytes are read here and handed over.
    const fs = 'node:fs/promises';
    const { readFile } = await import(/* @vite-ignore */ fs);
    initSync({ module: await readFile(new URL('./pkg/midas_core_bg.wasm', import.meta.url)) });
}
else await init();

/**
 * One drawing command of a layer outline (`pathCommands` in geometry/shapes.js; a text layer's glyph outlines go in as the same commands).
 * @typedef {{ op: 'M' | 'L', x: number, y: number } | { op: 'C', x1: number, y1: number, x2: number, y2: number, x: number, y: number } | { op: 'Z' }
 *   | { op: 'E', cx: number, cy: number, rx: number, ry: number, start: number, end: number, ccw: boolean } | { op: 'R', w: number, h: number, radii: number[] }} PathCommand
 */

/**
 * The stroke geometry of a layer.
 * @typedef {object} StrokeGeometry
 * @property {number} weight
 * @property {'inside' | 'center' | 'outside'} [align] open paths are always centred
 * @property {'miter' | 'round' | 'bevel'} [join]
 * @property {'butt' | 'round' | 'square'} [cap]
 * @property {number} [miterLimit]
 * @property {number[]} [dashes] dash, gap, ... (none: solid)
 * @property {number[] | null} [sides] per-side weights top, right, bottom, left (a rectangle only)
 * @property {boolean} [closed] false for a line and an open path
 * @property {boolean} [evenOdd] the shape fills even-odd
 */

/**
 * The area a stroke paints.
 * @typedef {{ d: string, rule: 'evenodd' | 'nonzero' }} StrokeArea `d` is SVG path data in the layer's own space; `rule` is the fill rule that paints it
 */

/**
 * The SVG layer of a paint.
 * @typedef {{ defs: string, content: string, flat: boolean }} PaintLayer `content` is the markup that paints it (place it in a group clipped by the stroke area); `flat` says it is a plain colour standing in for a paint SVG cannot draw
 */

/**
 * Where a picture is drawn in a box: its rectangle in the box's space (it may reach beyond the box on one axis), and its turn about the box's centre. A tiled picture is one tile at the origin that repeats.
 * @typedef {{ x: number, y: number, w: number, h: number, tile: boolean, rotation: number }} PictureExtent
 */

const MEMO_LIMIT = 2048;
/** @type {Map<string, StrokeArea>} */
const areas = new Map();

/** The version of the Rust core the bridge loaded. */
export function coreVersion() {
    return core_version();
}

/**
 * The area a stroke paints, as a path to fill with its rule. A layer whose outline and stroke are unchanged gets the same object back, so a
 * caller may key its own caches by it. Throws on a path with invalid coordinates or one too complex to outline.
 * @param {PathCommand[]} commands
 * @param {StrokeGeometry} props
 * @returns {StrokeArea}
 */
export function strokeArea(commands, props) {
    const c = JSON.stringify(commands), p = JSON.stringify(props), key = `${c}|${p}`;
    const hit = areas.get(key);
    if (hit) return hit;
    const area = /** @type {StrokeArea} */ (JSON.parse(stroke_area(c, p)));
    if (areas.size >= MEMO_LIMIT) areas.clear();
    areas.set(key, area);
    return area;
}

/**
 * The SVG layer of a paint (a fill-shaped object of fills.js) for a layer `w` by `h`: gradients (linear and radial map directly; an angular or a diamond gradient has no SVG
 * paint server, so it comes back as its first stop's colour), patterns, pictures placed by their extent with their adjustments as a filter, and a video's poster. Null for a solid
 * or hidden paint or one that cannot be drawn yet.
 * @param {any} paint
 * @param {string} id the id the layer takes
 * @param {number} w
 * @param {number} h
 * @param {string | null} [src] the asset the paint draws (an image, a video's poster, a pattern's tile)
 * @returns {PaintLayer | null}
 */
export function paintLayer(paint, id, w, h, src = null) {
    return JSON.parse(paint_layer(JSON.stringify(paint), id, w, h, src));
}

/**
 * Where an image or a video poster paint is drawn in a box `w` by `h`: the one placement of every mode (fill, fit, crop, tile) the canvas and Play both draw from. `iw` and
 * `ih` are the picture's measured size (the canvas has the loaded image); without them the paint's own recorded size is used. Null while it cannot be placed.
 * @param {any} paint
 * @param {number} w
 * @param {number} h
 * @param {number} [iw]
 * @param {number} [ih]
 * @returns {PictureExtent | null}
 */
export function pictureExtent(paint, w, h, iw, ih) {
    return JSON.parse(picture_extent(JSON.stringify(paint), w, h, iw, ih));
}

/** Selects the active GPU backend (`'webgpu'` or `'webgl2'`), refusing CPU Canvas 2D fallback (Fase 3). */
export function selectRenderBackend(hasWebGpu, hasWebGl2) {
    return select_render_backend(!!hasWebGpu, !!hasWebGl2);
}

/** Returns the WGSL shader source for `'rect'`, `'shadow'`, or `'glyph'` (Fase 3). */
export function renderShaderWgsl(name) {
    return render_shader_wgsl(name);
}

/** Shapes text into wrapped lines and positioned `GlyphKey` runs via the Rust renderer (Fase 3). */
export function shapeText(text, maxWidth, style) {
    return JSON.parse(shape_text_json(text, maxWidth ?? undefined, JSON.stringify(style)));
}

/** Returns the 52 non-destructive photo adjustment definitions (Fase 4). */
export function photoAdjustments() { return JSON.parse(photo_adjustments_json()); }
/** Returns the 12 built-in 3D LUT presets (Fase 4). */
export function builtinLuts() { return JSON.parse(builtin_luts_json()); }
/** Parses a `.cube` 3D LUT file (Fase 4). */
export function parseCubeLut(text) { return JSON.parse(parse_cube_lut_json(text)); }
/** Computes a 256-bin RGB + Luma histogram from RGBA8 pixels (Fase 4). */
export function computeHistogram(rgba) { return JSON.parse(compute_histogram_json(rgba)); }
/** Applies a non-destructive adjustment stack to RGBA8 pixels (Fase 4). */
export function applyPhotoStack(rgba, width, height, stack) { return apply_photo_stack(rgba, width, height, JSON.stringify(stack)); }
/** Removes image background locally (zero server upload) from RGBA8 pixels (Fase 4). */
export function removeBackgroundLocal(rgba, width, height, tolerance = 0.18, feather = 0.15) { return remove_background_rgba(rgba, width, height, tolerance, feather); }
/** Returns the 14 built-in procedural GPU shader fills (Fase 4). */
export function builtinLiveShaders() { return JSON.parse(builtin_live_shaders_json()); }
/** Validates a custom WGSL shader and extracts `struct Params` UI slider descriptors (Fase 4). */
export function validateCustomShader(wgsl) { return JSON.parse(validate_custom_shader_json(wgsl)); }

/** Returns all 30 Bleed-style tool ids supported by `crates/midas-tools` (Fase 5). */
export function allTools() { return JSON.parse(all_tools_json()); }
/** Computes sub-pixel smart guides and snap deltas (Fase 5). */
export function computeSmartSnap(target, siblings, threshold = 4) { return JSON.parse(compute_smart_snap_json(JSON.stringify(target), JSON.stringify(siblings), threshold)); }
/** Simplifies a Pencil freehand stroke with Ramer-Douglas-Peucker (Fase 5). */
export function simplifyPencil(points, epsilon = 1.5) { return JSON.parse(simplify_pencil_json(JSON.stringify(points), epsilon)); }
/** Feathers an 8-bit selection or layer mask (Fase 5). */
export function featherMask(mask, width, height, radius = 2) { return feather_selection_mask(mask, width, height, radius); }
/** Interpolates evenly spaced brush dabs between two points (Fase 5). */
export function interpolateBrush(from, to, spacingPx = 4, pressure = 1) {
    return JSON.parse(interpolate_brush_json(JSON.stringify(from), JSON.stringify(to), spacingPx, pressure));
}
/** Applies a Liquify warp brush dab to a displacement mesh (Fase 5). */
export function applyLiquifyBrush(mesh, cx, cy, dx, dy, radius = 0.25, strength = 0.6, mode = 'push') {
    return JSON.parse(apply_liquify_json(mesh ? JSON.stringify(mesh) : '', cx, cy, dx, dy, radius, strength, mode));
}
/** Computes on-canvas gradient handles for linear/radial/angular/diamond paints (Fase 5). */
export function gradientHandles(kind, x, y, w, h, angleDeg = 0) { return JSON.parse(gradient_handles_json(kind, x, y, w, h, angleDeg)); }
/** Creates a stateful Rust `ToolMachine` instance (Fase 5). */
export function createToolMachine() {
    const h = new ToolMachineHandle();
    return {
        setMode: mode => h.set_mode(mode),
        setTool: tool => h.set_tool(tool),
        handle: event => JSON.parse(h.handle_event(JSON.stringify(event))),
        state: () => JSON.parse(h.state_json()),
        free: () => h.free(),
    };
}

/** Returns the full MCP tool registry (design, layout, Variables, Behavior, photo/LUT, shaders, comments, preview) (Fase 6). */
export function mcpTools() { return JSON.parse(mcp_tools_json()); }
/** Creates a timed, scoped MCP session with numbered layer previews and `agentTurn` grouping (Fase 6). */
export function createMcpSession({ id = 'studio-mcp', agentName = 'AI Agent', access = 'edit', duration = '4h', scope = {}, nowMs = Date.now() } = {}) {
    const h = new McpSessionHandle(id, agentName, access, duration, JSON.stringify(scope), nowMs);
    return {
        status: (ts = Date.now()) => JSON.parse(h.status_json(ts)),
        revoke: (ts = Date.now()) => h.revoke(ts),
        authorize: (required, { pageId, frameId, layerId, nowMs: ts = Date.now() } = {}) => h.authorize(required, pageId ?? undefined, frameId ?? undefined, layerId ?? undefined, ts),
        beginTurn: (summary = '', ts = Date.now()) => JSON.parse(h.begin_turn(summary, ts)),
        commitTurn: (ts = Date.now()) => { const s = h.commit_turn(ts); return s ? JSON.parse(s) : null; },
        handleRpc: (rpc, ts = Date.now()) => JSON.parse(h.handle_rpc(typeof rpc === 'string' ? rpc : JSON.stringify(rpc), ts)),
        free: () => h.free(),
    };
}

/** Imports an SVG string into editable Midas document JSON (Fase 7). */
export function importSvg(svg, pageName = 'SVG Import') { return JSON.parse(import_svg_json(svg, pageName)); }
/** Reverse-parses HTML/CSS/Tailwind markup into editable Midas document JSON (Fase 7). */
export function importHtmlTailwind(markup, pageName = 'HTML Import') { return JSON.parse(import_html_tailwind_json(markup, pageName)); }
/** Imports layered PSD binary bytes into editable Midas document JSON (Fase 7). */
export function importPsd(bytes, pageName = 'PSD Import') { return JSON.parse(import_psd_json(bytes, pageName)); }
/** Imports Figma `.fig` bytes (JSON or `fig-kiwi`) into editable Midas document JSON (Fase 7). */
export function importFig(bytes) { return JSON.parse(import_fig_json(bytes)); }
/** Creates a deterministic LWW-Map CRDT state for offline-first & realtime sync (Fase 7). */
export function createCrdtState(replicaId = 'local') {
    const h = new CrdtStateHandle(replicaId);
    return {
        set: (nodeId, field, value) => JSON.parse(h.set_op(nodeId, field, JSON.stringify(value))),
        apply: op => h.apply_op(JSON.stringify(op)),
        merge: other => h.merge_state(typeof other === 'string' ? other : JSON.stringify(other)),
        state: () => JSON.parse(h.state_json()),
        materialize: () => JSON.parse(h.materialize_json()),
        free: () => h.free(),
    };
}

/** Creates a Rust `AppShellState` controller (`egui`-ready panels, modes, floating windows) (Fase 8). */
export function createAppShell() {
    const h = new AppShellHandle();
    return {
        dispatch: action => JSON.parse(h.dispatch(JSON.stringify(action))),
        state: () => JSON.parse(h.state_json()),
        free: () => h.free(),
    };
}
/** Creates an incremental Play compiler emitting minimal `PlayPatch` diffs (Fase 8). */
export function createPlayCompiler() {
    const h = new PlayCompilerHandle();
    return {
        compileDelta: (docHandle, pageId) => JSON.parse(h.compile_delta(docHandle._raw ?? docHandle, pageId)),
        cachedCount: pageId => h.cached_count(pageId),
        clear: () => h.clear(),
        free: () => h.free(),
    };
}

/** The CSS shadow text of one drop or inner effect (from Rust core). */
export function coreShadowCss(effect) {
    return shadow_css(JSON.stringify(effect));
}

/** The CSS `box-shadow` text of an effect list, or `none` (from Rust core). */
export function coreEffectsCss(effects) {
    return effects_css(JSON.stringify(effects));
}

/** The CSS `filter` text of drop shadows in an effect list, or `none` (from Rust core). */
export function coreDropShadowsCss(effects) {
    return drop_shadows_css(JSON.stringify(effects));
}

let _activeTokenHandle = null;
let _activeTokenVars = null;

/** Registers the live DocumentHandle whose `tokens::Store` mirrors `variablesObj`, skipping `JSON.stringify(variables)` in hot lookups. */
export function setActiveTokenHandle(handle, variablesObj) {
    _activeTokenHandle = handle;
    _activeTokenVars = variablesObj;
}

/** Resolves a variable's value in the given collection→mode map using the live Rust store (or cached standalone store). */
export function coreVariableValue(variables, itemId, modesByCollection) {
    if (_activeTokenHandle && variables === _activeTokenVars) {
        return _activeTokenHandle.variableValue(itemId, modesByCollection);
    }
    return JSON.parse(variable_value_json(JSON.stringify(variables), itemId, JSON.stringify(modesByCollection)));
}

/** Resolves a typography variable into `{ style, problems }` using the live Rust store (or cached standalone store). */
export function coreTypographyOf(variables, itemId, modesByCollection) {
    if (_activeTokenHandle && variables === _activeTokenVars) {
        return _activeTokenHandle.typographyOf(itemId, modesByCollection);
    }
    return JSON.parse(typography_of_json(JSON.stringify(variables), itemId, JSON.stringify(modesByCollection)));
}

/** Resolves all tokens of a template using the live Rust store (or cached standalone store). */
export function coreResolveTokens(variables, template, binding, modes) {
    if (_activeTokenHandle && variables === _activeTokenVars) {
        return _activeTokenHandle.resolveTokens(template, binding, modes);
    }
    return JSON.parse(resolve_tokens_json(JSON.stringify(variables), JSON.stringify(template), JSON.stringify(binding), JSON.stringify(modes)));
}

/**
 * A file's text loaded into the core's document model and saved again. Throws with the load error's message: not a document, or `behavior`
 * data of another version (the words of `assertBehaviorData`).
 * @param {string} text
 * @returns {string}
 */
export function roundTripDocument(text) {
    return document_round_trip(text);
}

import { encodeCommands, decodeDiff } from './wire.js';

/**
 * A file's text opened in the Rust core for writing. Commands and diffs travel over a compact binary wire (`wire.js`, zero JSON
 * in the hot path); `save` returns the file's text. Call `free` when done.
 * @param {string} text
 */
export function openDocument(text) {
    const handle = DocumentHandle.open(text);
    const maybeDiff = out => out === undefined ? null : decodeDiff(out);
    const varCache = new Map();
    const typoCache = new Map();
    const clearTokenCaches = () => { varCache.clear(); typoCache.clear(); };
    const touchesVars = diff => {
        if (!diff) return false;
        for (const op of diff) {
            const on = op.on?.[0];
            if (on === 'variable' || on === 'collection' || (on === 'doc' && op.path?.[0] === 'variables')) return true;
            const list = op.list?.[0];
            if (list === 'variables' || list === 'collections') return true;
        }
        return false;
    };
    const track = diff => { if (touchesVars(diff)) clearTokenCaches(); return diff; };
    const modesKey = modes => {
        let s = '';
        for (const k in modes) s += k + '=' + modes[k] + ';';
        return s;
    };
    return {
        /** @param {object[]} commands */
        apply: commands => track(decodeDiff(handle.apply_bin(encodeCommands(commands)))),
        /** @param {object[]} commands */
        applyUnrecorded: commands => track(decodeDiff(handle.apply_unrecorded_bin(encodeCommands(commands)))),
        /** @param {string} label */
        begin: label => handle.begin(label),
        commit: () => handle.commit(),
        cancel: () => { clearTokenCaches(); return decodeDiff(handle.cancel_bin()); },
        undo: () => { clearTokenCaches(); return maybeDiff(handle.undo_bin()); },
        redo: () => { clearTokenCaches(); return maybeDiff(handle.redo_bin()); },
        commitScope: () => JSON.parse(handle.commit_scope()),
        syncDirty: () => decodeDiff(handle.sync_dirty_bin()),
        layoutDirty: (textSizes = null) => decodeDiff(handle.layout_dirty_bin(textSizes ? JSON.stringify(textSizes) : '')),
        clearDirty: () => handle.clear_dirty(),
        variableValue: (itemId, modesByCollection) => {
            const key = itemId + '|' + modesKey(modesByCollection);
            if (varCache.has(key)) return varCache.get(key);
            const val = JSON.parse(handle.variable_value(itemId, JSON.stringify(modesByCollection)));
            if (varCache.size > 8192) varCache.clear();
            varCache.set(key, val);
            return val;
        },
        typographyOf: (itemId, modesByCollection) => {
            const key = itemId + '|' + modesKey(modesByCollection);
            if (typoCache.has(key)) return typoCache.get(key);
            const val = JSON.parse(handle.typography_of(itemId, JSON.stringify(modesByCollection)));
            if (typoCache.size > 2048) typoCache.clear();
            typoCache.set(key, val);
            return val;
        },
        resolveTokens: (template, binding, modes) => JSON.parse(handle.resolve_tokens(JSON.stringify(template), JSON.stringify(binding), JSON.stringify(modes))),
        tokenValue: (template, binding, token) => handle.token_value(JSON.stringify(template), JSON.stringify(binding), token) ?? undefined,
        planDesignSystem: (templates, pageId) => JSON.parse(handle.plan_design_system(JSON.stringify(templates), pageId)),
        diagnoseDocument: templates => JSON.parse(handle.diagnose_document(JSON.stringify(templates))),
        /** Builds a zero-JSON binary GPU scene batch (`MRND` header + `bytemuck::Pod` float32 instance buffers). */
        buildSceneBin: (pageId, camera) => handle.build_scene_bin(pageId, JSON.stringify(camera)),
        /** Builds a numbered layer preview (`#1`, `#2`, ...) and SVG overlay for AI referencing (Fase 6). */
        numberedPreview: (pageId, rootId = null, maxLayers = 120) => JSON.parse(handle.numbered_preview_json(pageId, rootId ?? undefined, maxLayers)),
        /** Underlying WASM `DocumentHandle` reference for Rust incremental compilers. */
        _raw: handle,
        /** Exports one page to SVG (Fase 7). */
        exportSvg: (pageId = null) => handle.export_svg(pageId ?? undefined),
        /** Exports one page to PDF 1.4 bytes (Fase 7). */
        exportPdfBytes: (pageId = null) => handle.export_pdf_bytes(pageId ?? undefined),
        /** Exports one page to layered PSD bytes (Fase 7). */
        exportPsdBytes: (pageId = null) => handle.export_psd_bytes(pageId ?? undefined),
        /** Exports code (`html`, `css`, `tailwind`, `react`, `swiftui`, `dtcg`) (Fase 7). */
        exportCode: (target, pageId = null, name = null) => handle.export_code(target, pageId ?? undefined, name ?? undefined),
        /** Creates a checksummed offline local-first snapshot (Fase 7). */
        offlineSnapshot: (docId, version = 1, replicaId = 'local', nowMs = Date.now()) => JSON.parse(handle.offline_snapshot_json(docId, version, replicaId, nowMs)),
        undoCount: () => handle.undo_count(),
        redoCount: () => handle.redo_count(),
        pendingLabel: () => handle.pending_label() ?? null,
        undoLabel: () => handle.undo_label() ?? null,
        redoLabel: () => handle.redo_label() ?? null,
        save: () => handle.save(),
        free: () => handle.free()
    };
}
