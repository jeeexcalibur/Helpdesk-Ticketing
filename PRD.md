# PRD: Ticket'in, tiket pribadi IT support

Tanggal: 22 Desember 2026. Status: draf.

## Masalah
Tidak ada sistem tracking tiket di tempat kerja. Keluhan masuk lewat WhatsApp/Teams, telepon, atau orang datang langsung, sehingga mudah terlupa, solusinya hilang, dan tidak ada bahan rekap.

## Pengguna
Satu orang (pemilik), posisi IT support. Perangkat: HP dan laptop pribadi. Sinyal kadang jelek.

## Tujuan
1. Mencatat tiket dari HP dalam waktu kurang dari 30 detik.
2. Menemukan solusi lama lewat pencarian.
3. Melihat tiket yang nggantung.
4. Membuat rekap bulanan untuk KPI.
5. Menjadi portfolio lewat deployment demo terpisah.

## Bukan tujuan (v1)
Multi-user, pelapor mengisi sendiri, integrasi WhatsApp, fitur AI, SLA otomatis, push notification.

## Fitur MVP
| ID | Fitur | Selesai jika |
|---|---|---|
| F1 | Login | Hanya akun pemilik yang bisa masuk, pendaftaran dimatikan |
| F2 | Catat cepat | Hanya judul yang wajib. Kategori, lokasi, prioritas cukup tap |
| F3 | Daftar dan detail | Bisa difilter per status, kategori, prioritas |
| F4 | Status dan solusi | Setiap perubahan status tersimpan beserta waktunya |
| F5 | Foto bukti | Dari kamera atau galeri, dikompres ke sekitar 300 KB, metadata lokasi terhapus |
| F6 | Pencarian | Mencari di judul, catatan, dan solusi |
| F7 | Nggantung | Tiket belum selesai lebih dari 3 hari (bisa diubah) tampil di halaman utama |
| F8 | Offline | Tiket dan foto tersimpan di perangkat lalu terkirim saat online, tanpa dobel |
| F9 | Export | CSV per rentang tanggal, dan backup lengkap termasuk foto |
| F10 | Kategori | Bisa ditambah, diubah, dan diarsipkan |
| F11 | Hapus tiket | Dengan konfirmasi. Untuk tiket percobaan, dobel, atau salah input |

## Alur utama
1. Keluhan masuk, buka app, ketik judul, simpan.
2. Kerjakan, ubah status, isi solusi, lampirkan foto, tutup.
3. Masalah berulang: cari kata kunci, baca solusi lama.
4. Akhir bulan: export rekap.

## Status dan prioritas
- Status: Baru, Dikerjakan, Menunggu (pihak lain), Selesai. Tiket Selesai bisa dibuka lagi.
- Prioritas: Rendah, Normal (default), Tinggi.

## Kategori awal (tebakan, sesuaikan setelah mulai kerja)
PC/Laptop, Printer/Scanner, Jaringan, Akun/Akses, Aplikasi, Telepon/Perangkat lain, Permintaan (instalasi, pindah), Lainnya.

## Data
- `tickets`: id (UUID dibuat di perangkat), nomor, judul, catatan, solusi, kategori, lokasi, pelapor (opsional, unit atau peran), prioritas, status, dibuat, selesai
- `status_history`: tiket, status, waktu
- `attachments`: tiket, path file, waktu
- `categories`: nama, diarsipkan

Nomor tiket diberikan server saat sinkron. Sebelum itu tampil "Belum sinkron".

## Rekap bulanan
Jumlah tiket masuk dan selesai, jumlah per kategori, median waktu penyelesaian (dengan dan tanpa waktu Menunggu), daftar tiket yang masih terbuka.

## Stack
React + Vite sebagai PWA, Supabase (Postgres, Auth, Storage), hosting statis di Cloudflare Pages atau Vercel. Antrean offline di IndexedDB.

Batas paket gratis Supabase (dicek 22 Desember 2026, https://supabase.com/pricing): database 500 MB, file 1 GB, project di-pause setelah seminggu tidak aktif, tanpa backup otomatis. Karena itu F9 wajib ada sejak v1.

## Keamanan
- Row Level Security di semua tabel, bucket foto privat, akses lewat signed URL.
- Tidak menyimpan password, PIN, token, atau data nasabah di tiket. Form memberi peringatan singkat soal ini.
- Izin atasan atau IT security sudah ada menurut pemilik. Pastikan mencakup penyimpanan di cloud pihak ketiga, simpan bukti tertulisnya.
- Demo portfolio memakai deploy terpisah tanpa Supabase. Datanya karangan dan hanya tersimpan di browser pengunjung.

## Urutan pengerjaan
1. Login, catat, daftar, detail, status (bisa langsung dipakai)
2. Foto, pencarian, nggantung
3. Offline
4. Export dan backup
5. Demo portfolio

## Belum diputuskan
- Tampilan sudah dipilih, lihat `DESIGN.md`.
- Kategori dan batas hari "nggantung".
