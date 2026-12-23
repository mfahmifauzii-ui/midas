# Desain: kolaborasi realtime seperti Figma

Tanggal: 2026-12-23. Status: disetujui (Yjs, termasuk skrip pindah file sekali jalan).

## Tujuan

Beberapa orang membuka file yang sama, semuanya selalu terbaru, saling melihat, dan tetap bisa mengedit saat offline.

## Yang dibuat

1. **Sinkron langsung.** Perubahan seseorang muncul di layar yang lain tanpa menyimpan atau memuat ulang. Dialog "file changed somewhere else" hilang.
2. **Siapa yang sedang membuka.** Avatar di kanan atas, satu warna per orang.
3. **Riwayat orang.** Daftar "pernah melihat / mengedit" file, dengan waktunya.
4. **Kursor orang lain** dengan nama, beserta kotak seleksinya. Hanya untuk orang di page yang sama.
5. **Follow.** Klik avatar: tampilan mengikuti page, geser, dan zoom orang itu. Berhenti bila lo menggeser sendiri atau menekan Esc.
6. **Chat kursor.** Tekan `/`, ketik, teksnya muncul di samping kursor lo di layar orang lain, lalu hilang sendiri. Tidak disimpan.
7. **Offline.** File yang sedang terbuka tetap bisa diedit. Editan disimpan di PC dan masuk ketika tersambung; bila tab ditutup dulu, editan dikirim saat file itu dibuka lagi dalam keadaan online.
8. **Undo per orang.** Undo hanya membatalkan perubahan sendiri.
9. **Komentar di canvas.** Pin di suatu titik atau layer (ikut bergerak bersama layer), balasan, tandai selesai, sebut orang dengan `@`, tanda belum dibaca. Menulis komentar perlu online.
10. **Riwayat versi.** Versi otomatis secara berkala selagi ada perubahan, versi bernama buatan user, siapa yang mengubah, lihat tanpa mengedit, pulihkan (pemulihan menjadi versi baru, tidak menghapus apa pun), dan salin versi menjadi file baru.

## Tidak dibuat

- Spotlight me, panggilan suara.
- Notifikasi komentar lewat email.
- Membuka file yang belum pernah dimuat saat offline.
- Lebih dari satu proses server.

## Pendekatan

| Pendekatan | Untung | Rugi | |
|---|---|---|---|
| A. Beri tahu lalu muat ulang page | Kecil | Tidak ada kursor gabungan, edit bersamaan tetap bentrok, tidak bisa offline | ditolak |
| B. Sinkron buatan sendiri, server menentukan urutan | Kendali penuh, cara yang dipakai Figma | Penggabungan offline, undo per orang, dan presence dibuat sendiri | ditolak |
| **C. Yjs** | Penggabungan, offline, undo per orang, dan presence sudah tersedia | Dependensi baru; dokumen Midas harus dicerminkan ke struktur Yjs | **dipilih** |

## Cara kerjanya

```
Tab lo  <── WebSocket ──>  Server (Yjs)  <── WebSocket ──>  Tab Budi
  |                            |
 simpanan lokal (IndexedDB)    └─> design_file_pages (salinan JSON untuk MCP, publish, export)
```

- **Isi dokumen** (layer per properti, daftar page, variables, template) hidup di dokumen Yjs. Gambar dan font tetap di penyimpanan objek; Yjs hanya menyimpan id-nya.
- **Urutan layer** memakai indeks pecahan, sehingga dua orang bisa menambah layer tanpa saling menimpa.
- **Studio** tetap bekerja dengan model dokumennya sekarang. Sesudah satu `transaction` berhasil, selisihnya ditulis ke Yjs; perubahan dari orang lain diterapkan ke model. Transaksi yang dibatalkan tidak pernah terkirim.
- **Undo** memakai UndoManager Yjs, menggantikan salinan seluruh dokumen di `History`.
- **Server** menerima sambungan memakai sesi login, memeriksa akses file seperti sekarang (viewer hanya membaca), menyimpan dokumen di Postgres, dan menulis salinan JSON page secara berkala agar pembaca lama tidak berubah.
- **Presence** (kursor, seleksi, tampilan, chat kursor) hanya lewat, tidak disimpan.
- **Riwayat orang:** satu tabel baru (file, user, terakhir melihat, terakhir mengedit).
- **Komentar:** tabel sendiri di server, disiarkan lewat sambungan yang sama; bukan bagian dari dokumen, jadi undo tidak menyentuhnya.
- **Riwayat versi:** server menyimpan potret dokumen di penyimpanan objek, daftarnya di Postgres.
- **Offline:** tab menyimpan dokumen dan daftar perubahan yang belum terkirim. Saat tersambung lagi ia mengambil keadaan terbaru dulu, baru menerapkan perubahannya di atas itu, seperti Figma.
- Jalur simpan lama beserta konflik 409 untuk isi file dihapus.

## Aturan saat bentrok

- Properti sama diubah dua orang: yang terakhir menang, termasuk editan offline yang baru masuk. Satu beda dengan Figma: bila dua editan berpapasan di jalan (selisih sepersekian detik), Yjs memilih pemenang yang sama di semua layar, tetapi belum tentu yang terakhir sampai.
- Properti berbeda: keduanya masuk.
- Layer diedit sementara orang lain menghapusnya: hapus yang menang.
- Dua pemindahan yang membuat frame saling berada di dalam: setiap tab memperbaikinya dengan cara yang sama (salah satu dikembalikan).
- Akses dicabut selagi offline: editan ditolak, dan user ditawari menyimpannya sebagai salinan.

## Risiko (dicoba dulu, sebelum dibangun)

1. **Komponen dihitung ulang otomatis.** Hanya tab yang membuat perubahan yang menghitung ulang. Masih mungkin: A mengubah master selagi B (offline) menambah instance, sehingga instance B tertinggal sampai dihitung ulang. Hasil gabungan juga bisa melanggar pemeriksaan `behavior`.
2. **File besar** (90+ page, ratusan MB): memori dan waktu buka Yjs.
3. **Undo** untuk satu aksi yang menyentuh page dan variables sekaligus.

Uji coba sekali pakai menjawab ketiganya dan memilih: satu dokumen Yjs per file atau per page, dan server Yjs yang dipakai (misalnya Hocuspocus). Bila hasilnya buruk, desain ini kembali dibahas.

## Urutan

0. Uji coba risiko di atas.
1. Sinkron langsung, undo per orang, salinan JSON di server.
2. Avatar, kursor, seleksi, follow, riwayat orang.
3. Chat kursor `/`.
4. Offline.
5. Komentar di canvas.
6. Riwayat versi.

## Tes

- Dua tab di browser: perubahan sampai, undo hanya milik sendiri, follow.
- Putuskan sambungan satu tab, edit keduanya, sambungkan: hasilnya sama di keduanya.
- Komentar dan versi: viewer tidak bisa memulihkan versi; pemulihan sampai ke semua tab.
- Server: viewer dan user tanpa akses tidak bisa menulis lewat WebSocket.

## Hubungan dengan desain chat AI

Tidak bertabrakan. Perubahan AI tetap diterapkan di tab pengirim, lalu tersinkron ke orang lain.

## File yang sudah ada

Pengecualian yang disetujui atas aturan tanpa migrasi: satu skrip sekali jalan yang memindahkan semua file ke bentuk baru, lalu dihapus, supaya desain tim tidak hilang.
