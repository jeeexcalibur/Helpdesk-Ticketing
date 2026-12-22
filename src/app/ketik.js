import { AWAL, NAMA_APP, langkahBerikut, teksDari } from '../domain/ketikan.js'
import { bolehBergerak } from './gerakan.js'

const KUNCI = 'tiket-ketikan-dijeda'
const JEDA_PERTAMA = 700

let keadaan = AWAL
let penunda = 0
let terlihat = true
let dijeda = false
try {
  dijeda = localStorage.getItem(KUNCI) === 'ya'
} catch {
  dijeda = false
}

const pendengar = new Set()

const bolehMengetik = () => bolehBergerak() && !dijeda
export const ketikanDijeda = () => dijeda
// Saat tidak mengetik, nama app tampil utuh.
export const teksKetikan = () => (bolehMengetik() ? teksDari(keadaan) : NAMA_APP)

// Jenis kejadian: tuts, acak, tolak, dan segar.
export function pancarkan(kejadian) {
  for (const dengar of [...pendengar]) dengar(kejadian)
}

function maju() {
  if (!bolehMengetik()) {
    pancarkan({ jenis: 'segar' })
    return
  }
  const { keadaan: berikut, tuts, jeda, selesai } = langkahBerikut(keadaan)
  keadaan = berikut
  pancarkan({ jenis: 'tuts', tuts, selesai })
  jadwalkan(jeda)
}

function jadwalkan(jeda) {
  clearTimeout(penunda)
  if (pendengar.size === 0 || !terlihat || document.hidden || !bolehMengetik()) return
  penunda = setTimeout(maju, jeda)
}

export const tundaKetikan = (jeda) => jadwalkan(jeda)

export function aturTerlihat(nilai) {
  if (nilai === terlihat) return
  terlihat = nilai
  jadwalkan(JEDA_PERTAMA)
}

export function dengarkan(dengar) {
  pendengar.add(dengar)
  if (pendengar.size === 1) jadwalkan(JEDA_PERTAMA)
  return () => {
    pendengar.delete(dengar)
    if (pendengar.size === 0) clearTimeout(penunda)
  }
}

export function jedaKetikan(nilai) {
  dijeda = nilai
  keadaan = AWAL
  try {
    localStorage.setItem(KUNCI, nilai ? 'ya' : 'tidak')
  } catch (galat) {
    console.warn('Pilihan jeda tidak tersimpan, hanya berlaku sampai app ditutup.', galat)
  }
  pancarkan({ jenis: 'segar' })
  jadwalkan(JEDA_PERTAMA)
}

document.addEventListener('visibilitychange', () => jadwalkan(JEDA_PERTAMA))
