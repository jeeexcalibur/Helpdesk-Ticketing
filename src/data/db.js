import { deleteDB, openDB } from 'idb'
import { keadaanKirim, tiketTampil } from '../domain/antrean.js'
import { BATAS_HARI_AWAL } from '../domain/nggantung.js'
import { pindahStatus } from '../domain/status.js'

let db = null
let namaDb = null
let pemilik = null

const pendengar = new Set()
const pendengarAntrean = new Set()
const saluran = new BroadcastChannel('tiket-data')
saluran.onmessage = () => pendengar.forEach((f) => f())

export function umumkan() {
  pendengar.forEach((f) => f())
  saluran.postMessage('berubah')
}

export function saatBerubah(f) {
  pendengar.add(f)
  return () => pendengar.delete(f)
}

export function saatAntreanBertambah(f) {
  pendengarAntrean.add(f)
  return () => pendengarAntrean.delete(f)
}

// Satu database per akun, jadi antrean akun lain tidak pernah terkirim ke akun yang salah.
export async function bukaDb(pemilikId) {
  const nama = `tiket-${pemilikId}`
  const baru = await openDB(nama, 2, {
    upgrade(d, versiLama) {
      if (versiLama < 1) {
        d.createObjectStore('tickets', { keyPath: 'id' })
        d.createObjectStore('categories', { keyPath: 'id' })
        d.createObjectStore('status_history', { keyPath: 'id' }).createIndex('ticket_id', 'ticket_id')
        d.createObjectStore('outbox', { keyPath: 'urut', autoIncrement: true })
        d.createObjectStore('meta')
      }
      if (versiLama < 2) {
        d.createObjectStore('attachments', { keyPath: 'id' }).createIndex('ticket_id', 'ticket_id')
        // Isi file hanya ada selama belum terkirim, dipisah supaya membaca antrean tetap ringan.
        d.createObjectStore('foto_lokal')
      }
    },
    blocking(_lama, _baru, event) {
      event.target.close()
    },
  })
  db?.close()
  db = baru
  namaDb = nama
  pemilik = pemilikId
  return baru
}

export async function hapusDb() {
  db?.close()
  db = null
  pemilik = null
  if (namaDb) await deleteDB(namaDb)
  namaDb = null
}

export const bacaKategori = () => db.getAll('categories')
export const bacaOutbox = () => db.getAll('outbox')

export async function bacaTiket() {
  const [tiket, outbox] = await Promise.all([db.getAll('tickets'), bacaOutbox()])
  const { gagal } = keadaanKirim(outbox)
  return tiket.filter((t) => tiketTampil(t, gagal))
}

export async function bacaSatuTiket(id) {
  const [tiket, outbox] = await Promise.all([db.get('tickets', id), bacaOutbox()])
  return tiket && tiketTampil(tiket, keadaanKirim(outbox).gagal) ? tiket : null
}

export const bacaFotoLokal = (id) => db.get('foto_lokal', id)
export const jumlahAntrean = () => db.count('outbox')
export const pernahDitarik = async () => Boolean(await db.get('meta', 'pernah_ditarik'))
export const bacaBatasHari = async () => (await db.get('meta', 'batas_hari')) ?? BATAS_HARI_AWAL

export async function simpanBatasHari(hari) {
  await db.put('meta', hari, 'batas_hari')
  umumkan()
}

export async function bacaDaftar() {
  const [tiket, outbox, ditarik, batasHari] = await Promise.all([
    bacaTiket(),
    bacaOutbox(),
    pernahDitarik(),
    bacaBatasHari(),
  ])
  return {
    tiket,
    kirim: keadaanKirim(outbox),
    ditarik,
    batasHari,
  }
}

export async function bacaDetail(id) {
  const [tiket, riwayat, lampiran, outbox] = await Promise.all([
    db.get('tickets', id),
    db.getAllFromIndex('status_history', 'ticket_id', id),
    db.getAllFromIndex('attachments', 'ticket_id', id),
    db.getAll('outbox'),
  ])
  const kirim = keadaanKirim(outbox)
  if (!tiket || !tiketTampil(tiket, kirim.gagal)) return null
  const kategori = tiket.category_id ? await db.get('categories', tiket.category_id) : null
  riwayat.sort((a, b) => Date.parse(b.changed_at) - Date.parse(a.changed_at))

  const unggahan = new Map(
    outbox.filter((op) => op.jenis === 'unggah_foto').map((op) => [op.fotoId, op]),
  )
  const foto = lampiran
    .filter((f) => !f.deleted_at)
    .sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at))
    .map((f) => ({
      ...f,
      antre: unggahan.has(f.id),
      gagal: Boolean(unggahan.get(f.id)?.galat),
    }))
  const galat = outbox.find((op) => op.tiketId === id && op.galat)?.galat ?? null
  return { tiket, riwayat, kategori, foto, galat, antre: kirim.antre.has(id) }
}

export async function bacaRekap() {
  const [daftar, riwayat, kategori] = await Promise.all([
    bacaDaftar(),
    db.getAll('status_history'),
    bacaKategori(),
  ])
  return { ...daftar, riwayat, kategori }
}

const TABEL_BACKUP = ['tickets', 'categories', 'status_history', 'attachments', 'outbox']

// Satu transaksi, supaya sync yang sedang jalan tidak membuat isi antar tabel berbeda waktu.
export async function bacaPotret() {
  const tx = db.transaction(TABEL_BACKUP)
  const isi = await Promise.all(TABEL_BACKUP.map((nama) => tx.objectStore(nama).getAll()))
  await tx.done
  return Object.fromEntries(TABEL_BACKUP.map((nama, i) => [nama, isi[i]]))
}

function antreanBertambah() {
  umumkan()
  pendengarAntrean.forEach((f) => f())
}

function barisRiwayat(tiketId, status, waktu) {
  return { id: crypto.randomUUID(), ticket_id: tiketId, status, changed_at: waktu }
}

export async function buatTiket(isian) {
  const waktu = new Date().toISOString()
  const tiket = {
    id: crypto.randomUUID(),
    title: isian.title.trim(),
    note: isian.note.trim(),
    solution: '',
    category_id: isian.category_id,
    location: isian.location.trim(),
    reporter: isian.reporter.trim(),
    priority: isian.priority,
    status: 'baru',
    created_at: waktu,
    closed_at: null,
  }
  const riwayat = barisRiwayat(tiket.id, 'baru', waktu)

  const tx = db.transaction(['tickets', 'status_history', 'outbox'], 'readwrite')
  tx.objectStore('tickets').add({ ...tiket, code: null })
  tx.objectStore('status_history').add(riwayat)
  tx.objectStore('outbox').add({ jenis: 'buat_tiket', tiketId: tiket.id, isi: tiket })
  tx.objectStore('outbox').add({ jenis: 'catat_status', tiketId: tiket.id, isi: riwayat })
  await tx.done
  antreanBertambah()
  return tiket.id
}

export async function ubahTiket(id, perubahan) {
  if (Object.keys(perubahan).length === 0) return
  const tx = db.transaction(['tickets', 'outbox'], 'readwrite')
  const tiket = await tx.objectStore('tickets').get(id)
  tx.objectStore('tickets').put({ ...tiket, ...perubahan })
  tx.objectStore('outbox').add({ jenis: 'ubah_tiket', tiketId: id, isi: perubahan })
  await tx.done
  antreanBertambah()
}

export async function simpanSolusi(id, solution) {
  const tx = db.transaction(['tickets', 'outbox'], 'readwrite')
  const tiket = await tx.objectStore('tickets').get(id)
  if (tiket && tiket.solution !== solution) {
    tx.objectStore('tickets').put({ ...tiket, solution })
    tx.objectStore('outbox').add({ jenis: 'ubah_tiket', tiketId: id, isi: { solution } })
  }
  await tx.done
  antreanBertambah()
}

export async function ubahStatus(id, status) {
  const waktu = new Date().toISOString()
  const tx = db.transaction(['tickets', 'status_history', 'outbox'], 'readwrite')
  const tiket = await tx.objectStore('tickets').get(id)
  const perubahan = pindahStatus(tiket, status, waktu)
  if (perubahan) {
    const riwayat = barisRiwayat(id, status, waktu)
    tx.objectStore('tickets').put({ ...tiket, ...perubahan })
    tx.objectStore('status_history').add(riwayat)
    tx.objectStore('outbox').add({ jenis: 'ubah_tiket', tiketId: id, isi: perubahan })
    tx.objectStore('outbox').add({ jenis: 'catat_status', tiketId: id, isi: riwayat })
  }
  await tx.done
  if (perubahan) antreanBertambah()
}

// Tiket yang pembuatannya ditolak tidak pernah ada di server, jadi cukup dibuang dari perangkat.
async function buangTiketLokal(tx, id) {
  for (const nama of ['status_history', 'attachments']) {
    const toko = tx.objectStore(nama)
    for (const kunci of await toko.index('ticket_id').getAllKeys(id)) {
      toko.delete(kunci)
      if (nama === 'attachments') tx.objectStore('foto_lokal').delete(kunci)
    }
  }
  tx.objectStore('tickets').delete(id)
}

export async function hapusTiket(id) {
  const tx = db.transaction(
    ['tickets', 'status_history', 'attachments', 'foto_lokal', 'outbox'],
    'readwrite',
  )
  const outbox = tx.objectStore('outbox')
  const tiket = await tx.objectStore('tickets').get(id)
  const antrean = (await outbox.getAll()).filter((op) => op.tiketId === id)
  const ditolak = antrean.filter((op) => op.galat)
  if (tiket && ditolak.some((op) => op.jenis === 'buat_tiket')) {
    antrean.forEach((op) => outbox.delete(op.urut))
    await buangTiketLokal(tx, id)
  } else if (tiket && (!tiket.deleted_at || ditolak.length > 0)) {
    // Perubahan yang ditolak menahan antrean di belakangnya, termasuk penghapusan ini.
    for (const op of ditolak) {
      outbox.delete(op.urut)
      if (op.jenis === 'unggah_foto') tx.objectStore('foto_lokal').delete(op.fotoId)
    }
    const deleted_at = new Date().toISOString()
    tx.objectStore('tickets').put({ ...tiket, deleted_at })
    outbox.add({ jenis: 'ubah_tiket', tiketId: id, isi: { deleted_at } })
  }
  await tx.done
  antreanBertambah()
}

export async function tambahFoto(tiketId, blob) {
  const id = crypto.randomUUID()
  const isi = {
    id,
    ticket_id: tiketId,
    path: `${pemilik}/${tiketId}/${id}.jpg`,
    created_at: new Date().toISOString(),
  }
  const tx = db.transaction(['attachments', 'foto_lokal', 'outbox'], 'readwrite')
  tx.objectStore('attachments').add({ ...isi, deleted_at: null })
  tx.objectStore('foto_lokal').add(blob, id)
  tx.objectStore('outbox').add({ jenis: 'unggah_foto', tiketId, fotoId: id, isi })
  await tx.done
  antreanBertambah()
}

export async function hapusFoto(id) {
  const tx = db.transaction(['attachments', 'foto_lokal', 'outbox'], 'readwrite')
  const foto = await tx.objectStore('attachments').get(id)
  if (foto && !foto.deleted_at) {
    const deleted_at = new Date().toISOString()
    tx.objectStore('attachments').put({ ...foto, deleted_at })
    tx.objectStore('foto_lokal').delete(id)
    tx.objectStore('outbox').add({
      jenis: 'hapus_foto',
      tiketId: foto.ticket_id,
      fotoId: id,
      isi: { path: foto.path, deleted_at },
    })
  }
  await tx.done
  antreanBertambah()
}

export async function simpanKategori(isian) {
  const id = isian.id ?? crypto.randomUUID()
  const tx = db.transaction(['categories', 'outbox'], 'readwrite')
  const lama = await tx.objectStore('categories').get(id)
  const baris = { archived: false, ...lama, ...isian, id }
  tx.objectStore('categories').put(baris)

  const isi = { id, name: baris.name, archived: baris.archived }
  const antrean = await tx.objectStore('outbox').getAll()
  const menunggu = antrean.find((op) => op.jenis === 'simpan_kategori' && op.kategoriId === id)
  // Diganti di tempat, karena tiket yang memakai kategori ini mungkin sudah antre di belakangnya.
  if (menunggu) tx.objectStore('outbox').put({ ...menunggu, isi, galat: undefined })
  else tx.objectStore('outbox').add({ jenis: 'simpan_kategori', kategoriId: id, isi })
  await tx.done
  antreanBertambah()
}
