export const NAMA_APP = "Ticket'in"
export const KATA = [
  { teks: NAMA_APP, tahan: 3400 },
  { teks: 'Nuruma', tahan: 2200 },
]

export const HAPUS = 'hapus'
// Kedua kata memakai 10 huruf berbeda. Ditambah apostrof dan hapus, pas 12 tombol papan.
export const TUTS = ['T', 'I', 'C', 'K', 'E', 'N', 'U', 'R', 'M', 'A', "'", HAPUS]
const TUTS_HAPUS = TUTS.indexOf(HAPUS)

const IRAMA = [210, 150, 180, 130, 240, 160, 200]
const JEDA_HAPUS = 80
const JEDA_KATA_BARU = 450

export const AWAL = { kata: 0, panjang: 0, menghapus: false }

export const teksDari = ({ kata, panjang }) => KATA[kata].teks.slice(0, panjang)

export function langkahBerikut({ kata, panjang, menghapus }) {
  const { teks, tahan } = KATA[kata]
  if (menghapus) {
    const habis = panjang <= 1
    return {
      keadaan: habis
        ? { ...AWAL, kata: (kata + 1) % KATA.length }
        : { kata, panjang: panjang - 1, menghapus: true },
      tuts: TUTS_HAPUS,
      jeda: habis ? JEDA_KATA_BARU : JEDA_HAPUS,
      selesai: false,
    }
  }
  const selesai = panjang + 1 === teks.length
  return {
    keadaan: { kata, panjang: panjang + 1, menghapus: selesai },
    tuts: TUTS.indexOf(teks[panjang].toUpperCase()),
    jeda: selesai ? tahan : IRAMA[panjang % IRAMA.length],
    selesai,
  }
}
