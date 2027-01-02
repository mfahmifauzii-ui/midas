# Bleed UI Parity & REA Functional Gap Audit

Status per **2027-01-02** after aligning Midas Studio (`apps/studio`) with Bleed (`anomalyco/bleed`) in tokens, layout, icons (Lucide), popovers, dialogs, and controls.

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
- **Code audit**: `npm run audit:ui` → `0 issues found.`; `npx --workspace apps/studio vite build` → clean; `photoHud.test.js` → `3/3 pass`.

## REA Audit: UI Controls Without Engine / Renderer Backend

The table below lists every UI control/dialog that is visually complete and mounted in `apps/studio/src/engine/`, distinguishing what **writes real document state (`doc.set`)** vs what is **UI-only / toast-only** (no WebGPU/raster/export engine behind it yet).

| Area | File & Symbol | State Write (`doc.set`) | Renderer / Engine Status |
|---|---|---|---|
| **3D Extrude / Revolve / Material / Light** | `bleedPopovers.js:open3DPopover` | Yes (`node.transform3d`) | **Missing** — `midas-render` has no 3D mesh/extrude/revolve/lighting shader |
| **Vector Warp & Distort** | `bleedPopovers.js:openVectorWarpPopover` | Yes (`node.warp`) | **Missing** — no live Bezier deformation in renderer |
| **Blend If** | `bleedPopovers.js:openBlendIfPopover` | Yes (`node.blendIf`) | **Missing** — no luminance ramp compositing shader in WebGPU |
| **Corner Smoothing (squircle)** | `bleedPopovers.js:openCornerSmoothPopover` | Yes (`node.cornerSmoothing`) | **Missing** — renderer draws circular radius only |
| **Color Management (ICC / TAC / CMYK)** | `bleedDialogs.js:openColorDialog` | No (toast only) | **Missing** — no ICC soft-proofing GPU pipeline or plate separation |
| **Prepress & PDF/X-4 Export** | `bleedDialogs.js:openPrepressDialog` | No (`doExport('PNG', 2)` fallback) | **Missing** — no binary PDF/X-4 writer, bleed box, or printer marks |
| **Photo HUD (`#photo-top-bar`)** | `midas.js` (`#photo-top-bar` listener) | Partial (Boolean/Scale/Tool switch wired) | **15 toast-only branches**: `select-subject`, `crop-reset`, `crop-ratio:*`, `liquify-reset`, `sel-invert`, `sel-feather`, `sel-clear`, `sel-mask`, `sel-fill`, `sel-inpaint`, `sel-save`, `grad-type:*`, `grad-reverse`, `scale:1x/2x`, `remove-bg` (bridge init only) |
| **Refine Edge** | `photoPanels.js:openRefineEdgeModal` | No (toast only) | **Missing** — no matting/feather raster engine |
| **Layer Styles** | `photoPanels.js:openLayerStylesModal` | No (toast only) | **Missing** — no Bevel/Satin/Glow/Overlay raster compositing |
| **Brush Studio** | `photoPanels.js:openBrushStudioModal` | No (toast only) | **Missing** — no tile-based raster brush engine |
| **Stroke Selection** | `photoPanels.js:openStrokeSelectionModal` | No (toast only) | **Missing** — no pixel selection mask stroke |
| **Recolor Artwork** | `vectorPanels.js:openRecolorModal` | No (toast only) | **Missing** — no multi-node color remap pass |
| **Pattern Maker** | `vectorPanels.js:openPatternMakerModal` | No (toast only) | **Missing** — no tile/brick/hex pattern generator |
| **Vector Swatches / Paths Panels** | `vectorPanels.js:vectorSwatchesHtml`, `vectorPathsPanelHtml` | — | **Unmounted** — exported helpers not yet imported in `midas.js` |
| **Glyphs Browser** | `vectorPanels.js:openGlyphsModal` | Yes (`setProperty('text', ...)`) | Wired for selected text layers |
| **Batch Rename** | `bleedModals.js:openBatchRenameModal` | Yes (`doc.set(n, 'name', ...)`) | Wired |
| **Edit Code Layer** | `bleedModals.js:openEditCodeLayerModal` | Yes (`doc.set(n, 'codeHtml', ...)`) | Wired (no live sandbox preview) |
| **Import HTML / Import Tokens / Missing Fonts / Feedback** | `bleedModals.js` | No (toast only) | **Missing** — parsers, font substitution, and feedback endpoint not wired |
| **Develop Mode (`305px`)** | `photoShaderPanel.js:developModeHtml` | Partial (`photoStack` reset) | **Missing** — Develop left sidebar (`Presets / Snapshots / History`), canvas split-screen `Compare`, live ICC `Soft Proof`, and GPU kernels for Tone Curve / Color Mixer / 3-Way Grading / Geometry / Calibration |
| **Live RGB Histogram** | `photoShaderPanel.js:wirePhotoTab` | Read-only | Wired for image assets (`doc.data.assets`) and node fills (`Mean / Median / SD`) |

## Next Implementation Priorities (Engine Wiring)

1. Mount `vectorSwatchesHtml` and `vectorPathsPanelHtml` in Vector mode (`midas.js`).
2. Wire `openImportTokensModal` to existing token/variable JSON importer and `openMissingFontsModal` to actual font scan.
3. Build real canvas rendering for `node.cornerSmoothing`, `node.warp`, `node.transform3d`, and `node.blendIf`.
4. Implement Develop left sidebar (`Presets / Snapshots / History`) and canvas split-screen `Compare`.
5. Implement PDF/X-4 export and non-destructive GPU pixel pipeline for Photo tools.
