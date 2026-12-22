import { beforeAll, describe, expect, it } from 'vitest'
import { buatCsv, selCsv } from './csv.js'

beforeAll(() => {
  process.env.TZ = 'Asia/Makassar'
})

const kategori = [{ id: 'k1', name: 'Printer/Scanner', archived: true }]
const tiket = {
  code: 'DES26-042',
  title: 'Printer macet',
  note: '',
  solution: '',
  category_id: 'k1',
  location: 'Lantai 2',
  reporter: '',
  priority: 'tinggi',
  status: 'selesai',
  created_at: '2026-12-21T16:05:00.000Z',
  closed_at: '2026-12-22T01:30:00+00:00',
}

describe('selCsv', () => {
  it('membungkus koma, tanda kutip, dan baris baru', () => {
    expect(selCsv('kabel, konektor')).toBe('"kabel, konektor"')
    expect(selCsv('pesan "offline"')).toBe('"pesan ""offline"""')
    expect(selCsv('baris 1\nbaris 2')).toBe('"baris 1\nbaris 2"')
    expect(selCsv('biasa')).toBe('biasa')
  })

  it('mencegah isi dijalankan sebagai rumus', () => {
    expect(selCsv('=1+1')).toBe("'=1+1")
    expect(selCsv('+62')).toBe("'+62")
    expect(selCsv('- cek kabel')).toBe("'- cek kabel")
    expect(selCsv('@SUM(A1)')).toBe("'@SUM(A1)")
    expect(selCsv('\t=1+1')).toBe("'\t=1+1")
    expect(selCsv('=HYPERLINK("x","y")')).toBe(`"'=HYPERLINK(""x"",""y"")"`)
    expect(selCsv('a=b')).toBe('a=b')
  })
})

describe('buatCsv', () => {
  it('diawali BOM dan memakai urutan kolom SPEC', () => {
    expect(buatCsv([], [])).toBe(
      '\uFEFFnomor,dibuat,selesai,judul,kategori,lokasi,pelapor,prioritas,status,catatan,solusi\r\n',
    )
  })

  it('menulis waktu perangkat, nama kategori arsip, dan label', () => {
    const baris = buatCsv([tiket], kategori).split('\r\n')
    expect(baris[1]).toBe(
      'DES26-042,2026-12-22 00:05,2026-12-22 09:30,Printer macet,Printer/Scanner,Lantai 2,,Tinggi,Selesai,,',
    )
    expect(baris).toHaveLength(3)
  })

  it('mengosongkan yang memang belum ada', () => {
    const terbuka = { ...tiket, code: null, closed_at: null, category_id: null, status: 'baru' }
    expect(buatCsv([terbuka], kategori).split('\r\n')[1]).toBe(
      'Belum sinkron,2026-12-22 00:05,,Printer macet,,Lantai 2,,Tinggi,Baru,,',
    )
  })
})
