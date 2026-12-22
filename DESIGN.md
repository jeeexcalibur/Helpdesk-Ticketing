# Arah desain

Dipilih pemilik pada 22 Desember 2026: arah "Keycap", menggantikan tema gelap dengan aksen hijau stabilo.

Design Read: alat kerja pribadi untuk satu orang IT support, dipakai dari HP dengan satu tangan, gaya keyboard mekanik yang cerah dan terasa bisa ditekan, dial ENERGY 3 / RHYTHM 2 / MOTION 3. Pada 22 Desember 2026 pemilik meminta papan tetap mengetik walau tidak disentuh, login yang lebih meriah, dan latar beranimasi.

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

Tombol huruf yang sedang diketik menyala #FF7A62, #FF8FD0, #6FEBB8, atau #B99BFF lalu kembali biru. Keempatnya sengaja berbeda dari warna status.

Warna keycap berisi tiket di papan 3D: putih untuk Baru, #8FE3FF untuk Dikerjakan, #FFD45C untuk Menunggu. Angka merah berarti prioritas tinggi. Status dan prioritas tetap ditulis dengan teks di daftar, warna hanya penguat.

## Tipografi
M PLUS Rounded 1c (500, 700, 900): sudutnya bulat seperti huruf di keycap. File font disertakan di app supaya tampil walau offline.

## Motif
- Papan tombol 3D di header beranda. Satu tiket terbuka adalah satu tombol yang menonjol dengan nomor urut tiketnya di bulan itu, paling banyak 12 tombol. Jumlah lengkapnya ada di angka besar dan daftar.
- Kartu dan tombol punya tepi bawah tebal, lalu turun saat ditekan. Pilihan yang aktif tetap turun, seperti tombol yang sedang ditekan.

- Dua belas tombol papan berisi 12 huruf yang dibutuhkan untuk mengetik "Ticketin" dan "Nurumadesu". Susunannya mengikuti QWERTY supaya ketikannya melompat, tidak urut dari kiri atas. Tombol berisi tiket menampilkan nomornya besar di tengah dan hurufnya kecil di pojok, seperti keyboard asli.
- Latar header dan login berupa petak tombol besar yang samar.
- Kalau tidak ada tiket terbuka, header dan papan mengisi layar.
- Login: papan yang sama di latar biru penuh, isian di kartu putih.

## Gerakan
Papan mengetik "Ticketin", diam 5 detik, mengetik "Nurumadesu", diam 5 detik, lalu mengulang. Hanya tombol yang diketik yang turun dan menyala. Tujuannya memberi app ciri khas. Judul di header dan login ikut terketik sekali di awal, lalu tetap "Ticket'in". Nurumadesu hanya ada di papan. Pembaca layar selalu mendapat judul "Ticket'in". Tombol jeda ada di header beranda dan di login, dan pilihannya diingat per perangkat. Ketikan berhenti saat judul tidak terlihat, tab tersembunyi, atau pengguna sedang menyentuh papan.

Gerakan lain menjawab sentuhan atau satu perubahan.

| Kejadian | Gerakan |
|---|---|
| Tiket selesai | Tombolnya terbenam, getarannya merambat ke tombol lain |
| Tiket baru | Tombolnya muncul dari papan, kartunya masuk ke daftar |
| Status atau nomor berubah | Tombol tertekan sekali, lalu berganti warna atau angka |
| Daftar berubah urutan | Kartu bergeser ke tempat barunya |
| Papan disentuh atau digeser jari | Tombol di bawah jari turun, papan condong, lalu getarannya merambat. Tombol kosong ikut bereaksi |
| Papan mengetik satu huruf | Tombolnya turun dan menyala, gelombang menjalar di latar, huruf yang sama muncul sebentar di petak kosong |
| Isian login diketik | Tombol acak ikut turun, supaya isi password tidak terbaca dari papan |
| Login ditolak | Semua tombol menyala merah dan papan bergeleng |
| Beranda digulir | Papan miring mengikuti gulir |
| Pindah layar | Isi layar naik sedikit ke tempatnya |

Perubahan yang dibuat di layar lain dimainkan saat kembali ke beranda. Kalau perangkat meminta gerakan dikurangi, semua langsung ke keadaan akhir. Pemilik bisa memaksanya nyala atau mati di Pengaturan, per perangkat. Papan dan latar hanya menggambar selama ada yang bergerak. Papan disembunyikan kalau perangkat tidak mendukung WebGL atau tinggi layar 600px ke bawah.

## Layout HP
- Header membulat di bawah (radius 28px): papan tombol, jumlah tiket terbuka, jumlah yang lewat batas hari, pencarian.
- Daftar tiket berupa kartu (radius 14px). Kartunya seragam karena isinya data yang setara.
- Tombol "Tiket baru" (tinggi 60px, radius 16px) menempel di bawah.
- Target sentuh minimal 44px.
- Mulai lebar 720px, papan pindah ke kanan header.

Referensi visual: arah "Keycap" di https://claude.ai/artifact/DQrB7fzz8zxobBNddE25ib
