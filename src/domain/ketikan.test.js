import { describe, expect, it } from 'vitest'
import { AWAL, KATA, TUTS, langkahBerikut } from './ketikan.js'
import { JUMLAH_TOMBOL } from './keypad.js'

function satuPutaran() {
  const langkah = []
  let keadaan = AWAL
  do {
    const l = langkahBerikut(keadaan)
    langkah.push(l)
    keadaan = l.keadaan
  } while (JSON.stringify(keadaan) !== JSON.stringify(AWAL))
  return langkah
}

describe('ketikan', () => {
  it('memakai semua tombol papan, satu huruf per tombol', () => {
    expect(TUTS).toHaveLength(JUMLAH_TOMBOL)
    const huruf = new Set(KATA.join('').toUpperCase().replace("'", ''))
    expect([...huruf].sort()).toEqual([...TUTS].sort())
  })

  it("mengetik Ticket'in lalu Nurumadesu, dengan jeda 5 detik setelah tiap kata", () => {
    const langkah = satuPutaran()
    expect(langkah.map((l) => TUTS[l.tuts]).join('')).toBe('TICKETINNURUMADESU')
    const akhirKata = langkah.filter((l) => l.selesai)
    expect(akhirKata.map((l) => [l.teks, l.jeda])).toEqual([
      ["Ticket'in", 5000],
      ['Nurumadesu', 5000],
    ])
    for (const l of langkah.filter((x) => !x.selesai)) expect(l.jeda).toBeLessThan(400)
  })

  it('tidak menekan tombol yang bersebelahan urut dari kiri atas', () => {
    const urutan = satuPutaran().map((l) => l.tuts)
    const berurutan = urutan.filter((t, i) => i > 0 && t === urutan[i - 1] + 1)
    expect(berurutan.length).toBeLessThan(3)
  })
})
