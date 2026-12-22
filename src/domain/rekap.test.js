import { beforeAll, describe, expect, it } from 'vitest'
import {
  daftarBulan,
  diRentang,
  hitungRekap,
  lamaMenunggu,
  median,
  namaBulan,
  rentangBulan,
  rentangTanggal,
  tanggalBulan,
  tiketDiRentang,
  tulisDurasi,
} from './rekap.js'

const JAM = 3_600_000

beforeAll(() => {
  process.env.TZ = 'Asia/Makassar'
  expect(new Date(2026, 0, 1).getTimezoneOffset()).toBe(-480)
})

const tiket = (id, created_at, closed_at = null, lain = {}) => ({
  id,
  created_at,
  closed_at,
  status: closed_at ? 'selesai' : 'baru',
  category_id: null,
  ...lain,
})
const riwayat = (ticket_id, status, changed_at) => ({ ticket_id, status, changed_at })

describe('batas bulan', () => {
  it('memakai tengah malam waktu perangkat, bukan UTC', () => {
    const desember = rentangBulan('2026-12')
    expect(diRentang('2026-11-30T15:59:59.999Z', desember)).toBe(false)
    expect(diRentang('2026-11-30T16:00:00.000Z', desember)).toBe(true)
    expect(diRentang('2026-12-31T15:59:59.999Z', desember)).toBe(true)
    expect(diRentang('2026-12-31T16:00:00.000Z', desember)).toBe(false)
  })

  it('membaca format waktu dari Postgres dan menolak waktu kosong', () => {
    const desember = rentangBulan('2026-12')
    expect(diRentang('2026-12-01T00:00:00.123456+00:00', desember)).toBe(true)
    expect(diRentang(null, desember)).toBe(false)
  })

  it('tahu hari terakhir bulan, termasuk tahun kabisat', () => {
    expect(tanggalBulan('2026-12')).toEqual({ awal: '2026-12-01', akhir: '2026-12-31' })
    expect(tanggalBulan('2028-02').akhir).toBe('2028-02-29')
    expect(namaBulan('2026-12')).toBe('Desember 2026')
  })

  it('rentang tanggal mencakup seluruh hari terakhir', () => {
    expect(rentangTanggal('2026-12-01', '2026-12-31')).toEqual(rentangBulan('2026-12'))
    const sehari = rentangTanggal('2026-12-22', '2026-12-22')
    expect(sehari.sampai - sehari.dari).toBe(24 * JAM)
  })
})

describe('daftarBulan', () => {
  it('mulai dari bulan ini mundur sampai tiket pertama', () => {
    const daftar = [tiket('a', '2026-12-02T00:00:00Z'), tiket('b', '2026-10-31T16:00:00Z')]
    expect(daftarBulan(daftar, new Date(2027, 0, 5))).toEqual(['2027-01', '2026-12', '2026-11'])
  })

  it('tetap berisi bulan ini saat belum ada tiket', () => {
    expect(daftarBulan([], new Date(2026, 11, 22))).toEqual(['2026-12'])
  })
})

describe('median', () => {
  it('mengambil nilai tengah, atau rata-rata dua nilai tengah', () => {
    expect(median([9, 1, 5])).toBe(5)
    expect(median([10, 1, 4, 100])).toBe(7)
    expect(median([])).toBeNull()
  })
})

describe('lamaMenunggu', () => {
  const t = tiket('a', '2026-12-01T00:00:00Z', '2026-12-01T10:00:00Z')

  it('menjumlahkan semua selang Menunggu walau riwayatnya tidak urut', () => {
    const r = [
      riwayat('a', 'menunggu', '2026-12-01T06:00:00Z'),
      riwayat('a', 'baru', '2026-12-01T00:00:00Z'),
      riwayat('a', 'dikerjakan', '2026-12-01T03:00:00Z'),
      riwayat('a', 'selesai', '2026-12-01T10:00:00Z'),
      riwayat('a', 'menunggu', '2026-12-01T01:00:00Z'),
    ]
    expect(lamaMenunggu(t, r)).toBe(6 * JAM)
  })

  it('tidak menghitung waktu di luar umur tiket', () => {
    const r = [
      riwayat('a', 'menunggu', '2026-11-30T20:00:00Z'),
      riwayat('a', 'selesai', '2026-12-01T12:00:00Z'),
    ]
    expect(lamaMenunggu(t, r)).toBe(10 * JAM)
    expect(lamaMenunggu(t, [])).toBe(0)
  })
})

describe('hitungRekap', () => {
  const kategori = [
    { id: 'k1', name: 'Jaringan' },
    { id: 'k2', name: 'Aplikasi', archived: true },
  ]
  const semua = [
    tiket('lama', '2026-11-30T00:00:00Z', '2026-12-02T00:00:00Z', { category_id: 'k1' }),
    tiket('a', '2026-12-05T00:00:00Z', '2026-12-05T02:00:00Z', { category_id: 'k1' }),
    tiket('b', '2026-12-06T00:00:00Z', '2026-12-06T10:00:00Z', { category_id: 'k2' }),
    tiket('c', '2026-12-07T00:00:00Z', '2027-01-03T00:00:00Z', { category_id: 'k1' }),
    tiket('d', '2026-12-08T00:00:00Z'),
  ]
  const semuaRiwayat = [
    riwayat('b', 'menunggu', '2026-12-06T01:00:00Z'),
    riwayat('b', 'selesai', '2026-12-06T10:00:00Z'),
  ]
  const data = { tiket: semua, riwayat: semuaRiwayat, kategori }

  it('menghitung masuk dari created_at dan selesai dari closed_at', () => {
    expect(hitungRekap(data, rentangBulan('2026-12'))).toEqual({
      masuk: 4,
      selesai: 3,
      perKategori: [
        { label: 'Jaringan', jumlah: 2 },
        { label: 'Aplikasi', jumlah: 1 },
        { label: 'Tanpa kategori', jumlah: 1 },
      ],
      medianDurasi: 10 * JAM,
      medianTanpaMenunggu: 2 * JAM,
    })
  })

  it('tidak mengarang median saat belum ada tiket selesai', () => {
    const hasil = hitungRekap(data, rentangBulan('2026-10'))
    expect(hasil).toEqual({
      masuk: 0,
      selesai: 0,
      perKategori: [],
      medianDurasi: null,
      medianTanpaMenunggu: null,
    })
  })

  it('export memuat tiket yang masuk atau selesai di rentang itu, terlama dulu', () => {
    const id = (rentang) => tiketDiRentang(semua, rentang).map((t) => t.id)
    expect(id(rentangBulan('2026-12'))).toEqual(['lama', 'a', 'b', 'c', 'd'])
    expect(id(rentangBulan('2027-01'))).toEqual(['c'])
  })
})

describe('tulisDurasi', () => {
  it('memakai dua satuan terbesar', () => {
    expect(tulisDurasi(0)).toBe('kurang dari 1 menit')
    expect(tulisDurasi(35 * 60_000)).toBe('35 menit')
    expect(tulisDurasi(2 * JAM)).toBe('2 jam')
    expect(tulisDurasi(6.5 * JAM)).toBe('6 jam 30 menit')
    expect(tulisDurasi(24 * JAM - 1)).toBe('1 hari')
    expect(tulisDurasi(76 * JAM)).toBe('3 hari 4 jam')
  })
})
