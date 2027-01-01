# Midas V2 Master Plan — Full Rust, Fitur Desain Bleed, MCP & Tools

Tanggal: **2027-01-01** (status diperbarui **2027-01-02**). Dokumen ini adalah rencana induk untuk membawa Midas menjadi **engine kreatif dan design-system full Rust** dengan kecepatan kelas **Bleed**, fitur desain/photo/shader/tools setara **Bleed** (**tanpa Local Styles** dan **tetap memakai format `.midas`, bukan `.bleed`**), dan sistem **MCP ala Bleed**.

> **Status per 2027-01-02:** Kerangka awal seluruh crate Rust (`midas-core`, `midas-render`, `midas-tools`, `midas-io`, `midas-mcp`, `midas-app`, `midas-cli`) dan penyatuan shell UI Studio ala Bleed (`7532153f`) sudah selesai dibangun. Untuk breakdown audit penuh `anomalyco/bleed` vs Midas saat ini dan roadmap penutupan gap per fase, lihat **[bleed-parity-plan.md](bleed-parity-plan.md)**.

- Rencana paritas penuh Bleed vs Midas (aktif): [bleed-parity-plan.md](bleed-parity-plan.md)
- Riwayat milestone yang sudah selesai: [midas-history.md](midas-history.md)
- Backlog komponen/prototype di luar rencana arsitektur ini: [midas-backlog.md](midas-backlog.md)
- Sumber kebenaran perilaku Behavior Engine: [behavior-spec.md](behavior-spec.md)
- Pengukuran baseline sebelum migrasi: [perf-baseline.md](perf-baseline.md)

---

## 1. Visi, Target & Batasan Eksplisit

| Aspek | Target Midas V2 |
|---|---|
| **Performa** | 60–120 FPS pada file 5.000–20.000 layer di GPU terintegrasi, initial load cepat, edit sub-milidetik, **0 `toDataURL`**, **0 GC pause** di hot path. |
| **Bahasa & Runtime** | **Full Rust** (kompilasi ke **WASM** untuk web dan **native binary** untuk desktop). Server Midas (`apps/server`) tetap TypeScript kecuali ada alasan khusus. |
| **Renderer** | **WebGPU penuh** (`wgpu`) dengan fallback **WebGL2** di browser (bukan jatuh ke Canvas 2D CPU). Native memakai Vulkan / Metal / DX12. |
| **Fitur Desain Bleed** | Semua fitur canvas, layout, **photo editing non-destruktif**, **live WGSL shaders**, **tools retouching & vector**, serta **import/export multi-format** diadopsi ke Midas. |
| **Pengecualian Wajib** | **NO Local Styles.** Midas tidak menambahkan Local Styles gaya Figma/Bleed. Satu-satunya sumber styling & tema tetap **Variables (Primitives → Semantic → Component)** dan **Behavior Engine**. |
| **Sistem MCP** | Meniru keamanan & ergonomi **Bleed MCP**: timed permissions, granular scope (`Read` / `Comment` / `Edit` + layer scope), numbered layer previews, **one-click undo per AI turn**, local CLI `midas mcp`, dan headless render `midas render`. |
| **Play Mode** | **Tetap real DOM** (dikompilasi inkremental dari Rust) agar input, button, link, keyboard, dan state antd tetap nyata dan identik dengan kode React hasil export. |

---

## 2. Arsitektur Target (Rust Workspace)

```text
crates/
├── midas-core/      Model dokumen, binary command bus, history/undo per turn (user & AI),
│                    incremental sync, incremental layout (Auto Layout, 24-col Grid, Constraints),
│                    Variables store, Behavior Engine, template JSON loader, Auto Design System.
├── midas-render/    Full wgpu pipeline (WebGPU + WebGL2 fallback; native Vulkan/Metal/DX12),
│                    vector tessellation/SDF, stroke_area, GPU text shaping & glyph atlas,
│                    52 GPU photo adjustments/filters, 3D LUT, GPU background removal,
│                    14 built-in shader fills + custom WGSL live shader compiler.
├── midas-tools/     State machine terpadu untuk semua tool desain, vektor, boolean, smart guides,
│                    selection/lasso/mask, brush/eraser, healing/clone, liquify, shader handles.
├── midas-io/        Importer (.midas, .fig, layered .psd, .svg, HTML/CSS/Tailwind → layers) &
│                    Exporter (layered .psd, .svg, .pdf, .png, .jpg, .webp, React/TSX, HTML/CSS,
│                    Tailwind, SwiftUI, W3C DTCG tokens).
├── midas-mcp/       Server & CLI MCP gaya Bleed (timed permissions, layer scope, numbered previews,
│                    atomic AI-turn undo) + headless renderer (`midas --file X render -o out.png`).
├── midas-app/       Shell unified (egui panels + wgpu surface) untuk Web WASM dan Desktop native,
│                    dengan overlay Play real DOM.
└── midas-wasm/      Thin WASM binding (binary/typed-array buffer, tanpa JSON per edit).
```

> **Yang tetap JS/TS:** `apps/server` (auth, library registry, docs site, optional cloud sync), runtime `export-sources` untuk kode React yang dihasilkan, serta perilaku DOM `prototype/*.js` yang dijalankan oleh Play.

---

## 3. Prinsip Eksekusi

1. **Strangler pattern:** Midas tetap bisa dijalankan dan test tetap hijau setelah setiap fase; tidak ada rewrite besar-besaran sekaligus.
2. **Tanpa duplikasi & tanpa shim:** Begitu sebuah area berpindah ke Rust, implementasi JS lamanya dihapus di fase yang sama.
3. **Zero-JSON di hot path:** Dokumen tidak pernah diserialisasi ulang ke JSON per edit; komunikasi JS↔WASM memakai command & diff biner / typed-array buffer.
4. **Benchmark wajib:** Ukur sebelum & sesudah setiap fase (headed GPU, halaman CMS 4-frame + Design System hasil Generate) dan bandingkan terhadap [perf-baseline.md](perf-baseline.md).
5. **Round-trip aman:** File `.midas` lama yang valid tetap dapat dibuka; perubahan skema ditangani eksplisit sesuai aturan proyek.
6. **Aturan ketat Variables:** Seluruh warna, spacing, radius, dan motion template tetap berasal dari Variables (bukan Local Styles).
7. **Kepatuhan lisensi:** Adaptasi ide/kode dari proyek berlisensi permisif (mis. FigCraft `MIT OR Apache-2.0`) dicatat di header file dan `THIRD_PARTY_NOTICES`.

---

## 4. Roadmap 8 Fase

### Fase 1 — Rust Document Owner & Zero-JSON Bridge
**Tujuan:** Menuntaskan sisa Phase 3 (`3b`–`3e`) dan memutus ketergantungan pada JS `History` serta serialisasi JSON per operasi.

- **Scope:**
  - Switch owner dokumen ke `DocumentHandle` (sisa write site JS diselesaikan hingga `writeGuard` bersih di semua area).
  - Hapus JS `History`, `snapshot`, `restore`, dan `pageJson`.
  - Tambahkan mekanisme **derived writes** (`apply_unrecorded`), **lazy page insert**, dan **library copies in-memory** (tidak ikut disimpan).
  - Ganti bridge JSON string di `midas-wasm` ke **binary / typed-array buffer** untuk command & diff.
  - Pindahkan **component sync**, **instance overrides**, **commit scope**, dan **layout engine** (Auto Layout, 24-col Grid, Constraints, hug/fill; text measurement sementara dari JS sampai Fase 3) ke `midas-core` secara **incremental (dirty subtree saja)**.
- **Kriteria selesai:**
  - Semua unit test & browser edit suites hijau.
  - Edit 1 prop atau drag 1 layer tidak lagi menjalankan whole-page layout atau whole-page sync.
  - Waktu edit 1 toggle pada Design System turun dari ~370 ms menjadi **< 20 ms**.

### Fase 2 — Variables, Tokens & Behavior Engine di Rust
**Tujuan:** Menuntaskan Phase 4 (`4a`–`4c`) dan menjadikan Rust satu-satunya otak Design System otomatis.

- **Scope:**
  - Aktifkan `opt-level = 3` untuk `midas-core` dan hubungkan `tokens.rs` live store (selalu terbarui lewat command diff, tanpa reload).
  - Pindahkan `variableValue`, `typographyOf`, dan `shadowCss` ke store yang sama; hapus duplikasi di `tokens.js`.
  - Ubah `templates/*.js` menjadi **data JSON murni** yang dibaca langsung oleh Rust (dan oleh generator export).
  - Pindahkan **Anatomy builder**, **Auto Fix**, **Diagnostics**, dan **Generate Design System** ke `midas-core`.
  - Tegaskan aturan **NO Local Styles**: variabel tetap satu-satunya sumber nilai desain.
- **Kriteria selesai:**
  - 0 perbedaan hasil resolve token & output hash export dibanding JS pada seluruh fixture.
  - Generate Design System turun jauh di bawah 2,5 detik.
  - Tidak ada jalur kode `tokens.js` ganda.

### Fase 3 — Full WebGPU Renderer + WebGL2 Fallback
**Tujuan:** Menghapus jalur raster CPU Canvas 2D dan seluruh bottleneck `toDataURL`.

- **Scope:**
  - Bangun `crates/midas-render` berbasis `wgpu` dengan backend **WebGPU** dan fallback **WebGL2** otomatis (tidak lagi jatuh ke Canvas 2D CPU).
  - Render penuh di GPU: rounded/smoothed rects, per-corner radius, ellipses, path/vector tessellation, boolean ops, solid/linear/radial/angular/diamond/image/pattern/video paints, `stroke_area` (inside/center/outside/dashed/per-side), masks, drop/inner shadow, layer blur, backdrop blur, dan glass.
  - **GPU Text Engine:** shaping (`harfrust`/`cosmic-text`), line breaking, glyph outline (`skrifa`), glyph atlas dinamis (menggantikan reset raster cache saat font datang).
  - Hapus semua penggunaan `toDataURL` dari pipeline render dan Play.
- **Kriteria selesai:**
  - **60–120 FPS** pada 5.000+ layer (pan, zoom, drag) di GPU terintegrasi; **0 ms `toDataURL`** di profil CPU.
  - Parity canvas vs Play hijau pada seluruh suite browser (termasuk line breaks teks & gradient kompleks).

### Fase 4 — Fitur Desain Bleed: Photo Editing Non-Destruktif & Live Shaders
**Tujuan:** Menambahkan kemampuan kreatif utama Bleed langsung di pipeline GPU `midas-render` (**tanpa Local Styles**).

- **Scope:**
  - **Non-Destructive Photo Editing Engine (GPU):**
    - 52 adjustment & filter non-destruktif (Exposure, Contrast, Highlights/Shadows, Levels, Curves + live Histogram, HSL, Clarity, Vibrance, Noise/Grain, Sharpen, Blur, Distort, dll.) disimpan sebagai node effect stack non-destruktif.
    - 12 built-in **3D LUTs** + dukungan impor file `.cube`.
    - **Local GPU Background Removal** (berjalan lokal di WebGPU, tanpa upload ke server).
  - **Live GPU Shaders (Shader Mode):**
    - 14 built-in procedural GPU shader fills yang dapat dipasang pada shape/frame apa pun.
    - Editor **custom WGSL shader** di dalam Midas dengan validasi compile-time dan **uniform parameter otomatis menjadi slider UI**.
  - Nilai shader/filter tetap bisa di-bind ke **Variables** bila bertipe angka/warna (bukan Local Styles).
- **Kriteria selesai:**
  - Photo adjustments, 3D LUT, dan live shader berjalan real-time ≥ 60 FPS pada gambar 4K di GPU terintegrasi.
  - Background removal berjalan 100% lokal di browser (WebGPU) & desktop.

### Fase 5 — Bleed-Style Tools Suite
**Tujuan:** Mengganti state machine tool yang tersebar di `midas.js` dengan `crates/midas-tools` yang lengkap seperti Bleed.

- **Scope:**
  - **Layout & Vector Tools:** Frame, Section, Auto Layout/Grid drag-drop, Pen/Bezier editor, Pencil, Shapes, Boolean live ops, Smart Guides & snapping sub-pixel, Eyedropper, Slice.
  - **Photo Retouching & Selection Tools:** Rectangular/Elliptical Marquee, Lasso, Magic/Subject Selection, Quick Mask, Layer & Vector Masking, Feather/Refine Edge.
  - **Brush & Warp Tools (GPU):** Brush, Eraser, Dodge/Burn, **Healing / Clone Stamp**, dan **Liquify** (mesh warp real-time di GPU).
  - **Interactive Paint & Shader Handles:** Handle langsung di canvas untuk gradient (linear/radial/angular/diamond), crop/transform image, dan parameter live shader.
- **Kriteria selesai:**
  - Semua tool berjalan lewat satu state machine Rust tanpa lag input (< 1 frame latency) dan terintegrasi dengan undo/redo atomik.

### Fase 6 — Sistem MCP seperti Bleed & CLI Headless
**Tujuan:** Meningkatkan `/mcp` Midas agar setara keamanan, kontrol, dan kapabilitas **Bleed MCP**.

- **Scope:**
  - **Timed Permissions:** Token / sesi izin sementara (15 menit, 1 jam, 4 jam default, hingga 24 jam) yang dapat dicabut seketika.
  - **Granular Scope:** Level akses **`Read`**, **`Comment`**, atau **`Edit`**, ditambah pembatasan **layer / page / frame scope** agar agen AI hanya menyentuh area yang diizinkan.
  - **Visual Feedback & Safety:** **Numbered layer previews** untuk referensi elemen yang presisi, serta **one-click undo per seluruh AI agent turn** (semua mutasi satu giliran AI dikelompokkan dalam 1 transaksi history bertanda `agentTurn`).
  - **Tooling Lengkap:** Expose tool desain, layout, Variables, Behavior props/slots, photo adjustments, live shaders, dan komentar melalui protokol MCP standar.
  - **CLI Lokal & Headless Renderer:**
    - `midas mcp` — menjalankan MCP server lokal langsung ke dokumen aktif / file `.midas`.
    - `midas --file design.midas render -o out.png` — render headless lewat GPU/software tanpa membuka UI.
- **Kriteria selesai:**
  - Klien MCP (Claude Code, Cursor, dll.) dapat membaca, memberi komentar, dan mengedit dengan izin terbatas waktu, layer scope, preview bernomor, serta rollback 1 klik per turn.

### Fase 7 — Interoperabilitas Luas, Code Export Multi-Target & Local-First/CRDT
**Tujuan:** Membuka alur kerja dua arah dengan alat desain & kode lain serta mendukung mode offline + kolaborasi realtime.

- **Scope (`crates/midas-io`):**
  - **Importer:** `.midas`, `.fig` (Figma), **layered `.psd`** (Photoshop), `.svg`, dan **reverse-parse HTML / CSS / Tailwind → editable layers**.
  - **Exporter:** `.midas`, **layered `.psd`**, `.svg`, **`.pdf`**, `.png`, `.jpg`, **`.webp`**.
  - **Code Export Multi-Target:** HTML, CSS, Tailwind, **React/TSX** (pertahankan generator typed `forwardRef` Midas), **SwiftUI**, dan **W3C DTCG design tokens**.
- **Scope Local-First & Kolaborasi:**
  - Mode **local-first offline** dengan file `.midas` langsung di disk/OPFS (tanpa wajib login untuk kerja lokal).
  - Sinkronisasi opsional dengan **Midas Server** (library registry, team accounts) serta **kolaborasi realtime CRDT terenkripsi** (menindaklanjuti hasil spike Yjs / `midas-backlog.md`).
- **Kriteria selesai:**
  - Round-trip import/export `.psd`, `.svg`, `.pdf`, dan reverse-parse HTML/Tailwind teruji dengan fixture otomatis.
  - Mode offline penuh berjalan tanpa server aktif.

### Fase 8 — Full Rust UI (`egui` Panels) & Incremental Play Compiler
**Tujuan:** Menutup migrasi penuh dengan menghapus panel DOM Studio dan mempercepat masuk ke Play mode.

- **Scope:**
  - **Shell & Panel (`crates/midas-app`):** Pindahkan panel Layers, Design, Behavior, Prototype, Variables, Assets, Shader Editor, Photo Adjustments, menu, picker, dan floating windows ke **`egui`** secara bertahap (hapus versi DOM tiap panel begitu versi `egui` lulus).
  - Integrasikan kembali **desktop native** (`eframe` atau `Tauri` — diputuskan saat Fase 8a berdasarkan kebutuhan OS integration & Play WebView).
  - **Incremental Play Compiler:** Rust mengompilasi perubahan scene menjadi patch HTML/CSS inkremental ke overlay **Play real DOM** (tanpa membangun ulang seluruh pohon dokumen).
- **Kriteria selesai:**
  - Tidak ada lagi kode DOM tersisa di editor utama (kecuali overlay Play real DOM).
  - `Enter Play` pada file 5.000+ layer turun dari 835 ms menjadi **< 100 ms**.
  - Seluruh browser parity suite lulus.

---

## 5. Risiko Utama & Mitigasi

| Risiko | Dampak | Mitigasi |
|---|---|---|
| **Ukuran bundle WASM** (`wgpu` + `egui` + `cosmic-text` + model BG removal) | Load awal di web membengkak | Pecah model BG removal sebagai lazy-download terpisah (di-cache OPFS); aktifkan `opt-level = "s"`/`3` per crate, LTO, dan `wasm-opt` terbaru. |
| **Input teks & IME di Rust/egui** | Pengalaman ketik bahasa CJK/aksen & aksesibilitas menurun dibanding HTML | Evaluasi jembatan IME native/browser sejak Fase 3; pertahankan **Play** sebagai real DOM agar produk akhir tetap punya aksesibilitas web penuh. |
| **Kompleksitas shader/filter di WebGL2 fallback** | Beberapa fitur WebGPU (compute shader BG removal / custom WGSL) tidak jalan mentah di WebGL2 | Sediakan jalur fragment shader fallback untuk filter/LUT; beri indikator eksplisit bila fitur compute-only membutuhkan WebGPU. |
| **Pengujian pixel & UI browser** | Unit test Rust tidak memverifikasi piksel atau interaksi pointer | Pertahankan Playwright parity gate sebagai verifikasi piksel otomatis di setiap fase. |
| **Scope terlalu besar** | Proyek mandek di tengah jalan | Kerjakan **satu fase dalam satu waktu**; setiap fase menghasilkan Midas yang berfungsi dan terukur lebih cepat dari sebelumnya. |

---

## 6. Cara Kerja per Fase

1. Gunakan **Graphify** (`graphify-out/graph.json`) sebelum membaca file besar untuk memetakan dependensi dengan hemat konteks.
2. Buat task plan rinci per fase di `docs/superpowers/plans/` saat fase tersebut dimulai.
3. Ikuti alur: ukur baseline → implementasi (TDD) → verifikasi parity & unit test → code review → perbarui status di dokumen ini (dan pindahkan fase yang tuntas ke [midas-history.md](midas-history.md)).
