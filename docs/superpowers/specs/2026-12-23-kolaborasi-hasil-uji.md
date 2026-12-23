# Hasil uji coba Yjs (tahap 0)

Tanggal: 2026-12-23. Desain: `2026-12-23-kolaborasi-design.md`. Kode uji: `spikes/yjs/` (sekali pakai).

## Vonis

**Diterima 2026-12-23**, beserta batas memori baru dan aturan master hilang seperti Figma.

**Lanjut dengan Yjs, dengan perubahan desain** (bagian "Perubahan desain"). Perlu juga keputusan batas memori: saran gue, ganti "5x JSON" jadi "page terbesar file nyata di bawah 50 MB". Tanpa itu, file tim bisa jadi tidak bisa dibuka sesudah dua editan digabung. Batas memori **tetap tidak terpenuhi**, dan file raksasa belum diukur.

## Bentrok, offline, undo

| Uji | Hasil |
|---|---|
| Properti berbeda diubah dua orang | dua-duanya masuk |
| Properti sama, bersamaan | semua layar sama; yang belakangan menang hanya 24 dari 50 (acak) |
| Editan offline diterapkan sesudah mengambil keadaan terbaru | editan offline di atas, 50 dari 50 |
| Hapus lawan edit properti | hapus menang |
| Hapus frame lawan tambah layer di dalamnya | **layer tambahan jadi yatim** (induknya hilang) |
| Frame saling memindahkan jadi lingkaran | terjadi, dan terdeteksi |
| Undo sesudah perubahan orang lain | hanya milik sendiri yang dibatalkan |
| Undo satu aksi di page dan variables | satu langkah (bila satu dokumen) |
| Dua variable berbeda diubah bersamaan | **salah satu hilang**, karena `variables` disimpan sebagai satu nilai |

Editan offline hanya menang bila selama offline **tidak ditulis ke dokumen Yjs yang disinkron**, melainkan disimpan sebagai daftar perubahan. Yang diuji baru perubahan properti yang sudah ada, belum tambah dan hapus layer. Artinya antrean offline, penyimpanannya, dan penerapan ulangnya **harus dibuat sendiri**; Yjs tidak memberikannya gratis.

## Ukuran dan kecepatan

Kolom "Buka" hanya waktu menerapkan data; membacanya kembali menambah sekitar 0,5 dtk (jadi Ant Design sekitar 2 dtk, tepat di batas). Sekali jalan, jadi angka di sekitar 2 dtk tidak bisa dibedakan.

Batas: terbuka <= 2 dtk, ukuran <= 2x JSON, memori <= 5x JSON, satu edit < 1 KB.

| File | Bentuk | Buka | Ukuran | Memori | Satu edit |
|---|---|---|---|---|---|
| Ant Design (6,7 MB, 8.784 layer) | satu dokumen | 1,5 dtk | 1,47x | **27x (180 MB), gagal** | 33 B |
| Ant Design | per page | 1,4 dtk | 1,42x | **27x, gagal** | 34 B |
| perf-20000 (8,3 MB) | satu dokumen | 2,0 dtk | 1,43x | **28x (228 MB), gagal** | 32 B |
| perf-20000 | per page | **2,1 dtk** | 1,43x | **28x, gagal** | 31 B |

Sebagai pembanding, data yang sama sebagai objek biasa memakai sekitar 10 MB.

Yang menolong: buang nilai bawaan (`compactPage` yang sudah ada di server) dan muat **page yang dibuka saja**. Page terbesar Ant Design (2.793 layer) jadi 0,4 dtk dan 39 MB. **Itu masih sekitar 18x ukuran JSON page-nya, di atas batas 5x**: batasnya harus lo longgarkan, atau bentuk datanya dicari yang lain. Page sintetis 20.000 layer tetap 2,7 dtk dan 183 MB.

Belum diukur: file 90+ page (file terbesar yang diuji 8,3 MB) dan memori server saat banyak file terbuka. Bila diperkirakan lurus (bukan hasil ukur), dokumen 100 MB yang dimuat penuh butuh sekitar 2,7 GB.

## Komponen sesudah digabung

Yang diuji editan **bersamaan** (dua sisi berubah sebelum saling tahu), bukan jalur offline. Kasus prop diulang 40 kali karena pemenangnya acak.

| Kasus | Gabungan tidak bisa dibuka | Catatan |
|---|---|---|
| Dua orang mengubah prop berbeda pada instance yang sama | **sekitar separuh** (14 sampai 24 dari 40) | Sebabnya `behavior` disimpan sebagai satu nilai |
| Sama, tetapi tiap prop disimpan sendiri | 0 dari 40 | Kedua editan masuk |
| Master dihapus sementara orang lain menambah instance | **selalu** | |
| Master diubah sementara orang lain menambah instance | tidak pernah | Lihat di bawah |

Studio asli menolak membuka hasil yang rusak ("Cannot open this file"). Kasus "instance tertinggal" **belum terjawab**: keadaan tertinggalnya dibuat dengan tangan pada properti yang ternyata tidak diteruskan Studio dari master. Risiko 1 di desain harus diuji di tahap 1.

## Server

Hocuspocus di server yang sama dengan Fastify: editor tersambung, viewer menerima tetapi tidak bisa menulis, tanpa akses ditolak, data bertahan sesudah restart. Belum diuji: simpan ke Postgres, cookie sesi asli, lebih dari satu proses.

## Perubahan desain

1. **Pecah nilai gabungan jadi per item**: `behavior.props` per prop, variables dan tokens per item. Ini yang menutup kasus prop di atas. Pasangan prop lain yang mengubah layer yang sama belum diuji. (Pilihan lain, layer hasil komponen tidak disinkronkan sama sekali, **tidak diuji** dan mahal: server tidak bisa membentuk layer untuk salinan JSON.)
2. **Instance tanpa master.** Studio sekarang hanya melepas tautannya dan membiarkan `behavior`-nya, jadi file tetap gagal pemeriksaan. Figma membiarkan instance tetap ada saat master dihapus dan menyediakan "Restore main component" ([bantuan Figma](https://help.figma.com/hc/en-us/articles/360038663154)). Saran: tiru itu, yaitu instance tetap instance, ditandai "master hilang", bisa dipulihkan. Artinya pemeriksaan `behavior` harus menerima keadaan itu. Pilihan lebih murah: dilepas jadi frame biasa, termasuk membuang `behavior`. **Keputusan lo.**
3. **Satu dokumen Yjs per page, dimuat saat dibuka**, ditambah satu untuk data file.

Perubahan 3 **baru arah, belum terbukti** (tidak seperti perubahan 1). Tahap 1 dimulai dengan uji jalan atau tidaknya, sebelum sinkron langsung dibangun:

- Studio sekarang mematikan sinkron komponen dan pemeriksaan selama ada page yang belum termuat. Kalau page dimuat hanya saat dibuka, keduanya mati **juga di page yang sedang dibuka**.
- Undo satu aksi yang menyentuh page dan variables (dua dokumen).
- Perubahan master harus sampai ke instance di page yang tidak dimuat.
- Memindahkan layer antar page jadi dua perubahan terpisah, bukan satu.

Tahap 1 juga perlu: memutus lingkaran frame, menangani layer yatim, indeks pecahan untuk urutan layer, dan menguji ulang akses yang dicabut saat orang masih tersambung (peran sekarang dicek hanya saat tersambung).

## Catatan

Uji di browser dan hitungan gabungan yang pertama memakai folder kerja berisi perubahan lain yang belum di-commit (70 file di `apps/` dan `packages/`). Hitungan gabungan sudah diulang pada kode bersih; uji browser belum, dan ternyata dilayani server preview di port 5180 yang sudah jalan sebelumnya, jadi versi Studio yang diuji tidak pasti.
