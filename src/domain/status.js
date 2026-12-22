export const STATUS = [
  { nilai: 'baru', label: 'Baru' },
  { nilai: 'dikerjakan', label: 'Dikerjakan' },
  { nilai: 'menunggu', label: 'Menunggu' },
  { nilai: 'selesai', label: 'Selesai' },
]

export const PRIORITAS = [
  { nilai: 'rendah', label: 'Rendah' },
  { nilai: 'normal', label: 'Normal' },
  { nilai: 'tinggi', label: 'Tinggi' },
]

export function labelStatus(nilai) {
  return STATUS.find((s) => s.nilai === nilai)?.label ?? nilai
}

export function labelPrioritas(nilai) {
  return PRIORITAS.find((p) => p.nilai === nilai)?.label ?? nilai
}

// Mengembalikan null kalau statusnya tidak berubah, supaya riwayat tidak terisi baris kembar.
export function pindahStatus(tiket, status, waktu) {
  if (!STATUS.some((s) => s.nilai === status)) {
    throw new Error(`Status tidak dikenal: ${status}`)
  }
  if (tiket.status === status) return null
  return { status, closed_at: status === 'selesai' ? waktu : null }
}

export function terbuka(tiket) {
  return tiket.status !== 'selesai'
}

export function urutkanBeranda(daftar) {
  const tinggi = (t) => (t.priority === 'tinggi' ? 0 : 1)
  return daftar
    .filter(terbuka)
    .sort((a, b) => tinggi(a) - tinggi(b) || Date.parse(b.created_at) - Date.parse(a.created_at))
}

export const nomorTiket = (tiket) => tiket.code ?? 'Belum sinkron'

// Tombol papan terlalu sempit untuk nomor lengkap, jadi hanya urutan di bulannya yang tampil.
export const urutanTiket = (tiket) => (tiket.code ? String(Number(tiket.code.split('-')[1])) : '')
