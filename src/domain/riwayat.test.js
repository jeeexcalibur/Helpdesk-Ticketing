import { beforeAll, expect, it } from 'vitest'
import { kelompokBulan, tiketSelesai } from './riwayat.js'

beforeAll(() => {
  process.env.TZ = 'Asia/Makassar'
})

const tiket = (id, closed_at) => ({ id, closed_at, status: closed_at ? 'selesai' : 'baru' })

it('hanya tiket selesai, yang terakhir ditutup di atas, dikelompokkan per bulan perangkat', () => {
  const daftar = [
    tiket('nov', '2026-11-30T15:59:00Z'),
    tiket('terbuka', null),
    tiket('des-akhir', '2026-12-20T00:00:00Z'),
    tiket('des-awal', '2026-11-30T16:00:00Z'),
  ]
  const hasil = kelompokBulan(tiketSelesai(daftar)).map((k) => [k.bulan, k.tiket.map((t) => t.id)])
  expect(hasil).toEqual([
    ['2026-12', ['des-akhir', 'des-awal']],
    ['2026-11', ['nov']],
  ])
})
