# Bleed Parity Plan — Breakdown Fitur & UI Lengkap

Tanggal: **2027-01-02**. Dokumen ini adalah hasil audit penuh terhadap [`anomalyco/bleed`](https://github.com/anomalyco/bleed) (~285k LOC, bahasa Blood → WASM + native desktop) dibandingkan dengan kondisi **Midas** saat ini (`7532153f`), sekaligus roadmap bertahap untuk menyamakan seluruh fitur dan UI Midas dengan Bleed.

> **Dua pengecualian wajib:**
> 1. **Format file tetap `.midas`** — Midas **tidak** mengadopsi ekstensi atau format arsip `.bleed`. Semua fitur unpack/pack folder, deterministic archive, dan CLI tetap memakai `.midas`.
> 2. **Tanpa Local Styles** — Midas tetap menjadikan **Variables (Primitives → Semantic → Component)** dan **Behavior Engine** sebagai satu-satunya sumber styling & tema.

---

## 1. Keunggulan Midas yang Dipertahankan (Jangan Diubah)

Area berikut adalah keunggulan struktural Midas yang tidak ada atau lebih lemah di Bleed:

| Area | Keunggulan Midas | Kondisi di Bleed | Keputusan |
|---|---|---|---|
| **Behavior Engine & 112 Template Antd v6** | Generic schema-driven (`planAnatomy`, `planInstanceEdit`, `planAutoFix`, `generateDesignSystem`, Content Slots `min/max/accepts/seed`, custom JSON templates, P0–P3 lengkap; `packages/builder-core/src/templates/registry.json`). | Tidak ada Behavior Engine; komponen hanya statis (variant/prop override). | **Pertahankan 100%** |
| **Play Mode DOM Runtime (0.5px Strict Parity)** | Real DOM interaktif penuh: form validation, select/cascader/tree-select search, table sort/filter, date/time picker, slider, upload, modal/drawer, wave & focus-visible (`packages/builder-core/src/prototype/dom-tree.js`). | Present mode hanya transisi antar frame statis + hotspot. | **Pertahankan**, tambah Morph/Spring/ScrollTo dari Bleed |
| **Interactive React TSX Codegen** | Export komponen React interaktif siap pakai (controlled/uncontrolled, form rules, motion/z-index CSS vars, embedded runtime dari `export-sources.js`). | Codegen React di Bleed hanya markup/layout statis. | **Pertahankan**, jadikan default di tab React |
| **Variables System (6 Tipe + Motion & Z-index)** | Primitives → Semantic → Component, 6 tipe (`color`, `number`, `string`, `boolean`, `effect`, `typography`), Motion Duration/Easing & Z-index (`apps/studio/src/engine/varTypes.js`). | Hanya 4 tipe variabel (`Color`, `Number`, `String`, `Bool`) + masih memakai Local Styles terpisah. | **Pertahankan** (jangan adopsi Local Styles) |
| **Workspace Server, Auth/RBAC, Folders & Versioned Libraries** | Fastify + Postgres + S3/SeaweedFS, RBAC (`admin`/`editor`/`viewer`), access scope per folder/file, library publish/subscribe dengan immutable `seq` version & release notes (`apps/server/src/db/schema.ts`). | Zero-account/zero-DB; layar `Library` masih placeholder `"coming soon"`. | **Pertahankan**, tambah mode local-first/share sebagai pelengkap |
| **Live Docs Site & Design System API** | Antd-style `/docs/:slug` interaktif + `/api/design-system/libraries` (`apps/server/src/routes/docs.ts`). | Tidak ada. | **Pertahankan** |
| **In-Editor JS Plugin Runtime** | Create/edit/import/run JS plugin via `PluginNode` API dengan batch Undo. | Tidak ada plugin runtime. | **Pertahankan** |
| **Automated Parity & Write-Guard Test Suite** | 434 builder-core + 101 studio + 118 Playwright browser tests + `documentWrites.js` guard. | Punya `ui-audit` CLI, tidak ada strict canvas-vs-DOM 0.5px parity. | **Pertahankan**, tambah `ui-audit` CLI |

---

## 2. Breakdown Lengkap Fitur & UI Bleed

### A. Editor UI Shell, Chrome, Workspaces & UX
- **6 App Screens (`ScreenView`)**: `Editor`, `Home`, `Present`, `DesignSystem` (interactive UI kit showcase), `Develop` (parametric RAW/photo screen), `Library` (placeholder), plus layar penuh **Variables Table** di dalam Editor.
- **Home ("Desk, not dashboard")**: Top bar (brand, Search, Feedback, Light/Dark toggle, Import, New file); Quick-start strip (`Resume` card dengan wireframe/thumbnail, `Blank file`, `Import a file`, `Paste HTML`, `Link a folder` via FSAA); filter `All | Local | Starters`; contact-sheet grid dengan 2-step inline delete; 4 starter plates (`Fieldnote`, `Photo Lab`, `TeslaNav`, `Shaders & Vectors`) + 2 stress samples (`10k` & `100k` layers).
- **What's New & Mobile Hint**: Dismissible changelog card dengan 3:1 art plate; banner `"Best on desktop"` + `"Send link"` di layar sempit.
- **4 Canvas Modes + Develop**: `Vector` (`⌥⇧1`), `Design` (`⌥⇧2`), `Photo` (`⌥⇧3`), `Code` (`⌥⇧4` / `⇧D`), dan `Develop` (`⌥⇧5`) di sisi kanan bottom toolbelt (`169px`). Di mode Essentials, 4 baris tool cross-fade di satu slot `447px` tanpa layout shift.
- **Workspaces & Toolkits**: 6 `WorkBase` + 2 preset (`Retouch`, `Poster work`).
  - **Essentials** (default): bottom wide belt (`616×48px`) + floating contextual HUD (`40px`).
  - **Full Toolkit (`⌥⇧T`)**: vertical Tool Strip (`40px` 1-col / `72px` 2-col), docked Options Bar (`36px`), optional right Panel Strip (`40px`), Quick Belt (`397px`), Near-Selection Quick Bar (`40px`), optional top Menu Bar (`28px`, 12 root menu: `File`..`Help`).
  - **Customize Toolbar (`⌥⇧C`)**: drawer untuk pin/atur tool.
- **Chrome States**: `Full`, `Minimized` (`⌘\` — sembunyikan dock, tampilkan 2 floating minibar, peek right dock saat pilih layer), `CanvasOnly`, Panels `docked` ↔ `floating`, dan **Mobile responsive (`<=900px`)** (`44px` top bar + slide-over drawers).
- **Stage Banners**: Top-center pill untuk Spotlight, Following peer (dengan border warna peer), Editing component (`Done`), Source edit, Pattern edit, Limits.
- **Left Rail (`56px`) & Left Panel (`240–500px`, double-click reset)**:
  - `File`: Pages collapsible/resizable + virtualized `32px` Layers tree + sub-tab `Channels` (Photo) & `Vector` (Vector).
  - `Agents`: Connect form, Pair browser, session cards, Design rules (`Off/Warn/Strict`) + Overrides approval, Agent turns undo.
  - `Assets`: `Components | Shaders | Templates`.
  - `Tools`: `Find` (+ batch rename), `Lint` (+ Fix/Fix all), `History` (snapshots + DAG), `Comments`.
  - `Variables`: collections list. Footer: Missing Fonts badge & Feedback.
- **Right Panel (`240–500px`)**:
  - Topbar (`48px`): Peer avatar stack, `Present` split button, `Share` primary button.
  - Tabrow (`33px`): `Design | Prototype` (Design/Vector), `Photo` (Photo), `Inspect` (Code) + Zoom `%` menu.
  - Multi-select `"Mixed"` state (sampled hingga 512 layers).
  - Bagian per seleksi: Node header, Points, Components/Variants, Position, Layout, Component props, Source, Appearance, Typography, HTML/Code, Shape, Fill, Stroke, Effects, **3D**, Selection colors, Layout guides, Export, **Accessibility (`Alt text`)**.
- **Toolbar & Semua Tool**:
  - *Design*: Move `V`, DirectSelect `A`, Hand `H`, Scale `K` | Frame `F`, Section `⇧S`, Slice `S` | Rect `R`, Line `L`, Arrow `⇧L`, Ellipse `O`, Polygon, Star, Place image `⇧⌘K` | Pen `P`, Curve pen, Pencil `⇧P`, Bend, Knife `X`, Scissors | Text `T`, Shader, HTML layer, Comment `C`, Actions `⌘K`.
  - *Vector*: + Lasso `Q`, Shear, Transform `⌘T`, Highlighter, Brush `B`, Shape brush `⇧B`, Eraser `E`, Variable width `⇧W`, Shape builder `M`, Region fill `G`, Mesh `U`, Paint bucket `G`, Eyedropper `I`.
  - *Photo*: 9 flyout (Move, Marquee `M`, Lasso/Poly/Magnetic `L`, Object/Quick/Wand `W`, Brush/PixelPencil/Eraser `B/E`, Bucket/Gradient `G`, SpotHeal/Heal/Patch/RedEye/Clone `J/S`, Dodge/Burn/Sponge `O`, Smudge/Blur/Sharpen) + Crop `C`, Liquify `⇧⌘X`, FreeTransform `⌘T`, TypeMask, FG/BG swatches.
  - *Code*: Move, Measure `⇧M`, Eyedropper `I`, Comment `C`, Ready-frame Prev/Next stepper, Copy code.
- **Contextual HUD / Options Bar**: Berubah dinamis untuk Crop, Liquify, FreeTransform, Vector edit, Selection (Combine/Feather/Refine/Smart Fill/ML Subject/BG/Sky/Focus), Brush (tip/size/hardness/opacity/flow/smoothing/symmetry), Gradient, Booleans, Image quick actions.
- **Menus, Command Palette & Shortcuts**: Main menu (termasuk 3-kolom searchable Filter menu), context menus, `?` Help menu, 16 `MenuKind`, 18 `ModalKind`, 22 `PopoverKind`, **Command Palette (`⌘K`)** ~480+ commands dengan Recent & synonyms, **9 `KeyScope`s + 4 `KeySet`s** (`Bleed`, `Classic photo`, `Classic vector`, `Classic develop`) + custom `key_overrides` + searchable Shortcuts dialog (`⌃⇧?`).
- **Navigasi, Overlays & A11y**: `20px` Rulers (`⇧R`), Pixel grid (`⌘'`), Layout guides (`⌃G`), Outlines (`⌘Y`), Pixel preview (`⌃P`), Checkerboard, Edge auto-pan, Auto-hiding scrollbars, `/` Cursor chat, `inert` background trap, `F6`/`⇧F6` region stepping, ARIA penuh, `prefers-contrast`/`prefers-reduced-motion`/`forced-colors`, UI kit (`pkg/uikit`), tokens (`tokens.css`), dan zero-dep **`tools/ui-audit`** CLI.

### B. Design Mode & Layout
- **21 `NodeKind`**: `Page`, `Section`, `Frame`, `Group`, `Rect`, `Ellipse`, `Polygon`, `Star`, `Line`, `Arrow`, `Vector`, `Boolean`, `Text`, `Slice`, `Component`, `ComponentSet`, `Instance`, `Pixel`, `Adjustment`, `Shader`, `Code` (HTML layer).
- **Layer Metadata**: 1-byte granular `LayerLocks`, 12 `ColorLabel`, `ready_for_dev`, `alt_text`, `notes` & `LayerNote` pins, `printable`, `link_group`, multi-row `exports`.
- **24 Frame Presets** (Phone, Tablet, Desktop, Social, Presentation, Print, Icon).
- **Auto Layout & CSS Grid**: `Free`, `Vertical`, `Horizontal`, `Wrap`, `Grid`; negative gap hingga `-4096` (1-axis stack), `gap_auto`, `cross_gap`, `align_main` (`Start`/`Center`/`End`/`SpaceBetween`/`SpaceAround`/`SpaceEvenly`), `align_cross` (`Start`/`Center`/`End`/`Stretch`/`Baseline`), `Hug`/`Fill`/`Fixed`, `min/max` bounds, `abs_in_flow`, `first_on_top`, `strokes_included`, interactive canvas `AutoGap`/`AutoPad` handles; full CSS Grid tracks (`Fixed`, `Fr`, `Auto`, `MinMax`) + child `col/row start & span`.
- **Components & Lazy Instances**: `Text`/`Bool`/`InstanceSwap`/`Variant` props, cycle guard, Lazy Instances (`InstanceView` + `LazyOverride`), swap override preservation.
- **Fills, Strokes, Appearance & Masks**: Solid, Linear, Radial (focal circle), Angular, Diamond, Image (non-destructive `ImageAdjust`), Noise, Shader, **Gradient Mesh** (Coons/TensorPatch), **Freeform Gradient** (TPS), **Pattern Maker** (5 tile modes), Oklab/Oklch interpolation + midpoints + dither + `SpreadMethod`; **Interleaved `PaintStack`** + `expand_appearance`; Strokes (Inside/Center/Outside, per-side, dash + `dash_align_corners`, **24 arrowheads**, **VarWidth** `⇧W`, **Vector Brushes**, `StrokeGradMode`, `non_scaling`); Effects (+ Outer/Inner Glow, BevelEmboss, Satin, Gradient/Pattern Overlay, Stroke, Global Light, **SVG Filter Graph**); **28 Blend Modes**, `fill_opacity`, **16-bit `BlendIf16`**, Knockout; Masks (`Vector`, `Alpha`, `Luminance`, `clipped_to_below`, `OpacityMaskRef`, raster mask); per-corner G2 smoothing + **per-anchor vector corners** (`Round`/`InvertedRound`/`Chamfer`).
- **Extras**: Align/Distribute/**Tidy up** (`⌃⌥T`), `TransformEach`, `FreeTransform` quad distort, **math expression evaluator** (`+16`, `*2`, `50%`, `w/h`), Alt-hover dashed measures, **DocUnit** (`Px/Pt/Mm/Cm/In/Pc`), **Perspective Grid** (1/2/3-point), **Layer States / Comps**, **HTML/Code Layer**, **Source Layers / Linked Assets**.

### C. Vector & Illustration Suite
- Tools: Pen, Curvature pen, Pencil (pressure/tilt), Highlighter, Bend, Knife, Scissors, DirectSelect + VectorMarquee, VarWidth, ShapeBrush (blob), **ShapeBuilder** (`M`), **RegionFill** (Live Paint + gap detection), MeshTool (`U`), Shear, DrawEraser.
- **10 Curve-Preserving DCEL Combine Ops**: `Union`, `Subtract`, `Intersect`, `Exclude`, `SubtractBack`, `Divide`, `Trim`, `Merge`, `Crop`, `Outline` (+ live `Boolean`).
- Path Ops & Primitives: Anchor align/distribute/average, Join (straight & G1-blend), `OffsetPath`, `OutlineStroke`, Simplify (Schneider), `split_into_grid`, `clean_up`, 9 parametric primitives (Spiral, Arc, Rect/Polar Grid, Ring, Sector, Capsule, Squircle, Trapezoid).
- **17 Live Vector FX**, Envelope Warp (15 presets + CustomMesh + TopObject), Live Blend, Live Repeat (`Radial`/`Grid`/`Mirror`), **Live 3D Extrude & Revolve** (5 bevels, 3 axes, 5 shadings, 9 procedural textures + image UV + bump), **Recolor Artwork**, **Image Trace** (10 presets, 5 modes, Abutting/Overlapping, 5 preview modes).

### D. Typography & Font Studio
- Per-span rich text, BiDi, `trim_cap`, `TextCase` incl. SmallCaps, Bullet/Numbered lists, `href`, **OpenType features + Glyphs panel**, **Variable Fonts** (`fvar/avar/gvar`), SFNT engine (TTF/OTF/TTC/WOFF/WOFF2/Type1 + subsetting), **Text on Path** (5 effects + Objects on Path), **Area Type**, **Text Threading**, **Text Wrap**, **GlyphOverride**, **Vertical Writing**, **Hyphenation** (Liang trie), Optical margin, Every-line composer.
- **Font Studio (4,437 families)**: 6 tabs (`Curated`, `All`, `Map`, `Pairings`, `Saved`, `Local`), **Search by Feeling / Vibe** (32-D embedding + 16-D axes), 2D Vibe Compass Map, **Match Image / Match Design**, Pairings & clash detection, Missing-font replacement.

### E. Prototyping & Morph
- Flow starts, interactive noodles, `check_flows` diagnostics.
- **6 Triggers**: `Click`, `Hover`, `Press`, `Key`, `AfterDelay`, `Drag`.
- **9 Actions**: `Navigate`, `OpenOverlay`, `SwapOverlay`, `CloseOverlay`, `Back`, `ScrollTo`, `ChangeVariant`, `SetVar`, `OpenUrl`.
- **8 Transitions**: `Instant`, `Dissolve`, **`SmartAnimate` (Morph)**, `MoveIn`, `MoveOut`, `Push`, `SlideIn`, `SlideOut` + `preserve_scroll`.
- **7 Easings**: `Linear`, `EaseIn`, `EaseOut`, `EaseInOut`, `SpringGentle`, `SpringQuick`, `SpringBouncy`.

### F. Photo Mode, Shaders, Color Management & RAW/Develop
- Selection Tools: Marquee Rect/Ellipse, Lasso/Poly/Magnetic, **Object Select** (SLIC + GraphCut), **Quick Select**, Magic Wand, TypeMask, `Select Subject` (WebGPU ML / CPU), `Select Sky`, `Focus Area`, `Color Range`, Feather/Expand/Contract/Smooth/Border/Grow/Similar, **Refine Edge**, **Decontaminate Colors**, Selection ↔ Path, Fill/Stroke/Extract.
- **Brush Engine v2 (10 sections)**: Tip shape (incl. `.abr` up to 5000px), Shape/Color dynamics, Scatter, Texture, Dual brush, Transfer, Smoothing + catch-up, **11 Symmetry modes**, 5-slot Clone Source, 9 Dynamics sources.
- Retouching: SpotHeal, **Poisson Heal**, Patch, CloneStamp, RedEye, **Content-Aware / Smart Fill**, Smudge, Blur/Sharpen, Dodge/Burn, Sponge, **Liquify** (7 modes), FreeTransform (4-pt homography), Mesh Warp, **Frequency Separation**.
- **Sparse `256×256` `TileSurface`** (12 mip levels, spill eviction, tile undo), **8 Color Modes**, **5 Bit Depths** (1/8/16/F16/F32), Channels (`Apply Image`/`Calculations`/Spot), Quick Mask, **10 Layer Styles**, **12 Statistical Image Stacks**.
- **56 Non-Destructive Adjustments & Filters** (26 adjustments + 30 filters), 12 built-in 3D LUTs + `.cube`/`BLUT`, RGB/Luma Histogram + clip indicators, 5-channel Curves & Levels.
- GPU Background Removal: WebGPU **U²-Net** + **BiRefNet** (43 MB cached) + CPU SLIC/GraphCut fallback.
- RAW & Develop: Probes 20+ RAW; **DNG 1.0–1.7.1** decode/write + 14 Opcodes + DCP profiles; **17-stage / 26-kernel WebGPU Develop compute graph** (ROMM RGB).
- Color Management (CMS): ICC v2/v4 parser/writer, BPC, **Soft Proofing**, 3D/4D GPU LUT baking, **HDR PQ/HLG**, **6 Tone Mappers** (AgX/ACES/etc.), **UltraHDR Gain Maps**, `.ase` swatches.
- Shaders: 14 built-in WGSL presets + custom WGSL (`@param` sliders, syntax check, **4096 loop-budget instrumentation**), CPU fallback.

### G. File Formats, Code Handoff & Prepress *(file utama tetap `.midas`)*
- Magic-byte sniffer (bomb/DTD guards), smart **Drop Router** (Place Card, batch, `.xmp` sidecar pairing), **Import Report** (`Kept`/`Changed`/`Left out`/`Failed`).
- Imports: `.midas`, `.fig` (+ clipboard), `.psd`/`.psb` (streaming bands, 8 color modes, `ForeignBlock`), `.pdf` (1.0–2.9, R2–R6 encryption, zero-JS), `.ai`/`.ait`, `.eps`/`.ps` (fuel-capped VM), `.dxf`, `.svg`/`.svgz` (CSS cascade + 17 filters), HTML/CSS/Tailwind, PNG/JPEG/UltraHDR/TIFF/BigTIFF/OpenEXR/HDR/RAW, 20 preset formats, DTCG tokens.
- Exports: Per-layer/Slices (`PNG/JPG/WebP/SVG/PDF/HTML`), IO Export Sheet (11 format, 8/16/32-bit), Layered `.psd`/`.psb`, Save for Print (`PDF 1.4–2.0`, `PDF/X-1a/3/4/4p`, `.ai`, `.eps`, `.dxf`, `.svgz`), **git-diffable unpacked folder** (`midas unpack` / `midas pack`).
- Code Mode / Handoff: 7 targets (`CSS`, `HTML`, `Tailwind`, `React` [pakai Midas Interactive Behavior Codegen], `SwiftUI`, `Tokens` + DTCG JSON), Ready-to-build toggle, Box Model, Copy for agent, Alt-measure redlines.
- Prepress: `MediaBox/BleedBox/TrimBox`, Printer's Marks, 4 bundled CMYK ICC profiles, **32-plate Separations + Overprint + TAC 300%**, Preflight, Hybrid Transparency Flattener, Document Packaging (`RED-18` safe).

### H. Storage, Offline & Limits/Guards
- OPFS → IndexedDB → RAM fallback, `BDS1` Scratch Tile Pager, FSAA Linked Local Folders (`DirSyncTracker`), crash-safe 1.5s autosave.
- Versioned **Service Worker** (`/sw.js`) offline cache (core WASM + fonts + BiRefNet).
- **Non-linear History DAG** + Named CoW Snapshots.
- **Limits & Guards**: live RAM/scratch/quota monitor, Memory pill → Limit banner → Safety line, Pre-open Guard, Desktop Handoff sheet.

### I. Collaboration, Sharing & Comments
- Snapshot URL `#s=`, One-time encrypted Drop `#drop=`, **Live Room `#room=`** (E2EE up to 64 peers, WebRTC P2P upgrade + relay fallback), **Direct LAN WebRTC** (6-digit SAS), File/Folder.
- Register-based LWW/Yjs CRDT, `20 B` droppable cursor frames, 8-color WCAG-AA smooth cursors, Follow/Spotlight, **Threaded Canvas Comments** (point/region pin, node-anchored, resolve/reopen, agent badge).

### J. Agents/MCP, Lint Engine, CLI, Desktop & Renderer
- **100+ MCP tools** + **540 RPC commands** dengan `agent_parity` check, timed E2EE sessions (`Read`/`Comment`/`Edit`, 15m–24h), **Set-of-Mark (`som: true`)** numbered render, 1-click atomic agent-turn undo.
- **160 Deterministic Agent-Only Lint Rules** (`R001`–`R160` across 9 groups, incl. 30 AI Slop rules, APCA+WCAG+CVD, bitmap lint, override budgets).
- CLI (`midas`): `new`, `open`, `share`, `exec`, `render --som --renderer auto|browser|cpu`, `lint`, `unpack`, `pack`, `mcp`, `serve`, `stats`, `healthcheck`.
- Native Desktop: tabbed window (macOS/Windows/Linux), native WebGPU + OS menu bar, local loopback MCP, SemVer auto-updater + signature verify, `.midas`/`midas://` file associations.
- Renderer: WebGPU + WebGL2 fallback, sparse `256×256` tile GPU upload/readback, **6 lazy WASM workers** (`photo`, `raw`, `codecs`, `catalog`, `vector`, `ml`) tanpa COEP/SharedArrayBuffer.

---

## 3. Matriks Gap (Bleed vs Midas Saat Ini)

| Domain | Status Midas | Ringkasan Gap Utama |
|---|---|---|
| **Behavior Engine, Play DOM, React TSX, Docs, Libraries, RBAC, Plugins** | **Midas Lebih Baik** | Pertahankan; jangan regresi. |
| **Editor UI Shell & Workspaces** | **Partial (55%)** | Belum ada Full Toolkit (`⌥⇧T`), Customize Toolbar, Minimized/CanvasOnly/Mobile responsive chrome, 9 KeyScopes/4 KeySets, Command Palette penuh (~34 vs ~480+), Contextual Options HUD, `ui-audit` CLI. |
| **Design Mode & Layout** | **Partial (65%)** | Grid belum full CSS Grid (`Fr/Auto/MinMax`), belum ada Negative Gap, Lazy Instances, Interleaved PaintStack, Gradient Mesh/Freeform/Pattern Maker, 24 Arrowheads, VarWidth, Vector Brushes, BlendIf16, Perspective Grid, Layer States, HTML/Code Layer, Tidy Up, Math Expr input. |
| **Vector & Illustration** | **Partial (25%)** | Baru Pen, Pencil, 4 Boolean (`polygon-clipping`). Belum ada Curvature, Bend, Knife, Scissors, DirectSelect, ShapeBuilder, RegionFill, 10 DCEL Combine, OffsetPath, OutlineStroke, 17 LiveVecFx, Envelope Warp, Live Blend/Repeat, 3D FX, Recolor, Image Trace. |
| **Typography & Font Studio** | **Partial (35%)** | Belum ada OpenType/Glyphs panel, Variable Fonts, Text on Path, Area Type, Threading, Vertical Writing, Hyphenation, Font Studio 4,437 families + Vibe Search/Map/Match Image. |
| **Prototyping** | **Partial (70%)** | Belum ada **Morph (`SmartAnimate`)**, **Spring easings**, `Drag`/`Key` triggers, `ScrollTo`/`ChangeVariant`/`SwapOverlay`, `preserve_scroll`, `check_flows`. |
| **Photo, Shaders, CMS, RAW/Develop** | **Partial (30%)** | Quick Edits/Histogram di UI masih toast/placeholder; belum ada Sparse 256×256 TileSurface, Brush Engine v2, Poisson Heal/QuickSelect/RefineEdge, 8 Color Modes/16-32bit, 10 Layer Styles, ICC/Soft Proof/HDR/GainMap, RAW DNG/Develop WebGPU graph. |
| **File Formats, Code Handoff & Prepress** | **Partial (40%)** | Belum ada Sniffer/Drop Router/Import Report, `.pdf`/`.ai`/`.eps`/`.dxf`/EXR/TIFF/RAW import, Slices, `.midas` git-diffable folder unpack, PDF/X & Prepress suite. |
| **Storage, Offline & Limits** | **Partial (35%)** | Belum ada Local-first OPFS/Scratch Pager, FSAA Linked Folders, Service Worker offline, Non-linear History DAG + Named Snapshots, Memory/Limits Guard. |
| **Collaboration & Comments** | **Missing (10%)** | Live multiplayer room, cursors/presence/Follow, Snapshot/Drop sharing, dan canvas Comment pins/threads belum wired. |
| **Agents/MCP, Lint, CLI, Desktop** | **Partial (30%)** | Belum ada 100+ MCP tools & RPC parity, 160 Agent Lint Rules, headless Chrome/CPU render, desktop auto-update & file associations. |

---

## 4. Roadmap Eksekusi 8 Fase (`.midas` Dipertahankan)

### Fase 1 — Wiring Cepat Fitur Setengah Jadi (Quick Wins)
- [ ] **Live Photo & Shader Pipeline**: Ganti placeholder/toast pada Quick Edits & Histogram (`photoShaderPanel.js`) menjadi eksekusi nyata; tambah loop-budget safety & validator custom WGSL (`live_shaders.rs`).
- [ ] **Canvas Comments End-to-End**: Pin & region box `Comment (C)` di canvas, anchor `node_id`, thread reply, resolve/reopen, filter resolved, persistensi server (`file_comments`).
- [ ] **Prototyping Parity (Morph & Springs)**: `SmartAnimate` (Morph by name/path), `SpringGentle`/`SpringQuick`/`SpringBouncy`, triggers `Drag`/`Key`, actions `ScrollTo`/`ChangeVariant`/`SwapOverlay`, `preserve_scroll`, `check_flows`.
- [ ] **UI Shell Polish**: Upgrade Command Palette (`⌘K`) ke registry terpadu (200+ command, Recent, synonyms), `KeyScope` isolation, `Minimized` (`⌘\`) & `CanvasOnly` chrome, Contextual Options HUD, math expression evaluator di input angka, dan `Alt text` accessibility field.

### Fase 2 — Design Mode & Typography Parity
- [ ] Full CSS Grid tracks (`Fixed`, `Fr`, `Auto`, `MinMax` + child `col/row start & span`), negative gap (1-axis), `gap_auto`, `align_cross: Baseline`, `first_on_top`, interactive canvas gap/padding handles.
- [ ] Interleaved `PaintStack`, Gradient Mesh, Freeform Gradient, Pattern Maker, Oklab/Oklch gradient interpolation, 24 arrowheads, VarWidth (`⇧W`), `fill_opacity`, `BlendIf16`, Knockout, Luminance mask, per-corner G2 smoothing.
- [ ] Node `Slice`, `Arrow`, `Code` (HTML layer), `LayerStates`, `PerspectiveGrid`, `Tidy Up` (`⌃⌥T`), `DocUnit` (`Px/Pt/Mm/Cm/In/Pc`), Lazy Instances.
- [ ] Typography & Font Studio: OpenType/Glyphs, Variable Fonts, Text on Path, Area Type, Threading, Text Wrap, Vertical Writing, Hyphenation, Font Studio (Vibe Search, 2D Map, Match Image, Pairings).

### Fase 3 — Vector & Illustration Suite
- [ ] Curve-preserving DCEL engine (10 Combine Ops + live Boolean).
- [ ] Curvature Pen, Bend, Knife (`X`), Scissors, DirectSelect (`A`), ShapeBrush (`⇧B`), ShapeBuilder (`M`), RegionFill (`G`), Shear, DrawEraser.
- [ ] `OffsetPath`, `OutlineStroke`, Simplify, Join (G1), 9 parametric primitives, 17 `LiveVecFx`, Envelope Warp (15 presets), Live Blend, Live Repeat, Live 3D Extrude & Revolve, Recolor Artwork, Image Trace (10 presets).

### Fase 4 — Photo Mode Pro, RAW/Develop & Color Management
- [ ] Sparse `256×256` `TileSurface` (12 mips, tile undo, spill pager) + 6 lazy WASM workers (`photo`, `raw`, `codecs`, `catalog`, `vector`, `ml`) tanpa COEP/SharedArrayBuffer.
- [ ] Brush Engine v2 (10 sections, 11 symmetry modes, 9 dynamics, `.abr`), Object Select (SLIC + GraphCut), Quick Select, Magic Wand, Magnetic Lasso, Refine Edge, Poisson Heal, Patch, Content-Aware Fill, Frequency Separation.
- [ ] 8 Color Modes, 5 Bit Depths, 10 Layer Styles, Channels, 12 Image Stacks, lengkapkan 56 Adjustments & Filters.
- [ ] DNG 1.0–1.7.1 + 14 Opcodes + DCP + 17-stage/26-kernel WebGPU Develop compute graph (ROMM RGB) + CMS (ICC v2/v4, BPC, Soft Proofing, HDR PQ/HLG, 6 Tone Mappers, UltraHDR Gain Maps, `.ase`).

### Fase 5 — File Formats, Code Handoff & Prepress (`.midas`)
- [ ] Magic-byte sniffer (bomb/DTD guards), smart Drop Router, Import Report (`Kept`/`Changed`/`Left out`/`Failed`).
- [ ] Import `.pdf`, `.ai`/`.ait`, `.eps`/`.ps` (fuel-capped VM), `.dxf`, `.svgz` + 17 SVG filters, TIFF/BigTIFF/OpenEXR/HDR/RAW, 20 preset formats, DTCG tokens.
- [ ] Export IO Sheet (11 format, 8/16/32-bit), Slices, Layered `.psb`, `.ai`, `.eps`, `.dxf`, `.svgz`, dan **git-diffable `.midas` unpacked folder** (`midas unpack` / `midas pack`).
- [ ] Code Mode handoff: Ready-to-build toggle, frame stepper, Copy for agent, Alt-measure redlines (tab React tetap memakai Interactive Behavior Codegen).
- [ ] Prepress suite: Bleed/Slug/TrimBox, Printer's Marks, bundled CMYK ICC, PDF/X-1a/3/4/4p, 32-plate Separations + Overprint + TAC 300%, Preflight, Hybrid Transparency Flattener, Document Packaging.

### Fase 6 — Real-Time Collaboration, Local-First Storage & Offline
- [ ] Live Room WebSocket + optional WebRTC P2P upgrade, E2EE guest share, CRDT sync, 8-color smooth cursors, Follow/Spotlight, `/` Cursor chat.
- [ ] Snapshot URL `#s=`, One-time encrypted Drop `#drop=`, Direct LAN WebRTC (6-digit SAS).
- [ ] OPFS + Scratch Tile Pager (`BDS1`), FSAA Linked Local Folders (`DirSyncTracker`), Service Worker offline, Non-linear History DAG + Named CoW Snapshots, Limits & Guards (Memory pill → Limit banner → Safety line, Pre-open Guard).

### Fase 7 — Agents/MCP Expansion, 160-Rule Lint Engine & CLI
- [ ] Ekspansi ke 100+ MCP tools + RPC parity check (plus Behavior Engine & Antd Design System tools), `Set-of-Mark` (`som: true`) numbered render, E2EE local relay (`midas mcp`).
- [ ] 160 Deterministic Agent-Only Lint Rules (`R001`–`R160` across 9 groups, incl. 30 AI Slop rules, APCA+WCAG+CVD, bitmap lint, override budgets).
- [ ] CLI (`midas`): `new`, `open`, `share`, `exec`, `lint`, `unpack`, `pack`, `render --som --renderer auto|browser|cpu`, `serve`, `healthcheck`.

### Fase 8 — Full Toolkit UI, Desktop Unification & UI Audit
- [ ] `Essentials` vs `Full Toolkit (⌥⇧T)` (vertical Tool Strip, docked Options Bar, Panel Strip, optional top Menu Bar), `Customize Toolbar (⌥⇧C)`, 4 `KeySet`s, Mobile responsive drawer (`<=900px`).
- [ ] Native Desktop revive & unification (`src-tauri/` + `midas-app`): OS menu bar, loopback MCP, SemVer auto-updater, `.midas`/`midas://` file associations, native WebGPU.
- [ ] Script `ui-audit` (CLS, DOM a11y, focus trap, GPU perf, dark/light parity) berdampingan dengan Playwright 0.5px parity suite.
