import { describe, expect, it } from 'vitest'
import { SARINGAN_KOSONG, TANPA_KATEGORI, adaFilter, saringTiket } from './cari.js'

const tiket = (id, isi) => ({
  id,
  title: '',
  note: '',
  solution: '',
  category_id: null,
  priority: 'normal',
  status: 'baru',
  created_at: '2026-12-01T00:00:00Z',
  ...isi,
})

const daftar = [
  tiket('printer', {
    title: 'Printer loket macet',
    solution: 'Ganti roller, lalu bersihkan sensor kertas',
    status: 'selesai',
    category_id: 'k1',
    created_at: '2026-12-03T00:00:00Z',
  }),
  tiket('wifi', { title: 'Wifi putus', note: 'Access point lantai 2', priority: 'tinggi', category_id: 'k2' }),
  tiket('lain', { title: 'Pindah meja', created_at: '2026-12-05T00:00:00Z' }),
]
const cari = (isian) => saringTiket(daftar, { ...SARINGAN_KOSONG, ...isian }).map((t) => t.id)

describe('saringTiket', () => {
  it('menampilkan semua tiket, terbaru dulu, kalau tidak ada saringan', () => {
    expect(cari({})).toEqual(['lain', 'printer', 'wifi'])
    expect(cari({ kata: '   ' })).toEqual(['lain', 'printer', 'wifi'])
  })

  it('mencari di judul, catatan, dan solusi tanpa membedakan huruf besar', () => {
    expect(cari({ kata: 'PRINTER' })).toEqual(['printer'])
    expect(cari({ kata: 'access point' })).toEqual(['wifi'])
    expect(cari({ kata: 'roller' })).toEqual(['printer'])
  })

  it('mencocokkan semua kata walau urutan dan kolomnya beda', () => {
    expect(cari({ kata: 'sensor printer' })).toEqual(['printer'])
    expect(cari({ kata: 'printer wifi' })).toEqual([])
  })

  it('tidak menganggap simbol sebagai pola', () => {
    expect(cari({ kata: '.*' })).toEqual([])
  })

  it('menggabungkan filter status, kategori, dan prioritas', () => {
    expect(cari({ status: 'selesai' })).toEqual(['printer'])
    expect(cari({ kategori: 'k2', prioritas: 'tinggi' })).toEqual(['wifi'])
    expect(cari({ kategori: 'k2', status: 'selesai' })).toEqual([])
    expect(cari({ kategori: TANPA_KATEGORI })).toEqual(['lain'])
  })
})

describe('adaFilter', () => {
  it('tidak menghitung kata kunci sebagai filter', () => {
    expect(adaFilter({ ...SARINGAN_KOSONG, kata: 'x' })).toBe(false)
    expect(adaFilter({ ...SARINGAN_KOSONG, status: 'baru' })).toBe(true)
  })
})
