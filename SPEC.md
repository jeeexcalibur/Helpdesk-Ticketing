# SPEC: Ticket'in, tiket pribadi IT support

Turunan dari `PRD.md`. Tampilan mengikuti `DESIGN.md`. Status: draf, 22 Desember 2026.

## 1. Stack
- React + Vite, JavaScript
- `react-router-dom` untuk rute
- `vite-plugin-pwa` untuk service worker dan manifest
- `@supabase/supabase-js` untuk Auth, database, dan Storage
- `idb` untuk IndexedDB
- `fflate` untuk ZIP backup
- `@fontsource/m-plus-rounded-1c` sebagai sumber font. Salinannya di `src/fonts` dibuat oleh `scripts/perhalus-font.mjs`, supaya hurufnya halus di Windows
- `three` untuk papan tombol 3D di beranda, dimuat sebagai file terpisah
- CSS biasa dengan custom properties dari `DESIGN.md`
- `vitest` untuk logika murni

Pakai versi stabil terbaru saat setup, lalu kunci lewat lockfile.

## 2. Arsitektur
UI hanya membaca dan menulis IndexedDB. Modul sync yang berbicara dengan Supabase. Dengan begitu app tetap jalan penuh tanpa sinyal.

```
UI  <->  IndexedDB (data + outbox)  <->  sync  <->  Supabase
```

Struktur folder:

```
src/
  app/          rute, layout, auth guard
  screens/      Login, Beranda, TiketBaru, DetailTiket, Cari, Rekap, Pengaturan
  components/
  data/         db.js (IndexedDB), sync.js, supabase.js
  domain/       status.js, rekap.js, csv.js, foto.js (logika murni, dites)
  styles/       tokens.css
supabase/migrations/001_init.sql
supabase/migrations/002_hapus_tiket.sql
supabase/migrations/003_nomor_bulanan.sql
```

## 3. Layar

| Rute | Isi |
|---|---|
| `/login` | Papan tombol 3D, email, dan password. Tidak ada tombol daftar |
| `/` | Header: papan tombol 3D yang mengetik nama app (ketuk tombol bernomor untuk membuka tiketnya, ada tombol jeda), jumlah tiket terbuka, jumlah nggantung, tombol cari, tombol "Riwayat". Daftar tiket terbuka. Tombol "Tiket baru" |
| `/baru` | Judul (wajib, fokus otomatis), chip kategori, chip prioritas, lokasi, pelapor, catatan |
| `/tiket/:id` | Detail, ubah status lewat dropdown, solusi, foto, riwayat status |
| `/tiket/:id/edit` | Ubah judul, kategori, prioritas, lokasi |
| `/cari` | Kata kunci, filter status, kategori, prioritas |
| `/riwayat` | Tiket selesai, yang terakhir ditutup di atas, dikelompokkan per bulan, dengan cuplikan solusi |
| `/rekap` | Pilih bulan, ringkasan, export CSV |
| `/pengaturan` | Kategori, batas hari nggantung, animasi, backup, keluar |

`/rekap` dan `/pengaturan` dibuka lewat tombol "Menu" di kanan atas beranda. Tombol ini belum ada di mockup.

Urutan daftar beranda: prioritas Tinggi dulu, lalu yang terbaru.

State yang wajib ada di layar berdata:

| Keadaan | Yang tampil |
|---|---|
| Belum ada tiket | "Belum ada tiket terbuka." dan tombol "Tiket baru" |
| Memuat pertama kali | "Memuat tiket" |
| Sync gagal | "Belum tersinkron. Data aman di HP ini." dan tombol "Coba lagi" |
| Offline | "Offline, akan dikirim saat ada sinyal" |
| Pencarian kosong | "Tidak ketemu. Coba kata lain." |

## 4. Aturan data

**Status:** `baru`, `dikerjakan`, `menunggu`, `selesai`. Semua perpindahan boleh. Masuk `selesai` mengisi `closed_at`, keluar dari `selesai` mengosongkannya. Setiap perubahan menambah satu baris `status_history` dengan waktu dari perangkat.

**Nggantung:** status bukan `selesai` dan umur sejak `created_at` lebih dari N hari. N default 3, disimpan di perangkat.

**Nomor tiket:** `code` diisi server, misalnya `DES26-001`: bulan dan tahun tiket dibuat (WITA), lalu urutan yang mulai lagi dari 001 tiap bulan. Papan tombol hanya menampilkan urutannya. Sebelum sinkron tampil "Belum sinkron". Tiket bernomor yang perubahannya masih antre juga diberi tanda itu di samping nomornya. Nomor tiket yang dihapus tidak dipakai lagi.

**Catat kejadian:** id semua baris berupa UUID buatan perangkat (`crypto.randomUUID()`), jadi kirim ulang tidak membuat data dobel.

## 5. Skema database

```sql
create table public.categories (
  id uuid primary key,
  owner_id uuid not null default auth.uid() references auth.users (id),
  name text not null check (length(trim(name)) > 0),
  archived boolean not null default false,
  updated_at timestamptz not null default now(),
  unique (owner_id, name),
  unique (id, owner_id)
);

create table public.tickets (
  id uuid primary key,
  owner_id uuid not null default auth.uid() references auth.users (id),
  seq bigint generated always as identity,
  title text not null check (length(trim(title)) > 0),
  note text not null default '',
  solution text not null default '',
  category_id uuid,
  location text not null default '',
  reporter text not null default '',
  priority text not null default 'normal' check (priority in ('rendah', 'normal', 'tinggi')),
  status text not null default 'baru' check (status in ('baru', 'dikerjakan', 'menunggu', 'selesai')),
  created_at timestamptz not null,
  closed_at timestamptz,
  updated_at timestamptz not null default now(),
  unique (id, owner_id),
  foreign key (category_id, owner_id) references public.categories (id, owner_id)
);

create table public.status_history (
  id uuid primary key,
  owner_id uuid not null default auth.uid() references auth.users (id),
  ticket_id uuid not null,
  status text not null check (status in ('baru', 'dikerjakan', 'menunggu', 'selesai')),
  changed_at timestamptz not null,
  synced_at timestamptz not null default now(),
  foreign key (ticket_id, owner_id) references public.tickets (id, owner_id)
);

create table public.attachments (
  id uuid primary key,
  owner_id uuid not null default auth.uid() references auth.users (id),
  ticket_id uuid not null,
  path text not null,
  created_at timestamptz not null,
  deleted_at timestamptz,
  updated_at timestamptz not null default now(),
  foreign key (ticket_id, owner_id) references public.tickets (id, owner_id)
);

create function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

create trigger touch before update on public.categories
  for each row execute function public.touch_updated_at();
create trigger touch before update on public.tickets
  for each row execute function public.touch_updated_at();
create trigger touch before update on public.attachments
  for each row execute function public.touch_updated_at();

alter table public.categories enable row level security;
alter table public.tickets enable row level security;
alter table public.status_history enable row level security;
alter table public.attachments enable row level security;

create policy milik_sendiri on public.categories for all to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy milik_sendiri on public.tickets for all to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy milik_sendiri on public.status_history for all to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy milik_sendiri on public.attachments for all to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));

grant select, insert, update on
  public.categories, public.tickets, public.status_history, public.attachments
  to authenticated;

insert into storage.buckets (id, name, public) values ('bukti', 'bukti', false);

create policy bukti_milik_sendiri on storage.objects for all to authenticated
  using (bucket_id = 'bukti' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'bukti' and (storage.foldername(name))[1] = (select auth.uid())::text);
```

`002_hapus_tiket.sql` menambah kolom `deleted_at timestamptz` ke `tickets`. `003_nomor_bulanan.sql` menambah kolom `code` yang diisi trigger, dan menomori tiket lama menurut bulannya. `seq` tidak ditampilkan lagi.

Path foto: `{owner_id}/{ticket_id}/{attachment_id}.jpg`.

Kategori awal diisi app saat login pertama, kalau tabel `categories` masih kosong di server.

## 6. Sync

**Outbox** menyimpan operasi berurutan: `buat_tiket`, `ubah_tiket` (hanya field yang berubah), `catat_status`, `unggah_foto`, `hapus_foto`, `simpan_kategori`.

**Kirim:** satu per satu sesuai urutan. Insert memakai upsert dengan `ignoreDuplicates`. Operasi dihapus dari outbox setelah server menjawab sukses. Kalau gagal karena jaringan, berhenti dan coba lagi nanti. Kalau ditolak server, tandai tiketnya "Gagal kirim" dan tampilkan alasannya.

Foto dikirim paling akhir, setelah tarikan, supaya unggahan lambat tidak menahan perubahan tiket. Foto yang ditolak hanya menahan foto itu sendiri. File foto disimpan di perangkat sampai terkirim, lalu dibuang dan ditampilkan lewat signed URL.

**Tarik:** setelah operasi selain foto terkirim, ambil baris dengan `updated_at` atau `synced_at` lebih baru dari tarikan terakhir dikurangi satu menit. Ambil per halaman 500 baris.

**Kapan jalan:** app dibuka, event `online`, app kembali ke depan, dan setelah simpan.

**Bentrok** (HP dan laptop mengubah field yang sama): yang terkirim terakhir menang.

**Hapus tiket:** `deleted_at` diisi lewat `ubah_tiket`, barisnya tetap ada di server supaya bisa dipulihkan dari dashboard. Tiketnya disembunyikan dari semua layar, rekap, dan CSV. Kalau server menolak, tiketnya muncul lagi dengan "Gagal kirim". Tiket yang pembuatannya ditolak server langsung dibuang dari perangkat.

Data lokal dihapus saat keluar. Kalau outbox masih berisi, minta konfirmasi dulu.

## 7. Foto
Dari kamera atau galeri. Perkecil sisi terpanjang ke 1600 px, simpan ulang sebagai JPEG lewat canvas (metadata EXIF termasuk lokasi ikut hilang, orientasi dipertahankan), turunkan kualitas sampai sekitar 300 KB atau kurang. Tampilkan lewat signed URL. Foto bisa dihapus dengan konfirmasi: file dibuang dari Storage dan `deleted_at` diisi.

## 8. Rekap dan export
Batas bulan memakai waktu perangkat (WITA).

- Masuk: `created_at` di bulan itu
- Selesai: `closed_at` di bulan itu
- Per kategori: dihitung dari tiket masuk
- Median durasi: `closed_at - created_at` dari tiket selesai
- Median tanpa menunggu: durasi dikurangi total waktu berstatus `menunggu`
- Masih terbuka: daftar tiket belum selesai saat rekap dibuka

Rentang tanggal CSV terisi sesuai bulan yang dipilih dan bisa diubah. Isinya tiket yang masuk atau selesai di rentang itu, supaya kedua jumlah di rekap bisa dicocokkan.

**CSV:** UTF-8 dengan BOM supaya rapi di Excel. Kolom: nomor, dibuat, selesai, judul, kategori, lokasi, pelapor, prioritas, status, catatan, solusi. Nilai yang diawali `=`, `+`, `-`, atau `@` diberi awalan `'` supaya tidak dijalankan sebagai rumus.

**Backup:** ZIP berisi `data.json` (semua tabel) dan folder `foto/`, satu subfolder per nomor tiket. App menarik data terbaru dulu, lalu mengunduh foto yang tidak ada di perangkat. Perubahan yang belum terkirim ikut masuk. Tiket terhapus tetap tercatat di `data.json` dengan `deleted_at`, tanpa fotonya. Kalau tarikan gagal atau ada foto yang tidak ikut, backup tetap bisa disimpan, tapi layar, nama file, dan `data.json` menyebutnya belum lengkap. Pemulihan otomatis tidak termasuk v1.

## 9. PWA
Manifest dengan nama "Ticket'in", warna tema `#2B41DD`, dan `display: standalone`. Ikon: keycap putih berhuruf "T" di atas warna header. Service worker meng-cache app shell. Versi baru diberi tahu dengan tombol "Muat ulang" di beranda, karena di sana tidak ada ketikan yang bisa hilang. App tidak pernah memuat ulang sendiri.

## 10. Keamanan
- Matikan pendaftaran di Supabase. Akun pemilik dibuat manual di dashboard.
- Frontend hanya memegang URL project dan anon/publishable key.
- Form catatan menampilkan: "Jangan tulis password, PIN, atau data nasabah."
- Kode app tidak memuat analytics, dan layanan pihak ketiganya hanya Supabase dan hosting. Cloudflare bisa menyisipkan skrip statistik kunjungan, diatur dari dashboard-nya.

## 11. Demo
Build dengan `VITE_DEMO=1` tidak memakai Supabase. `src/demo/server.js` menjawab seperti klien Supabase dari IndexedDB browser pengunjung, jadi antrean, sinkron, dan nomor bulanan memakai kode yang sama dengan app asli. Pengunjung langsung masuk ke beranda, menu "Keluar" tidak ada, dan ada tombol untuk mengulang dari awal.

Tiket contoh ada di `src/demo/contoh.js`. Waktunya dihitung dari saat demo pertama dibuka. Kolom baru di skema harus ikut ditambahkan di sana dan di `server.js`.
