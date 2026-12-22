import { kunciTanggal } from './rekap.js'
import { nomorTiket } from './status.js'

export const tiketAktif = (tiket) => tiket.filter((t) => !t.deleted_at)

export function fotoAktif(lampiran, tiket) {
  const terhapus = new Set(tiket.filter((t) => t.deleted_at).map((t) => t.id))
  return lampiran.filter((f) => !f.deleted_at && !terhapus.has(f.ticket_id))
}

export function berkasFoto(foto, tiket) {
  const map = tiket?.seq == null ? `belum-sinkron-${foto.ticket_id}` : nomorTiket(tiket.seq)
  return `foto/${map}/${foto.id}.jpg`
}

export function namaBackup(waktu, lengkap) {
  const jam = [waktu.getHours(), waktu.getMinutes()].map((n) => String(n).padStart(2, '0')).join('')
  return `backup-tiket-${kunciTanggal(waktu)}-${jam}${lengkap ? '' : '-belum-lengkap'}.zip`
}

// Catatan kelengkapan ikut masuk ZIP, supaya masih terbaca setelah pesannya hilang dari layar.
export function susunData({ potret, berkas, tidakIkut, dataTerbaru, waktu }) {
  const { tickets, categories, status_history, attachments, outbox } = potret
  return {
    format: 'tiket-it-support',
    versi: 1,
    dibuat: waktu.toISOString(),
    lengkap: dataTerbaru && tidakIkut.length === 0,
    data_server_terbaru: dataTerbaru,
    perubahan_belum_terkirim: outbox.length,
    berkas_foto: Object.fromEntries(berkas),
    foto_tidak_ikut: tidakIkut,
    tabel: { categories, tickets, status_history, attachments },
  }
}

export function tulisUkuran(byte) {
  const angka = (n) => n.toLocaleString('id-ID', { maximumFractionDigits: 1 })
  return byte < 1024 * 1024 ? `${angka(Math.ceil(byte / 1024))} KB` : `${angka(byte / 1024 / 1024)} MB`
}
