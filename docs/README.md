# Indeks dokumentasi Midas

Dokumen dikelompokkan menurut status. Kalau ada yang bertentangan dengan kode, kode dan dokumen di bagian **Sumber kebenaran** yang menang. Keputusan perilaku engine ada di [behavior-spec.md](behavior-spec.md).

> **Graphify:** Knowledge graph codebase ada di `graphify-out/` (di-ignore git). Jalankan `graphify update .` setelah perubahan kode agar agen AI dapat menavigasi arsitektur tanpa boros konteks. Dokumen lama yang sudah selesai/digantikan diarsipkan secara lokal di `.docs-backup/docs-2027-01-01/` (di-ignore git).

## Rencana & Riwayat Utama (V2)

| Dokumen | Isi |
|---|---|
| [bleed-parity-plan.md](bleed-parity-plan.md) | **Plan paritas aktif (2027-01-02):** breakdown lengkap fitur & UI `anomalyco/bleed` vs Midas, area keunggulan Midas yang dipertahankan, dan roadmap 8 fase (tetap `.midas`, tanpa Local Styles). |
| [midas-v2-plan.md](midas-v2-plan.md) | **Master Plan V2 (2027-01-01):** migrasi Full Rust + WebGPU (fallback WebGL2), fitur desain/photo/shader/tools ala Bleed (**tanpa Local Styles**, tetap `.midas`), MCP ala Bleed, interoperabilitas, dan panel `egui`. |
| [midas-history.md](midas-history.md) | Arsip terkompilasi seluruh milestone, tahap komponen antd, optimasi performa, spike kolaborasi, dan fase awal Rust yang sudah selesai. |
| [midas-backlog.md](midas-backlog.md) | Sisa item belum selesai / ditunda di luar atau melengkapi V2 Plan (Prototype/Appearance, Slots/List pattern, P2/P3 minor, Kolaborasi Tahap 1). |

## Sumber kebenaran dan aturan kerja

| Dokumen | Isi |
|---|---|
| [../AGENTS.md](../AGENTS.md) | Aturan kerja untuk agen dan kontributor: prinsip, aturan permanen, keputusan, catatan kode, known issues. |
| [behavior-spec.md](behavior-spec.md) | Spesifikasi Behavior engine. Sumber kebenaran keputusan. Dibaca sebelum setiap tugas engine. |
| [prioritas-p0-p3.md](prioritas-p0-p3.md) | Urutan bangun komponen dan variabel: P0 Foundations, P1 inti, P2 umum, P3 nanti. Bagian 0: semua komponen mengikuti antd kecuali token. |
| [parity.md](parity.md) | Aturan parity canvas, Play, dan export: toleransi, fixture, dan aturan Generate tanpa duplikat. |
| [../GLOSSARY.md](../GLOSSARY.md) | Istilah domain: template, slot, variant, instance, library, dan lainnya. |

## Panduan pemakaian dan operasi

| Dokumen | Isi |
|---|---|
| [setup-lokal.md](setup-lokal.md) | Setup dari nol, perintah, dan masalah umum. |
| [workflow.md](workflow.md) | Alur library: publish, pakai di file lain, Update, Remove, dan tempat data disimpan. |
| [mcp.md](mcp.md) | Server MCP saat ini untuk asisten AI: token, tool baca dan tulis, op `apply_changes`. (Peningkatan ala Bleed ada di Fase 6 [midas-v2-plan.md](midas-v2-plan.md).) |
| [ai-design-guide.md](ai-design-guide.md) | Panduan agen AI untuk membuat desain lewat `apply_changes`. |
| [deploy-gratis.md](deploy-gratis.md) | Deploy Render + Neon + Cloudflare R2. |
| [deploy-coolify.md](deploy-coolify.md) | Deploy di Coolify, satu stack. |
| [manual-test.md](manual-test.md) | Checklist uji manual Behavior, dijalankan dari risiko tertinggi. |
| [component-recipe.md](component-recipe.md) | Ringkasan kontrak visibilitas dan parity untuk template baru. |

## Spesifikasi fitur aktif & pengukuran

| Dokumen | Isi | Status |
|---|---|---|
| [slots.md](slots.md) | Slot konten: box, plus, seed, accepts, preferred. | Dibangun; sisa dan gap di bagian 5. |
| [prototype-spec.md](prototype-spec.md) | Tab Prototype: interaksi, aksi, overlay, variabel. | Dibangun sebagian (lihat [midas-backlog.md](midas-backlog.md)). |
| [react-package.md](react-package.md) | Paket React dari library, registry npm, dan situs dokumentasi. | Ada di server. |
| [perf-baseline.md](perf-baseline.md) | Pengukuran performa dasar (tanpa optimasi). | Acuan benchmark V2. |
| [design-system-api.md](design-system-api.md) | API design system (read-only dengan token API). | Aktif. |

## Spesifikasi produk & kolaborasi

| Dokumen | Isi |
|---|---|
| [specs/development-spec.md](specs/development-spec.md) | Arsitektur, library, behavior engine, model data, API server, dan akses (kondisi saat ini). |
| [specs/workflow.md](specs/workflow.md) | Alur end-to-end dari design system sampai update library. |
| [specs/web-components.md](specs/web-components.md) | Daftar komponen web dan props. |
| [specs/essential-components.md](specs/essential-components.md) | Komponen esensial dan status tiap item. |
| [superpowers/specs/2026-12-23-kolaborasi-design.md](superpowers/specs/2026-12-23-kolaborasi-design.md) | Desain kolaborasi realtime (CRDT/Yjs). |
| [superpowers/plans/2026-12-23-kolaborasi-tahap-1-gerbang.md](superpowers/plans/2026-12-23-kolaborasi-tahap-1-gerbang.md) | Rencana uji gerbang lazy-page sebelum sinkronisasi langsung. |

## Lain-lain

| Dokumen | Isi |
|---|---|
| [agents/issue-tracker.md](agents/issue-tracker.md) | Issue tracker: GitHub Issues di `mfahmifauzii-ui/midas` lewat `gh`. |
| [agents/domain.md](agents/domain.md) | Cara skill membaca dokumen domain (`GLOSSARY.md`, `docs/adr/`). |
| [../scripts/ant-design/README.md](../scripts/ant-design/README.md) | Membangun `Ant Design.midas` sebagai design system. |
