import { beforeAll, describe, expect, it } from 'vitest'
import { berkasFoto, fotoAktif, namaBackup, susunData, tiketAktif, tulisUkuran } from './backup.js'

beforeAll(() => {
  process.env.TZ = 'Asia/Makassar'
})

const waktu = new Date('2026-12-22T01:05:00.000Z')
const potret = { tickets: [], categories: [], status_history: [], attachments: [], outbox: [{}, {}] }

describe('susunData', () => {
  const susun = (lain) =>
    susunData({ potret, berkas: new Map([['f1', 'foto/DES26-001/f1.jpg']]), tidakIkut: [], dataTerbaru: true, waktu, ...lain })

  it('menandai lengkap hanya kalau data terbaru dan semua foto ikut', () => {
    expect(susun().lengkap).toBe(true)
    expect(susun({ dataTerbaru: false }).lengkap).toBe(false)
    expect(susun({ tidakIkut: [{ id: 'f2', alasan: 'gagal_diunduh' }] }).lengkap).toBe(false)
  })

  it('memuat keempat tabel dan jumlah perubahan yang belum terkirim', () => {
    const data = susun()
    expect(Object.keys(data.tabel)).toEqual(['categories', 'tickets', 'status_history', 'attachments'])
    expect(data.perubahan_belum_terkirim).toBe(2)
    expect(data.berkas_foto).toEqual({ f1: 'foto/DES26-001/f1.jpg' })
  })
})

describe('nama file', () => {
  it('menyebut backup yang belum lengkap', () => {
    expect(namaBackup(waktu, true)).toBe('backup-tiket-2026-12-22-0905.zip')
    expect(namaBackup(waktu, false)).toBe('backup-tiket-2026-12-22-0905-belum-lengkap.zip')
  })

  it('mengelompokkan foto per nomor tiket', () => {
    const foto = { id: 'f1', ticket_id: 't1' }
    expect(berkasFoto(foto, { code: 'DES26-007' })).toBe('foto/DES26-007/f1.jpg')
    expect(berkasFoto(foto, { code: null })).toBe('foto/belum-sinkron-t1/f1.jpg')
  })
})

it('foto dan tiket yang sudah dihapus tidak dihitung', () => {
  const tiket = [{ id: 't1', deleted_at: null }, { id: 't2', deleted_at: '2026-12-01' }, { id: 't3' }]
  const foto = [
    { id: 'a', ticket_id: 't1', deleted_at: null },
    { id: 'b', ticket_id: 't1', deleted_at: '2026-12-01' },
    { id: 'c', ticket_id: 't2', deleted_at: null },
    { id: 'd', ticket_id: 't3', deleted_at: null },
  ]
  expect(tiketAktif(tiket).map((t) => t.id)).toEqual(['t1', 't3'])
  expect(fotoAktif(foto, tiket).map((f) => f.id)).toEqual(['a', 'd'])
})

it('ukuran ditulis dalam KB atau MB', () => {
  expect(tulisUkuran(1500)).toBe('2 KB')
  expect(tulisUkuran(3.44 * 1024 * 1024)).toBe('3,4 MB')
})
