import { deleteDB, openDB } from 'idb'
import { pindahStatus } from '../domain/status.js'

let db = null
let namaDb = null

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
  const baru = await openDB(nama, 1, {
    upgrade(d) {
      d.createObjectStore('tickets', { keyPath: 'id' })
      d.createObjectStore('categories', { keyPath: 'id' })
      d.createObjectStore('status_history', { keyPath: 'id' }).createIndex('ticket_id', 'ticket_id')
      d.createObjectStore('outbox', { keyPath: 'urut', autoIncrement: true })
      d.createObjectStore('meta')
    },
    blocking(_lama, _baru, event) {
      event.target.close()
    },
  })
  db?.close()
  db = baru
  namaDb = nama
  return baru
}

export async function hapusDb() {
  db?.close()
  db = null
  if (namaDb) await deleteDB(namaDb)
  namaDb = null
}

export const bacaTiket = () => db.getAll('tickets')
export const bacaKategori = () => db.getAll('categories')
export const bacaOutbox = () => db.getAll('outbox')
export const jumlahAntrean = () => db.count('outbox')
export const pernahDitarik = async () => Boolean(await db.get('meta', 'pernah_ditarik'))

export async function bacaDetail(id) {
  const [tiket, riwayat, outbox] = await Promise.all([
    db.get('tickets', id),
    db.getAllFromIndex('status_history', 'ticket_id', id),
    db.getAll('outbox'),
  ])
  if (!tiket) return null
  const kategori = tiket.category_id ? await db.get('categories', tiket.category_id) : null
  riwayat.sort((a, b) => Date.parse(b.changed_at) - Date.parse(a.changed_at))
  const galat = outbox.find((op) => op.tiketId === id && op.galat)?.galat ?? null
  return { tiket, riwayat, kategori, galat }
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
  tx.objectStore('tickets').add({ ...tiket, seq: null })
  tx.objectStore('status_history').add(riwayat)
  tx.objectStore('outbox').add({ jenis: 'buat_tiket', tiketId: tiket.id, isi: tiket })
  tx.objectStore('outbox').add({ jenis: 'catat_status', tiketId: tiket.id, isi: riwayat })
  await tx.done
  antreanBertambah()
  return tiket.id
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
