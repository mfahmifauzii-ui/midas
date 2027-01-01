# Agent instructions

## Principles

- Canvas is the source of truth; Play derives from the node tree; every component follows antd (props, variants, states, slots, behaviour, look, examples) except tokens, Modula components included (2026-12-23, `docs/prioritas-p0-p3.md` section 0).
- Values come from variables (Primitives → Semantic), never copied from elsewhere.
- Hug/fill/fixed sizing is owned by the node; the engine writes it only to fix an axis bound to a variable (`fixBoundAxes`, read through `sizingOf`/`ownSizingOf`: a bound width or height is fixed in every mode, never hug or fill).
- The engine is generic and schema-driven; no per-component code in the engine.
- Strict: no legacy, no migration shims; old files are regenerated.
- Source of truth for decisions is `docs/behavior-spec.md`; it wins over the plan.
- Plan: `docs/midas-v2-plan.md` (finished work: `docs/midas-history.md`, backlog: `docs/midas-backlog.md`). Component order and levels P0 to P3: `docs/prioritas-p0-p3.md`. Parity rules: `docs/parity.md`.
- Priority (2026-12-11, P0 closed 2026-12-14; Spacing, Radius, Border, Shadow and Icon Size are variables, not separate collections): P0 must be complete before P1 is generated. Motion P0 data is in (`Motion` in `ant-map.json`, collections Motion Duration and Motion Easing, tokenKinds `duration` and `easing`); Button and Dialog use it (Dialog: `motion.enter`/`exit`, 2026-12-13).
- Overlay layers (2026-12-13): the `Z-index` collection (`z-dropdown` to `z-tooltip`, then `z-message` and `z-notification` above it as antd stacks them, 2026-12-24, `ZIndex` in `ant-map.json`) is read by engine rules as `var(--z-...)` and written to `:root` by `zRootCss`; never a z-index literal in a rule (the stack of a box's own children is the one exception: `rootReverseZ`, and a joined box's item that is on, `z-index: 1` inside a box that is `isolation: isolate`). A template's entrance is `motion.enter` (keyframe from declarations, played when the root is drawn); open and close stay the overlay's.

## Token budget

- Look up code with graphify first: `graphify def|callers|callees|outline|tests|section`; `graphify query` for broad questions. Never read `graphify-out/graph.json`; read `GRAPH_REPORT.md` only for a broad architecture review.
- Never read `apps/studio/src/engine/midas.js` (1.5 MB) or any file over 100 KB whole: read at most about 150 lines around a graphify or Select-String hit.
- Search `docs/decisions.md`, `docs/behavior-spec.md` and `docs/prioritas-p0-p3.md` by keyword; do not read them whole.
- Keep command output small: filter it (`Select-Object -First`, `Select-String -Context`), run the one test file you changed rather than whole suites while iterating, and print only failures.
- Use subagents and the code-review skill once at the end of a stage, not per edit.
- After code changes run `graphify update .` (AST only, free).

## Permanent rules

- Repeated component mistakes (a state that changes only an attribute, arrows not muted at the ends, a bound `size` on a row that should fill, a popup list drawn on the canvas with a gap): `docs/component-recipe.md`, section Repeated mistakes. Read it before building or re-checking a template; add to it when the user finds a mistake that has happened before.

- Not a released product. No backward compatibility, migrations, legacy fallbacks, deprecated aliases, compatibility shims, or "old behavior" branches.
- Delete any function, type, field, or file that does not fit the current plan. No dead code, commented-out code, or unused exports.
- All Behavior data lives under one `behavior` key with a `version` field. Files without `behavior` data open normally, even if they contain components. Files whose `behavior` version/shape mismatches must fail to open with a clear explicit error. Never repair or partially load.
- Templates are data; engine logic stays out of templates.
- A function a React export embeds is never read by `toString()` at run time (the studio minifies builder-core): its text comes from the generated `behavior-engine/export-sources.js`. After changing one, run `node scripts/build-export-sources.mjs` and commit it; `export-sources.test.js` and `minifiedExport.test.js` guard it.
- Source of truth for decisions is `docs/behavior-spec.md` (68 KB): read only the sections the task touches (`graphify section "<heading>"` or `Select-String`), never the whole file. Update its Status section when a stage finishes.
- Workflow per stage: plan briefly, confirm seams, implement with `tdd`, run `code-review`, fix findings, then `handoff`.
- Do only what is asked; no extra features.


## Decisions

Engine decisions and the work queue live in docs/decisions.md. Search it by keyword; never read it whole.

## Code map

- Layer writes in `midas.js` go through the document write API (`apps/studio/src/engine/documentWrites.js`: `set`, `unset`, `assign`, `override`, `mutate`, order commands), never `n.x =`; a builder-core function that writes layers runs on copies (`doc.mutate`/`mutateAll`); replay tests over guarded layers enforce it (`test/*Writes.test.js`, Generate Design System included: `studioReplay(..., { guarded: true })`; what is left: `docs/midas-history.md (Migrasi Rust)`, Migration progress).
- Button template: `packages/builder-core/src/templates/button.js`. Engine: `packages/builder-core/src/behavior-engine/` (`codegen.js`, `preview.js`, `anatomy.js`, `icon-slot.js`, `display.js`).
- Play DOM: `packages/builder-core/src/prototype/dom-tree.js` (`renderButton` plus codegen stylesheet). Panel: `apps/studio/src/engine/behaviorPanel.js`.
- An instance prop write is one plan: `planInstanceEdit` (`behavior-engine/instance-edit.js`: next behaviour, box-sibling deselect, placeholder use). `setInstanceValueTo` in midas.js only applies it in one transaction; box scope lives in the engine. The layer kind of each anatomy op is `syncOpKindOf` (`behavior-engine/sync-ops.js`), applied by `syncInstance`. A multiline control's min and max height is `multilineLayerBounds` (display.js), which reads a ratio line height at the font size.
- Raster atlas (WebGPU text and vector shapes): `apps/studio/src/engine/midas.js` `Atlas.tilesFor`. A layer larger than the atlas is rastered in tiles (`tileGrid`), so it stays sharp; while the zoom moves a layer keeps its last raster, and sharp rasters are made within a per-frame budget. Rasters are keyed by content (`contentKeyOf`), so identical layers share one raster.
- Button variable fixture: `scripts/button-model.mjs` (gap per Size mode 4/6/8/8/10, mirroring the production ladder).

## Known issues

- Desktop shell (not active, not run for a long time as of 2026-12-23; `src-tauri`, `npm run dev:desktop` / `build:desktop`; scripts/desktop.mjs loads vcvars64): frameless window with a title bar that is the tab strip (`dist-shell/chrome.html`, webview `chrome`, Home is `home` and never closes); tab webviews are children of the window (Tauri `unstable`); tabs.rs runs every webview change on one worker thread. The tab context menu is its own window (`dist-shell/tabmenu.html`, label `tab-menu`), since a child webview cannot draw outside the strip. There is no native menu: the studio logo (desktop only, `apps/studio/src/desktop/appMenu.js`) is the menu, and its app commands go through `midas:app-command`. The server URL change restarts the app (runtime capabilities cannot be removed). Play is a tab next to its source and flushes pending saves first. Paste from the menu reads the clipboard through the clipboard plugin (WebView2 refuses `execCommand('paste')` outside a key press).

- The Behavior panel's Text|Icon segmented control and the Input prefix/suffix rows are covered by unit tests only; they have not been looked at in a browser. `affix.browser.test.mjs` was edited to the new rows and not run.

- Strict parity (browser): passes at the 0.5 px gate (`LOOSE_PX`) on 2026-11-24 with Docker running; the earlier 1.2 px tolerance is gone. Button's outline is the root box (`outlineFromBox`: width and height from the boxes), not the pixel edges (`edgeCheck` moves 0.7px with sub-pixel position while the boxes agree within 0.02px); Input's outline is skipped at rest (transparent). Other suites still use `edgeCheck`.
- The strict pixel share must not include the open Play view menu: `playTree` closes it with Esc before the shot (a menu left open covered the Input's right end and read as 8% difference).
- The browser harness reuses any server already listening on 4000/5174, so a stale `test:browser` run (or its servers) shares the database with the next run and makes it flaky (timeouts, a "changed somewhere else" dialog). Stop stale runs before a baseline. Browser DevTools unchecking a declaration comments it out in the style attribute and is not a product bug.

- Fase 0 browser verification (canvas, Play, codegen in a real React project) not done — no browser automation.
- The roadmap names `strokeStrategyOf`/`rootLayoutOf`/`labelLayoutOf` and a `both` placement: none exist in code; if wanted, they are new features, not fixes.
- Wave colour is the variant's strong colour (solid bg, outlined/dashed border, filled and text fg); the spinner is antd's quarter arc (LoadingOutlined geometry, 1.5px stroke, sweep 25%), and a part with `spin` turns in Play only (the codegen export draws the arc at rest, sized by its display `size` token; a width set by hand on the part layer wins over the template default everywhere, like any user stroke style).
- Single border element: each Button/Input root draws its border and carries its fill on the host itself, in Play and export (no `::before`, no fill-clip layer); the corner halo risk is accepted. Unbound custom dash/gap, or a round/square cap, uses an SVG overlay, and then the host draws none. An absent gap follows the dash; clearing Gap deletes the key.
- Border width is a variable: the Button/Input root stroke binds `strokeWidth` to `border-width` (`Semantic/lineWidth`, 1), so the designer changes it through the variables, never a literal; the focus ring derives from `outline-width` (`Semantic/controlOutlineWidth`, 2).
- Outline/ring/wave: `outline-color` is always 0% at rest (alias to Semantic `outlineTransparent`, itself a 0% Primitive derive); `outline-color-active` is the interaction colour. The outline width includes the border: the ring starts back at the border's inner edge (an inside stroke), so the visible ring is width minus border with no gap (the `outline-width` token, `outline: { offset: 0 }`, the engine emits `outline-offset: -border` from the resolved binding, `outline: none` when the border spans the width, `outline-swallowed` warns); never drawn on canvas (the canvas preview only recolors fill/stroke), no panel controls. Ring (`:focus-visible`) and wave (click, `data-wave-on`) are DOM-only behaviors configured by schema `interaction`.

- The Docker builds (`Dockerfile`, `Dockerfile.coolify`) build the Rust core in a `core` stage (`rust:1.97`, `binaryen` from apt for `wasm-opt`, wasm-pack 0.15.2) and copy `pkg` into the build stage, so the npm pre-hooks skip it; `.dockerignore` drops any local `pkg` and `target`.
- `icon-button-wave` pins full-output hashes of the Button and Input exports: after any export change, verify the delta is only the intended channel and repin (last repin: Gradient/Pattern per-instance channel plus typed serializers).
## Antrean
## Maintenance

- Before finishing a change that introduced or confirmed a rule, a file location, or a known issue, add 1 to 3 lines to docs/decisions.md (or Known issues here). Replace outdated lines instead of appending. Keep AGENTS.md under 20 KB: only principles, active rules, code map, known issues.
- Layer writes (2026-12-30, docs/midas-history.md (Migrasi Rust)): in a migrated area (geometry, fills, effects, corners; the list is in the plan) `midas.js` writes a layer through `doc.set`/`unset`/`assign` only (`documentWrites.js`), never `n.x = ...`; `geometryWrites.test.js` runs those functions over guarded layers.
- Editor chrome icons: every glyph is `icon(name, size)` from `apps/studio/src/engine/uiIcons.js` (Lucide, 24 units, stroke 1.75). No inline 16-unit SVG in `midas.js`; the filled boolean-op glyphs (`MENU_ICONS`) are the one exception.

## UI conventions

- Reuse the shared panel primitives (the classes in `apps/studio/src/styles.css`: `inspector-section`, `section-heading`, `cmp-props` / `cmp-prop2` / `cmp-ctl`, `cmp-input`, `vsw`, `empty-state`, `small-label`, `badge`). Do not write one-off styles for a panel.
- Spacing, sizes and typography come from the shared classes and tokens in `styles.css`. Do not add literal values to a panel's markup.
- No browser-default list styling. Do not use `<ul>` or `<li>` in a panel; use label rows.
- One title per panel. The tab names the panel; section headers use the `section-heading` style.
- Every prop is a label beside its control (`cmp-prop2`), the same as the Design panel's instance props. A `cmp-prop2` row is one line: the label column is 100px and the label is `nowrap` with ellipsis (full name in `title`), never wrapped; a slot row's count pill (`cmp-slot.add`) is `flex: 1; min-width: 0` with a nowrap ellipsis count and no slot icon of its own (the row label has it).
- Any UI change is verified visually: take a screenshot of the changed state next to the Design panel for the same selection before reporting it done.

## Agent skills

### Issue tracker

GitHub Issues in `mfahmifauzii-ui/midas`, via the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Domain docs

Single-context: `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.
