export const NAMA_APP = "Ticket'in"
const JEDA_ANTAR_KATA = 5000
export const KATA = [NAMA_APP, 'Nurumadesu']

// Kedua kata memakai tepat 12 huruf berbeda. Susunannya mengikuti QWERTY, supaya ketikannya
// melompat antar tombol dan tidak berjalan urut dari kiri atas.
export const TUTS = ['E', 'R', 'T', 'U', 'A', 'S', 'D', 'I', 'C', 'N', 'M', 'K']

const IRAMA = [270, 210, 240, 190, 300, 220, 260]

export const AWAL = { kata: 0, panjang: 0 }

const tutsUntuk = (huruf) => TUTS.indexOf(huruf.toUpperCase())

export function langkahBerikut({ kata, panjang }) {
  const teks = KATA[kata]
  let akhir = panjang + 1
  // Apostrof tidak punya tombol, jadi muncul bersama huruf sebelumnya.
  while (akhir < teks.length && tutsUntuk(teks[akhir]) < 0) akhir++
  const selesai = akhir === teks.length
  return {
    teks: teks.slice(0, akhir),
    keadaan: selesai ? { kata: (kata + 1) % KATA.length, panjang: 0 } : { kata, panjang: akhir },
    tuts: tutsUntuk(teks[panjang]),
    jeda: selesai ? JEDA_ANTAR_KATA : IRAMA[panjang % IRAMA.length],
    selesai,
  }
}
