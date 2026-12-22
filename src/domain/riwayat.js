import { kunciBulan } from './rekap.js'
import { terbuka } from './status.js'

export function tiketSelesai(tiket) {
  return tiket
    .filter((t) => !terbuka(t) && t.closed_at)
    .sort((a, b) => Date.parse(b.closed_at) - Date.parse(a.closed_at))
}

export function kelompokBulan(selesai) {
  const kelompok = new Map()
  for (const t of selesai) {
    const bulan = kunciBulan(t.closed_at)
    if (!kelompok.has(bulan)) kelompok.set(bulan, [])
    kelompok.get(bulan).push(t)
  }
  return [...kelompok].map(([bulan, tiket]) => ({ bulan, tiket }))
}
