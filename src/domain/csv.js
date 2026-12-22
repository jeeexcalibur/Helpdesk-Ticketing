import { labelPrioritas, labelStatus, nomorTiket } from './status.js'
import { kunciTanggal } from './rekap.js'

const BOM = '\uFEFF'

function waktuLokal(iso) {
  if (!iso) return ''
  const w = new Date(iso)
  const jam = [w.getHours(), w.getMinutes()].map((n) => String(n).padStart(2, '0')).join(':')
  return `${kunciTanggal(w)} ${jam}`
}

const KOLOM = [
  ['nomor', (t) => nomorTiket(t.seq)],
  ['dibuat', (t) => waktuLokal(t.created_at)],
  ['selesai', (t) => waktuLokal(t.closed_at)],
  ['judul', (t) => t.title],
  ['kategori', (t, kategori) => kategori.get(t.category_id) ?? ''],
  ['lokasi', (t) => t.location],
  ['pelapor', (t) => t.reporter],
  ['prioritas', (t) => labelPrioritas(t.priority)],
  ['status', (t) => labelStatus(t.status)],
  ['catatan', (t) => t.note],
  ['solusi', (t) => t.solution],
]

export function selCsv(nilai) {
  // Excel menjalankan sel yang diawali tanda ini sebagai rumus.
  const aman = /^[=+\-@\t\r]/.test(nilai) ? `'${nilai}` : nilai
  return /[",\r\n]/.test(aman) ? `"${aman.replaceAll('"', '""')}"` : aman
}

export function buatCsv(tiket, daftarKategori) {
  const kategori = new Map(daftarKategori.map((k) => [k.id, k.name]))
  const baris = [
    KOLOM.map(([nama]) => nama),
    ...tiket.map((t) => KOLOM.map(([, ambil]) => selCsv(ambil(t, kategori)))),
  ]
  return BOM + baris.map((b) => `${b.join(',')}\r\n`).join('')
}
