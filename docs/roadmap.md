# Midas Roadmap

Diperbarui 2026-12-25. Sumber: [prioritas-p0-p3.md](prioritas-p0-p3.md) (bagian 0 menang), `AGENTS.md`, [behavior-spec.md](behavior-spec.md). Kalau beda, dokumen-dokumen itu yang menang.

**Target:** semua komponen seperti antd (prop, varian, state, slot, struktur, perilaku, keyboard, animasi, tampilan, contoh), kecuali token.

## 1. Sudah selesai

| Bagian | Keadaan |
|---|---|
| P0 Foundations | Selesai (2026-12-14) |
| P1 | Template dibangun dan parity lulus; satu halaman penuh lulus (2026-12-23). Tahap 1 sampai 6 selesai (2026-12-25); Tahap 7 item 27 sampai 29 selesai dan item 30 diaudit (2026-12-25) dan sebagian besar selisihnya dibangun (2026-12-26 sampai 27, urutan kerja 1 sampai 12; cek tampilan terhadap antd v6 semua komponen dan penutupan selisihnya 2026-12-28; prop dan event export sampai 2026-12-29; Tahap 7 belum ditutup, sisanya di audit-tahap7.md) |
| P2 dan P3 | Sebagian dibangun; status per komponen di `prioritas-p0-p3.md` 4.1a dan 6.1 |
| Stabilisasi Button | Selesai |
| Prototype + Play | Selesai (conditional, variable, overlay) |
| Library + situs docs | Sebagian besar selesai (lihat Tahap 9) |
| Core Rust: WASM, paint dan stroke | Selesai |

## 2. Definisi selesai (per komponen)

- [ ] Semua prop antd ada (kecuali `className`, `style`, `prefixCls`, `classNames`, `styles`, `rootClassName`)
- [ ] Setiap contoh `demo/` antd punya padanan (kecuali `debug`, `_semantic`, `component-token`, `style-class`)
- [ ] State, keyboard, animasi seperti antd
- [ ] Canvas, Play, dan export; parity browser lulus
- [ ] Nilai hanya dari variabel; unit test; `AGENTS.md` dan status di `prioritas-p0-p3.md` diperbarui

Langkah tiap komponen: bandingkan semua prop dan demo antd, tulis selisih, kerjakan (TDD), parity, code review.

## 3. Urutan pengerjaan

Kerjakan berurutan. Tahap berikutnya mulai setelah tahap sebelumnya memenuhi bagian 2.

### Tahap 1: Layout dasar
1. Space: selesai 2026-12-23 (separator, stretch, size berpasangan, `Space.Addon`, `Space.Compact`). Compact bersarang termasuk
2. Flex: selesai 2026-12-23 (`justify`, `align`, `wrap`, `gap`, `vertical`). `component` dan shorthand `flex` hanya prop kode di export
3. Grid `Row`/`Col`: `gutter` sebagai padding, `justify`, `align`, `wrap`, `offset`, `push`, `pull`, `order`, `flex`, breakpoint `xs` sampai `xxl` (selesai 2026-12-23)

### Tahap 2: Komponen antd baru yang prioritas
4. Popconfirm: **selesai** (2026-12-23)
5. Descriptions: **selesai** (2026-12-24)

### Tahap 3: Form (selesai 2026-12-24)
6. Select: status, variant, placeholder, clear, search, loading, group, mode multiple dan tags (menggantikan ChipInput dan MultiSelect): **selesai** 2026-12-24 (status, variant, placeholder, clear, loading, search, group, mode multiple dan tags dengan chip, maxCount, maxTagCount, maxTagTextLength, tokenSeparators, listHeight, placement, prefix; MultiSelect dan ChipInput dihapus). Export juga menerima `open`/`onOpenChange`, `onSelect`/`onDeselect`, `filterSort`, `optionRender`/`tagRender`, `autoClearSearchValue`
7. FormItem: help, extra, status validasi termasuk spinner validating, tooltip label (ikon, teks sebagai `title`), `hasFeedback` (ikon status di keluarga Input, Select dan picker): **selesai** (2026-12-24)
8. Form dan validasi ([form-validation.md](form-validation.md)): **selesai** (2026-12-24; panel Behavior, Play, export; Button `htmlType` submit; semua control kirim nilai)
9. Checkbox Group: **selesai** (2026-12-24)
10. Input.OTP (menggantikan OTP dan PIN Input): **selesai** (2026-12-24; export bisa diketik dan di-autofill; `formatter`, separator node)
11. InputNumber mode spinner (menggantikan Quantity Selector): **selesai** (2026-12-24)

### Tahap 4: Feedback (selesai 2026-12-24)
12. Result: **selesai** (2026-12-24; status success, error, info, warning, 404, 403, 500, ikon status, title, subTitle, extra berisi Button, content; 404/403/500 tanpa ilustrasi, keputusan user)
13. Notification, Message: **selesai** (2026-12-24; Notification menggantikan Toast, keputusan user: type, title, description, actions, closable, placement 6 posisi, duration, showProgress, pauseOnHover; Message: type termasuk loading, duration; aksi Prototype "Show notification"; export `useNotification`/`useMessage` seperti antd, diuji di browser; stack antd: lebih dari 3 menumpuk, hover membuka)
14. Toast: **diganti Notification** (2026-12-24; penempatan dan durasi ada di Notification)

### Tahap 5: Navigasi dan data (selesai 2026-12-25)
15. Menu: submenu, group, horizontal, collapsed (menggantikan SideNavbar dan NavItem, dengan Layout Sider). Rancangan: [superpowers/specs/2026-12-24-menu-design.md](superpowers/specs/2026-12-24-menu-design.md). Slice 1 **selesai** (2026-12-24): Menu Item (theme light|dark, danger, extra), SideNavbar dihapus, Layout Sider dengan Sider Theme dan slot logo. Slice 2 **selesai**: SubMenu (lipat di tempat, indent per level), Menu Group, Divider, seleksi tunggal di seluruh menu. Slice 3 **selesai**: mode inline | vertical | horizontal (vertical: sub menu melayang di kanan judul; horizontal: baris yang hug, item bergaris bawah tanpa fill, sub menu melayang di bawah dan itemnya vertical), judul SubMenu berwarna saat anaknya terpilih, placeholder logo. Slice 4 **selesai**: inline collapsed (ikon saja, 80 lebar di md, sub menu melayang di samping), sub menu melayang terbuka saat hover (`triggerSubMenuAction`), tooltip label saat item collapsed di-hover
16. Dropdown Menu: danger, divider, submenu, placement. **Selesai** (2026-12-25): item Menu Item / SubMenu / Group / Divider, danger, sub menu melayang di kanan, `placement` (6 posisi antd + auto), `trigger` hover | click | contextMenu (default hover), `arrow`, `disabled`, `selectable` (default off)
17. Tabs: isi panel, posisi. Isi panel **selesai** (2026-12-25): komponen Tab Pane, satu per tab, hanya panel tab aktif yang tampil (canvas dan Play), Plus/minus menambah dan membuang tab beserta panelnya. Posisi **selesai** (2026-12-25): `tabPlacement` atas | bawah | kiri | kanan, garis dan indikator di sisi yang menghadap panel, tab samping memakai padding dan jarak antd. Tampilan card di posisi samping dan bawah juga selesai (sudut membulat menjauhi panel, sisi yang menyentuh panel terbuka saat aktif).
18. Pagination: **selesai** (2026-12-25), mengikuti antd: `total` dan `pageSize` (jumlah halaman dihitung), showTotal dengan format {total}/{start}/{end}, showSizeChanger berupa Select sungguhan (opsi dari `pageSizeOptions`), quick jumper, mode simple, align, hideOnSinglePage, disabled. Di Play kotaknya bisa diketik, ukuran halaman bisa dipilih, dan teks total ikut berubah.
19. Drawer: placement **selesai** (2026-12-25): `placement` kanan | kiri | atas | bawah (default kanan), panel meluncur masuk dan keluar dari sisinya; Width adalah lebar panel samping dan tinggi panel atas/bawah, sisi lainnya milik node; shadow antd per sisi
20. Table: **selesai** (2026-12-25): filter kolom (switch Filterable seperti Sortable: ikon corong di tiap header, panel berisi Checkbox Group, Reset dan OK; OK menyisakan baris yang teksnya dicentang di Play; di export host menyimpan nilai lewat `filtered`, `onFilterConfirm`, `onFilterReset` seperti filterDropdown antd), baris expand (switch Expandable: kolom chevron, area di bawah baris berisi slot apa saja, Expanded menampilkannya di canvas dan membukanya di awal Play), Mini Table dihapus (Table di Size sm memakai padding small antd)
21. TreeSelect: **selesai** (2026-12-25): trigger dan popup Select di atas daftar Tree Node (Level, lipat lewat chevron), klik node menulis labelnya ke trigger; mode single dan multiple, search, clear, placeholder seperti Select; treeCheckable (checkbox sebelum label memilih node, beberapa sekaligus); export menerima `treeData` bertingkat, lipat node dan `loadData` (anak node dimuat saat dibuka)
22. Image dan preview: **selesai** (2026-12-25): gambar (`src`) dengan width dan height antd, mask saat hover (ikon mata dan teks Preview), klik membuka preview satu layar di Play (zoom out, zoom in, putar kiri, putar kanan, tutup; Escape dan klik di mask menutup). Preview juga ada di export, toolbar antd lengkap dengan flip (2026-12-25); `fallback` dan `placeholder` di export; Image Group (PreviewGroup: panah, tombol panah keyboard, hitungan) di Play dan export

### Tahap 6: Ganti sisa komponen Modula
23. Upload (menggantikan File Upload dan File Card): **selesai** (2026-12-25): `antd-upload` (type select dengan Button, type drag seperti Dragger dengan area putus-putus; listType text | picture, multiple, accept, maxCount, showUploadList, disabled) dan `antd-upload-item` (status uploading | done | error, Progress saat upload, hapus); File Upload dan File Card dihapus. picture-card, picture-circle, aksi preview dan download, directory selesai (2026-12-25)
24. Timeline (menggantikan Activity Feed): **selesai** (2026-12-25): mode left | right | alternate, label, pending, reverse, warna dot antd, dot sendiri (Avatar untuk activity feed) dan isi sendiri; item terakhir tanpa ekor. Activity Feed dan Activity Item dihapus
25. Statistic di dalam Card (menggantikan Stat Card): **selesai** (2026-12-25): Statistic mengikuti antd (prefix dan suffix teks atau ikon, precision, pemisah ribuan dan desimal, loading, warna status); stat card adalah Card yang body-nya memuat Statistic. Stat Card dihapus. formatter, Countdown dan Timer selesai (2026-12-25)
26. Collapse, Steps, Rate, Segmented (dari Accordion, Stepper, Rating, Segmented): **selesai** (2026-12-25): Collapse (bordered, ghost, accordion, expandIconPosition, collapsible header | icon | disabled; panel dengan label, extra, showArrow, defaultOpen), Steps (current, status, initial, direction, progressDot; step wait | process | finish | error dengan subTitle), Rate (count, value, allowClear, disabled), Segmented (block, vertical, shape round, disabled). Accordion, Stepper dan Rating dihapus. Rate allowHalf, character, tooltips dan keyboard; Steps labelPlacement vertical, type navigation dan inline, percent dan onChange selesai (2026-12-25)

Penggantian bersifat strict: komponen lama dihapus, master dan fixture di-generate ulang.

### Tahap 7: Lengkapi komponen lain
27. Progress: teks persen, lingkaran. **Selesai** (2026-12-25): `type` line | circle, `percent`, `showInfo`, `format` ({percent}), `status` normal | success | exception (ikon antd menggantikan teks), `type` dashboard, `steps`, `success.percent`; success otomatis di 100; `strokeLinecap`, `gapDegree`/`gapPosition`, status `active` (cahaya yang menyapu bar) selesai (2026-12-26); gradien lewat fill gradien layer bar (panel Fill), tanpa prop strokeColor
28. Avatar Group, badge di pojok elemen. **Selesai** (2026-12-25): Avatar Group (avatar bertumpuk -8, Size dan Shape diteruskan, border putih di grup, Max count dengan avatar "+N" dan popover berisi avatar tersembunyi saat "+N" di-hover); Badge dengan children (count, dot atau dot status di pojok kanan atas elemen, Avatar persegi di awal, `offset` X dan Y), `max.style` sebagai preset warna "+N"
29. Slider (marks, vertical), Button (shape, ghost). Rate setengah bintang sudah selesai di Tahap 6 (2026-12-25). Button **selesai** (2026-12-25): `shape` default | circle | round, `ghost` (hover dan tekan mewarnai teks dan border). Slider **selesai** (2026-12-25): `vertical` (rel berdiri, nilai minimum di bawah, drag dan tombol panah di Play) dan `marks` (label di titiknya, di bawah rel atau di sampingnya, titik di rel), `included`, tooltip nilai saat hover, fokus atau drag; `step` null (hanya ke marks), `reverse`, format dan placement tooltip
30. Audit satu per satu semua komponen yang belum disebut. **Audit selesai** (2026-12-25): hasil per komponen dan urutan kerja di [audit-tahap7.md](audit-tahap7.md); urutan kerja 1 sampai 12 dibangun (2026-12-26 sampai 27), cek tampilan antd v6 semua komponen selesai (2026-12-28), prop dibangun sampai 2026-12-29. **Selesai** (2026-12-30): prop dan event export selesai 2026-12-29; `code-review` dijalankan dan semua file suite browser lolos (dijalankan per file). Sisa temuan review yang berupa penilaian ada di [audit-tahap7.md](audit-tahap7.md)

### Tahap 8: Komponen antd khusus
Parity canvas vs Play: 2026-12-30 ditambah kasus sendiri untuk 17 komponen yang belum punya (Image, Image Group, Tree Select, Avatar dan item-item milik komponen lain); semua lolos.

**Dilewati** (keputusan user, 2026-12-30). Item 31 sudah sebagian di branch: trigger ColorPicker (canvas, Play, export, parity); panel popup, interaksi Play dan state export belum ([color-picker.md](color-picker.md)). Item 32 sampai 40 belum dimulai.

31. ColorPicker
32. Transfer
33. Mentions
34. Tour
35. Carousel
36. Splitter
37. Affix, FloatButton
38. Masonry
39. Calendar jadwal
40. Anchor: scroll ke target dan mengikuti gulir

### Tahap 9: Docs dan API
41. Situs docs: contoh setara demo antd, live preview per level, contoh codegen. **Sebagian** (2026-12-30): tata letak gaya antd (pencarian, tema gelap, daftar "On this page"), contoh per komponen dibuat dari prop (Basic, semua nilai tiap pilihan termasuk Size, dua sisi tiap boolean) dengan preview live dan kode. Contoh bernama yang ditulis tangan ada untuk 76 component (`SCENARIOS`; komponen item tampil lewat induknya), dan demo yang butuh state (check all, banner berganti) di `apps/server/src/lib/docs-live.ts` (2026-12-30)
42. API design system untuk Modula. **Selesai** (2026-12-30): [design-system-api.md](design-system-api.md), baca saja dengan token API
43. (Sebagian besar sudah terbangun di Tahap 7, sisanya di [audit-tahap7.md](audit-tahap7.md)) Export interaktif (dicatat 2026-12-25, keputusan user): komponen hasil export menyimpan state-nya sendiri (`defaultCurrent`/`defaultValue`), bisa juga controlled (`current`/`value` + `onChange`), dengan nama callback antd. Satu pola di engine untuk Pagination (halaman dan ukuran halaman; size changer melapor), Tabs, Rating, Slider, Calendar, Time Panel. Sekarang export menampilkan props dan melaporkan klik ke host (`onStep`, `onCalendar`).

## 4. Jalur paralel (tidak menghalangi bagian 3)

| Jalur | Status |
|---|---|
| Icon di server: simpan, API, picker, slot referensi, ikut library | **Selesai lewat library** (2026-12-30): icon = komponen `Icon/<nama>` di file yang dipublish sebagai library (server, API library), tampil di picker icon file yang memakai library, slot menyimpan referensinya. Diuji di `library-e2e.browser.test.mjs`. Tidak ada penyimpanan icon terpisah. |
| Play dari TSX ([play-from-tsx.md](play-from-tsx.md)) | Belum mulai; masih usulan. Risiko dinilai 2026-12-30 (bagian 7 dokumen itu), disarankan ditunda |
| Rust: shell Tauri (desktop) | Tidak aktif: kode ada, sudah lama tidak dijalankan |
| Rust: model dokumen, auto design system, compiler Play | Belum mulai |
| Rust: canvas renderer, keputusan UI | Gated ([rust-plan.md](rust-plan.md)) |

## 5. Keputusan (user, 2026-12-23)

- Filter Bar, Profile, Section Header, Page Header, Goal Card, Leaderboard, Cell Value, Chart: tetap ada (tidak punya padanan antd), disusun dari komponen antd dengan hover, fokus, dan animasi antd.
- Command Palette: nanti, di luar Tahap 1 sampai 9.
- Contoh antd: di halaman komponen situs docs.
- QRCode dan Watermark di luar plan.
