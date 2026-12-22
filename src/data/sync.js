import { isAuthRetryableFetchError } from '@supabase/supabase-js'
import { bacaOutbox, saatAntreanBertambah, umumkan } from './db.js'
import { BUCKET_FOTO, kodeStorage } from './foto.js'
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

// Baris yang diubah tiap operasi. Selama masih antre, baris itu tidak ditimpa data server.
const SASARAN = {
  buat_tiket: { tabel: 'tickets', kunci: 'tiketId' },
  ubah_tiket: { tabel: 'tickets', kunci: 'tiketId' },
  catat_status: { tabel: 'tickets', kunci: 'tiketId' },
  simpan_kategori: { tabel: 'categories', kunci: 'kategoriId' },
  unggah_foto: { tabel: 'attachments', kunci: 'fotoId' },
  hapus_foto: { tabel: 'attachments', kunci: 'fotoId' },
}
const operasiFoto = (op) => SASARAN[op.jenis]?.tabel === 'attachments'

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

function periksaStorage({ data, error }) {
  if (!error) return data
  const status = kodeStorage(error)
  const tokenDitolak = status === 403 && /jwt|"exp"/i.test(error.message)
  return periksa({ error, status: tokenDitolak ? 401 : status })
}

async function pastikanSesi() {
  const { data, error } = await supabase.auth.getSession()
  if (data.session) return
  if (error && isAuthRetryableFetchError(error)) throw new GalatJaringan(error.message)
  throw new GalatSesi('Tidak ada sesi')
}

async function unggahFoto(db, { fotoId, isi }) {
  const tx = db.transaction(['attachments', 'foto_lokal'])
  const [foto, file] = await Promise.all([
    tx.objectStore('attachments').get(fotoId),
    tx.objectStore('foto_lokal').get(fotoId),
  ])
  if (foto?.deleted_at) return
  if (!file) throw new GalatDitolak('File foto tidak ada lagi di perangkat ini.')
  // Upsert ke path yang sama, jadi kirim ulang setelah jawaban server hilang tidak membuat file kedua.
  periksaStorage(await supabase.storage.from(BUCKET_FOTO).upload(isi.path, file, { upsert: true }))
  periksa(await supabase.from('attachments').upsert(isi, { onConflict: 'id', ignoreDuplicates: true }))
}

async function hapusFotoServer({ fotoId, isi }) {
  const hasil = await supabase.storage.from(BUCKET_FOTO).remove([isi.path])
  if (!hasil.error || kodeStorage(hasil.error) !== 404) periksaStorage(hasil)
  // Boleh tidak ada baris yang cocok: foto yang dihapus sebelum terkirim tidak pernah sampai ke server.
  periksa(
    await supabase.from('attachments').update({ deleted_at: isi.deleted_at }).eq('id', fotoId).select('id'),
  )
}

async function simpanKategoriServer(isi) {
  const jawaban = await supabase.from('categories').upsert(isi, { onConflict: 'id' })
  if (jawaban.error?.code === '23505') {
    throw new GalatDitolak('Nama ini sudah dipakai kategori lain di server. Ganti namanya.')
  }
  periksa(jawaban)
}

async function kirimOperasi(db, op) {
  const { jenis, tiketId, isi } = op
  if (jenis === 'buat_tiket') {
    periksa(await supabase.from('tickets').upsert(isi, { onConflict: 'id', ignoreDuplicates: true }))
  } else if (jenis === 'catat_status') {
    periksa(await supabase.from('status_history').upsert(isi, { onConflict: 'id', ignoreDuplicates: true }))
  } else if (jenis === 'ubah_tiket') {
    const baris = periksa(await supabase.from('tickets').update(isi).eq('id', tiketId).select('id'))
    // Update tanpa baris yang cocok tetap dijawab sukses oleh server.
    if (baris.length === 0) throw new GalatDitolak('Tiket ini tidak ada di server.')
  } else if (jenis === 'simpan_kategori') {
    await simpanKategoriServer(isi)
  } else if (jenis === 'unggah_foto') {
    await unggahFoto(db, op)
  } else if (jenis === 'hapus_foto') {
    await hapusFotoServer(op)
  } else {
    throw new GalatDitolak(`Operasi tidak dikenal: ${jenis}`)
  }
}

async function catatHasil(db, op, galat = null) {
  const tx = db.transaction(['outbox', 'foto_lokal'], 'readwrite')
  const outbox = tx.objectStore('outbox')
  const kini = await outbox.get(op.urut)
  // Isi antrean kategori bisa diganti selagi versi lamanya dikirim, versi baru itu harus tetap antre.
  if (kini && JSON.stringify(kini.isi) === JSON.stringify(op.isi)) {
    if (galat) {
      outbox.put({ ...op, galat })
    } else {
      outbox.delete(op.urut)
      if (op.jenis === 'unggah_foto') tx.objectStore('foto_lokal').delete(op.fotoId)
    }
  }
  await tx.done
}

async function kirimSatu(db, op, pastikanJalan) {
  pastikanJalan()
  try {
    await kirimOperasi(db, op)
  } catch (galat) {
    if (!(galat instanceof GalatDitolak)) throw galat
    pastikanJalan()
    await catatHasil(db, op, galat.message)
    umumkan()
    return false
  }
  pastikanJalan()
  await catatHasil(db, op)
  return true
}

async function kirimData(db, pastikanJalan) {
  const tertahan = new Set()
  for (const op of await bacaOutbox()) {
    if (operasiFoto(op)) continue
    // Operasi berikutnya untuk baris yang ditolak bergantung pada yang ditolak itu.
    const kunci = op[SASARAN[op.jenis]?.kunci]
    if (tertahan.has(kunci)) continue
    if (!(await kirimSatu(db, op, pastikanJalan))) tertahan.add(kunci)
  }
}

// Foto dikirim paling akhir supaya unggahan yang lambat tidak menahan perubahan tiket.
async function kirimFoto(db, pastikanJalan, adaYangBaru) {
  const tertahan = new Set()
  for (const op of (await bacaOutbox()).filter(operasiFoto)) {
    if (adaYangBaru()) return
    if (tertahan.has(op.fotoId)) continue
    const sisa = await bacaOutbox()
    if (sisa.some((lain) => !operasiFoto(lain) && lain.tiketId === op.tiketId)) continue
    if (!(await kirimSatu(db, op, pastikanJalan))) tertahan.add(op.fotoId)
    else umumkan()
  }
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
    const antre = await tx.objectStore('outbox').getAll()
    const punyaPerubahanLokal = new Set(
      antre
        .filter((op) => SASARAN[op.jenis]?.tabel === nama)
        .map((op) => op[SASARAN[op.jenis].kunci]),
    )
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
  await tarikTabel(db, 'attachments', 'updated_at', pastikanJalan)
  if (!(await db.get('meta', 'pernah_ditarik'))) {
    await db.put('meta', true, 'pernah_ditarik')
    umumkan()
  }
}

let jalankanAktif = null
let penungguTarikan = []

export function cobaLagi() {
  jalankanAktif?.()
}

// Dijawab true setelah tarikan yang dimulai sesudah panggilan ini berhasil, tanpa menunggu unggahan foto.
export function tarikTerbaru() {
  return new Promise((jawab) => {
    if (!jalankanAktif) {
      jawab(false)
      return
    }
    penungguTarikan.push(jawab)
    jalankanAktif()
  })
}

export function mulaiSync(db, saatSesiHabis) {
  let berhenti = false
  let berjalan = false
  let ulang = false

  const pastikanJalan = () => {
    if (berhenti) throw new Dihentikan()
  }

  async function satuPutaran() {
    const penunggu = penungguTarikan
    penungguTarikan = []
    const jawab = (berhasil) => penunggu.forEach((f) => f(berhasil))
    if (!navigator.onLine) {
      jawab(false)
      aturKeadaan('offline')
      return
    }
    aturKeadaan('jalan')
    try {
      const ditolak = await navigator.locks.request('tiket-sync', async () => {
        pastikanJalan()
        await pastikanSesi()
        await kirimData(db, pastikanJalan)
        await tarik(db, pastikanJalan)
        jawab(true)
        await kirimFoto(db, pastikanJalan, () => ulang)
        return (await bacaOutbox()).filter((op) => op.galat).length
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
    } finally {
      jawab(false)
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
    penungguTarikan.forEach((jawab) => jawab(false))
    penungguTarikan = []
    lepasAntrean()
    window.removeEventListener('online', jalankan)
    window.removeEventListener('offline', jalankan)
    document.removeEventListener('visibilitychange', saatTerlihat)
    if (jalankanAktif === jalankan) jalankanAktif = null
  }
}
