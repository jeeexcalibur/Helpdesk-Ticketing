import { bacaFotoLokal } from './db.js'
import { supabase } from './supabase.js'

export const BUCKET_FOTO = 'bukti'

const BERLAKU_DETIK = 60 * 60
const BATAS_UNDUH_MS = 60_000
const CADANGAN_MS = 5 * 60_000
const alamatTersimpan = new Map()

// Storage sering menjawab HTTP 400 dan menaruh kode sebenarnya di statusCode.
export const kodeStorage = (error) => Number(error.statusCode) || error.status

export async function ambilAlamatFoto(foto, { paksaBaru = false } = {}) {
  const lokal = await bacaFotoLokal(foto.id)
  if (lokal) {
    const url = URL.createObjectURL(lokal)
    return { url, lepas: () => URL.revokeObjectURL(url) }
  }

  const tersimpan = alamatTersimpan.get(foto.path)
  if (!paksaBaru && tersimpan && tersimpan.sampai > Date.now()) return { url: tersimpan.url }

  const { data, error } = await supabase.storage
    .from(BUCKET_FOTO)
    .createSignedUrl(foto.path, BERLAKU_DETIK)
  if (error) throw error
  alamatTersimpan.set(foto.path, {
    url: data.signedUrl,
    sampai: Date.now() + BERLAKU_DETIK * 1000 - CADANGAN_MS,
  })
  return { url: data.signedUrl }
}

export class FotoTidakAda extends Error {}

async function unduhDariServer(foto, paksaBaru, batal) {
  let url
  try {
    url = (await ambilAlamatFoto(foto, { paksaBaru })).url
  } catch (galat) {
    if (kodeStorage(galat) === 404) throw new FotoTidakAda(foto.path, { cause: galat })
    throw galat
  }
  const kendali = new AbortController()
  const putus = () => kendali.abort()
  const batasWaktu = setTimeout(putus, BATAS_UNDUH_MS)
  batal.addEventListener('abort', putus)
  try {
    const jawaban = await fetch(url, { signal: kendali.signal, cache: 'no-store' })
    if (!jawaban.ok) throw new Error(`Foto dijawab HTTP ${jawaban.status}`)
    return new Uint8Array(await jawaban.arrayBuffer())
  } finally {
    clearTimeout(batasWaktu)
    batal.removeEventListener('abort', putus)
  }
}

// Semua foto app ini JPEG, jadi halaman galat yang dijawab dengan status sukses ikut tertolak.
const adalahJpeg = (isi) => isi[0] === 0xff && isi[1] === 0xd8

export async function ambilIsiFoto(foto, batal) {
  const lokal = await bacaFotoLokal(foto.id)
  if (lokal) return new Uint8Array(await lokal.arrayBuffer())
  let terakhir
  for (const paksaBaru of [false, true]) {
    batal.throwIfAborted()
    try {
      const isi = await unduhDariServer(foto, paksaBaru, batal)
      if (adalahJpeg(isi)) return isi
      terakhir = new Error('Isi file bukan JPEG')
    } catch (galat) {
      if (galat instanceof FotoTidakAda) throw galat
      terakhir = galat
    }
  }
  throw terakhir
}
