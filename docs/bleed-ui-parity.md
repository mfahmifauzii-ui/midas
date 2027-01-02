# Bleed UI Parity & REA Functional Gap Audit

Status per **2027-01-02** after aligning Midas Studio (`apps/studio`) with Bleed (`anomalyco/bleed`) in tokens, layout, icons (Lucide), popovers, dialogs, and controls, and wiring JS/Canvas2D/CSS functionality across dialogs, modals, HUDs, Vector panels, Develop live preview, and 3D/Warp overlays.

## Summary of UI Alignment

- **Tokens & fonts**: `apps/studio/src/bleed-tokens.css` matches Bleed `tokens.css` byte-for-byte (199 `--bd-*` tokens), with Bleed fonts in `apps/studio/public/fonts/`.
- **Shell & dimensions** (`apps/studio/src/bleed-shell.css`, `Shell.jsx`, `panelResizer.js`):
  - Left rail `56px` (with `#rail-feedback` and `#rail-settings` footer).
  - Left/right panels resizable `240–500px`; scrollbars and Windows scroll arrows hidden.
  - Right panel `#theme-toggle` removed so `#zoom-value` (`100% ⌄`) sits flush right (`zoomRightGap: 0`).
  - Bottom floating toolbelt fixed `616×48px`, `32×32px` tools, `18×18px` Lucide SVGs across all 5 modes (`Vector`, `Design`, `Photo`, `Code`, `Develop`).
- **Sliders & Dropdowns**:
  - `NON_BD_RANGE_INPUTS=0` across `apps/studio/src` — all sliders use Bleed `.bd-slider` (`2px` track, `5×14px` fader cap, or gradient color-track with `12px` circular knob).
  - Universal custom Bleed dropdown menus (`apps/studio/src/engine/bleedSelect.js`, `.bd-select-menu` with Lucide `check`) replace native OS `<select>` popups inside `#right-panel`, `.bd-popover`, `#photo-top-bar`, `#modal`, and `.fill-picker`.
- **Icons (`apps/studio/src/engine/uiIcons.js`)**: added `moreHorizontal`, `crop`, `bandage`, `box`, `palette`, `printer`, `warp`, `boolUnion`, `boolSubtract`, `boolIntersect`, `boolExclude`, `flatten`, `pin`, `scissors`.
- **Code audit**: `npm run audit:ui` → `0 issues found.`; `npx --workspace apps/studio vite build` → clean; `photoHud.test.js` → `3/3 pass`; `code_diff.mjs` → `25/25`; `NON_BD_RANGE_INPUTS=0`.

## Functional Status: Wired (JS / Canvas2D / CSS) vs Backend Required (Rust / WebGPU)

| Area | File & Symbol | State Write | Live Preview / Engine Status |
|---|---|---|---|
| **3D Extrude / Revolve / Material / Light** | `bleedPopovers.js:open3DPopover` + `liveEffectsOverlay.js` | Yes (`node.transform3d`) | **Wired (Canvas2D overlay)** — live projected shaded 3D prism drawn on `#overlay`; full mesh/revolve/lighting shader on scene node still needs WebGPU |
| **Vector Warp & Distort** | `bleedPopovers.js:openVectorWarpPopover` + `liveEffectsOverlay.js` | Yes (`node.warp`) | **Wired (Canvas2D overlay)** — live Arc/Bulge/Wave/Flag mesh preview on `#overlay`; true vector path deformation still needs Rust/WebGPU |
| **Blend If** | `bleedPopovers.js:openBlendIfPopover` | Yes (`node.blendIf`) | State persisted; luminance ramp compositing shader still needs WebGPU |
| **Corner Smoothing (squircle)** | `bleedPopovers.js:openCornerSmoothPopover` | Yes (`node.cornerSmoothing`) | State persisted; squircle rendering still needs WebGPU path shader |
| **Color Management (TAC / Soft Proof)** | `bleedDialogs.js:openColorDialog` | Yes (`options.colorManagement`) | **Wired** — persists settings via `saveOptions()`, live TAC% bar from plates, live CSS soft-proof filter on `#scene`; real ICC profiles need GPU pipeline |
| **Prepress & Print Proof Export** | `bleedDialogs.js:openPrepressDialog` | Downloads file | **Wired (SVG proof)** — downloads real `.svg` print proof with bleed margins, crop marks, registration marks, color bars; binary PDF/X-4 encoding needs PDF writer |
| **Photo HUD (`#photo-top-bar`)** | `midas.js` (`#photo-top-bar` listener) | Yes | **Wired** — `crop-apply`, `crop-ratio:*`, `sel-clear`, `sel-mask`, `sel-fill`, `sel-save`, `grad-type:*`, `grad-reverse`, `scale:2x`, Boolean ops, tool switch |
| **Refine Edge** | `photoPanels.js:openRefineEdgeModal` | Yes (`node.refineEdge`) | State persisted with live `.bd-slider` readouts; real matting/feather raster engine needs Rust/WebGPU |
| **Layer Styles** | `photoPanels.js:openLayerStylesModal` | Yes (`node.layerStyles` + `node.effects`) | **Wired** — writes real `drop`/`inner` shadow objects into `node.effects` |
| **Brush Studio** | `photoPanels.js:openBrushStudioModal` | Yes (`photoHudValues`, `state.photoBrush`) | **Wired** — live SVG stroke preview, syncs `#photo-top-bar`; tile-based raster brush engine needs WebGPU |
| **Stroke Selection** | `photoPanels.js:openStrokeSelectionModal` | Yes (`stroke`, `strokeWidth`, `strokeAlign`) | **Wired** — writes real stroke properties onto active node |
| **Recolor Artwork** | `vectorPanels.js:openRecolorModal` | Yes (`node.fill`, `node.fills[0]`) | **Wired** — real `hexToHsl`/`hslToHex` math with live swatch & hex preview |
| **Pattern Maker** | `vectorPanels.js:openPatternMakerModal` | Yes (`node.pattern`) | State persisted (`tile`, `scale`, `gapX`, `gapY`); live tile/brick/hex fill generator needs renderer support |
| **Vector Swatches / Paths Panels** | `vectorPanels.js:vectorSwatchesHtml`, `vectorPathsPanelHtml` | Yes | **Wired & Mounted** in Vector mode (`midas.js`); clicking `[data-vec-swatch]` updates fill in a transaction |
| **Glyphs Browser** | `vectorPanels.js:openGlyphsModal` | Yes (`setProperty('text', ...)`) | **Wired** for selected text layers |
| **Batch Rename** | `bleedModals.js:openBatchRenameModal` | Yes (`doc.set(n, 'name', ...)`) | **Wired** — Match/Replace + sequential numbering with live preview |
| **Edit Code Layer** | `bleedModals.js:openEditCodeLayerModal` | Yes (`doc.set(n, 'codeHtml', ...)`) | **Wired** (no live sandbox preview) |
| **Import HTML** | `bleedModals.js:openImportHtmlModal` | Yes (`doc.page.nodes`) | **Wired** — parses HTML via `DOMParser` and creates real Midas `frame` + `text` nodes using `makeNode`/`paintOf` |
| **Import Tokens (W3C DTCG)** | `bleedModals.js:openImportTokensModal` | Yes (`importVariablesJSON`) | **Wired** — calls `importVariablesJSON(raw)` and refreshes Variables window |
| **Missing Fonts Scanner** | `bleedModals.js:openMissingFontsModal` | Yes (`fontFamily`) | **Wired** — scans all pages against `document.fonts`, offers `Replace with Inter` |
| **Feedback** | `bleedModals.js:openFeedbackModal` | Local (`localStorage`) | **Wired** — persists to `midas.feedback.v1` |
| **Develop Mode (`305px`)** | `photoShaderPanel.js:developModeHtml` + `wireDevelopPanel` | Partial (`photoStack`) | **Wired (live CSS filter preview)** — `exposure`, `contrast`, `saturation`, `wb_cat16`, `color_matrix`, `B&W`, `Before/After`, `Soft proof` drive live `#scene.style.filter` and reset on `Reset all`/`Done`/`Cancel`; Develop left sidebar (`Presets / Snapshots / History`) and GPU kernels for Tone Curve / Color Mixer / 3-Way Grading / Geometry / Calibration still need backend |
| **Live RGB Histogram** | `photoShaderPanel.js:wirePhotoTab` | Read-only | **Wired** for image assets (`doc.data.assets`) and node fills (`Mean / Median / SD`) |

## Remaining Backend-Only Items (Require Rust / WebGPU)

1. True WebGPU shaders for `node.transform3d` (extrude/revolve/lighting), `node.warp`, `node.cornerSmoothing` (squircle), and `node.blendIf`.
2. Binary PDF/X-4 encoder and real ICC color profile soft-proofing pipeline.
3. GPU raster pixel pipeline for Brush Studio painting, Liquify, Refine Edge matting, and Pattern Maker tiling.
4. Develop left sidebar (`Presets / Snapshots / History`) and full GPU kernels for Tone Curve / 3-Way Grading / Geometry / Calibration.
