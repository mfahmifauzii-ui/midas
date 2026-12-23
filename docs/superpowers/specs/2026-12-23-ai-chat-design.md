# Desain: chat AI di Midas

Tanggal: 2026-12-23. Status: menunggu persetujuan.

## Tujuan

Panel chat di Studio (browser dan desktop), seperti chat di Figma. AI yang dipakai adalah milik masing-masing user (Claude, ChatGPT/Codex, Gemini/Antigravity). Dari chat, AI bisa membuat desain di file yang terbuka, tahu page dan layer yang sedang dipilih, dan membuat page baru. Cara kerja desain dari VibeDesign dibawa ke sini.

Berhasil bila: user mengetik "buatkan halaman login di page baru", lalu page baru muncul berisi komponen Midas dengan auto layout, dan satu undo menghapus satu langkah AI.

## Bukan tujuan (v1)

- Chat bersama (Shared), suara, connectors, pengaturan libraries.
- Hasil HTML, lint HTML, screenshot browser, dan animasi dari VibeDesign.
- AI yang berjalan di server, atau API key yang disimpan server. User yang ingin memakai API key mengaturnya di CLI-nya sendiri; tidak perlu kode di Midas.
- Server lebih dari satu proses (sama seperti antrean perubahan sekarang).

## Aturan yang tidak boleh dilanggar

- Server Midas tidak pernah menerima, menyimpan, atau meneruskan login atau token provider.
- CLI dijalankan apa adanya (tidak dimodifikasi), dengan login milik user di PC-nya.
- Satu user hanya bisa memakai CLI-nya sendiri.
- Ambil kuota dengan membaca token CLI (seperti `handler.mjs:699` di VibeDesign) tidak dibawa.

## Pendekatan

| Pendekatan | Untung | Rugi | |
|---|---|---|---|
| Midas desktop menjalankan CLI | Tanpa instalasi tambahan | Tidak jalan di browser | ditolak: browser wajib |
| API key, AI di server | Jalan di mana saja, aturan paling bersih | Bayar per token, bukan langganan user | ditolak |
| **Penghubung kecil di PC user** | Browser dan desktop, pakai langganan user | Satu program dipasang per PC | **dipilih** |

## Bagian-bagiannya

```
Panel chat ──> Server ──> Penghubung (PC user) ──> CLI claude / codex / agy
     ^                                                 │
     └── perubahan diterapkan tab <── Server <── MCP ──┘
```

### 1. Penghubung (`midas-agent`)

- Satu program siap pakai per sistem operasi (Windows: satu `.exe`), diunduh dari server Midas. PC user **tidak** perlu Node; cara membungkusnya diputuskan pembangun. Dijalankan sekali dengan URL server; token dibaca dari env `MIDAS_TOKEN` atau ditanya sekali lalu disimpan di folder user.
- Token: token pribadi Midas berizin write (layar token yang sudah ada).
- Ia yang menyambung ke server (SSE). Tidak membuka port di PC.
- Saat tersambung ia melapor CLI mana yang terpasang.
- Lingkungan CLI dibiarkan apa adanya (termasuk API key milik user bila ada; panel menampilkan login mana yang dipakai), tetapi setelan proyek dan server MCP lain milik user tidak ikut dimuat.
- Per pesan: menjalankan CLI di folder kosong sementara, mengalirkan jawabannya ke server, dan bisa dihentikan (tombol Stop).
- CLI hanya boleh: tool MCP Midas, pencarian web (tanpa membuka URL sembarang), dan membaca folder lampiran. Tidak boleh shell atau menulis file, karena teks di dalam desain bisa berisi perintah titipan. Tool lain harus benar-benar dimatikan, bukan sekadar tidak di-pre-approve.
- Token job ada di file konfigurasi MCP di luar folder lampiran (AI tidak bisa membacanya), tidak di argumen perintah.

### 2. Server

- Jalur untuk penghubung (ambil pekerjaan, kirim potongan jawaban) dan untuk panel (kirim pesan, stop, baca riwayat, status penghubung).
- Pekerjaan hanya diteruskan ke penghubung milik user pengirim. Semua jalur ini memeriksa login dan peran editor/admin, termasuk yang memakai token.
- **Token job**: dibuat per pesan, disimpan di memori, hanya untuk satu file dan satu tab, hangus saat pekerjaan selesai atau setelah 30 menit. CLI memakai token ini, bukan token pribadi user. Batas satu file berlaku di **setiap** tool MCP (termasuk `list_files`, `get_file`, `get_operation`); pada mode Grill semua tool tulis ditolak.
- **Stop** mencabut token job dan membatalkan batch job itu yang belum diterapkan.
- Tiap tab punya id yang bertahan saat reload. Bila tab pengirim ditutup, batch langsung gagal dengan alasan, tidak menunggu 10 menit.
- Perubahan dari chat diterapkan oleh **tab pengirim pesan**. Sekarang antrean memberi perubahan ke tab pertama yang membuka file, jadi di server tim bisa jatuh ke tab orang lain. Untuk perubahan dari luar (MCP biasa), aturannya menjadi: hanya tab milik pemilik token, dan `open_tabs` hanya menghitung tab itu.
- Riwayat chat disimpan di database (tabel baru, satu migrasi), per user per file. Lampiran gambar disimpan di penyimpanan objek yang sudah ada.

### 3. Panel chat (Studio)

- Tab baru di rail kiri: daftar chat, chat baru, isi percakapan, lampiran gambar, pilih provider dan model, Stop, mode Grill (AI hanya bertanya; token job tidak boleh menulis).
- Penghubung belum tersambung: tampilkan cara memasangnya.
- Sebelum mengirim: simpan dulu perubahan yang belum tersimpan, karena AI membaca versi tersimpan.
- Tiap pesan membawa id file, id page yang terbuka, dan id layer yang dipilih.
- Akun viewer tidak mendapat chat.

### 4. Operasi baru (`apply_changes`)

- `createPage { id, name }`: membuat page tanpa memindah tampilan user; panel menawarkan "Buka page". Op berikutnya dalam batch masuk ke page itu.
- `setLayout { layer_id, layout?, primary_align?, counter_align?, sizing_h?, sizing_v? }`: auto layout untuk frame (horizontal, vertical, none; grid belum di v1) dan hug/fill/fixed. Ditolak untuk layer yang dikelola komponen.
- `setText { layer_id, text }` untuk layer teks biasa, dan `reorderLayer { layer_id, index }` untuk urutan di dalam induk. Tanpa keduanya AI tidak bisa merevisi "ganti judulnya" atau "naikkan section ini".
- Gap, padding, dan typography tetap lewat `bindVariable` (nilai berasal dari variable); `gap`, `padH`, `padV`, dan `typography` sudah bisa diikat.
- `createPage` tidak memakai `addPage()` apa adanya, karena ia membuka kotak ganti nama.
- Yang disentuh tahap 1: `opSchema`, `inputSchema` dan deskripsi MCP, `applyAgentOps`, `docs/ai-design-guide.md`, tes server dan browser.
- Page tujuan sebuah batch chat adalah page yang terbuka saat pesan dikirim (dicatat di token job), lalu page baru setelah `createPage`. User boleh pindah page: AI tetap bekerja, dan tab menerapkan batch ke page tujuan tanpa memindah tampilan user (lewat `onPage` yang sudah ada). Batch dari MCP luar tetap seperti sekarang (page yang terbuka).

### Bila ada yang gagal

- Penghubung putus atau CLI keluar dengan error: pesan ditandai gagal dengan alasannya (termasuk "belum login"), dan bisa dikirim ulang. Perubahan yang sudah diterapkan tetap ada dan bisa di-undo.
- Satu chat hanya menjalankan satu pesan pada satu waktu.
- Sesi CLI disimpan di PC. Bila chat dilanjutkan dari PC lain, AI mulai tanpa konteks lama dan panel mengatakannya.

### 5. Cara mendesain (dari VibeDesign)

- Panduan riset, UX, dan UI disaring menjadi `docs/ai-design-craft.md`, dibaca AI bersama `docs/ai-design-guide.md`.
- Bila bertentangan, aturan Midas menang: pakai komponen dan variable yang ada di file; palet dan font VibeDesign tidak dipakai.
- Periksa hasil dengan gambar frame yang sudah dikembalikan `get_operation`.

## Urutan pengerjaan

Tiap tahap bisa dipakai sendiri dan punya rencana serta tes sendiri.

1. Op `createPage`, `setLayout`, `setText`, `reorderLayer` (berguna juga untuk MCP dari terminal).
2. Penghubung + server + panel, **Claude saja**: kirim pesan, jawaban mengalir, Stop, tab yang benar.
3. Riwayat, lampiran gambar, Grill, panduan desain.
4. Codex.
5. Antigravity.

## Tes

- Server: hanya penghubung milik sendiri yang menerima pekerjaan; token job tidak bisa menyentuh file lain dan hangus.
- Penghubung: diuji dengan CLI palsu (tanpa biaya).
- Browser: op baru dan satu undo; batch jatuh ke tab pengirim saat dua user membuka file yang sama.
- Sekali dengan CLI asli per provider, manual.

## Yang harus dipastikan sebelum tahapnya dibuat

- **Claude, keputusan lo sebelum tahap 2 dipakai tim:** dokumen [legal and compliance](https://code.claude.com/docs/en/legal-and-compliance) membolehkan user login ke Claude Code asli dengan langganannya, tetapi juga melarang pihak ketiga "route requests through" langganan atas nama user. Meneruskan chat lewat server tim lebih dekat ke larangan itu daripada aplikasi yang sepenuhnya lokal. Tanyakan ke Anthropic, atau terima risikonya, atau pakai API key di CLI.
- **Claude (tahap 2):** flag CLI untuk membatasi tool, konfigurasi MCP, dan melanjutkan sesi.
- **Tahap 2:** command yang dipakai `applyAgentOps` (terutama `instantiate` dan undo) benar saat dijalankan di page yang tidak sedang terbuka. Perlu tes browser.
- **Codex (tahap 4):** `app-server` atau `codex exec`, dan syarat pemakaiannya.
- **Antigravity (tahap 5):** syarat menjalankan `agy` dari program lain. Sumber yang ada sekarang sekunder. Bila tidak boleh, tahap ini batal.

## Diserahkan ke pembangun

Bentuk endpoint dan tabel, tampilan rinci panel (memakai kelas panel yang sudah ada), dan format aliran jawaban.

`docs/ai-plan.md` masih menulis panel chat "tidak dibuat"; diperbarui di tahap 2.
