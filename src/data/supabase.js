import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const kunci = import.meta.env.VITE_SUPABASE_ANON_KEY

const BATAS_TUNGGU_MS = 20_000

// Sinyal jelek bisa menggantung permintaan tanpa akhir, jadi setiap permintaan diberi batas waktu.
function ambilDenganBatas(alamat, opsi = {}) {
  const batas = AbortSignal.timeout(BATAS_TUNGGU_MS)
  const signal = opsi.signal ? AbortSignal.any([opsi.signal, batas]) : batas
  return fetch(alamat, { ...opsi, signal })
}

export const supabase =
  url && kunci
    ? createClient(url, kunci, {
        auth: { storageKey: 'tiket-sesi' },
        global: { fetch: ambilDenganBatas },
      })
    : null
