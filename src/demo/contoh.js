import { nomorBerikut } from './nomor.js'

const MENIT_MS = 60_000
const JAM = 60
const HARI = 24 * JAM

export const KATEGORI_CONTOH = [
  'PC/Laptop',
  'Printer/Scanner',
  'Jaringan',
  'Akun/Akses',
  'Aplikasi',
  'Telepon/Perangkat lain',
  'Permintaan',
  'Lainnya',
]

// Semua isi karangan. `umur` dan waktu di `jejak` dalam menit, dihitung dari saat demo dibuka
// supaya selalu ada tiket baru, tiket lama, dan rekap beberapa bulan.
const TIKET_CONTOH = [
  {
    umur: 40,
    judul: 'Laptop tidak mau menyala sama sekali',
    kategori: 'PC/Laptop',
    lokasi: 'Ruang rapat lantai 3',
    pelapor: 'Staf keuangan',
    prioritas: 'tinggi',
    catatan: 'Lampu charger menyala, tombol power tidak merespons. Dipakai presentasi jam 3 sore.',
  },
  {
    umur: 3 * JAM,
    judul: 'WiFi lantai 2 putus-putus sejak pagi',
    kategori: 'Jaringan',
    lokasi: 'Lantai 2',
    pelapor: 'Tim pemasaran',
    prioritas: 'tinggi',
    catatan: 'Hanya terjadi di sisi timur. Lewat kabel LAN normal.',
    jejak: [['dikerjakan', 25]],
  },
  {
    umur: 27 * JAM,
    judul: 'Minta akses folder bersama untuk karyawan baru',
    kategori: 'Akun/Akses',
    lokasi: 'Lantai 1',
    pelapor: 'HRD',
    catatan: 'Cukup akses baca ke folder Prosedur.',
    jejak: [['menunggu', 50]],
  },
  {
    umur: 2 * HARI + 4 * JAM,
    judul: 'Hasil scan miring dan ada garis hitam',
    kategori: 'Printer/Scanner',
    lokasi: 'Ruang arsip',
    pelapor: 'Admin arsip',
    prioritas: 'rendah',
  },
  {
    umur: 5 * HARI + 2 * JAM,
    judul: 'Ganti baterai UPS rak server',
    kategori: 'Lainnya',
    lokasi: 'Ruang server',
    catatan: 'Bunyi bip tiap 30 detik. Baterai pengganti sudah dipesan.',
    jejak: [
      ['dikerjakan', 30],
      ['menunggu', 95],
    ],
  },
  {
    umur: 8 * HARI + 5 * JAM,
    judul: 'Pasang monitor kedua di meja desain',
    kategori: 'Permintaan',
    lokasi: 'Lantai 2',
    pelapor: 'Tim desain',
    prioritas: 'rendah',
    jejak: [['dikerjakan', 2 * HARI]],
  },
  {
    umur: 1 * HARI + 6 * JAM,
    judul: 'Printer resepsionis macet kertas',
    kategori: 'Printer/Scanner',
    lokasi: 'Lobi',
    pelapor: 'Resepsionis',
    solusi: 'Ada sobekan kertas di roller belakang. Buka penutup belakang, tarik searah jalur kertas, lalu bersihkan roller dengan kain lembap.',
    jejak: [
      ['dikerjakan', 10],
      ['selesai', 35],
    ],
  },
  {
    umur: 3 * HARI + 3 * JAM,
    judul: 'Tidak bisa login ke komputer setelah cuti',
    kategori: 'Akun/Akses',
    lokasi: 'Lantai 1',
    pelapor: 'Staf gudang',
    solusi: 'Masa berlaku password habis selama cuti. Reset dari Active Directory dan minta ganti saat login pertama.',
    jejak: [['selesai', 18]],
  },
  {
    umur: 6 * HARI + 1 * JAM,
    judul: 'Suara mikrofon tidak masuk saat rapat online',
    kategori: 'Aplikasi',
    lokasi: 'Ruang rapat lantai 3',
    pelapor: 'Sekretaris',
    solusi: 'Aplikasi rapat memakai mikrofon webcam yang sudah dicabut. Pilih mikrofon meja di setelan audio.',
    jejak: [
      ['dikerjakan', 5],
      ['selesai', 22],
    ],
  },
  {
    umur: 11 * HARI,
    judul: 'Komputer kasir lambat setelah update Windows',
    kategori: 'PC/Laptop',
    lokasi: 'Kasir',
    pelapor: 'Kasir',
    prioritas: 'tinggi',
    solusi: 'Disk 100% karena pengindeksan ulang. Setelah selesai masih lambat, jadi HDD diganti SSD dan sistemnya dikloning.',
    jejak: [
      ['dikerjakan', 15],
      ['menunggu', 3 * JAM],
      ['dikerjakan', 1 * HARI + 20 * JAM],
      ['selesai', 2 * HARI + 2 * JAM],
    ],
  },
  {
    umur: 14 * HARI + 5 * JAM,
    judul: 'Telepon meja tidak ada nada',
    kategori: 'Telepon/Perangkat lain',
    lokasi: 'Lantai 1',
    pelapor: 'Bagian pembelian',
    solusi: 'Kabel terpasang di port PC, bukan port LAN telepon. Pindahkan kabelnya, telepon mendaftar ulang sendiri.',
    jejak: [['selesai', 50]],
  },
  {
    umur: 19 * HARI + 2 * JAM,
    judul: 'Email dengan lampiran besar gagal terkirim',
    kategori: 'Aplikasi',
    lokasi: 'Lantai 3',
    pelapor: 'Tim pemasaran',
    solusi: 'Lampiran 38 MB melewati batas 25 MB. Unggah ke folder bersama dan kirim tautannya.',
    jejak: [
      ['dikerjakan', 20],
      ['selesai', 45],
    ],
  },
  {
    umur: 23 * HARI + 4 * JAM,
    judul: 'Siapkan laptop untuk dua karyawan baru',
    kategori: 'Permintaan',
    lokasi: 'Lantai 2',
    pelapor: 'HRD',
    jejak: [
      ['dikerjakan', 1 * HARI],
      ['menunggu', 1 * HARI + 3 * JAM],
      ['dikerjakan', 3 * HARI],
      ['selesai', 3 * HARI + 4 * JAM],
    ],
    solusi: 'Pakai image standar, tambah aplikasi sesuai divisi, lalu catat nomor seri di daftar inventaris.',
  },
  {
    umur: 28 * HARI + 3 * JAM,
    judul: 'Internet mati di ruang arsip',
    kategori: 'Jaringan',
    lokasi: 'Ruang arsip',
    pelapor: 'Admin arsip',
    prioritas: 'tinggi',
    solusi: 'Adaptor switch kecil di bawah meja rusak. Ganti adaptor 12 V 1 A dari stok.',
    jejak: [
      ['dikerjakan', 12],
      ['selesai', 1 * JAM + 40],
    ],
  },
  {
    umur: 33 * HARI + 6 * JAM,
    judul: 'File Excel terkunci padahal tidak ada yang membuka',
    kategori: 'Aplikasi',
    lokasi: 'Lantai 3',
    pelapor: 'Staf keuangan',
    solusi: 'Sesi lama masih tercatat di file server. Tutup file yang terbuka lewat Computer Management, lalu hapus file sementara berawalan ~$.',
    jejak: [
      ['dikerjakan', 8],
      ['selesai', 40],
    ],
  },
  {
    umur: 37 * HARI + 1 * JAM,
    judul: 'Tinta printer warna hampir habis',
    kategori: 'Printer/Scanner',
    lokasi: 'Lantai 2',
    pelapor: 'Tim desain',
    prioritas: 'rendah',
    solusi: 'Ganti cartridge cyan dan magenta. Stok tersisa satu set.',
    jejak: [
      ['menunggu', 30],
      ['selesai', 2 * HARI + 5 * JAM],
    ],
  },
  {
    umur: 42 * HARI + 5 * JAM,
    judul: 'Laptop panas dan mati sendiri',
    kategori: 'PC/Laptop',
    lokasi: 'Lantai 2',
    pelapor: 'Tim desain',
    solusi: 'Kipas tertutup debu. Bersihkan heatsink dan ganti pasta termal, suhu turun dari 96 ke 71 derajat.',
    jejak: [
      ['dikerjakan', 1 * JAM],
      ['selesai', 5 * JAM],
    ],
  },
  {
    umur: 47 * HARI + 2 * JAM,
    judul: 'VPN tidak tersambung dari rumah',
    kategori: 'Jaringan',
    lokasi: 'Jarak jauh',
    pelapor: 'Staf keuangan',
    solusi: 'Jam laptop terlambat 20 menit, jadi sertifikat dianggap tidak berlaku. Nyalakan sinkron waktu otomatis.',
    jejak: [
      ['dikerjakan', 15],
      ['selesai', 1 * JAM + 10],
    ],
  },
  {
    umur: 52 * HARI + 4 * JAM,
    judul: 'Nonaktifkan akun karyawan yang keluar',
    kategori: 'Akun/Akses',
    pelapor: 'HRD',
    solusi: 'Akun dinonaktifkan, email dialihkan ke atasan selama 30 hari, laptop sudah kembali.',
    jejak: [['selesai', 55]],
  },
  {
    umur: 58 * HARI + 3 * JAM,
    judul: 'Proyektor tidak mendeteksi laptop',
    kategori: 'Telepon/Perangkat lain',
    lokasi: 'Ruang rapat lantai 3',
    pelapor: 'Sekretaris',
    solusi: 'Kabel HDMI putus di dekat konektor. Ganti kabel dan simpan satu cadangan di laci ruang rapat.',
    jejak: [
      ['dikerjakan', 6],
      ['selesai', 25],
    ],
  },
  {
    umur: 63 * HARI + 5 * JAM,
    judul: 'Printer jaringan hilang dari daftar',
    kategori: 'Printer/Scanner',
    lokasi: 'Lantai 1',
    pelapor: 'Bagian pembelian',
    solusi: 'Alamat IP printer berubah setelah listrik padam. Pasang reservasi DHCP supaya alamatnya tetap.',
    jejak: [
      ['dikerjakan', 20],
      ['selesai', 1 * JAM + 30],
    ],
  },
  {
    umur: 69 * HARI + 2 * JAM,
    judul: 'Layar monitor berkedip',
    kategori: 'PC/Laptop',
    lokasi: 'Lantai 3',
    pelapor: 'Staf keuangan',
    prioritas: 'rendah',
    solusi: 'Refresh rate tersetel 30 Hz. Kembalikan ke 60 Hz di setelan layar.',
    jejak: [['selesai', 30]],
  },
  {
    umur: 75 * HARI + 4 * JAM,
    judul: 'Tambah titik LAN di ruang rapat',
    kategori: 'Permintaan',
    lokasi: 'Ruang rapat lantai 3',
    pelapor: 'Sekretaris',
    solusi: 'Tarik kabel Cat6 dari rak lantai 3, port 18. Label sudah dipasang di kedua ujung.',
    jejak: [
      ['menunggu', 2 * JAM],
      ['dikerjakan', 5 * HARI],
      ['selesai', 5 * HARI + 4 * JAM],
    ],
  },
  {
    umur: 81 * HARI + 3 * JAM,
    judul: 'Aplikasi absensi menolak sidik jari',
    kategori: 'Aplikasi',
    lokasi: 'Lobi',
    pelapor: 'HRD',
    solusi: 'Sensor kotor dan jam mesin meleset 7 menit. Bersihkan sensor, samakan jam, lalu kirim ulang data hari itu.',
    jejak: [
      ['dikerjakan', 10],
      ['selesai', 1 * JAM + 5],
    ],
  },
]

export function buatContoh(sekarang) {
  const saat = (menitLalu) => new Date(sekarang - menitLalu * MENIT_MS).toISOString()
  const diubah = new Date(sekarang).toISOString()
  const kategori = KATEGORI_CONTOH.map((name) => ({
    id: crypto.randomUUID(),
    name,
    archived: false,
    updated_at: diubah,
  }))
  const idKategori = new Map(kategori.map((k) => [k.name, k.id]))
  const tiket = []
  const riwayat = []

  for (const c of [...TIKET_CONTOH].sort((a, b) => b.umur - a.umur)) {
    const id = crypto.randomUUID()
    const jejak = [['baru', 0], ...(c.jejak ?? [])]
    const [status, menit] = jejak.at(-1)
    const created_at = saat(c.umur)
    tiket.push({
      id,
      code: nomorBerikut(tiket, created_at),
      title: c.judul,
      note: c.catatan ?? '',
      solution: c.solusi ?? '',
      category_id: idKategori.get(c.kategori),
      location: c.lokasi ?? '',
      reporter: c.pelapor ?? '',
      priority: c.prioritas ?? 'normal',
      status,
      created_at,
      closed_at: status === 'selesai' ? saat(c.umur - menit) : null,
      deleted_at: null,
      updated_at: diubah,
    })
    for (const [s, m] of jejak) {
      riwayat.push({
        id: crypto.randomUUID(),
        ticket_id: id,
        status: s,
        changed_at: saat(c.umur - m),
        synced_at: diubah,
      })
    }
  }
  return { categories: kategori, tickets: tiket, status_history: riwayat, attachments: [] }
}
