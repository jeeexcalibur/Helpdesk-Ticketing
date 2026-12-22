import { openDB } from 'idb'
import { buatContoh } from './contoh.js'
import { nomorBerikut } from './nomor.js'

const TABEL = ['categories', 'tickets', 'status_history', 'attachments']
const BAWAAN = {
  categories: { archived: false },
  tickets: { deleted_at: null },
  status_history: {},
  attachments: { deleted_at: null },
}
const TERBARU = /^(\w+)\.gt\."(.+)",and\(\w+\.eq\."\2",id\.gt\.(.+)\)$/

function isiContoh(tx) {
  for (const [nama, baris] of Object.entries(buatContoh(Date.now()))) {
    for (const b of baris) tx.objectStore(nama).put(b)
  }
}

let bukaan = null
function bukaServer() {
  bukaan ??= openDB('server-demo', 1, {
    upgrade(d, _lama, _baru, tx) {
      for (const nama of TABEL) d.createObjectStore(nama, { keyPath: 'id' })
      d.createObjectStore('file')
      isiContoh(tx)
    },
  })
  return bukaan
}

export async function ulangContoh() {
  const tx = (await bukaServer()).transaction([...TABEL, 'file'], 'readwrite')
  for (const nama of [...TABEL, 'file']) tx.objectStore(nama).clear()
  isiContoh(tx)
  await tx.done
}

const ditolak = (code, message) => ({ data: null, error: { code, message }, status: 409 })
const waktuUbah = (tabel) => ({
  [tabel === 'status_history' ? 'synced_at' : 'updated_at']: new Date().toISOString(),
})

async function simpan(tabel, isi, { onConflict, ignoreDuplicates }) {
  const tx = (await bukaServer()).transaction(tabel, 'readwrite')
  const semua = await tx.store.getAll()
  // Demo hanya punya satu pemilik, jadi owner_id tidak perlu ikut dibandingkan.
  const kunci = onConflict.split(',').filter((k) => k !== 'owner_id')
  for (const baru of [isi].flat()) {
    const lama = semua.find((b) => kunci.every((k) => b[k] === baru[k]))
    if (lama && ignoreDuplicates) continue
    if (tabel === 'categories' && semua.some((b) => b !== lama && b.name === baru.name)) {
      return ditolak('23505', 'Nama kategori sudah ada.')
    }
    const baris = { ...BAWAAN[tabel], ...lama, ...baru, ...waktuUbah(tabel) }
    if (tabel === 'tickets' && !lama) baris.code = nomorBerikut(semua, baris.created_at)
    if (lama) semua[semua.indexOf(lama)] = baris
    else semua.push(baris)
    tx.store.put(baris)
  }
  await tx.done
  return { data: null, error: null, status: 201 }
}

async function ubah(tabel, isi, cocok) {
  const tx = (await bukaServer()).transaction(tabel, 'readwrite')
  const kena = (await tx.store.getAll()).filter(cocok)
  for (const b of kena) tx.store.put({ ...b, ...isi, ...waktuUbah(tabel) })
  await tx.done
  return { data: kena.map(({ id }) => ({ id })), error: null, status: 200 }
}

// Hanya bentuk kueri yang dipakai sync.js.
class Kueri {
  #tabel
  #isi = null
  #saring = []
  #urut = []
  #batas = Infinity

  constructor(tabel) {
    this.#tabel = tabel
  }

  upsert(isi, opsi) {
    return simpan(this.#tabel, isi, opsi)
  }

  update(isi) {
    this.#isi = isi
    return this
  }

  select() {
    return this
  }

  eq(kolom, nilai) {
    this.#saring.push((b) => b[kolom] === nilai)
    return this
  }

  gt(kolom, nilai) {
    this.#saring.push((b) => b[kolom] > nilai)
    return this
  }

  or(syarat) {
    const [, kolom, waktu, id] = syarat.match(TERBARU)
    this.#saring.push((b) => b[kolom] > waktu || (b[kolom] === waktu && b.id > id))
    return this
  }

  order(kolom) {
    this.#urut.push(kolom)
    return this
  }

  limit(n) {
    this.#batas = n
    return this
  }

  async #jalankan() {
    const cocok = (b) => this.#saring.every((f) => f(b))
    if (this.#isi) return ubah(this.#tabel, this.#isi, cocok)
    const baris = (await (await bukaServer()).getAll(this.#tabel)).filter(cocok)
    baris.sort((a, b) => {
      const k = this.#urut.find((kolom) => a[kolom] !== b[kolom])
      return k ? (a[k] < b[k] ? -1 : 1) : 0
    })
    return { data: baris.slice(0, this.#batas), error: null, status: 200 }
  }

  then(berhasil, gagal) {
    return this.#jalankan().then(berhasil, gagal)
  }
}

const penyimpanan = {
  async upload(path, file) {
    await (await bukaServer()).put('file', file, path)
    return { data: { path }, error: null }
  },
  async remove(daftar) {
    const db = await bukaServer()
    await Promise.all(daftar.map((path) => db.delete('file', path)))
    return { data: [], error: null }
  },
  async createSignedUrl(path) {
    const file = await (await bukaServer()).get('file', path)
    if (!file) return { data: null, error: { statusCode: '404', message: 'Foto tidak ada.' } }
    return { data: { signedUrl: URL.createObjectURL(file) }, error: null }
  },
}

// Menjawab seperti klien Supabase dari IndexedDB browser ini, jadi antrean, sinkron, dan nomor
// di demo berjalan dengan kode yang sama tanpa mengirim apa pun keluar.
export function buatServerDemo() {
  // Ditulis sebelum layar pertama dibuat, supaya pengunjung tidak melewati login.
  localStorage.setItem('tiket-pemilik', JSON.stringify({ id: 'demo', email: 'Mode demo' }))
  return {
    auth: {
      getSession: async () => ({ data: { session: {} }, error: null }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
      signOut: async () => ({ error: null }),
    },
    from: (tabel) => new Kueri(tabel),
    storage: { from: () => penyimpanan },
  }
}
