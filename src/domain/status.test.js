import { describe, expect, it } from 'vitest'
import { STATUS, labelStatus, nomorTiket, pindahStatus, terbuka, urutanTiket, urutkanBeranda } from './status.js'

const waktu = '2026-12-22T02:00:00.000Z'

describe('pindahStatus', () => {
  it('mengisi closed_at saat masuk selesai', () => {
    expect(pindahStatus({ status: 'baru' }, 'selesai', waktu)).toEqual({
      status: 'selesai',
      closed_at: waktu,
    })
  })

  it('mengosongkan closed_at saat tiket selesai dibuka lagi', () => {
    const tiket = { status: 'selesai', closed_at: waktu }
    expect(pindahStatus(tiket, 'dikerjakan', '2026-12-23T02:00:00.000Z')).toEqual({
      status: 'dikerjakan',
      closed_at: null,
    })
  })

  it('membolehkan semua perpindahan antar status yang berbeda', () => {
    for (const dari of STATUS) {
      for (const ke of STATUS) {
        const hasil = pindahStatus({ status: dari.nilai }, ke.nilai, waktu)
        if (dari === ke) expect(hasil).toBeNull()
        else expect(hasil.status).toBe(ke.nilai)
      }
    }
  })

  it('menolak status yang tidak dikenal', () => {
    expect(() => pindahStatus({ status: 'baru' }, 'batal', waktu)).toThrow('batal')
  })
})

describe('urutkanBeranda', () => {
  const tiket = (id, priority, created_at, status = 'baru') => ({ id, priority, created_at, status })

  it('menaruh prioritas tinggi dulu, lalu yang terbaru, tanpa tiket selesai', () => {
    const daftar = [
      tiket('lama', 'normal', '2026-12-01T00:00:00Z'),
      tiket('tinggi-lama', 'tinggi', '2026-11-01T00:00:00Z'),
      tiket('tutup', 'tinggi', '2026-12-20T00:00:00Z', 'selesai'),
      tiket('rendah-baru', 'rendah', '2026-12-10T00:00:00Z'),
      tiket('tinggi-baru', 'tinggi', '2026-11-02T00:00:00Z'),
    ]
    expect(urutkanBeranda(daftar).map((t) => t.id)).toEqual([
      'tinggi-baru',
      'tinggi-lama',
      'rendah-baru',
      'lama',
    ])
  })

  it('membandingkan waktu, bukan teksnya, karena format server dan perangkat beda', () => {
    const daftar = [
      tiket('perangkat', 'normal', '2026-12-22T01:00:00.000Z'),
      tiket('server', 'normal', '2026-12-22T09:30:00+08:00'),
    ]
    expect(urutkanBeranda(daftar)[0].id).toBe('server')
  })

  it('tidak mengubah array asli', () => {
    const daftar = [tiket('a', 'normal', '2026-12-01T00:00:00Z'), tiket('b', 'tinggi', '2026-12-01T00:00:00Z')]
    urutkanBeranda(daftar)
    expect(daftar[0].id).toBe('a')
  })
})

describe('teks', () => {
  it('memformat nomor tiket', () => {
    expect(nomorTiket({ code: 'DES26-001' })).toBe('DES26-001')
    expect(nomorTiket({ code: null })).toBe('Belum sinkron')
    expect(nomorTiket({})).toBe('Belum sinkron')
  })

  it('menampilkan urutan di bulannya tanpa nol di depan', () => {
    expect(urutanTiket({ code: 'DES26-001' })).toBe('1')
    expect(urutanTiket({ code: 'MEI27-1001' })).toBe('1001')
    expect(urutanTiket({ code: null })).toBe('')
  })

  it('memberi label status', () => {
    expect(labelStatus('menunggu')).toBe('Menunggu')
  })

  it('menganggap menunggu masih terbuka', () => {
    expect(terbuka({ status: 'menunggu' })).toBe(true)
    expect(terbuka({ status: 'selesai' })).toBe(false)
  })
})
