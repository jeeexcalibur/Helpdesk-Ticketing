import { bacaFotoLokal } from './db.js'
import { supabase } from './supabase.js'

export const BUCKET_FOTO = 'bukti'

const BERLAKU_DETIK = 60 * 60
const CADANGAN_MS = 5 * 60_000
const alamatTersimpan = new Map()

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
