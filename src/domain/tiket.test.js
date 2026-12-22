import { describe, expect, it } from 'vitest'
import { perubahanTiket } from './tiket.js'

const awal = { title: 'Wifi putus', category_id: 'k1', priority: 'normal', location: 'Lantai 2', status: 'baru' }

describe('perubahanTiket', () => {
  it('hanya memuat kolom yang berubah', () => {
    expect(perubahanTiket(awal, { ...awal, category_id: 'k2' })).toEqual({ category_id: 'k2' })
  })

  it('kosong kalau bedanya cuma spasi di tepi', () => {
    expect(perubahanTiket(awal, { ...awal, title: ' Wifi putus ' })).toEqual({})
  })

  it('bisa mengosongkan kategori dan lokasi', () => {
    expect(perubahanTiket(awal, { ...awal, category_id: null, location: '' })).toEqual({
      category_id: null,
      location: '',
    })
  })

  it('tidak pernah membawa kolom di luar form edit', () => {
    expect(perubahanTiket(awal, { ...awal, status: 'selesai' })).toEqual({})
  })
})
