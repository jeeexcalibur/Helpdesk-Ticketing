import { terbuka } from './status.js'

const MENIT_MS = 60_000
const formatBulan = new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' })

const duaAngka = (n) => String(n).padStart(2, '0')

export function kunciBulan(waktu) {
  const w = new Date(waktu)
  return `${w.getFullYear()}-${duaAngka(w.getMonth() + 1)}`
}

export function kunciTanggal(waktu) {
  const w = new Date(waktu)
  return `${kunciBulan(w)}-${duaAngka(w.getDate())}`
}

function pecahBulan(bulan) {
  const [tahun, ke] = bulan.split('-').map(Number)
  return [tahun, ke - 1]
}

export const namaBulan = (bulan) => formatBulan.format(new Date(...pecahBulan(bulan), 1))

// Semua batas memakai waktu perangkat. `sampai` tidak termasuk di dalam rentang.
export function rentangBulan(bulan) {
  const [tahun, ke] = pecahBulan(bulan)
  return { dari: new Date(tahun, ke, 1).getTime(), sampai: new Date(tahun, ke + 1, 1).getTime() }
}

export function tanggalBulan(bulan) {
  const [tahun, ke] = pecahBulan(bulan)
  return { awal: `${bulan}-01`, akhir: kunciTanggal(new Date(tahun, ke + 1, 0)) }
}

export function rentangTanggal(awal, akhir) {
  const hari = (teks, tambah) => {
    const [tahun, bulan, tanggal] = teks.split('-').map(Number)
    return new Date(tahun, bulan - 1, tanggal + tambah).getTime()
  }
  return { dari: hari(awal, 0), sampai: hari(akhir, 1) }
}

export function diRentang(iso, { dari, sampai }) {
  if (!iso) return false
  const waktu = Date.parse(iso)
  return waktu >= dari && waktu < sampai
}

// Tiket lama yang baru selesai di rentang ini ikut, supaya jumlah selesai di rekap bisa dicocokkan.
export function tiketDiRentang(tiket, rentang) {
  return tiket
    .filter((t) => diRentang(t.created_at, rentang) || diRentang(t.closed_at, rentang))
    .sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at))
}

export function daftarBulan(tiket, sekarang) {
  let bulan = kunciBulan(sekarang)
  let terlama = bulan
  for (const t of tiket) {
    const k = kunciBulan(t.created_at)
    if (k < terlama) terlama = k
  }
  const hasil = []
  while (bulan >= terlama) {
    hasil.push(bulan)
    const [tahun, ke] = pecahBulan(bulan)
    bulan = kunciBulan(new Date(tahun, ke - 1, 1))
  }
  return hasil
}

export function median(angka) {
  if (angka.length === 0) return null
  const urut = [...angka].sort((a, b) => a - b)
  const tengah = Math.floor(urut.length / 2)
  return urut.length % 2 ? urut[tengah] : (urut[tengah - 1] + urut[tengah]) / 2
}

// Jam HP dan laptop bisa berbeda, jadi durasi negatif dianggap nol.
export function durasi(tiket) {
  return Math.max(0, Date.parse(tiket.closed_at) - Date.parse(tiket.created_at))
}

export function lamaMenunggu(tiket, riwayat) {
  const awal = Date.parse(tiket.created_at)
  const akhir = Date.parse(tiket.closed_at)
  const urut = riwayat
    .map((r) => ({ status: r.status, waktu: Date.parse(r.changed_at) }))
    .sort((a, b) => a.waktu - b.waktu)
  let total = 0
  urut.forEach(({ status, waktu }, i) => {
    if (status !== 'menunggu') return
    const mulai = Math.max(waktu, awal)
    const selesai = Math.min(urut[i + 1]?.waktu ?? akhir, akhir)
    total += Math.max(0, selesai - mulai)
  })
  return total
}

function perKategori(tiket, kategori) {
  const nama = new Map(kategori.map((k) => [k.id, k.name]))
  const jumlah = new Map()
  for (const t of tiket) {
    const label = nama.get(t.category_id) ?? 'Tanpa kategori'
    jumlah.set(label, (jumlah.get(label) ?? 0) + 1)
  }
  return [...jumlah]
    .map(([label, n]) => ({ label, jumlah: n }))
    .sort((a, b) => b.jumlah - a.jumlah || a.label.localeCompare(b.label, 'id'))
}

export function hitungRekap({ tiket, riwayat, kategori }, rentang) {
  const masuk = tiket.filter((t) => diRentang(t.created_at, rentang))
  const selesai = tiket.filter((t) => !terbuka(t) && diRentang(t.closed_at, rentang))
  const riwayatTiket = new Map(selesai.map((t) => [t.id, []]))
  for (const r of riwayat) riwayatTiket.get(r.ticket_id)?.push(r)
  return {
    masuk: masuk.length,
    selesai: selesai.length,
    perKategori: perKategori(masuk, kategori),
    medianDurasi: median(selesai.map(durasi)),
    medianTanpaMenunggu: median(
      selesai.map((t) => durasi(t) - lamaMenunggu(t, riwayatTiket.get(t.id))),
    ),
  }
}

export function tulisDurasi(ms) {
  const menit = Math.round(ms / MENIT_MS)
  if (menit < 1) return 'kurang dari 1 menit'
  if (menit < 60) return `${menit} menit`
  const jam = Math.floor(menit / 60)
  if (jam < 24) return [`${jam} jam`, menit % 60 && `${menit % 60} menit`].filter(Boolean).join(' ')
  return [`${Math.floor(jam / 24)} hari`, jam % 24 && `${jam % 24} jam`].filter(Boolean).join(' ')
}
