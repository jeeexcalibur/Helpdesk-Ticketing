export const JUMLAH_TOMBOL = 12

// Diisi dari tengah papan ke pinggir, supaya sedikit tiket tetap terlihat berkumpul.
const URUTAN_ISI = [5, 6, 2, 9, 4, 7, 1, 10, 0, 3, 8, 11]

// Tiket yang sudah punya tombol tetap di tombolnya, supaya papan tidak teracak tiap ada perubahan.
export function aturTombol(lama, ids) {
  const tampil = ids.slice(0, JUMLAH_TOMBOL)
  const hasil = Array.from({ length: JUMLAH_TOMBOL }, (_, i) =>
    tampil.includes(lama[i]) ? lama[i] : null,
  )
  for (const id of tampil) {
    if (!hasil.includes(id)) hasil[URUTAN_ISI.find((i) => hasil[i] === null)] = id
  }
  return hasil
}
