# Table: status and next steps

Dokumen ini untuk melanjutkan Table. Keputusan di sini milik user; kode di builder-core yang menjalankannya. Status terakhir: 2026-12-25 (filter kolom, baris expand, Mini Table dihapus). Tambahan lain sesudah 2026-12-08 (Plain header, Row numbers, Highlight, Pagination, Pinned columns, Fixed layout, CellValue) ada di `AGENTS.md`.

## Keputusan user

- **Lebar kolom (2026-12-08):** seperti antd. Setiap kolom mengikuti lebar isinya, lalu sisa lebar tabel dibagi rata. Tabel 720 px.
- **Sortable (2026-12-08):** satu switch di Table, bukan per kolom, dan tidak ada prop berbentuk daftar. Sort hanya di Play.
- **Ikon sort (2026-12-08):** dua segitiga bertumpuk (caret atas dan bawah seperti antd). Sumber ikon (Lucide atau Solar) belum dipilih.
- **Padding sel (2026-12-08):** mengikuti antd. Small 8/8 untuk xs dan sm, middle 12/8 untuk md, default 16/16 untuk lg dan xl. Warna header tetap token Midas.
- **Lebar per kolom manual** (tanpa engine baru): tidak dikerjakan. Yang dipakai sekarang adalah aturan antd di atas.
- **Cakupan awal (2026-12-03):** header dan baris, sorting, kolom checkbox, striped, sticky header.

## Status

| Bagian | Status | Catatan |
|---|---|---|
| Table, Row, Cell | selesai di kode | Tiga template: [table.js](../packages/builder-core/src/templates/table.js), [table-row.js](../packages/builder-core/src/templates/table-row.js), [table-cell.js](../packages/builder-core/src/templates/table-cell.js). Header row satu, body dua baris awal, Plus menambah baris. |
| Add column (Col) | selesai di kode, diuji di browser | Tambah sel di header dan setiap baris. Baris baru mengambil jumlah kolom tabel (`matchColumns`). |
| Sortable | selesai, diuji di browser | Switch di Table, diteruskan lewat header row ke header cell. Indikator dibuat dan dihapus dari layer tree (bukan disembunyikan), termasuk untuk kolom dan baris baru. |
| Sort di Play | selesai, diuji di browser | Klik kolom: none, asc, desc. Hanya satu kolom aktif. Angka diurutkan sebagai angka, sisanya sebagai teks. Export tidak punya state sort. |
| Ikon sort | placeholder | Dua caret 12 x 6 (`caretWidth`, `caretHeight`), jarak `caretGap` 2 px. Bentuk sudah mirip antd, sumber ikon belum dipilih. |
| Padding dan lebar kolom | selesai | `cellPaddingX`/`cellPaddingY` per Size. Lebar: `contentShare` (lihat bagian Lebar di bawah). |
| Body putih | selesai | Sel isi memakai `bg` agar terbaca di halaman gelap. |
| Garis pemisah baris | selesai, diuji di browser | Setiap sel (header dan body) punya garis bawah 1 px `border-secondary` di Play, lewat `bottomBorder` (display frame). Test: `table-divider.browser.test.mjs`. Export belum diuji. |
| Baris selected | selesai, diuji di browser | Prop Selected di Table Row (tidak di header row) diteruskan ke sel; sel memakai `bg-selected`. Klik baris di Play memilih dan membatalkan (header row diabaikan). Test: `table-selected.browser.test.mjs`. |
| Kolom checkbox | selesai, diuji di browser | Switch Selectable di Table: tiap baris dapat sel checkbox di depan. Di Play klik baris, klik checkbox, dan checkbox header (pilih semua, mixed saat sebagian) saling menyinkronkan lewat `link` (`prototype/link.js`). |
| Striped | selesai, diuji di browser | Switch Striped di Table; baris body genap (kedua, keempat, ...) berfill `bg-striped` lewat `stripeBy` di slot rows. Baris selected menang atas strip. Test: `table-striped.browser.test.mjs`. |
| Tampilan loading, kosong, error | selesai, diuji di browser | Prop View di Table: slot kondisional di bawah baris berisi Spin, Empty, atau Alert error, terpusat. Baris tidak diganti atau disembunyikan (desainer mengosongkan baris untuk tabel kosong). Overlay yang menutupi baris belum ada: butuh lapisan absolut selebar induk, yang di engine baru ada untuk tepi kanan. Test: `table-views.browser.test.mjs`. |
| Sticky header | selesai, diuji di browser | Switch Sticky header di Table: root menggulir sendiri dan header box menempel di atas (Play dan export; kanvas menggambar semua baris). Table perlu tinggi sendiri. Test: `table-sticky.browser.test.mjs`. |
| Filter kolom | selesai, diuji di browser (2026-12-25) | Switch Filterable di Table, lewat header row ke header cell: corong (`filterBox`) membuka panel di bawah sel (Checkbox Group, Reset, OK). OK menyisakan baris yang teks kolomnya dicentang; filter beberapa kolom berlaku bersama; corong berwarna primary saat terfilter. Play: `prototype/filter.js`. Export: `filtered`, `onFilterConfirm`, `onFilterReset`; host menyimpan nilai dan memfilter datanya (`preview-filter-export.browser.test.mjs`). Test: `table-filter.browser.test.mjs`. |
| Baris expand | selesai, diuji di browser (2026-12-25) | Switch Expandable: tiap baris punya kolom expand (sel berchevron, sel header kosong) dan baris body punya area di bawah barisnya (slot `expandedContent`). Expanded menampilkan area di canvas dan membukanya di awal Play; klik kolom expand membuka dan menutupnya tanpa memilih baris. Test: `table-expand.browser.test.mjs`. |

## Lebar kolom (contentShare)

- Box yang bersifat `contentShare` (anatomy flag, disalin ke node sebagai `contentShare`) memberi tiap anak fill lebar isinya, lalu membagi ruang sisa rata.
- Dipakai di `cellsBox` milik Table Row. Sel dibuat fill dan dijaga dengan override saat sinkronisasi (`seedSlot`).
- Kanvas: `naturalOn` di midas.js, langkah pembagian fill. Play dan export: `flowSizing` di `layout.js`, `flex: 1 1 auto`.
- Tes: `table-content-share.test.js`; browser: `table-sort.browser.test.mjs`.

## Sort (Play)

- Sortable: `props.sortable` di Table, `propagate` ke `head` (Table Row) lalu ke `cells` (Table Cell). `syncPropagated` berjalan rekursif.
- Indikator: `sortBox` (frame) dengan dua icon `sortUp` dan `sortDown`. Ada di layer tree hanya saat Sortable on.
- Play: `applySort` (press.js) membaca `sort: { asc, desc }` dari press, menyalakan caret arah, dan mengurutkan baris badan dari teks DOM.
- Export: tidak ada state sort. Press `sort` tidak menghasilkan handler.

## Garis pemisah

- Sel memakai `strokeBottom: borderRow` (warna) dan `bottomBorder: borderWidthRow` (lebar, CSS `border-bottom-width`) di display root.
- `bottomBorder` adalah kunci display frame baru. Template yang memetakan keempat sisi sebagai band (Tab) tidak memakainya.
- Export: tidak diuji di browser; CSS-nya sama dengan Play.

## Belum

5. **Size diteruskan ke sel**: `setFollowedModes` memanggil `followNestedModes` untuk setiap baris, sehingga Size Table sampai ke sel. Test: `table-size.browser.test.mjs` (lulus, 2026-12-08).
6. **Export sort**: tidak ada state sort di export.
7. **Sumber ikon sort**: pilih Lucide atau Solar, ganti bentuk placeholder.
8. **Browser harness** kadang gagal di langkah impor (`#home-import`). Gunakan `MIDAS_STUDIO_PORT` dan pastikan tidak ada server lama di port itu.

## Tes

- builder-core: 4595 lulus, studio: 383 lulus, 0 gagal (2026-12-25).
- browser (2026-12-25): `table-expand`, `table-filter`, `preview-filter-export` (export filter), `table-selected`, `table-striped`, `table-sticky`, `table-views`, `table-divider`, `table-size` dan kasus Table di `template-parity` lulus.
- browser (2026-12-08): `table-sort.browser.test.mjs` lulus (layer tree on, off, on; Col; Plus; Play asc, desc, kembali ke urutan kanvas). `table-divider.browser.test.mjs` lulus (garis 1 px di semua sel).
