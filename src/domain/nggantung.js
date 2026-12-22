import { terbuka } from './status.js'

export const BATAS_HARI_AWAL = 3
export const BATAS_HARI_MAKS = 365

const SEHARI_MS = 24 * 60 * 60 * 1000

export function umurHari(tiket, sekarang) {
  return Math.floor((sekarang - Date.parse(tiket.created_at)) / SEHARI_MS)
}

export function nggantung(tiket, batasHari, sekarang) {
  return terbuka(tiket) && sekarang - Date.parse(tiket.created_at) > batasHari * SEHARI_MS
}

export function bacaIsianBatasHari(teks) {
  if (!/^\d+$/.test(teks.trim())) return null
  const hari = Number(teks)
  return hari >= 1 && hari <= BATAS_HARI_MAKS ? hari : null
}
