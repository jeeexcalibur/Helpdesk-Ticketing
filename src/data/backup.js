import { strToU8, Zip, ZipDeflate, ZipPassThrough } from 'fflate'
import { berkasFoto, fotoAktif, namaBackup, susunData, tiketAktif } from '../domain/backup.js'
import { bacaPotret } from './db.js'
import { ambilIsiFoto, FotoTidakAda } from './foto.js'
import { tarikTerbaru } from './sync.js'

const UNDUHAN_BERSAMAAN = 4
const BATAS_GAGAL_BERUNTUN = 8

function mulaiZip() {
  // Tiap potongan langsung dijadikan Blob, supaya ratusan foto tidak menumpuk di memori HP.
  const bagian = []
  const zip = new Zip((galat, potongan) => {
    if (galat) throw galat
    bagian.push(new Blob([potongan]))
  })
  const tambah = (berkas, isi) => {
    zip.add(berkas)
    berkas.push(isi, true)
  }
  return {
    // JPEG sudah terkompres, jadi disimpan apa adanya.
    tambahFoto: (nama, isi) => tambah(new ZipPassThrough(nama), isi),
    tambahTeks: (nama, teks) => tambah(new ZipDeflate(nama), strToU8(teks)),
    selesai() {
      zip.end()
      return new Blob(bagian, { type: 'application/zip' })
    },
  }
}

async function kumpulkanFoto(potret, zip, batal, onKemajuan) {
  const tiket = new Map(potret.tickets.map((t) => [t.id, t]))
  const diPerangkat = new Set(
    potret.outbox.filter((op) => op.jenis === 'unggah_foto').map((op) => op.fotoId),
  )
  // Foto yang ada di perangkat didahulukan, karena unduhan dihentikan kalau sinyal benar-benar putus.
  const antrean = fotoAktif(potret.attachments, potret.tickets).sort(
    (a, b) => diPerangkat.has(b.id) - diPerangkat.has(a.id),
  )
  const total = antrean.length
  const berkas = new Map()
  const tidakIkut = []
  let gagalBeruntun = 0

  async function ambilBergiliran() {
    while (antrean.length > 0) {
      batal.throwIfAborted()
      const foto = antrean.shift()
      const lewati = (alasan) => tidakIkut.push({ id: foto.id, ticket_id: foto.ticket_id, alasan })
      if (gagalBeruntun >= BATAS_GAGAL_BERUNTUN) {
        lewati('gagal_diunduh')
        continue
      }
      try {
        const isi = await ambilIsiFoto(foto, batal)
        batal.throwIfAborted()
        const nama = berkasFoto(foto, tiket.get(foto.ticket_id))
        zip.tambahFoto(nama, isi)
        berkas.set(foto.id, nama)
        gagalBeruntun = 0
      } catch (galat) {
        batal.throwIfAborted()
        if (galat instanceof FotoTidakAda) {
          lewati('tidak_ada_di_server')
        } else {
          gagalBeruntun++
          lewati('gagal_diunduh')
        }
      }
      onKemajuan({ tahap: 'foto', selesai: berkas.size + tidakIkut.length, total })
    }
  }

  if (total > 0) onKemajuan({ tahap: 'foto', selesai: 0, total })
  await Promise.all(Array.from({ length: UNDUHAN_BERSAMAAN }, ambilBergiliran))
  return { berkas, tidakIkut, total }
}

export async function buatBackup(batal, onKemajuan) {
  const dataTerbaru = await tarikTerbaru()
  batal.throwIfAborted()
  const potret = await bacaPotret()
  const zip = mulaiZip()
  const { berkas, tidakIkut, total } = await kumpulkanFoto(potret, zip, batal, onKemajuan)

  const waktu = new Date()
  const data = susunData({ potret, berkas, tidakIkut, dataTerbaru, waktu })
  zip.tambahTeks('data.json', JSON.stringify(data, null, 2))
  const hilang = tidakIkut.filter((f) => f.alasan === 'tidak_ada_di_server').length
  return {
    blob: zip.selesai(),
    nama: namaBackup(waktu, data.lengkap),
    lengkap: data.lengkap,
    dataTerbaru,
    tiket: tiketAktif(potret.tickets).length,
    foto: { total, ikut: berkas.size, hilang, gagal: tidakIkut.length - hilang },
    belumTerkirim: data.perubahan_belum_terkirim,
  }
}
