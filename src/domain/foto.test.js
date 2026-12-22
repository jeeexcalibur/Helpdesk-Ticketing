import { describe, expect, it, vi } from 'vitest'
import { BATAS_BYTE, SISI_MAKS, cariYangMuat, ukuranMuat } from './foto.js'

describe('ukuranMuat', () => {
  it('mengecilkan sisi terpanjang ke batas, mendatar maupun tegak', () => {
    expect(ukuranMuat(4000, 3000, 1600)).toEqual({ lebar: 1600, tinggi: 1200 })
    expect(ukuranMuat(3000, 4000, 1600)).toEqual({ lebar: 1200, tinggi: 1600 })
  })

  it('tidak membesarkan foto kecil', () => {
    expect(ukuranMuat(800, 600, 1600)).toEqual({ lebar: 800, tinggi: 600 })
  })

  it('tidak menghasilkan sisi nol untuk gambar yang sangat pipih', () => {
    expect(ukuranMuat(10000, 1, 1600)).toEqual({ lebar: 1600, tinggi: 1 })
  })
})

describe('cariYangMuat', () => {
  it('berhenti di percobaan pertama yang muat', async () => {
    const buat = vi.fn(async () => ({ size: BATAS_BYTE }))
    await cariYangMuat(buat)
    expect(buat).toHaveBeenCalledTimes(1)
    expect(buat.mock.calls[0][0]).toBe(SISI_MAKS)
  })

  it('menurunkan kualitas sebelum mengecilkan ukuran', async () => {
    const buat = vi.fn(async (sisi, kualitas) => ({ size: kualitas < 0.6 ? 1 : BATAS_BYTE + 1, sisi }))
    expect((await cariYangMuat(buat)).sisi).toBe(SISI_MAKS)
  })

  it('mengecilkan ukuran kalau kualitas terendah belum cukup', async () => {
    const buat = vi.fn(async (sisi) => ({ size: sisi < SISI_MAKS ? 1 : BATAS_BYTE + 1, sisi }))
    expect((await cariYangMuat(buat)).sisi).toBe(1280)
  })

  it('mengembalikan hasil terkecil kalau tidak ada yang muat', async () => {
    const hasil = await cariYangMuat(async (sisi) => ({ size: BATAS_BYTE + sisi, sisi }))
    expect(hasil.sisi).toBeLessThan(SISI_MAKS)
  })
})
