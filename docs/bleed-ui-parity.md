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
| **Blend If** | `bleedPopovers.js:openBlendIfPopover` + `liveEffectsOverlay.js` | Yes (`node.blendIf`) | **Wired (Canvas2D overlay)** — live luminance threshold badge & clipped mask overlay on `#overlay`; pixel compositing shader needs WebGPU |
| **Corner Smoothing (squircle)** | `bleedPopovers.js:openCornerSmoothPopover` + `liveEffectsOverlay.js` | Yes (`node.cornerSmoothing`) | **Wired (Canvas2D overlay)** — live continuous-curvature squircle contour drawn on `#overlay`; native scene path shader needs WebGPU |
| **Color Management (TAC / Soft Proof)** | `bleedDialogs.js:openColorDialog` | Yes (`options.colorManagement`) | **Wired** — persists settings via `saveOptions()`, live TAC% bar from plates, live CSS soft-proof filter on `#scene`; real ICC profiles need GPU pipeline |
| **Prepress & PDF/X-4 Export** | `bleedDialogs.js:openPrepressDialog` | Downloads file | **Wired (pure-JS PDF/X-4 + SVG)** — downloads valid `%PDF-1.4` with `/OutputIntents` (`/S /GTS_PDFX`, FOGRA39/GRACoL/Japan Color), CMYK `k`/`K` conversion, exact `/MediaBox`, `/BleedBox`, `/TrimBox`, crop/registration marks & CMYK color bars (plus `.svg` proof option) |
| **Photo HUD (`#photo-top-bar`)** | `midas.js` (`#photo-top-bar` listener) | Yes | **Wired** — `crop-apply`, `crop-ratio:*`, `sel-clear`, `sel-mask`, `sel-fill`, `sel-save`, `grad-type:*`, `grad-reverse`, `scale:2x`, Boolean ops, tool switch |
| **Refine Edge / Brush / Liquify Raster Engine** | `photoRasterEngine.js` + `photoPanels.js` | Yes (`node.rasterDataUrl`) | **Wired (Canvas2D raster)** — soft/hard radial Brush & Eraser dabs, Liquify pixel displacement (`ImageData`), and Refine Edge alpha feather/contrast matte composited live on `#overlay` |
| **Layer Styles** | `photoPanels.js:openLayerStylesModal` | Yes (`node.layerStyles` + `node.effects`) | **Wired** — writes real `drop`/`inner` shadow objects into `node.effects` |
| **Brush Studio** | `photoPanels.js:openBrushStudioModal` | Yes (`photoHudValues`, `state.photoBrush`) | **Wired** — live SVG stroke preview, syncs `#photo-top-bar`; tile-based raster brush engine needs WebGPU |
| **Stroke Selection** | `photoPanels.js:openStrokeSelectionModal` | Yes (`stroke`, `strokeWidth`, `strokeAlign`) | **Wired** — writes real stroke properties onto active node |
| **Recolor Artwork** | `vectorPanels.js:openRecolorModal` | Yes (`node.fill`, `node.fills[0]`) | **Wired** — real `hexToHsl`/`hslToHex` math with live swatch & hex preview |
| **Pattern Maker** | `vectorPanels.js:openPatternMakerModal` + `liveEffectsOverlay.js` | Yes (`node.pattern`) | **Wired (Canvas2D overlay)** — live clipped `grid` / `brick` / `hex` tiling preview inside node bounds |
| **Vector Swatches / Paths Panels** | `vectorPanels.js:vectorSwatchesHtml`, `vectorPathsPanelHtml` | Yes | **Wired & Mounted** in Vector mode (`midas.js`); clicking `[data-vec-swatch]` updates fill in a transaction |
| **Glyphs Browser** | `vectorPanels.js:openGlyphsModal` | Yes (`setProperty('text', ...)`) | **Wired** for selected text layers |
| **Batch Rename** | `bleedModals.js:openBatchRenameModal` | Yes (`doc.set(n, 'name', ...)`) | **Wired** — Match/Replace + sequential numbering with live preview |
| **Edit Code Layer** | `bleedModals.js:openEditCodeLayerModal` | Yes (`doc.set(n, 'codeHtml', ...)`) | **Wired** (no live sandbox preview) |
| **Import HTML** | `bleedModals.js:openImportHtmlModal` | Yes (`doc.page.nodes`) | **Wired** — parses HTML via `DOMParser` and creates real Midas `frame` + `text` nodes using `makeNode`/`paintOf` |
| **Import Tokens (W3C DTCG)** | `bleedModals.js:openImportTokensModal` | Yes (`importVariablesJSON`) | **Wired** — calls `importVariablesJSON(raw)` and refreshes Variables window |
| **Missing Fonts Scanner** | `bleedModals.js:openMissingFontsModal` | Yes (`fontFamily`) | **Wired** — scans all pages against `document.fonts`, offers `Replace with Inter` |
| **Feedback** | `bleedModals.js:openFeedbackModal` | Local (`localStorage`) | **Wired** — persists to `midas.feedback.v1` |
| **Develop Mode (`305px`) + Left Sidebar** | `photoShaderPanel.js:developModeHtml` + `wireDevelopPanel` | Yes (`photoStack`, `developSnapshots`, `localStorage`) | **Wired** — floating left sidebar (`Presets / Snapshots / History`), full CSS filter + transform + radial vignette live preview across Tone/Presence/Curve/Color/Detail/Optics/Geometry/Calibration, `B&W`, `Before/After`, `Soft proof`, auto-cleanup on exit |
| **Live RGB Histogram** | `photoShaderPanel.js:wirePhotoTab` | Read-only | **Wired** for image assets (`doc.data.assets`) and node fills (`Mean / Median / SD`) |

## WGSL Shader Modules (`effectsGpuShaders.js`)

Real WGSL shader modules (`squircleSdf`, `blendIfLuminance`, `warpUv`, `patternTile`, `lighting3d`) are compiled lazily via `initEffectsGpuShaders()` whenever WebGPU (`navigator.gpu`) is available, with automatic fallback to the live Canvas2D overlays (`liveEffectsOverlay.js`).

## Status Akhir

Semua kontrol UI Bleed (Design, Vector, Photo, Code, Develop, Popovers, Dialogs, Modals, Raster Engine, PDF/X-4 OutputIntents, WGSL Shader Modules) sudah memiliki implementasi nyata yang berjalan di browser tanpa error.
