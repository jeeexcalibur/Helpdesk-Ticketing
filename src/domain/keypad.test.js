import { expect, it } from 'vitest'
import { JUMLAH_TOMBOL, aturTombol } from './keypad.js'

const isi = (tombol) => tombol.filter(Boolean)

it('tiket lama tetap di tombolnya saat tiket lain selesai atau masuk', () => {
  const awal = aturTombol([], ['a', 'b', 'c'])
  const sesudah = aturTombol(awal, ['d', 'c', 'a'])
  expect(sesudah.indexOf('a')).toBe(awal.indexOf('a'))
  expect(sesudah.indexOf('c')).toBe(awal.indexOf('c'))
  expect(isi(sesudah).sort()).toEqual(['a', 'c', 'd'])
})

it('hanya tiket teratas yang tampil, dan tombol kosong terisi lagi oleh tiket berikutnya', () => {
  const ids = Array.from({ length: 15 }, (_, i) => `t${i}`)
  const penuh = aturTombol([], ids)
  expect(isi(penuh)).toHaveLength(JUMLAH_TOMBOL)
  expect(penuh).not.toContain('t12')
  const sesudah = aturTombol(penuh, ids.slice(1))
  expect(sesudah.indexOf('t12')).toBe(penuh.indexOf('t0'))
})

it('papan kosong kalau tidak ada tiket', () => {
  expect(isi(aturTombol(['a'], []))).toEqual([])
})
