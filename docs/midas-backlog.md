# Midas Backlog — Item Belum Selesai di Luar / Melengkapi V2 Plan

Dokumen ini mengumpulkan seluruh item yang **belum selesai atau ditunda** dari dokumentasi lama per **2027-01-01**. Untuk roadmap arsitektur utama (Rust penuh, WebGPU, fitur desain Bleed tanpa Local Styles, MCP ala Bleed, dan Tools suite), lihat [midas-v2-plan.md](midas-v2-plan.md).

---

## 1. Prototype & Appearance (belum selesai)

Sumber lama: `prototype-vs-figma.md`, `specs/appearance.md`, [prototype-spec.md](prototype-spec.md).

- **Appearance per aksi (`specs/appearance.md`):**
  - Slice A: pilihan mode & variant saat membuka komponen lain lewat aksi Prototype (audit & desain selesai, belum ada kode).
  - Slice B (`Show feedback`) dan Slice C (aksi lain) menunggu konfirmasi & implementasi.
- **Gap Prototype dibanding Figma (`prototype-vs-figma.md`):**
  - Trigger **video** (when video hits / ends).
  - Aksi **Scroll to** (scroll behaviour frame sudah ada, aksi lompat ke layer belum).
  - Dukungan tipe variabel tambahan pada `Set variable` dan ekspresi lanjutan.

## 2. Slots & List Pattern (sisa pengembangan)

Sumber lama: `list-pattern.md`, [slots.md](slots.md) bagian 5.

- **List pattern (`list-pattern.md`):** Langkah 1 (konsep) & langkah 2 (`count`, `currentOf`, `index`, `box-count.js`, `syncCount`) sudah berjalan; penyempurnaan pola daftar umum di luar Pagination masih terbuka.
- **Slots (`slots.md` bagian 5):** Cek daftar item yang ditunda dan checklist uji manual browser pada bagian 6 [slots.md](slots.md).

## 3. Komponen P2/P3 & Audit Minor

Sumber lama: `audit-tahap7.md`, [prioritas-p0-p3.md](prioritas-p0-p3.md).

- **Sisa penilaian review Audit Tahap 7:** Celah minor prop/export per komponen yang tidak memblokir parity.
- **P2 / P3 tersisa:** Status rinci per komponen ada di [prioritas-p0-p3.md](prioritas-p0-p3.md) bagian 4.1a dan 6.1.
- **Command Palette:** Versi dasar (`⌘K`, 34 command) sudah ada di Studio; ekspansi ke 200+ command (Recent, synonyms, `KeyScope`) ada di Fase 1 [bleed-parity-plan.md](bleed-parity-plan.md).
- **Komponen Modula khusus tanpa padanan antd:** Filter Bar, Profile, Section Header, Page Header, Goal Card, Leaderboard, Cell Value, Chart tetap dipertahankan dan disusun dari komponen antd.
- **Di luar scope:** QRCode, Watermark, **Local Styles** (gunakan Variables & Behavior Engine), dan **format `.bleed`** (Midas tetap menggunakan `.midas`).

## 4. Kolaborasi Realtime (Tahap 1 Gerbang)

Sumber aktif: [superpowers/specs/2026-12-23-kolaborasi-design.md](superpowers/specs/2026-12-23-kolaborasi-design.md), [superpowers/plans/2026-12-23-kolaborasi-tahap-1-gerbang.md](superpowers/plans/2026-12-23-kolaborasi-tahap-1-gerbang.md).

- Membuktikan lazy-load page sesuai kebutuhan sebelum sinkronisasi langsung dibangun.
- Diselaraskan dengan **Fase 7** di [midas-v2-plan.md](midas-v2-plan.md) (mode offline `.midas` + kolaborasi realtime CRDT opsional bersama Midas Server).

## 5. Utang Performa Lama (Diselesaikan oleh V2 Plan)

Sumber lama: `perf-behavior-lag.md`, [perf-baseline.md](perf-baseline.md).

| Masalah Lama | Diselesaikan di |
|---|---|
| `toDataURL` read-back CPU (4.589–8.384 ms pada 5k–20k layer) | **Fase 3** [midas-v2-plan.md](midas-v2-plan.md) (Full WebGPU Renderer + WebGL2 Fallback) |
| Whole-page `doc.scene()` (layout seluruh halaman tiap commit) | **Fase 1** (Rust Document Owner & Incremental Layout) |
| Serialisasi JSON per panggilan WASM (`midas-wasm`) | **Fase 1** (Binary / Typed-Array Command Bus) |
| `resolveTokens` / `previewOf` berulang di JS & GC pauses (630 ms di 20k layer) | **Fase 2** (Wire `tokens.rs` live store + Behavior Engine di Rust) |
| Rebuild penuh `renderInspector` tiap commit | **Fase 8** (Panel `egui` native / WASM) |
| Reset seluruh raster cache saat font datang (`gfRefreshArrived`) | **Fase 3** (GPU glyph atlas `cosmic-text` / `harfrust`) |
| `Enter Play` lambat (835–2.290 ms di 5k–20k layer) | **Fase 8** (Incremental Play Compiler) |
