# Midas History — Arsip Milestone & Rencana yang Sudah Selesai

Dokumen ini mengompilasi seluruh pencapaian, tahap desain sistem, optimasi performa, uji coba kolaborasi, dan fase awal migrasi Rust yang **sudah selesai** per **2027-01-01**. Dokumen sumber lamanya diarsipkan di `.docs-backup/docs-2027-01-01/` (di luar git).

Untuk rencana aktif ke depan (Full Rust + fitur desain Bleed + MCP + Tools), lihat [midas-v2-plan.md](midas-v2-plan.md). Untuk sisa backlog non-v2, lihat [midas-backlog.md](midas-backlog.md).

---

## 1. Design System & Komponen antd

Sumber lama: `roadmap.md`, `grid-plan.md`, `form-validation.md`, `table.md`, `audit-tahap7.md`, `superpowers/specs/2026-12-24-menu-design.md`.

| Tahap / Area | Status & Tanggal | Ringkasan Hasil |
|---|---|---|
| **P0 Foundations** | Selesai (2026-12-14) | Base tokens (Primitives → Semantic → Typography), Spacing, Radius, Border, Shadow, Icon Size, Motion (`duration`/`easing`), dan Z-index (`z-dropdown` sampai `z-notification`). |
| **P1 & Stabilisasi Button** | Selesai (2026-12-30) | Stroke, label, icon slot, disabled, motion, serta seluruh tahap 1–7 memenuhi parity canvas vs Play. |
| **Tahap 1 — Layout dasar** | Selesai (2026-12-23) | **Space** (`separator`, `stretch`, size berpasangan, `Space.Addon`, `Space.Compact` bersarang), **Flex** (`justify`, `align`, `wrap`, `gap`, `vertical`), dan **Grid `Row`/`Col` 24 kolom** (`gutter` padding, `justify`, `align`, `wrap`, `offset`, `push`, `pull`, `order`, `flex`, breakpoint `xs`–`xxl`). Rencana lama 12/4 kolom (`grid-plan.md`) resmi digantikan. |
| **Tahap 2 — Komponen prioritas** | Selesai (2026-12-24) | **Popconfirm** (2026-12-23) dan **Descriptions** (2026-12-24). |
| **Tahap 3 — Form** | Selesai (2026-12-24) | **Select** (status, variant, placeholder, clear, search, loading, group, mode `multiple` & `tags` dengan chip, `maxCount`, `maxTagCount`, `tokenSeparators`, `listHeight`, `placement`, `prefix`; menggantikan ChipInput & MultiSelect), **FormItem** (`help`, `extra`, validasi, spinner `validating`, tooltip label, `hasFeedback`), **Form Validation** di Play & export (`rules`, `validateTrigger`, Button `htmlType="submit"`), **Checkbox Group**, **Input.OTP** (menggantikan OTP/PIN Input), dan **InputNumber** mode spinner (menggantikan Quantity Selector). |
| **Tahap 4 — Feedback** | Selesai (2026-12-24) | **Result** (success, error, info, warning, 404, 403, 500), **Notification** (menggantikan Toast; 6 posisi, duration, showProgress, pauseOnHover, stack antd >3), dan **Message** (termasuk loading, duration). Export `useNotification` / `useMessage`. |
| **Tahap 5 — Navigasi & Data** | Selesai (2026-12-25) | **Menu** 4 slice (SubMenu, Group, Divider, mode `inline`/`vertical`/`horizontal`, `inlineCollapsed`, hover floating submenu, menggantikan SideNavbar & NavItem dengan **Layout Sider**), **Dropdown Menu**, **Tabs** (Tab Pane & `tabPlacement` 4 sisi + tampilan card), **Pagination** (`total`, `pageSize`, `showTotal`, `showSizeChanger`, quick jumper, simple, hideOnSinglePage), **Drawer** (4 placement + shadow antd), **Table** (filter kolom dengan Checkbox Group, expandable row, Mini Table dihapus), **TreeSelect** (single/multiple, search, clear, `treeCheckable`, `loadData`), **Image & PreviewGroup** (toolbar zoom/rotate/flip, keyboard, count). |
| **Tahap 6 — Ganti sisa Modula** | Selesai (2026-12-25) | **Upload** (`select`/`drag`, `text`/`picture`/`picture-card`/`picture-circle`, menggantikan File Upload & File Card), **Timeline** (`left`/`right`/`alternate`, pending, reverse, custom dot, menggantikan Activity Feed), **Statistic** (dalam Card, menggantikan Stat Card; termasuk formatter, Countdown, Timer), **Collapse**, **Steps**, **Rate** (`allowHalf`, character, tooltips, keyboard), dan **Segmented** (menggantikan Accordion, Stepper, Rating). |
| **Tahap 7 — Kelengkapan & Audit** | Selesai (2026-12-30) | **Progress** (`line`/`circle`/`dashboard`, steps, `success.percent`, `active`, gradien via fill), **Avatar Group** (overlap, max count popover), **Badge** (children, offset, status dot), **Slider** (`vertical`, `marks`, `included`, tooltip, `reverse`), **Button** (`shape`, `ghost`). Audit Tahap 7 item 1–12 selesai (2026-12-26 s.d. 2026-12-29), cek tampilan antd v6 (2026-12-28), serta penambahan 17 kasus parity canvas vs Play (2026-12-30). |
| **Tahap 9 — Docs, API & Library** | Selesai (2026-12-30) | Situs dokumentasi gaya antd (pencarian, tema gelap, playground live preview + kode, 27 halaman skenario), **Design System API** read-only dengan token API (`design-system-api.md`), **Export interaktif** (controlled & uncontrolled dengan callback antd), serta **Icons lewat library** (`Icon/<nama>`, diuji di `library-e2e.browser.test.mjs`). |

---

## 2. Engine & Fitur Inti yang Sudah Selesai

Sumber lama: `input-managed-text.md`, `slots.md`, `perf-behavior-lag.md`, `redesign-plan.md`, `ai-plan.md` (bagian MCP awal).

| Area | Status | Ringkasan |
|---|---|---|
| **Input Managed Text** | Selesai (`feat/fahmi`) | Langkah 1–6 selesai: Input baru hanya memiliki satu text node (placeholder); value, prefix, suffix, dan counter hanya dibuat saat prop aktif. |
| **Slots Konten** | Selesai (langkah 1–8) | Kontrak slot, box, tombol plus, seed, `accepts`, `preferred` selesai (`697291a`–`aaaa8f2`). Sisa gap ada di [midas-backlog.md](midas-backlog.md). |
| **Prototype + Play** | Selesai | Aksi navigasi, overlay, conditional, variable, toggle, state, popup, sort tabel, dan dismiss button berjalan langsung dari pohon layer sebagai real DOM. |
| **Optimasi Lag Behavior Tab** | Selesai (2026-12-14) | `perf-behavior-lag.md`: hanya transaksi terluar yang commit (Generate Design System **11,4s → 2,5s**), `indexItems` + `diagnoseDocument({ only })` (**627ms → 6–11ms**), `commitOnly` untuk instance edit (**1,1s → 0,37s**), batch refresh font (**3,4s → 0,2s**). |
| **UI Redesign Studio (Lama)** | Log historis | Penyesuaian layout/CSS Studio lama (`redesign-plan.md`). Akan digantikan oleh migrasi panel ke `egui` di Fase 8 [midas-v2-plan.md](midas-v2-plan.md). |
| **MCP Tahap Awal** | Selesai | Endpoint `POST /mcp` Streamable HTTP, token baca/tulis (`mdt_...`), queue `apply_changes` / `get_operation` (`mcp.md`). Akan ditingkatkan ke sistem MCP ala Bleed di Fase 6 [midas-v2-plan.md](midas-v2-plan.md). |

---

## 3. Kolaborasi Tahap 0 (Yjs Spike)

Sumber lama: `superpowers/plans/2026-12-23-kolaborasi-tahap-0.md`, `superpowers/specs/2026-12-23-kolaborasi-hasil-uji.md`.

- **Status:** Selesai (2026-12-23).
- **Keputusan:** Lanjut dengan pendekatan CRDT (**per page**), dengan batas memori yang direvisi menjadi *page terbesar file nyata di bawah 50 MB*.
- **Tindak lanjut:** Tahap 1 gerbang lazy-page dan sinkronisasi realtime masuk ke [midas-backlog.md](midas-backlog.md) dan diselaraskan dengan Fase 7 [midas-v2-plan.md](midas-v2-plan.md).

---

## 4. Migrasi Rust — Bagian yang Sudah Selesai

Sumber lama: `rust-migration-analysis.md`, `rust-plan.md`.

| Fase | Status | Ringkasan |
|---|---|---|
| **Studi FigCraft** | Selesai (2026-11-13) | Audit arsitektur FigCraft (lisensi `MIT OR Apache-2.0`). Diambil pola `stroke_area` dan model paint; tidak menggunakan renderer CPU tiny-skia. |
| **Phase 0 — WASM Bridge** | Selesai | Workspace Rust (`crates/midas-core`, `crates/midas-wasm`), `scripts/build-core.mjs`, wrapper `packages/builder-core/src/core/index.js`. |
| **Phase 1 — Paint & Stroke** | Selesai (2026-11-13) | `paint.rs` (Solid, Linear, Radial, Angular, Diamond, Pattern, Image, Video + blend + adjustments) dan `stroke.rs` (`stroke_area`: alignment, dashes, joins, caps, per-side). |
| **Phase 3a — Typed Document Model** | Selesai (2026-12-30) | `json.rs` & `document.rs`: model dokumen bertipe dengan round-trip JSON byte-per-byte (`testing.midas`, fixtures, Design System 2,8 MB / 3.795 node) dan penolakan versi `behavior` yang tidak cocok. |
| **Phase 3b & 3c — Commands & History (Core)** | Dibangun, belum di-wire (2026-12-30) | `edit.rs`, `history.rs`, `DocumentHandle` (WASM) dan mirror JS `core/mirror.js`. Parity lulus di `coreCommands.test.js`. Di sisi JS, `documentWrites.js` + `writeGuard.js` sudah memindahkan area Geometry, Structure, Text, Style, Components, Prototype, dan Pages/Guides. |
| **Phase 4a — Token Store (Core)** | Dibangun, belum di-wire (2026-12-30) | `tokens.rs`: 0 perbedaan pada 25.276 panggilan `resolveTokens`; 25 ms (Rust `opt-level=3`) vs 59–61 ms (JS). Menunggu switch owner Phase 3b agar tidak reload store per panggilan. |
| **V2 Rust Crates (Kerangka Fase 1–8)** | Selesai kerangka (2027-01-01) | Seluruh crate dibangun (`midas-core`, `midas-render`, `midas-tools`, `midas-io`, `midas-mcp`, `midas-app`, `midas-cli`, `midas-wasm`) dan UI shell Studio disatukan dengan layout ala Bleed (`7532153f`). Penutupan gap fitur penuh vs `anomalyco/bleed` dilanjutkan melalui [bleed-parity-plan.md](bleed-parity-plan.md). |

> **Status Tauri Shell (Phase 2 lama):** Kode di `src-tauri/` ada namun tidak aktif. Diputuskan diintegrasikan kembali dengan shell native/desktop di Fase 8 [bleed-parity-plan.md](bleed-parity-plan.md).
