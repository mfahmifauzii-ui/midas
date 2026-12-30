# Midas Rust Plan

Goal: Midas becomes a fast native desktop app with the same capabilities as today (auto design system, auto variables, live Play), built on a Rust core.

**Decision (user, 2026-12-30):** the target is full Rust, as FigCraft is built: the UI moves to egui too, so Phase 7 is decided and Phase 5 is no longer gated on a measurement. Play stays real DOM. The phases still go one at a time, with Midas running after each.

## Target architecture

- **Rust core (`midas-core`):** document model, commands and undo/redo, variables and token resolution, auto design system, layout, geometry and paint.
- **Rust app:** wgpu canvas and egui panels, one surface, built for the web (WASM) and native (Tauri or eframe, decided in Phase 7).
- **Play:** real DOM, so inputs are typeable, buttons have real states and links are real links.
- **Canvas is the source of truth.** Play derives from it.

## What stays JavaScript or TypeScript

"Full Rust" means the editor. These stay, unless the user says otherwise:

- **The server** (`apps/server`, TypeScript): accounts, libraries, MCP, docs site. It moves only for a reason of its own.
- **The exported React code** and every runtime it embeds (`export-sources`): the output is JS/TS by definition.
- **Play's DOM behaviour** (`prototype/*.js`): it runs on real elements and shares code with the export runtimes. Porting it would mean two copies.

## Where the code is today (2026-12-30)

| Part | Lines of JS | Moves in |
|---|---|---|
| `apps/studio/src/engine/midas.js` (document edits, layout, sync, canvas, panels) | 26k | 3, 5, 7 |
| `builder-core/behavior-engine` (schema, tokens, anatomy, codegen, diagnostics) | 15k | 3, 4, 6 |
| `builder-core/templates` (data as JS objects) | 11k | 4 |
| `builder-core/prototype` (Play) | 6k | stays |
| `builder-core` geometry, charts, library, importer | 5k | 3, 5 |
| Rust (`midas-core`, `midas-wasm`) | 1.7k | |

## Principles

1. Strangler: Midas runs, with its tests green, after every stage. No big-bang rewrite.
2. No two implementations: the JS a stage replaces is deleted in that stage (project rule: no shims, no fallback).
3. `midas-core` stays pure Rust. Bindings live in thin crates.
4. Commands in, diffs out. The whole document never crosses the bridge on an edit.
5. Measure before and after every stage, headed, on the four-frame CMS page and the generated Design System.
6. A file saved by JS opens in Rust byte for byte the same after a round trip.
7. FigCraft code may be adapted (MIT OR Apache-2.0) with attribution in file headers and `THIRD_PARTY_NOTICES`. Nothing from its `docs/brand/`.

## Phases

Numbers are kept from the first plan; the **order of work is 3, 4, 5, 7, 6** (egui needs the Rust canvas under it, and the Play compiler gains the least).

| Phase | Scope | Status |
|---|---|---|
| 0 | Rust workspace, WASM bridge, build scripts | Done |
| 1 | Paint model and stroke pipeline | Done (2026-11-13) |
| 2 | Tauri shell | Not active: the code exists, not run for a long time (2026-12-23) |
| 3 | Document model, commands, undo, sync and layout | **In progress**: 3a done, 3b next |
| 4 | Variables, tokens, templates, auto design system | 4a: core built and measured, not wired (2026-12-30); waits for 3b |
| 5 | Canvas renderer (wgpu) and text engine | Not started |
| 7 | Panels in egui | Not started |
| 6 | Play compiler | Not started |

## Phase 0: WASM bridge (done)
- `crates/midas-core` built to WASM by `scripts/build-core.mjs`, before dev, build, test and test:browser.
- Wrapper in `packages/builder-core/src/core/index.js`, loaded once at import.

## Phase 1: Paint and stroke (done)
- Paint types Solid, Linear, Radial, Angular, Diamond, Pattern, Image, Video, with blend and image adjustments (`paint.rs`).
- `stroke_area` (`stroke.rs`): alignment, open paths, dashes, joins, caps, per side. Canvas, Play and SVG export use it.
- Angular and diamond in Play are a raster of the canvas gradient; the SVG export keeps the first stop's colour.
- Left over: text strokes use the browser's `strokeText`; fills still use the layouts in `fills.js`; Play's angular and diamond rasters cost a `toDataURL` per paint and size.

## Phase 2: Tauri shell (not active)
- A thin shell that opens the Midas server in a window; the server keeps accounts, libraries and MCP. Taken up again with Phase 7.

## Phase 3: Document model

The heaviest logic phase. Each stage ships alone.

| Stage | Scope | Done when |
|---|---|---|
| 3a Model (done 2026-12-30) | Typed nodes, pages, variables, components and behaviour data in Rust; load and save | `testing.midas`, the generated Design System and the fixtures round-trip byte for byte; an unknown behaviour version fails with the same error |
| 3b Commands | Every write is a command (set, insert, move, delete, reorder); JS keeps a read mirror updated by diffs | No direct property write is left in `midas.js`; existing tests green |
| 3c History | Transactions, undo and redo from command inverses | The JS history is deleted; agent ops are still one undo step |
| 3d Sync | Component sync, instance overrides, commit scope, driven by the change set | Only changed subtrees are synced; a resize or style edit no longer syncs the whole page |
| 3e Layout | Auto layout, grid, hug and fill; text sizes measured in JS and passed in | Incremental layout of the changed subtree; same geometry as today (parity suites of the touched components) |

### 3a as built (2026-12-30)

- `midas-core` `json` reads and writes JSON as `JSON.parse` and `JSON.stringify` do (number text, escapes, lone surrogates, index keys first). `document` is the typed model: `Document`, `Page`, `Node`, `NodeBehavior`, `Variables`, `Collection`, `Mode`, `Variable`, `DocumentBehavior`. A record keeps unmodelled members, and a member of another type, in place.
- Kept as plain JSON: paints, effects, spans, points, contours, prototype, overrides, vars, varModes, variable values, behaviour props and Custom templates. A stage that reads one types it then.
- `testing.midas`, `scripts/fixtures/*.midas` and a generated Design System (2.8 MB, 3,795 nodes) round-trip byte for byte.
- Refused on load, in the JS words: a `behavior` version that is not 2 (node or document) and a `behavior` that is not an object. The rules that need template schemas stay in `assertBehaviorData` (4b). Rust reports the first version error even where an earlier node has a schema-rule error that JS would report first.
- The studio still loads and saves in JS (no JS deleted yet): the WASM `document_round_trip` exists for the tests only. 3b makes the Rust document the one that is written.
- Time on the generated Design System, Node 24, median of 25 runs: `JSON.parse` + `JSON.stringify` 34 ms; WASM load + save 72 ms (native release: load 41 ms, save 11 ms). This is why principle 4 holds: the whole document never crosses the bridge on an edit.
- Build note: binaryen's `wasm-opt` 108 on the PATH breaks the release build (the module fails to load: `WebAssembly.Table.set`); 123 works, as does a `--dev` build.

Risks: `midas.js` mutates plain objects everywhere, so 3b is migrated by area (geometry, style, text, components), with the mirror read-only for a migrated area. Number formatting must match JS for the round trip.

## Phase 4: Variables and design system

| Stage | Scope | Done when |
|---|---|---|
| 4a Tokens | Variables, modes, aliases, `resolveTokens` with a kept index | Same results on the fixtures; faster than `tokens.js` |
| 4b Templates | Templates become data files (JSON) read by both sides | The export and Play output hashes are unchanged |
| 4c Generator | Anatomy, instances, Auto Fix, diagnostics, Generate Design System, base import | Same document as the JS generator for every template |

### 4a status (2026-12-30): built in the core, not wired

`crates/midas-core/src/tokens.rs` holds the resolver (`Store` built once from the variables, `Template`, `resolve`, `token_value`), with unit tests. It has no WASM binding and no caller; `tokens.js` is unchanged and is still the only implementation the product runs.

Measured headless in Node 24 on a generated Design System (112 templates, 2,328 variables, 186 collections, 959 instances), through a temporary `TokenStore` binding (`new(variables)`, `template(schema)`, `resolve(id, binding, modes)`, JSON text both ways):

| | Time |
|---|---|
| Results against `resolveTokens`, 25,276 calls (every mode combination of each instance, both themes) | 0 differences |
| 959 resolves, JS with a kept index | 59 to 61 ms (about 62 us each) |
| 959 resolves, Rust with a kept store, bridge included, `opt-level = 3` | 25 ms (about 26 us each); 31 to 34 ms at the workspace's `opt-level = "s"` |
| Building the lookups: `indexItems` (JS) | 1.1 ms |
| Loading the store (stringify 450 KB and parse) | 16 ms (`opt-level = 3`), 22 ms (`"s"`) |
| JS with memoised names and a `Map` for alias targets (a reference, not kept) | 45 ms |

The builds were not run through `wasm-opt` (see below).

**Why it is not wired.** Rust is faster only while the store is kept. Nothing tells builder-core when the variables change: the studio mutates them in place, and no variables revision exists. A store would then be loaded per operation, which costs more than it saves:

- A one-layer read (the Behavior panel, a canvas preview, a pinned part) goes from about 1.2 ms to 17 ms.
- Generate code makes 32,457 resolves for the 112 masters, a median of 75 per component. A load pays off from about 450 calls, so loading per component is slower than JS.

**What wiring needs.**

1. 3b: variable writes are commands, so the core's store is updated by diffs instead of reloaded.
2. The canvas and Play's node overrides read variables through `variableValue` and `typographyOf`; they move to the same store in the same stage, so typography has one implementation.
3. `opt-level = 3` for `midas-core`.

Until then a change in `tokens.js`, `typography.js` or `shadowCss` must be made in `tokens.rs` too, or the module deleted.

**Found on the way.** Play (`prototype/dom-tree.js`) calls `previewOf` without an index, so each instance builds `indexItems` again (1.1 ms each, about 1 s for 959 instances). Passing one index per `toDomTree` call would remove that in JS; not changed here.

The CSS and TSX emitters stay in JS and read the Rust model through the mirror. Moving them is a separate decision.

## Phase 5: Canvas renderer

| Stage | Scope | Done when |
|---|---|---|
| 5a Spike | vello against the current atlas approach on one real page, with text (cosmic-text) | A written choice with numbers: frame time, WASM size, text quality |
| 5b Draw | Shapes, paints, effects, masks, images and video | Canvas and Play parity gate green |
| 5c Text | Shaping, line breaking, measuring and editing in Rust, IME included | Same line breaks as Play on the parity cases |
| 5d Tools | Hit testing, selection, guides, handles, pan and zoom with the current feel (the smooth wheel pan included) | The JS renderer is deleted; 60 fps at 5k layers on an integrated GPU |

## Phase 7: Panels in egui

| Stage | Scope | Done when |
|---|---|---|
| 7a Shell | egui app holding the Rust canvas; DOM panels still overlaid | Editing works as before |
| 7b Panels | One at a time: Layers, Design, Behavior, Prototype, Variables, Assets; then menus, pickers, floating windows | Each panel's DOM version is deleted when its egui one passes |
| 7c Home and native | Home, dialogs, shortcuts; decide Tauri or eframe for desktop | No DOM left in the editor |

Play opens as a DOM page over the app. Accepted costs of egui: text input, IME, accessibility and browser-native behaviour are weaker than HTML, and UI browser tests are rewritten.

## Phase 6: Play compiler
- Rust compiles the scene to HTML and CSS and sends incremental patches on edit.
- Behaviour stays CSS pseudo-classes and the JS runtimes.
- Done when entering Play on a 5k-layer file meets the baseline and the parity gate is green.

## Risks

- **Size:** about 57k lines of JS are in scope. The product changes slowly while it moves.
- **Text:** editing and shaping in Rust (5c) is the riskiest single piece.
- **Bridge cost:** large payloads erase the gains; commands and diffs only.
- **WASM size and load time:** egui, wgpu and a text engine are several MB; measured in 5a.
- **Tests:** Rust unit tests do not check pixels. The browser parity gate stays the pixel check.
- **Docker:** the images already build the core; a bigger workspace makes them slower.

## Working rule

One stage at a time. Each gets its own task plan in `docs/superpowers/plans/` when it starts, and this file's status is updated when it ends. `docs/rust-migration-analysis.md` is the earlier study of FigCraft, and `docs/perf-baseline.md` the first numbers (2026-11-13; taken again before 3a).
