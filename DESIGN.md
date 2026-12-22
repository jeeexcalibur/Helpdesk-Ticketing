# Arah desain

Dipilih pemilik pada 22 Desember 2026: arah "Keycap", menggantikan tema gelap dengan aksen hijau stabilo.

Design Read: alat kerja pribadi untuk satu orang IT support, dipakai dari HP dengan satu tangan, gaya keyboard mekanik yang cerah dan terasa bisa ditekan, dial ENERGY 3 / RHYTHM 2 / MOTION 2.

## Warna (satu tema terang)
| Peran | Nilai |
|---|---|
| Latar | #E6E9FA |
| Header | #2B41DD |
| Kolom pencarian di header | latar #1C2FB8, garis #97A3F5 |
| Kartu, tombol biasa, isian | #FFFFFF |
| Tepi bawah kartu dan tombol | #AEB6E2 |
| Garis isian | #6670A0 |
| Teks | #141A4A |
| Teks sekunder | #4C5384 |
| Aksen, khusus tombol utama | #FF6A52, tepi bawah #B8321D |
| Teks di atas aksen | #2A0703 |
| Teks Menunggu | #7D4700 |
| Prioritas tinggi | #B71C2F |

Warna keycap di papan 3D: putih untuk Baru, #8FE3FF untuk Dikerjakan, #FFD45C untuk Menunggu. Angka merah berarti prioritas tinggi. Status dan prioritas tetap ditulis dengan teks di daftar, warna hanya penguat.

## Tipografi
M PLUS Rounded 1c (500, 700, 900): sudutnya bulat seperti huruf di keycap. File font disertakan di app supaya tampil walau offline.

## Motif
- Papan tombol 3D di header beranda. Satu tiket terbuka adalah satu tombol yang menonjol dengan nomor tiketnya, paling banyak 12 tombol. Jumlah lengkapnya ada di angka besar dan daftar.
- Kartu dan tombol punya tepi bawah tebal, lalu turun saat ditekan. Pilihan yang aktif tetap turun, seperti tombol yang sedang ditekan.

## Gerakan
Setiap gerakan menjawab sentuhan atau satu perubahan, tidak ada yang berputar terus.

| Kejadian | Gerakan |
|---|---|
| Tiket selesai | Tombolnya terbenam, getarannya merambat ke tombol lain |
| Tiket baru | Tombolnya muncul dari papan, kartunya masuk ke daftar |
| Status atau nomor berubah | Tombol tertekan sekali, lalu berganti warna atau angka |
| Daftar berubah urutan | Kartu bergeser ke tempat barunya |
| Papan disentuh atau digeser jari | Tombol di bawah jari turun, papan condong, lalu getarannya merambat. Tombol kosong ikut bereaksi |
| Beranda dibuka atau app kembali tampil | Satu gelombang melewati papan |
| Beranda digulir | Papan miring mengikuti gulir |
| Pindah layar | Isi layar naik sedikit ke tempatnya |

Perubahan yang dibuat di layar lain dimainkan saat kembali ke beranda. Kalau perangkat meminta gerakan dikurangi, semua langsung ke keadaan akhir. Pemilik bisa memaksanya nyala atau mati di Pengaturan, per perangkat. Papan berhenti menggambar saat diam. Papan disembunyikan kalau perangkat tidak mendukung WebGL atau tinggi layar 600px ke bawah.

## Layout HP
- Header membulat di bawah (radius 28px): papan tombol, jumlah tiket terbuka, jumlah yang lewat batas hari, pencarian.
- Daftar tiket berupa kartu (radius 14px). Kartunya seragam karena isinya data yang setara.
- Tombol "Tiket baru" (tinggi 60px, radius 16px) menempel di bawah.
- Target sentuh minimal 44px.
- Mulai lebar 720px, papan pindah ke kanan header.

Referensi visual: arah "Keycap" di https://claude.ai/artifact/DQrB7fzz8zxobBNddE25ib
