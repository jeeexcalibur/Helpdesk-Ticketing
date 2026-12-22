# Ticket'in

Aplikasi pencatat tiket untuk satu orang IT support. Tiket dan foto bisa dicatat tanpa sinyal, lalu tersinkron antara HP dan laptop.

**Coba demonya: https://demo-ticketin.anandajein.my.id** (tanpa login, isinya tiket karangan)

![Beranda Ticket'in di laptop: papan tombol 3D dengan enam tiket terbuka dan daftar tiketnya](docs/beranda-laptop.webp)

## Kenapa dibuat

Di tempat kerja saya tidak ada sistem tiket. Keluhan masuk lewat chat, telepon, atau orang yang datang langsung, jadi gampang terlupa. Solusi yang pernah berhasil juga tidak tercatat, dan akhir bulan tidak ada bahan untuk rekap.

Saya butuh alat yang bisa dipakai dari HP selagi berdiri di depan printer yang macet, termasuk di ruangan yang sinyalnya jelek. Aplikasi ini saya pakai sendiri untuk kerja.

## Yang bisa dilakukan

- Mencatat tiket cukup dengan mengisi judul. Kategori, prioritas, lokasi, dan catatan boleh menyusul.
- Mencari solusi lama dari judul, catatan, atau isi solusinya.
- Menandai tiket yang terbuka lebih dari 3 hari. Batas harinya bisa diubah.
- Melampirkan foto, yang dikecilkan sampai sekitar 300 KB dan dibuang data lokasinya sebelum dikirim.
- Merekap per bulan: tiket masuk, tiket selesai, dan median waktu penyelesaian, dengan dan tanpa waktu menunggu pihak lain.
- Mengunduh CSV untuk Excel dan backup ZIP berisi semua data serta foto.

| Offline | Detail tiket | Rekap |
|---|---|---|
| ![Tiket yang dibuat offline bertanda Belum sinkron](docs/offline-hp.webp) | ![Detail tiket dengan status dan solusi](docs/detail-hp.webp) | ![Rekap bulanan dengan jumlah tiket dan median waktu penyelesaian](docs/rekap-hp.webp) |

Keyboard di beranda juga berfungsi. Setiap tiket terbuka menempati satu tombol, warnanya mengikuti status, dan mengetuknya membuka tiket itu.

## Cara kerja offline dan sinkron

Mencatat, mengubah, dan mencari tiket tidak menunggu server. Layar membaca dan menulis ke IndexedDB di perangkat, lalu modul sinkron yang berbicara dengan server.

```mermaid
flowchart LR
  UI[Layar] <--> DB[(IndexedDB)]
  UI -- setiap perubahan --> Antrean[(Antrean kirim)]
  Antrean --> Sinkron[sync.js]
  Sinkron <--> Server[(Supabase)]
  Sinkron --> DB
```

Data dan antreannya disimpan dalam satu transaksi, jadi tidak ada perubahan yang tampil di layar tapi lupa dikirim. Kalau sinyal putus, antrean berhenti dan dicoba lagi saat perangkat online atau aplikasi dibuka.

Beberapa masalah yang harus diselesaikan:

| Masalah | Penyelesaian |
|---|---|
| Server sudah menyimpan tiket, tapi jawabannya hilang di jalan | ID dibuat di perangkat dan server mengabaikan ID yang sudah ada, jadi kirim ulang tidak membuat tiket dobel |
| Data dari server menimpa perubahan yang belum terkirim | Baris yang masih punya antrean dilewati saat menarik data |
| HP dan laptop mengedit tiket yang sama | Hanya kolom yang berubah yang dikirim. Kalau kolomnya sama, yang terkirim terakhir menang |
| Dua perangkat meminta nomor tiket bersamaan | Nomor seperti `DES26-001` dibuat trigger Postgres yang mengunci per bulan |
| Unggahan foto yang lambat menahan tiket | Foto dikirim paling akhir |
| Server menolak perubahan | Tiketnya bertanda "Gagal kirim" beserta alasannya, dan bisa dikirim ulang |

Kodenya ada di [`src/data/sync.js`](src/data/sync.js) dan [`src/data/db.js`](src/data/db.js).

Di demo, server diganti [tiruan yang berjalan di browser](src/demo/server.js). Modul sinkronnya tetap sama, jadi mode offline bisa dicoba: matikan internet, buat tiket, lalu nyalakan lagi.

## Teknologi

- React dan Vite, dipasang sebagai PWA
- Supabase untuk Postgres, login, dan penyimpanan foto. Setiap tabel dijaga Row Level Security, dan foto hanya bisa dibuka lewat tautan sementara
- IndexedDB lewat `idb`
- three.js untuk keyboard 3D, dimuat terpisah dari aplikasi utama
- Vitest untuk logika rekap, CSV, nomor, dan antrean
- Cloudflare Pages

## Menjalankan di komputer sendiri

Butuh Node.js 22 (mulai 22.12) atau 24.

```powershell
npm install
```

Versi demo tidak butuh akun apa pun:

```powershell
$env:VITE_DEMO = '1'; npm run dev
```

Di macOS atau Linux: `VITE_DEMO=1 npm run dev`.

Untuk versi dengan Supabase:

1. Buat project Supabase, lalu jalankan ketiga file di [`supabase/migrations`](supabase/migrations) secara berurutan lewat SQL Editor.
2. Matikan pendaftaran di setelan Auth, lalu buat satu akun dari dashboard.
3. Salin `.env.example` menjadi `.env.local` dan isi URL serta publishable key. Jangan memakai service role key.
4. Buka terminal baru supaya `VITE_DEMO` tidak ikut terbawa, lalu jalankan `npm run dev`.

Tes dijalankan dengan `npm test`.

## Batasan

- Dibuat untuk satu pengguna. Pelapor tidak bisa mengisi tiket sendiri.
- Backup belum bisa dipulihkan otomatis dari aplikasi.
- Demo tidak bisa memperlihatkan sinkron antarperangkat, karena datanya hanya ada di browser yang dipakai.

## Proses pembuatan

Kode ditulis bersama AI coding agent (Claude Code). Masalah, kebutuhan, dan keputusan desainnya dari saya, berdasarkan kerja sehari-hari. Dokumen rancangannya ada di [PRD.md](PRD.md), [SPEC.md](SPEC.md), dan [DESIGN.md](DESIGN.md).

Font [M PLUS Rounded 1c](https://fonts.google.com/specimen/M+PLUS+Rounded+1c) memakai lisensi [SIL Open Font License 1.1](src/fonts/LICENSE).
