import { isAuthRetryableFetchError } from '@supabase/supabase-js'
import { bacaOutbox, saatAntreanBertambah, umumkan } from './db.js'
import { supabase } from './supabase.js'

const UKURAN_HALAMAN = 500
const TUMPANG_TINDIH_MS = 60_000

const KATEGORI_AWAL = [
  'PC/Laptop',
  'Printer/Scanner',
  'Jaringan',
  'Akun/Akses',
  'Aplikasi',
  'Telepon/Perangkat lain',
  'Permintaan',
  'Lainnya',
]

class GalatJaringan extends Error {}
class GalatSesi extends Error {}
class GalatDitolak extends Error {}
class Dihentikan extends Error {}

let keadaan = 'diam'
const pendengar = new Set()

function aturKeadaan(baru) {
  if (keadaan === baru) return
  keadaan = baru
  pendengar.forEach((f) => f())
}

export const bacaKeadaan = () => keadaan

export function saatKeadaanBerubah(f) {
  pendengar.add(f)
  return () => pendengar.delete(f)
}

function periksa({ data, error, status }) {
  if (!error) return data
  if (!status || status === 408 || status === 429 || status >= 500) throw new GalatJaringan(error.message)
  if (status === 401) throw new GalatSesi(error.message)
  throw new GalatDitolak(error.message)
}

async function pastikanSesi() {
  const { data, error } = await supabase.auth.getSession()
  if (data.session) return
  if (error && isAuthRetryableFetchError(error)) throw new GalatJaringan(error.message)
  throw new GalatSesi('Tidak ada sesi')
}

async function kirimOperasi({ jenis, tiketId, isi }) {
  if (jenis === 'buat_tiket') {
    periksa(await supabase.from('tickets').upsert(isi, { onConflict: 'id', ignoreDuplicates: true }))
  } else if (jenis === 'catat_status') {
    periksa(await supabase.from('status_history').upsert(isi, { onConflict: 'id', ignoreDuplicates: true }))
  } else if (jenis === 'ubah_tiket') {
    const baris = periksa(await supabase.from('tickets').update(isi).eq('id', tiketId).select('id'))
    // Update tanpa baris yang cocok tetap dijawab sukses oleh server.
    if (baris.length === 0) throw new GalatDitolak('Tiket ini tidak ada di server.')
  } else {
    throw new GalatDitolak(`Operasi tidak dikenal: ${jenis}`)
  }
}

async function kirim(db, pastikanJalan) {
  const tertahan = new Set()
  for (const op of await bacaOutbox()) {
    // Operasi berikutnya untuk tiket yang ditolak bergantung pada yang ditolak itu.
    if (tertahan.has(op.tiketId)) continue
    pastikanJalan()
    try {
      await kirimOperasi(op)
      pastikanJalan()
      await db.delete('outbox', op.urut)
    } catch (galat) {
      if (!(galat instanceof GalatDitolak)) throw galat
      pastikanJalan()
      tertahan.add(op.tiketId)
      await db.put('outbox', { ...op, galat: galat.message })
      umumkan()
    }
  }
  return tertahan.size
}

async function tarikTabel(db, nama, kolom, pastikanJalan) {
  const kunciMeta = `tarik:${nama}`
  const terakhir = await db.get('meta', kunciMeta)
  let posisi = null

  for (;;) {
    let kueri = supabase.from(nama).select('*').order(kolom).order('id').limit(UKURAN_HALAMAN)
    if (posisi) {
      // Lanjut dari baris terakhir, bukan offset: baris yang berubah saat ditarik akan menggeser offset.
      const w = posisi[kolom]
      kueri = kueri.or(`${kolom}.gt."${w}",and(${kolom}.eq."${w}",id.gt.${posisi.id})`)
    } else if (terakhir) {
      kueri = kueri.gt(kolom, new Date(Date.parse(terakhir) - TUMPANG_TINDIH_MS).toISOString())
    }

    const baris = periksa(await kueri)
    pastikanJalan()
    if (baris.length === 0) return
    posisi = baris.at(-1)

    const tx = db.transaction([nama, 'outbox', 'meta'], 'readwrite')
    const antre = nama === 'tickets' ? await tx.objectStore('outbox').getAll() : []
    const punyaPerubahanLokal = new Set(antre.map((op) => op.tiketId))
    for (const b of baris) {
      if (!punyaPerubahanLokal.has(b.id)) tx.objectStore(nama).put(b)
    }
    tx.objectStore('meta').put(posisi[kolom], kunciMeta)
    await tx.done
    umumkan()

    if (baris.length < UKURAN_HALAMAN) return
  }
}

async function tarik(db, pastikanJalan) {
  await tarikTabel(db, 'categories', 'updated_at', pastikanJalan)
  if ((await db.count('categories')) === 0) {
    const awal = KATEGORI_AWAL.map((name) => ({ id: crypto.randomUUID(), name }))
    // Konflik dicek lewat nama supaya HP dan laptop yang login bersamaan tidak membuat kategori kembar.
    periksa(
      await supabase
        .from('categories')
        .upsert(awal, { onConflict: 'owner_id,name', ignoreDuplicates: true }),
    )
    await tarikTabel(db, 'categories', 'updated_at', pastikanJalan)
  }
  await tarikTabel(db, 'tickets', 'updated_at', pastikanJalan)
  await tarikTabel(db, 'status_history', 'synced_at', pastikanJalan)
  if (!(await db.get('meta', 'pernah_ditarik'))) {
    await db.put('meta', true, 'pernah_ditarik')
    umumkan()
  }
}

let jalankanAktif = null

export function cobaLagi() {
  jalankanAktif?.()
}

export function mulaiSync(db, saatSesiHabis) {
  let berhenti = false
  let berjalan = false
  let ulang = false

  const pastikanJalan = () => {
    if (berhenti) throw new Dihentikan()
  }

  async function satuPutaran() {
    if (!navigator.onLine) {
      aturKeadaan('offline')
      return
    }
    aturKeadaan('jalan')
    try {
      const ditolak = await navigator.locks.request('tiket-sync', async () => {
        pastikanJalan()
        await pastikanSesi()
        const jumlah = await kirim(db, pastikanJalan)
        await tarik(db, pastikanJalan)
        return jumlah
      })
      pastikanJalan()
      aturKeadaan(ditolak > 0 ? 'ditolak' : 'diam')
    } catch (galat) {
      if (berhenti || galat instanceof Dihentikan) return
      if (galat instanceof GalatSesi) {
        saatSesiHabis()
        return
      }
      if (!(galat instanceof GalatJaringan)) console.error(galat)
      aturKeadaan(navigator.onLine ? 'gagal' : 'offline')
    }
  }

  async function jalankan() {
    if (berjalan) {
      ulang = true
      return
    }
    berjalan = true
    do {
      ulang = false
      await satuPutaran()
    } while (ulang && !berhenti)
    berjalan = false
  }

  const saatTerlihat = () => {
    if (document.visibilityState === 'visible') jalankan()
  }
  const lepasAntrean = saatAntreanBertambah(jalankan)
  window.addEventListener('online', jalankan)
  window.addEventListener('offline', jalankan)
  document.addEventListener('visibilitychange', saatTerlihat)
  jalankanAktif = jalankan
  jalankan()

  return () => {
    berhenti = true
    lepasAntrean()
    window.removeEventListener('online', jalankan)
    window.removeEventListener('offline', jalankan)
    document.removeEventListener('visibilitychange', saatTerlihat)
    if (jalankanAktif === jalankan) jalankanAktif = null
  }
}
