import { describe, expect, it } from 'vitest'
import { keadaanKirim, tiketTampil } from './antrean.js'

describe('keadaanKirim', () => {
  it('kosong kalau antrean kosong', () => {
    expect(keadaanKirim([])).toEqual({ gagal: new Set(), antre: new Set() })
  })

  it('menandai tiket yang masih antre, termasuk yang hanya fotonya', () => {
    const { antre, gagal } = keadaanKirim([
      { jenis: 'buat_tiket', tiketId: 'a' },
      { jenis: 'catat_status', tiketId: 'a' },
      { jenis: 'unggah_foto', tiketId: 'b', fotoId: 'f' },
    ])
    expect(antre).toEqual(new Set(['a', 'b']))
    expect(gagal.size).toBe(0)
  })

  it('mendahulukan gagal, di urutan mana pun operasi yang ditolak', () => {
    const outbox = [
      { jenis: 'ubah_tiket', tiketId: 'a', galat: 'ditolak' },
      { jenis: 'catat_status', tiketId: 'a' },
    ]
    for (const urutan of [outbox, outbox.toReversed()]) {
      expect(keadaanKirim(urutan)).toEqual({ gagal: new Set(['a']), antre: new Set() })
    }
  })

  it('mengabaikan perubahan kategori', () => {
    const { antre, gagal } = keadaanKirim([
      { jenis: 'simpan_kategori', kategoriId: 'k' },
      { jenis: 'simpan_kategori', kategoriId: 'l', galat: 'nama kembar' },
    ])
    expect(antre.size + gagal.size).toBe(0)
  })
})

describe('tiketTampil', () => {
  const terhapus = { id: 'a', deleted_at: '2026-12-01T00:00:00Z' }

  it('menampilkan tiket biasa, termasuk yang disimpan sebelum ada kolom deleted_at', () => {
    expect(tiketTampil({ id: 'a', deleted_at: null }, new Set())).toBe(true)
    expect(tiketTampil({ id: 'a' }, new Set())).toBe(true)
  })

  it('menyembunyikan tiket terhapus, kecuali penghapusannya ditolak server', () => {
    expect(tiketTampil(terhapus, new Set(['b']))).toBe(false)
    expect(tiketTampil(terhapus, new Set(['a']))).toBe(true)
  })
})
