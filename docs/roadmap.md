# Midas Roadmap

Diperbarui 2026-12-23 dari kondisi kode (`AGENTS.md`, `docs/behavior-spec.md`, `docs/prioritas-p0-p3.md`, `docs/slots.md`, `docs/prototype-spec.md`, `docs/rust-plan.md`). Kalau ada yang beda, dokumen-dokumen itu yang menang. Urutan level komponen (P0 sampai P3) ada di [prioritas-p0-p3.md](prioritas-p0-p3.md); aturan parity ada di [parity.md](parity.md).

Urutan fase: **0 → 1 → 2 → 3 → 4**. Fase berikutnya baru mulai kalau exit criteria fase sebelumnya terpenuhi.

Legenda: `[x]` = kode ada dan teruji unit test; `[ ]` = belum; catatan "browser" = belum diverifikasi di browser.

## Prinsip (berlaku di semua fase)

- "Sesuai Ant Design" = struktur saja (variant, props, state, size, slot). Nama bebas Midas.
- Semua nilai dari variable file (Primitives → Semantic), tidak disalin dari antd.
- Hug/fill/fixed milik node; engine hanya menulisnya untuk mengunci sumbu yang terikat variabel (`fixBoundAxes`).
- Engine generik dan schema-driven. Tidak ada kode khusus per component di engine.
- Satu stroke, satu penggambar (`stroke-area` di core Rust, `geometry/stroke-area.js`, dipakai bersama Play dan codegen).
- Strict: tanpa legacy, tanpa migration shim. File lama di-regenerate.
- Preview-only state (hover/active/focus) color-only, studio-only, ditolak saat disabled. Animasi hanya di Play/codegen.
- Tiap perubahan yang menambah aturan, lokasi file, atau known issue: update `AGENTS.md` 1 sampai 3 baris.

---

## Prioritas P0 sampai P3 (audit 2026-12-11)

Aturan naik level dan isi tiap level ada di [prioritas-p0-p3.md](prioritas-p0-p3.md). Bagian ini mencatat keadaan kode terhadap dokumen itu.

**P0 (Foundations): selesai (ditutup 2026-12-14, `prioritas-p0-p3.md` §3).** Sudah ada: Primitives, Semantic (nama Ant), Typography, spacing (`space-*`), radius, border, icon size, dan token effect (shadow).

- [x] Motion Duration (`duration-fast` 100, `duration-base` 200, `duration-slow` 300, ms) dan Motion Easing (`easing-out`, `easing-in-out`, `easing-linear`) sebagai koleksi global, di `ant-map.json` (`Motion`) dan di snapshot. Token kind `duration` dan `easing` diterima oleh schema dan resolver (`motion-tokens.test.js`).
- [x] Button memakai variabel motion: transisi focus (ring) membaca `--motion-duration-base` dan `--motion-easing-out`. Stylesheet yang membacanya menutup dengan blok `:root` dari collection Motion di dokumen (`motionRootCss`), sehingga Play dan export sama. Export ditolak sampai Generate base membuat variabelnya.
- [x] Modal (`antd-dialog`) punya motion (2026-12-13, keputusan: tanpa state buka). Buka dan tutup tetap milik overlay Prototype, jadi animasi masuk adalah `motion.enter` pada root (keyframe opacity 0 dan scale 0,9 ke tampilannya sendiri, `--motion-duration-slow` dan `--motion-easing-out`), diputar saat root digambar (overlay terbuka atau mount) di Play dan export. Keluar memakai `motion.exit` yang sudah ada (dismiss, Esc). Reduced motion mematikan animasinya. Canvas tetap statis. Parity browser Dialog lolos di semua Size dan state (`dialog.browser.test.mjs`, 2026-12-13).
- [x] Parity browser Button (`parity-fixture.browser.test.mjs`, frame Parity/Button/*): lolos semua state (2026-12-13): geometri 0,5px, pixel share di bawah 1.5% dengan mask tepi glyph (`maskEdges` di `pixelDiff`, `docs/parity.md` 5.1; piksel datar dibandingkan tanpa blur, jadi inti glyph yang salah tetap gagal). Loading punya mismatch nyata: border transparan dicampur putih, jadi muncul garis terang 1px; kini dicampur transparan (`blockedRules`). Modal belum dites.
- [x] Z-index dan level shadow dicek (2026-12-13). Z-index belum ada sama sekali dan popup memakai literal (`z-index: 10` dan `1`): kini koleksi `Z-index` (Base: `z-dropdown` 1000, `z-popover` 1010, `z-drawer` 1020, `z-modal` 1030, `z-toast` 1040, `z-tooltip` 1050; mapping `ZIndex` di `ant-map.json`, snapshot, `staticPlan`), dibaca engine lewat `var(--z-...)` dan ditulis ke `:root` oleh `zRootCss` (bukan tokenKind template). Kotak opsi Select dan menu Breadcrumb memakai `z-dropdown`. Level shadow sudah cukup: `none`, `card-borderless` (halus), `secondary` (float). `handle`, `card-hover` dan `card-borderless` per komponen adalah keputusan lama, tidak diubah. Popover, drawer dan tooltip templatenya ada sejak 2026-12-13 (Batch P1-D, diserap dari Modula; lihat `prioritas-p0-p3.md`), dan popup memilih lapisannya (`layer`: dropdown, popover, tooltip). Belum dipakai: modal, toast.

P0 selesai. Parity browser P1 (termasuk Batch P1-D sampai P1-G) sudah lulus dan satu halaman penuh P1 lulus (`p1-page.browser.test.mjs`, 2026-12-23); sebagian P2 dan P3 sudah dibangun. Status per komponen ada di `prioritas-p0-p3.md` 4.1a.

**P1 (inti), menurut `prioritas-p0-p3.md` §4.1:**

| Batch | Sudah ada (template) | Belum ada |
|---|---|---|
| A statis | Button, Tag, Badge, Card, Alert, Avatar, Divider, Text, Title, Paragraph, Link, Empty, Skeleton, Spin | |
| B form | Input, Checkbox, Radio, Switch, Select (dropdown lewat popup generik), FormItem (schema saja, tanpa validasi) | Validasi FormItem |
| C struktur | Table, Pagination, Tabs, Dialog, Breadcrumb, Menu (`antd-menu` + `antd-nav-item`), Layout (`antd-layout` + PageHeader, Content, Footer), DropdownMenu (`antd-dropdown-menu`) | |

## Fase 0: Stabilisasi (sebelum component baru)

Tujuan: fondasi Button bersih, supaya component lain tidak mewarisi bug.

- [x] Fix stroke: satu penggambar (host border vs overlay), tanpa outline permanen di base rule
- [x] Fix label Button di Play (`rootLayoutOf` / `labelLayoutOf` / `generateComponent(master)`)
- [x] Fix icon slot: fill slot, gap default 16, icon tampil di Play, picker start/end untuk `both`
- [x] Disabled state tidak mewarisi hover/pressed/focus
- [x] Bikin `AGENTS.md` awal: Decisions, Code map, Known issues, Antrean
- [x] Push branch `feat/fahmi` (sudah ada di origin)
- [x] Catat known issue: test `selColorSwatch` gagal (pre-existing) — basi, tidak ada di repo (triase 2026-10-31)

Triase 2026-10-31 (baseline: builder-core 642 lulus, studio 43 lulus, 0 gagal). Baseline terakhir di `AGENTS.md`: builder-core 842, studio 53, 0 gagal.

**Exit:** Button outlined/solid/dashed tampil benar di canvas, Play, dan codegen. **Terpenuhi** (dikonfirmasi user 2026-11-18).

---

## Fase 1: Component schema + template + behavior

Tujuan: semua component punya schema JSON, template sebagai component, dan behavior-nya.

Referensi struktur: `D:\antd-ref\components\<nama>` (read-only).

| Batch | Component | Status |
|---|---|---|
| 1 | Input (kind `text`, `password`, `textarea`) | ✅ Kode selesai. Text dan Password single-line; Textarea (kind `textarea`) multi-line. Browser: lihat `docs/input-managed-text.md`. |
| 2 | Checkbox, Radio, Switch | ✅ Kode dan template ada. Radio Group sudah ada (batch A, lihat di bawah). |
| 3 | Tag, Alert | ✅ Kode dan template ada. Alert punya slot icon, close, action, dan Banner. |
| 2a (tambahan) | Badge, Card, Divider, Avatar, Text, Title, Paragraph, Link, Icon Button, FormItem, List, InputNumber | ✅ Kode ada (registry dan template). Badge corner count belum dibuat. |
| 4 | Spin, Empty, Search Field | ✅ Kode, test unit, dan browser lulus (2026-11-19). |
| 5a | Statistic (Tier 0) | ✅ Kode, template, unit test, conformance. Browser lulus (`spin-empty-search.browser.test.mjs`, 2026-11-24). Size xs sampai xl. |
| 5c | Skeleton (`antd-skeleton`) | ✅ Satu komponen; Type memilih Text, Paragraph, Avatar, Button, Input, Image, Node. Browser parity lulus di semua Type dan Size (`skeleton-parity.browser.test.mjs`). Belum: jarak antara avatar dan teks. |
| M1 | Modula batch 1 (P1-D): Tooltip, Popover, Drawer | ✅ Parity lulus di semua Size (2026-12-14). Placement `auto` tidak masuk parity (Play mengukur ruang); Popover hanya diuji dengan placement top. |
| M2 | Modula batch 2 (P1-E): Segmented, Accordion, Stepper | ✅ Kode, Play, dan parity lulus di semua Size (2026-12-14). |
| M3 | Modula batch 3 (P1-F): Rating, Slider, Calendar, Time Panel, Date Picker, Time Picker | ✅ Kode, Play, dan parity lulus di semua Size (2026-12-14). Belum: state milik export (rating, slider, kalender, jam). |
| 5d | Tabs (`antd-tabs` + `antd-tab`, P1) | ✅ Seleksi, Plus, Closable, ikon, badge, Type card, Indicator; parity lulus (`tabs-parity`, `tabs-options-parity`). Belum: isi panel per tab (menunggu data Prototype), posisi tab, tab bisa diseret, dan parity Type card serta Show Indicator di browser. |
| 5b | Progress (Tier 0) | ✅ Dibangun (`antd-progress`, `ratio` Slider tanpa thumb), parity lulus (2026-12-14). Belum: teks persen dan tipe lingkaran. |
| A | Pagination, Breadcrumb, Table Toolbar | ✅ Parity lulus (`navigation-toolbar.browser.test.mjs`). Pagination menggambar item halaman, Breadcrumb bisa menambah item dan Truncated, Table Toolbar punya filter Popover. Belum: filter terhubung ke tabel, export dropdown Breadcrumb. |
| A | Radio Group | 🟡 Satu nilai dari Radio eksklusif di kotak opsi (2026-11-26, keputusan user). Klik di Play dan pilihan di canvas mengosongkan yang lain. Browser lulus (`radio-group.browser.test.mjs`). Plus sudah ada (batch `addable`, mulai dengan dua Radio). Belum: prop `options` dan `value` berbasis data, export state pilihan. |
| 1b | Toast (`antd-toast`, P1) | ✅ Parity lulus di semua Size dan state (2026-12-16). Belum: penempatan dan durasi auto-close. |
| 1c | Select dropdown | ✅ Popup generik (`prototype/popup.js`): buka, klik luar, Escape, pilihan, keyboard. Parity lulus; MultiSelect ada. Belum: klik luar dan keyboard di export, kontrol Open di panel Behavior. |
| 5+ | Select, Table, dll. | ✅ Select, Table, Dialog, Layout, dan DropdownMenu ada. Parity DropdownMenu hanya perilaku Play. |

Per component, selesai kalau:
- [ ] Schema JSON (collections, persistent props, slots, features)
- [ ] Template by hand sebagai data schema
- [ ] Auto-bind (collection bind, auto-match, mode write)
- [ ] Diagnostics hanya cek collection yang dibutuhkan
- [ ] State: hover/focus/focus-visible/disabled
- [ ] Play + codegen
- [ ] Test untuk binding dan kind baru
- [ ] `AGENTS.md` terupdate

Catatan: Input (batch 1) memenuhi semua item kode di atas. Checklist ini belum diaudit per component.

**Exit:** semua component P1 menurut `prioritas-p0-p3.md` §4.1 punya template yang jalan di canvas, Play, dan codegen. Terpenuhi (P0 selesai 2026-12-13, Layout dan DropdownMenu 2026-12-13); parity browser DropdownMenu hanya perilaku Play.

---

## Fase 2: Prototype + Play (DOM)

Tujuan: preview DOM setia ke canvas dan prototype lengkap.

Prototype (`docs/prototype-spec.md`):
- [x] Conditional (Round 7: model, validator, Play, panel).
- [x] Prototype: interaksi punya daftar aksi berurutan (decision 18, versi 2), dan panel bergaya Figma (kartu per interaksi, aksi sebagai blok). Drag untuk mengurutkan aksi top-level sudah ada (`prototype-drag.browser.test.mjs`). Belum: drag di cabang conditional.
- [x] Set variable (decision 17): model, validasi, Play (nilai untuk sesi, dokumen tidak ditulis), panel. `set-variable.browser.test.mjs`.
- [x] Overlay / dropdown / popover (decision 15 dan 16): model, validasi, player, Play, panel. `overlay.browser.test.mjs`, `overlay-panel.browser.test.mjs`. Export overlay tidak direncanakan (prototype preview, bukan kode komponen).
- [x] Interaksi Modal lewat `antd-dialog`: open/close, klik luar, Escape (`dismissKey`), dan loading di Play (`dialog.browser.test.mjs`, 2026-11-26). Input dan Alert: Play dicek di browser (`alert.browser.test.mjs`, `input-live.browser.test.mjs`).

Fidelity Play:
- [x] Grid layout di canvas, Play, dan export (12 atau 4 kolom; `grid-parity.browser.test.mjs` lulus, 2026-12-13). Lihat `docs/grid-plan.md`.
- [x] Mask di auto layout: mask rect dan ellipse menjadi clip-path pada layer di atasnya, dengan posisi tersimpan (`prototype-fidelity.test.js`). Mask bentuk lain atau pada layer yang dirotasi masih dilaporkan, tidak digambar.
- [x] Motion (Play dan codegen saja, bukan canvas): sudah untuk Button, Input, Checkbox, Radio, Switch, Divider
- [x] Audit stroke overlay: `stroke-area.browser.test.mjs` membandingkan canvas dan Play untuk setiap alignment, bentuk, paint, dash, dan per-side.
Opsional:
- [ ] Generator schema dari source antd (struktur saja, nilai tetap dari variable)

Di luar daftar ini tapi masih rencana (lihat `docs/play-from-tsx.md`, `docs/form-validation.md`, belum dibangun):
- [ ] Play dari TSX (langkah 1 sampai 9)
- [ ] Validasi FormItem (rules, validateStatus, trigger)

**Exit:** flow prototype dengan conditional, variable, dan overlay jalan di Play tanpa beda dengan canvas. **Terpenuhi.**

---

## Fase 3: Publish library + dokumentasi live

Tujuan: library bisa dipublish dan tiap component punya dokumentasi dengan live preview.

Status: **sebagian besar sudah dibangun** (lihat `docs/react-package.md` dan `docs/workflow.md`). Status di bawah dari dokumen dan kode, belum diuji ulang di 2026-12-23.

- [x] Format paket library (components + variables + schema + versi)
- [x] Flow publish / update / versioning
- [x] Konsumsi library dari file lain
- [x] Situs dokumentasi, satu halaman per component (`/docs/<library>`)
- [ ] Live preview per level: Component → Variant/Property → State → Slot (preview langsung dengan kontrol sudah ada; cakupan per level belum diperiksa)
- [x] Props table dari schema (otomatis, bukan ditulis tangan)
- [ ] Contoh codegen per component (belum diperiksa)

**Exit:** library dipublish dari Midas, dan tiap component punya halaman docs dengan live preview yang berubah mengikuti property.

---

## Fase 4: Icon di server

Tujuan: icon reusable tanpa harus ditaruh di page design.

Status: **belum mulai.** Icon saat ini masih dari page `Icons` dan `ICON_SET` (lihat `AGENTS.md`).

- [ ] Penyimpanan icon di server (upload, kategori, nama unik, versi)
- [ ] API list / search / fetch (SVG)
- [ ] Icon picker baca dari server (ganti sumber "semua component di semua page")
- [ ] Icon slot menyimpan referensi ke server, bukan salinan node
- [ ] Play dan codegen resolve icon dari server
- [ ] Migrasi icon yang sekarang ada di page design (di-regenerate, tanpa shim)
- [ ] Icon ikut paket library di Fase 3

**Exit:** file baru bisa memakai icon tanpa membuat page icon.

> Catatan: Fase 4 ada di akhir, tapi picker icon dipakai sejak Fase 1. Selama Fase 1 sampai 3, abstraksi sumber icon (`iconSource`) dijaga terpisah dari picker supaya pergantian ke server nanti kecil.

---

## Jalur Rust (paralel, `docs/rust-plan.md`)

| Fase Rust | Status |
|---|---|
| 0 WASM bridge | Selesai |
| 1 Paint dan stroke | Selesai (2026-11-13) |
| 2 Shell Tauri | Sedang berjalan (`feat/desktop-shell`) |
| 3 Model dokumen di Rust | Belum mulai |
| 4 Auto design system di Rust | Belum mulai |
| 5 Canvas renderer di Rust | Gated |
| 6 Compiler Play ke HTML/CSS di Rust | Belum mulai |
| 7 Keputusan UI | Gated |

---

## Known issues

Daftar yang berlaku ada di `AGENTS.md` (Known issues). Checklist uji manual ada di `docs/manual-test.md`, `docs/slots.md` bagian 6, dan `docs/input-managed-text.md` bagian 6.
