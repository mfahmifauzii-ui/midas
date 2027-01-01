# Fase 7 — Interoperabilitas Luas, Code Export Multi-Target & Local-First/CRDT

> **Goal:** Deliver `crates/midas-io` covering bidirectional document/image importers & exporters, multi-target code export (HTML, CSS, Tailwind, React/TSX `forwardRef`, SwiftUI, W3C DTCG design tokens), local-first offline `.midas` persistence helpers, and deterministic CRDT operation merging for realtime collaboration.

## Architecture (`crates/midas-io`)

1. **`importers.rs`**:
   - `.midas` native document load/validate.
   - `.svg` parser → editable Midas layers (`rect`, `circle`, `ellipse`, `text`, `g`, `path`).
   - Layered `.psd` parser (binary header `8BPS`, layer records & bounds/names/opacity/visibility → editable frame/image layers).
   - `.fig` (Figma) binary container parser (`fig-kiwi` header check + JSON/kiwi-safe fallback extraction into editable Midas pages/layers).
   - Reverse-parse HTML / CSS / Tailwind → editable auto-layout frames, rects, and text layers (`class="flex flex-col gap-4 p-6 bg-[#1677ff] rounded-lg text-white"`, inline `style="..."`).

2. **`exporters.rs`**:
   - `.midas` JSON serializer.
   - `.svg` vector exporter (rounded rects, fills, strokes, opacity, text).
   - `.pdf` vector document exporter (valid PDF 1.4 with `%PDF-1.4`, `Catalog`, `Pages`, `Page`, content stream drawing rects/fills/strokes/text, `xref`, `trailer`).
   - Layered `.psd` binary writer (valid `8BPS` v1 header, color mode, layer & mask info section with named layer records, composite RGB image data).
   - Raster image exporters (`.png`, `.jpg`/PPM-wrapped or baseline JPEG, `.webp` lossless VP8L/RIFF container) via `midas-io::raster`.

3. **`codegen.rs`** (Multi-Target Code Export):
   - `export_html`: standalone semantic HTML document.
   - `export_css`: clean CSS rules using Midas Variables (`var(--...)`).
   - `export_tailwind`: JSX/HTML with Tailwind utility classes.
   - `export_react_tsx`: typed `React.forwardRef` component preserving Midas design tokens.
   - `export_swiftui`: native SwiftUI `View` struct (`VStack`/`HStack`/`ZStack`, `.padding()`, `.background()`, `.cornerRadius()`).
   - `export_dtcg_tokens`: W3C DTCG JSON design tokens (`$value`, `$type`, `$description`) exported straight from document `variables`.

4. **`local_first.rs`** (Offline & CRDT Sync):
   - `OfflineSnapshot`: local-first `.midas` envelope (content checksum, dirty flag, version vector, zero server dependency).
   - `CrdtClock` & `CrdtOp` / `CrdtState`: deterministic Last-Writer-Wins (LWW) element-map CRDT with Lamport timestamps + replica tie-breaking, commutative & idempotent merge (`apply`, `merge`, `materialize`).

5. **WASM, `builder-core`, & Studio Integration**:
   - Export `midas-io` functions through `crates/midas-wasm/src/lib.rs`, `packages/builder-core/src/core/index.js`, and `window.midas.io` in `apps/studio/src/engine/midas.js`.

## Verification

- `cargo test -p midas-io --release`
- `npm run build:core`
- `node --test apps/studio/test/fase7Io.test.js`
- `npm run build --workspace @midas/studio`
- `graphify update .`
