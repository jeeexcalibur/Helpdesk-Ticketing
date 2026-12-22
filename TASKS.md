# TASKS

Kerjakan per tahap, urut. Satu tahap selesai kalau semua "Cek" lolos dan sudah dicoba di HP. Tugas bertanda **[PEMILIK]** dikerjakan sendiri, jangan oleh agent.

## Tahap 0: persiapan
- [x] **[PEMILIK]** Buat project Supabase, matikan pendaftaran, buat akun sendiri di dashboard
- [x] **[PEMILIK]** Isi `.env.local` dengan `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY`
- [x] Setup Vite + React, dependensi di `SPEC.md` bagian 1, `.gitignore` memuat `.env*.local`
- [x] `src/styles/tokens.css` dari `DESIGN.md`
- [x] `supabase/migrations/001_init.sql` dari `SPEC.md` bagian 5
- [x] **[PEMILIK]** Jalankan SQL di SQL Editor Supabase

Cek: `npm run build` sukses, layar kosong tampil.

## Tahap 1: sudah bisa dipakai kerja
- [x] Login, auth guard, keluar
- [x] `db.js`: IndexedDB dan outbox
- [x] `sync.js`: kirim dan tarik (`SPEC.md` bagian 6)
- [x] Kategori awal saat login pertama
- [x] Beranda sesuai artboard D, dengan tombol Menu
- [x] Tiket baru
- [x] Detail: ubah status, solusi, riwayat
- [x] State kosong, memuat, gagal sync, offline
- [x] **[PEMILIK]** Deploy ke Cloudflare Pages atau Vercel, isi env

Cek: buat tiket dari HP kurang dari 30 detik, muncul di laptop. Test `status.js` lolos.

## Tahap 2: foto, pencarian, nggantung
- [x] `foto.js`: kompres, buang EXIF
- [x] Unggah, tampil, dan hapus foto
- [x] Cari dengan filter status, kategori, prioritas
- [x] Hitungan nggantung di header dan penanda di kartu
- [x] Pengaturan: kategori dan batas hari
- [x] Edit tiket: judul, kategori, lokasi, prioritas (tambahan, disetujui pemilik 22 Desember 2026)
- [x] **[PEMILIK]** Cek di dashboard Supabase bahwa bucket `bukti` ada dan tidak publik
- [x] **[PEMILIK]** Coba foto dari kamera HP asli

Cek: foto kamera jadi sekitar 300 KB tanpa data lokasi. Solusi lama ketemu lewat kata kunci.

## Tahap 3: offline
- [x] `vite-plugin-pwa`, manifest, tombol "Muat ulang" saat ada versi baru
- [x] Penanda "Belum sinkron" dan "Gagal kirim"
- [x] Font terbundel
- [x] **[PEMILIK]** Pasang ke layar utama HP, lalu coba alur "Cek" di bawah dengan mode pesawat

Cek: mode pesawat, buat tiket dengan foto, tutup app, buka lagi, nyalakan sinyal. Terkirim sekali, tidak dobel.

## Tahap 4: export dan backup
- [x] Rekap bulanan (`SPEC.md` bagian 8)
- [x] CSV
- [x] Backup ZIP
- [ ] **[PEMILIK]** Buka CSV di Excel, dan buka ZIP dari HP serta laptop

Cek: test `rekap.js` dan `csv.js` lolos, CSV terbuka rapi di Excel, ZIP berisi data dan foto.

## Tahap 5: demo portfolio
- [x] Mode demo tanpa server (`SPEC.md` bagian 11), pilihan pemilik pada 22 Desember 2026
- [x] Data karangan untuk demo
- [x] **[PEMILIK]** Project Cloudflare Pages kedua dengan `VITE_DEMO=1`, dan alamatnya

Cek: tidak ada satu pun data kerja asli.

## Di setiap tahap
- [ ] Jalankan Delivery Gate dari `.agents/skills/antislop/SKILL.md`
