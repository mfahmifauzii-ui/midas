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
| 3 | Document model, commands, undo, sync and layout | **In progress**: 3a done; 3b and 3c built in the core, not wired (2026-12-30) |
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
| 3b Commands (core built 2026-12-30, not wired) | Every write is a command (set, insert, move, delete, reorder); JS keeps a read mirror updated by diffs | No direct property write is left in `midas.js`; existing tests green |
| 3c History (core built 2026-12-30, not wired) | Transactions, undo and redo from command inverses | The JS history is deleted; agent ops are still one undo step |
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

### 3b and 3c as built (2026-12-30): in the core and over WASM, not wired

`midas.js` still writes its own objects and has its own `History`; nothing in the product opens a `DocumentHandle`.

- `midas-core` `edit`: five primitives (set, remove, insert, delete, reorder), each with a primitive inverse; commands add a cascading layer delete and a move (parent, place, page). Targets are the document, a page, a layer, a variable or a collection; a property path goes into objects and arrays. Key order follows JavaScript: an existing key keeps its place, a new or re-added one goes last. An id index finds a layer; the `tokens.rs` store takes a changed value in place and is made again after any other variable change.
- `midas-core` `history`: `begin`, `commit`, `cancel`, `undo`, `redo` with the rules of the JS `History` (a step of no change is not kept, a new step drops redo, 40 steps). A failing command takes its whole batch back. A command outside a transaction is a step of its own.
- `midas-wasm` `DocumentHandle` (`openDocument` in `core/index.js`): commands in, diff out, both JSON. `documentMirror` (`core/mirror.js`) applies a diff to plain objects in place.
- Parity: `apps/studio/test/coreCommands.test.js` replays seeded writes against the real `DocumentModel` and `History` cut out of `midas.js`, on `testing.midas` (40 seeds) and a generated Design System: same saved bytes, same commits, mirror equal to the core, and undo all gives the first bytes back. The writes are the model's operations, not the editor's commands (grouping, sync, layout).
- One difference, on purpose: a JS restore writes a page's `nodes` last, moves the document's `behavior` to the end and adds `thumbnailId` and `guideStyles`; the core's undo gives the exact bytes.
- Not modelled: `DocumentModel.remove` also claims a content slot and prunes guides (the caller's commands); `add` and `touch` stamp `version`, which is saved (the caller sends it).

Cost per command on a generated Design System (2.8 MB, 3,795 layers, 2,328 variables), Node 24, `opt-level = "s"`, wasm-opt 123, median, with JSON both ways and the mirror update:

| Command | Time |
|---|---|
| set one layer property | 0.013 ms |
| begin + set + commit | 0.013 ms |
| set 100 layers in one call | 0.64 ms |
| set a variable value | 0.04 ms |
| insert a layer | 0.10 ms |
| reorder a layer | 0.54 ms |
| delete a layer / a master with its layers | 1.1 / 1.2 ms (the undo of the latter 0.47 ms) |
| undo of one property | 0.01 ms |
| open / save the whole file (load and save only) | 49 / 20 ms |

### Write sites in `midas.js` (inventory, 2026-12-30)

Counted with `@babel/parser`: assignments, `delete`, mutating array calls, `Object.assign` and `doc.add`/`doc.remove` whose target looks like document data (a member of the Rust model, or under `overrides`, `vars`, `varModes`, `behavior`, `values`, `assets`, `fonts`). It is a heuristic: it can count an object that is not in the document yet (most of the `.fig` import, which builds one) and it misses writes through an alias with another name. The real total is of this size, not this number. The `app.js` section is lines 9355 to 16599 (document edits, gestures, keyboard, panels).

| Section of midas.js | writes | assign | delete | array | Object.assign | doc.add/remove | touch | transaction |
|---|---|---|---|---|---|---|---|---|
| app.js | 472 | 353 | 21 | 24 | 18 | 56 | 137 | 55 |
| Figma (.fig) import | 212 | 194 | 10 | 7 | 1 | 0 | 0 | 0 |
| W/H sizing dropdown, min/max, gap dropdown | 49 | 23 | 11 | 15 | 0 | 0 | 7 | 5 |
| Selection colors: every solid colour used by the selection (and what is inside it), grouped; edit or bind them all at once | 40 | 31 | 5 | 2 | 2 | 0 | 9 | 9 |
| autolayout engine | 37 | 29 | 4 | 0 | 4 | 0 | 0 | 0 |
| auto layout: UI + commands | 37 | 32 | 2 | 2 | 1 | 0 | 8 | 8 |
| variables | 31 | 15 | 14 | 2 | 0 | 0 | 6 | 5 |
| plugins | 31 | 23 | 0 | 4 | 2 | 2 | 6 | 7 |
| components + instances | 29 | 22 | 6 | 1 | 0 | 0 | 0 | 0 |
| variables: JSON import / export (Figma "variables to JSON" shape) | 26 | 18 | 2 | 5 | 1 | 0 | 0 | 0 |
| Add instances window (for slots) | 25 | 18 | 2 | 0 | 0 | 5 | 12 | 16 |
| component properties: text, boolean, instance swap, slot + nested instances | 24 | 20 | 2 | 1 | 1 | 0 | 19 | 15 |
| fills (multiple, Figma-style) | 22 | 11 | 7 | 4 | 0 | 0 | 10 | 5 |
| variants (component sets) | 22 | 19 | 0 | 3 | 0 | 0 | 2 | 3 |
| Design System bundle | 21 | 11 | 0 | 3 | 2 | 5 | 2 | 1 |
| library components: the file holds references; the components come from the library's snapshot, in memory only | 17 | 13 | 1 | 3 | 0 | 0 | 3 | 4 |
| find & replace (Figma-style) | 17 | 15 | 2 | 0 | 0 | 0 | 2 | 2 |
| paste from Figma | 16 | 13 | 0 | 0 | 1 | 2 | 5 | 3 |
| typography on text nodes: the Design panel row (attach, detach; the fields are read-only while a style is attached) | 15 | 11 | 3 | 0 | 1 | 0 | 3 | 1 |
| Figma-style fill rows: hex field with variable search, and the color picker window | 14 | 9 | 3 | 2 | 0 | 0 | 8 | 8 |
| libraries: publish this file, use another file's components and variable collections | 14 | 10 | 1 | 2 | 1 | 0 | 0 | 3 |
| home / file library | 11 | 10 | 0 | 1 | 0 | 0 | 0 | 0 |
| variables: full window, groups, details + scope | 9 | 6 | 3 | 0 | 0 | 0 | 0 | 0 |
| frame presets | 9 | 9 | 0 | 0 | 0 | 0 | 2 | 2 |
| stroke section (laid out like Fill) | 8 | 6 | 2 | 0 | 0 | 0 | 4 | 4 |
| drag into / out of frames | 6 | 1 | 1 | 4 | 0 | 0 | 2 | 0 |
| effect variables (composite values: one variable holds a whole shadow / blur stack) | 5 | 4 | 0 | 1 | 0 | 0 | 1 | 1 |
| set as thumbnail | 4 | 3 | 1 | 0 | 0 | 0 | 0 | 1 |
| appearance: independent corners | 3 | 2 | 1 | 0 | 0 | 0 | 1 | 1 |
| fill reordering | 3 | 1 | 0 | 2 | 0 | 0 | 1 | 1 |
| images for Figma pastes | 3 | 2 | 0 | 0 | 1 | 0 | 1 | 0 |
| effects (drop/inner shadow, layer blur, background blur, glass) | 2 | 2 | 0 | 0 | 0 | 0 | 4 | 3 |
| ruler guides | 2 | 2 | 0 | 0 | 0 | 0 | 0 | 0 |
| template parts: the part generator (builder-core) builds every master and its parts; these actions are its only callers | 2 | 1 | 0 | 0 | 0 | 1 | 3 | 2 |
| constraints + float | 1 | 1 | 0 | 0 | 0 | 0 | 1 | 1 |
| renderer.js | 1 | 1 | 0 | 0 | 0 | 0 | 0 | 0 |
| Google Fonts (all families) | 1 | 1 | 0 | 0 | 0 | 0 | 1 | 0 |
| Total | 1241 | 942 | 104 | 88 | 36 | 71 | 260 | 166 |

Also writing document objects, outside `midas.js`: `behavior-engine/template-master.js`, `auto-fix.js`, `panel.js`, `bind-tokens.js`, `instance-props.js`, `base-tokens/importer.js`, `templates/input-family.js`, `apps/studio/src/engine/play.js` and `iconSet.js` (some of them on copies).

### Why not wired, and the migration plan

A part-migrated editor has two states, and the core's is stale after the first direct write. So the writes are moved first and the owner is switched after, in one step.

1. **A write API in JS, JS still the truth.** `doc.set(target, path, value)`, `unset`, `insert`, `delete`, `reorder`, `move`, in the command vocabulary, writing the plain objects as today. Each area can move alone and ship: variables (and the JSON import), geometry and auto layout UI, fills, stroke and effects, text and typography, then components, slots and sync, then plugins, paste and `app.js`. builder-core functions that mutate layers return their writes instead.
2. **A guard that finds the leftovers.** In tests, wrap the document in a `Proxy` that throws on a write outside the API, and run the unit and the touched browser suites. An area is done when the guard is quiet.
3. **Switch the owner, one commit.** The write API sends commands to a `DocumentHandle` and applies the diff to the mirror; `History`, `snapshot`, `restore` and `pageJson` are deleted. Agent ops stay one transaction.

### Migration progress (step 1 and 2 of the plan)

`apps/studio/src/engine/documentWrites.js` is the write API, mixed into `DocumentModel`: `set`, `unset`, `assign`, `override` (an instance's override entries), `mutate` (a builder-core function that writes a layer in place, applied as top-level `set`/`unset`), and the order commands `reorder`, `place`, `arrange`, `append`, `discard`, `transfer` (the core's `reorder`, `insert`, `delete`, `move`; `add` and `remove` are the document's own). `unset` of an array element splices it out, as the core's `remove`. The guard is test-side: `test/helpers/writeGuard.js` wraps layers and page lists in a Proxy that throws on a direct write, `test/helpers/gestureReplay.js` runs the real functions cut out of `midas.js` over them (`test/geometryWrites`, `textWrites`, `structureWrites`, `styleWrites`, `componentWrites`), and `test/browser/geometry-edit`, `style-edit` and `structure-edit` edit with a real pointer and keyboard. Members that start with `_` (`_drag`) are gesture markers, written directly. Not every command is a core command yet: a few writes replace a whole array or object (`fills` on add, `radii`, `vars`), which the core takes as one `set`.

| Area | Moved (2026-12-30) | Left |
|---|---|---|
| Geometry | pointer gestures (move, resize, rotate, create, line end, arc), release, panel values (`setProperty`, with `hugText`), path box, nudge, align, distribute, flip, rotate 90, frame preset and orientation, paste here, `constrainChildren`, `setFromMatrix`, agent-op move and resize; vector point and handle drags, plugin API properties and resize, text inserted at the centre, imported images arranged, duplicate beside (2026-12-31) | layout engine (derived: unrecorded apply) |
| Structure | drop and reparent, drag and arrow reorder, front/back/forward/backward, group, ungroup, unframe, frame selection, paste and duplicate placement, instantiate placement, boolean ops, layer panel drop, auto layout on/set/off, size, gap and collection menus, variant mode, section moves, plugin `appendChild`, instance structure sync | `cloneNodes`, `pasteNodes` and `instantiate` writes on copies before `add` (not in the document yet), Figma paste and file import (on copies before `add`) |
| Text | canvas text editing, text props, typography attach/detach/pick, font, search and replace, variable binding and unbinding, `writeBound`, plugin `characters` | variables window edits (variables are not layers) |
| Style | fills, gradient stops (picker and canvas handles), reverse, rotate, pattern/crop/video/image fill, stroke paint, `toggleStroke`, sides and weight, effects, corners, selection colors, `setPaint` | the measured natural size (`noteNaturalSize`, derived), image assets (document-level) |
| Components | create component, slots, component properties and their defaults, variants, instance swap, detach, reset and push overrides, override marking, master-to-instance sync and constraint layout, instance behavior writes, masks, rename, hide, lock, change kind; (2026-12-31) the box syncs, Generate Design System and Auto Fix; a builder-core function that writes layers runs on copies (`mutate`, `mutateAll`; `bindTokens`, `writePlan`) | Figma import and library snapshots (on copies or in memory) |
| Prototype | every interaction edit and the scroll behavior | flow start and frame overlay settings written by builder-core plans |
| Pages, guides | (2026-12-31) page add, delete, duplicate, rename, move and switch (`addPage`, `removePage`, `arrangePages`), ruler guides | the temporary page switches that read another page (view state), library and thumbnail pages (never saved), Figma import pages |

Checked in a browser after the last change (2026-12-30): 33 tests of 19 editing files, 32 pass in one run; the `bind-fixes` spinner size check failed once by measuring the turning spinner's box and passes alone. `structure-edit` and `style-edit` give the same layers as the pre-migration `midas.js` (07b388a1). Pages, guides, vector points and the plugin API (2026-12-31): `test/pageWrites`, `test/pluginWrites`, `test/browser/page-edit` and `vector-edit` pass. `test/designSystemWrites` runs Generate Design System over a guarded document; its document is byte for byte the one of the `midas.js` before the move (ids aside). Undo still works from the snapshot history; the writes do not yet build an inverse.

To settle in the core before step 3:

- **Derived writes.** `scene()` runs variables, constraints and layout, which write layers outside any transaction and outside the change record. Built in the core (2026-12-30): `History::apply_unrecorded` (`applyUnrecorded` on the handle) sets, removes and inserts with no step; the studio does not call it yet.
- **Pages that arrive late** (lazy open) use the unrecorded insert. **Library copies** (in memory, never saved) must stay out of the core or out of its save. Not built.
- **What the core opens.** `DocumentModel.parse` changes the file (`node()` defaults, cleaned points, `tokens`, `cleanVariables`), so the handle opens the parsed document's text, not the file's.
- **`undefined`.** An assigned `undefined` keeps the key's place in JS and is not saved; a command has no `undefined`. Those sites become `unset`, after checking that none is written again expecting its old place.
- **`assets` and `fonts`** are part of a JS step; as properties their large strings are cloned into the inverses.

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

**Why it is not wired.** (The core now keeps its store current across commands, see 3b; the studio does not send it any yet.) Rust is faster only while the store is kept. Nothing tells builder-core when the variables change: the studio mutates them in place, and no variables revision exists. A store would then be loaded per operation, which costs more than it saves:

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
