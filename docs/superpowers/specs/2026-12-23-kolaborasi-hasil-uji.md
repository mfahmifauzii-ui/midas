# Hasil uji coba Yjs (tahap 0)

Tanggal: 2026-12-23. Desain: `2026-12-23-kolaborasi-design.md`. Kode uji: `spikes/yjs/` (sekali pakai).

## Vonis

**Lanjut dengan Yjs, tetapi desain harus diubah di tiga tempat** (bagian "Perubahan desain"). Tanpa perubahan itu, file tim bisa jadi tidak bisa dibuka sesudah dua editan digabung.

## Bentrok, offline, undo

| Uji | Hasil |
|---|---|
| Properti berbeda diubah dua orang | dua-duanya masuk |
| Properti sama, bersamaan | semua layar sama; yang belakangan menang hanya 24 dari 50 (acak) |
| Editan offline diterapkan sesudah mengambil keadaan terbaru | editan offline di atas, 50 dari 50 |
| Hapus lawan edit | hapus menang |
| Frame saling memindahkan jadi lingkaran | terjadi, dan terdeteksi |
| Undo sesudah perubahan orang lain | hanya milik sendiri yang dibatalkan |
| Undo satu aksi di page dan variables | satu langkah (bila satu dokumen) |
| Dua variable berbeda diubah bersamaan | **salah satu hilang**, karena `variables` disimpan sebagai satu nilai |

Editan offline hanya menang bila selama offline **tidak ditulis ke dokumen Yjs yang disinkron**, melainkan disimpan sebagai daftar perubahan. Yang diuji baru perubahan properti, belum tambah dan hapus layer.

## Ukuran dan kecepatan

Batas: terbuka <= 2 dtk, ukuran <= 2x JSON, memori <= 5x JSON, satu edit < 1 KB.

| File | Bentuk | Buka | Ukuran | Memori | Satu edit |
|---|---|---|---|---|---|
| Ant Design (6,7 MB, 8.784 layer) | satu dokumen | 1,5 dtk | 1,47x | **27x (180 MB), gagal** | 33 B |
| Ant Design | per page | 1,4 dtk | 1,42x | **27x, gagal** | 34 B |
| perf-20000 (8,3 MB) | satu dokumen | 2,0 dtk | 1,43x | **28x (228 MB), gagal** | 32 B |
| perf-20000 | per page | **2,1 dtk** | 1,43x | **28x, gagal** | 31 B |

Sebagai pembanding, data yang sama sebagai objek biasa memakai sekitar 10 MB.

Yang menolong: buang nilai bawaan (`compactPage` yang sudah ada di server) dan muat **page yang dibuka saja**. Page terbesar Ant Design (2.793 layer) jadi 0,4 dtk dan 39 MB. Page sintetis 20.000 layer tetap 2,7 dtk dan 183 MB.

## Komponen sesudah digabung

Tiap sisi sendiri lolos pemeriksaan; yang dinilai hasil gabungannya. Diulang 40 kali per kasus.

| Kasus | Gabungan tidak bisa dibuka | Catatan |
|---|---|---|
| Dua orang mengubah prop berbeda pada instance yang sama | **21 dari 40** | Bila lolos pun, satu editan hilang diam-diam dan teks layer tidak cocok dengan prop |
| Master dihapus sementara orang lain menambah instance | **40 dari 40** | |
| Master diubah sementara orang lain menambah instance | 0 dari 40 | Instance baru tertinggal tanpa peringatan |

Studio asli menolak membuka hasil yang rusak ("Cannot open this file"). Apakah instance tertinggal ikut diperbaiki oleh commit berikutnya **belum terbukti**: properti yang dipakai untuk mengujinya tidak diteruskan Studio dari master.

## Server

Hocuspocus di server yang sama dengan Fastify: editor tersambung, viewer menerima tetapi tidak bisa menulis, tanpa akses ditolak, data bertahan sesudah restart. Belum diuji: simpan ke Postgres, cookie sesi asli, lebih dari satu proses.

## Perubahan desain

1. **Layer yang diatur komponen jangan disinkronkan sebagai data mandiri.** Yang disinkronkan prop-nya (tiap prop sendiri-sendiri); tiap tab membentuk layernya dari prop. Variables dan tokens juga dipecah per item. Ini yang menutup kasus 21 dari 40.
2. **Aturan untuk instance tanpa master**: dilepas menjadi frame biasa. Aturan proyek "jangan memperbaiki atau memuat sebagian" perlu pengecualian untuk hasil gabungan. **Ini keputusan lo.**
3. **Satu dokumen Yjs per page, dimuat saat dibuka**, ditambah satu untuk data file.

Akibat perubahan 3, dua hal jadi belum terjawab dan harus diuji di awal tahap 1: undo satu aksi yang menyentuh page dan variables (dua dokumen), dan perubahan master yang harus sampai ke instance di page yang tidak dimuat.

Tahap 1 juga perlu: memutus lingkaran frame, dan indeks pecahan untuk urutan layer.

## Catatan

Uji di browser dijalankan saat folder kerja berisi perubahan lain yang belum di-commit (70 file di `apps/` dan `packages/`), jadi Studio yang diuji bukan persis isi `main`.
