import { describe, expect, it } from 'vitest'
import { periksaNamaKategori, pilihanKategori } from './kategori.js'

const daftar = [
  { id: 'p', name: 'Printer', archived: false },
  { id: 'j', name: 'Jaringan', archived: false },
  { id: 'f', name: 'Faks', archived: true },
]

describe('periksaNamaKategori', () => {
  it('menerima nama baru dan menolak nama kosong', () => {
    expect(periksaNamaKategori('CCTV', daftar)).toBeNull()
    expect(periksaNamaKategori('   ', daftar)).toMatch('belum diisi')
  })

  it('menolak nama kembar tanpa membedakan huruf besar dan spasi tepi', () => {
    expect(periksaNamaKategori(' printer ', daftar)).toMatch('sudah ada')
  })

  it('menunjuk ke arsip kalau kembarannya diarsipkan', () => {
    expect(periksaNamaKategori('faks', daftar)).toMatch('arsip')
  })

  it('membolehkan kategori mengubah penulisan namanya sendiri', () => {
    expect(periksaNamaKategori('PRINTER', daftar, 'p')).toBeNull()
  })
})

describe('pilihanKategori', () => {
  it('urut nama tanpa yang diarsipkan', () => {
    expect(pilihanKategori(daftar).map((k) => k.nilai)).toEqual(['j', 'p'])
  })

  it('tetap memuat kategori arsip yang sedang dipakai', () => {
    expect(pilihanKategori(daftar, 'f')[0]).toEqual({ nilai: 'f', label: 'Faks (diarsipkan)' })
  })
})
