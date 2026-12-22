import { describe, expect, it } from 'vitest'
import { bacaIsianBatasHari, nggantung, umurHari } from './nggantung.js'

const sekarang = Date.parse('2026-12-22T10:00:00+08:00')
const tiket = (created_at, status = 'baru') => ({ created_at, status })

describe('nggantung', () => {
  it('baru dihitung setelah lewat batas, bukan tepat di batas', () => {
    expect(nggantung(tiket('2026-12-19T10:00:00+08:00'), 3, sekarang)).toBe(false)
    expect(nggantung(tiket('2026-12-19T09:59:59+08:00'), 3, sekarang)).toBe(true)
  })

  it('mengikuti batas hari yang diatur', () => {
    const lima = tiket('2026-12-17T09:00:00+08:00')
    expect(nggantung(lima, 7, sekarang)).toBe(false)
    expect(nggantung(lima, 5, sekarang)).toBe(true)
  })

  it('menghitung tiket menunggu, tapi tidak yang selesai', () => {
    expect(nggantung(tiket('2026-12-01T00:00:00Z', 'menunggu'), 3, sekarang)).toBe(true)
    expect(nggantung(tiket('2026-12-01T00:00:00Z', 'selesai'), 3, sekarang)).toBe(false)
  })
})

describe('umurHari', () => {
  it('membulatkan ke bawah', () => {
    expect(umurHari(tiket('2026-12-18T09:00:00+08:00'), sekarang)).toBe(4)
    expect(umurHari(tiket('2026-12-18T11:00:00+08:00'), sekarang)).toBe(3)
  })
})

describe('bacaIsianBatasHari', () => {
  it('menerima bilangan bulat 1 sampai 365', () => {
    expect(bacaIsianBatasHari('1')).toBe(1)
    expect(bacaIsianBatasHari(' 14 ')).toBe(14)
    expect(bacaIsianBatasHari('365')).toBe(365)
  })

  it('menolak isian lain', () => {
    for (const teks of ['', '0', '366', '-3', '2.5', '1e2', 'tiga']) {
      expect(bacaIsianBatasHari(teks)).toBeNull()
    }
  })
})
