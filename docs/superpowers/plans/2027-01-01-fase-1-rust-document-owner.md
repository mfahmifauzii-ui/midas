# Fase 1 — Rust Document Owner & Zero-JSON Bridge

Tanggal mulai: **2027-01-01**
Sumber rencana induk: [midas-v2-plan.md](../../midas-v2-plan.md)

## Tujuan Fase 1

Menuntaskan sisa Phase 3 (`3b`–`3e`), memutus ketergantungan pada JS `History` serta serialisasi JSON per operasi, dan memindahkan component sync + layout engine ke `crates/midas-core` secara inkremental (dirty subtree saja).

**Kriteria selesai:**
- Semua unit test & browser edit suites hijau.
- Edit 1 prop atau drag 1 layer tidak lagi menjalankan whole-page layout atau whole-page sync.
- Waktu edit 1 toggle pada Design System turun dari ~370 ms menjadi **< 20 ms**.

---

## Tahapan

### Stage 1a — Sisa Write Sites & Guard Coverage
- **Status:** Done (2027-01-01)
- **Scope:**
  - Tambah helper dokumen/variabel/koleksi pada `apps/studio/src/engine/documentWrites.js` dan `apps/studio/test/helpers/writeGuard.js` (`setDoc`, `unsetDoc`, `addCollection`, `removeCollection`, `arrangeCollections`, `addVariable`, `removeVariable`, `arrangeVariables`) agar selaras dengan `midas-core/src/edit.rs`.
  - Migrasikan seluruh sisa write site langsung di `apps/studio/src/engine/midas.js`:
    - Field level dokumen: `name`, `thumbnailId`, `guideStyles`, `assets`, `fonts`, `behavior`.
    - Variabel & koleksi (`varStore()` dan `vwTx` serta import variabel).
    - Derived writes di `scene()` (`placePopupBoxes`, `placeCornerBoxes`, `joinItems`, `applyRowBreakpoints`, `layoutPass`) dan `noteNaturalSize`.
    - Prototype flow start & frame overlay settings.
    - Audit `doc.set(..., undefined)` → `doc.unset(...)`.
  - Tambah unit test di bawah `writeGuard`: `apps/studio/test/variableWrites.test.js` dan `apps/studio/test/derivedWrites.test.js`.

### Stage 1b — Switch Owner ke `DocumentHandle`
- **Status:** Done (2027-01-01)
- **Scope:**
  - Ganti owner `DocumentModel` ke `DocumentHandle` (WASM) dengan read mirror `core/mirror.js`.
  - Hapus JS `History`, `snapshot`, `restore`, dan `pageJson`.
  - Rute derived writes (`scene()`, `noteNaturalSize`) melalui `apply_unrecorded`.
  - Tangani lazy page insert (`streamPages`) secara unrecorded.
  - Jaga library copies (`isLibraryPage`) di luar core/save.

### Stage 1c — Binary / Typed-Array Bridge (Zero-JSON Hot Path)
- **Status:** Done (2027-01-01)
- **Scope:**
  - Ganti bridge JSON string untuk command & diff di `crates/midas-wasm` dan `packages/builder-core/src/core/` ke binary / typed-array buffer.
  - Pastikan tidak ada serialisasi ulang dokumen ke JSON per edit.

### Stage 1d — Incremental Component Sync di `midas-core`
- **Status:** Done (2027-01-01)
- **Scope:**
  - Pindahkan component sync, instance overrides, dan commit scope ke `crates/midas-core`.
  - Jalankan secara inkremental pada dirty subtree saja.

### Stage 1e — Incremental Layout Engine di `midas-core`
- **Status:** Done (2027-01-01)
- **Scope:**
  - Pindahkan Auto Layout, 24-col Grid, Constraints, dan hug/fill ke `crates/midas-core` (text measurement sementara lewat callback/cache JS sampai Fase 3).
  - Jalankan secara inkremental pada dirty subtree saja.
  - Ukur dan pastikan edit 1 toggle pada Design System turun menjadi **< 20 ms**.
