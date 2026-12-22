import { createClient } from '@supabase/supabase-js'
import { buatServerDemo } from '../demo/server.js'

const url = import.meta.env.VITE_SUPABASE_URL
const kunci = import.meta.env.VITE_SUPABASE_ANON_KEY

const BATAS_TUNGGU_MS = 20_000
const BATAS_UNGGAH_MS = 120_000

// Sinyal jelek bisa menggantung permintaan tanpa akhir, jadi setiap permintaan diberi batas waktu.
function ambilDenganBatas(alamat, opsi = {}) {
  // storage-js mengirim file sebagai FormData, permintaan lain tidak memakainya.
  const unggahan = opsi.body instanceof FormData
  const batas = AbortSignal.timeout(unggahan ? BATAS_UNGGAH_MS : BATAS_TUNGGU_MS)
  const signal = opsi.signal ? AbortSignal.any([opsi.signal, batas]) : batas
  return fetch(alamat, { ...opsi, signal })
}

const buatKlien = () =>
  url && kunci
    ? createClient(url, kunci, {
        auth: { storageKey: 'tiket-sesi' },
        global: { fetch: ambilDenganBatas },
      })
    : null

export const supabase = __DEMO__ ? buatServerDemo() : buatKlien()
