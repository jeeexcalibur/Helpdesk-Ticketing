import { describe, expect, it } from 'vitest'
import { AWAL, HAPUS, KATA, TUTS, langkahBerikut, teksDari } from './ketikan.js'
import { JUMLAH_TOMBOL } from './keypad.js'

describe('ketikan', () => {
  it('punya satu tuts untuk tiap huruf, pas sebanyak tombol papan', () => {
    expect(TUTS).toHaveLength(JUMLAH_TOMBOL)
    expect(new Set(TUTS).size).toBe(TUTS.length)
    for (const { teks } of KATA) {
      for (const huruf of teks) expect(TUTS).toContain(huruf.toUpperCase())
    }
  })

  it("mengetik Ticket'in, menghapusnya, mengetik Nuruma, lalu kembali ke awal", () => {
    let keadaan = AWAL
    let tertekan = ''
    const selesai = []
    do {
      const l = langkahBerikut(keadaan)
      keadaan = l.keadaan
      tertekan += TUTS[l.tuts] === HAPUS ? '<' : TUTS[l.tuts]
      if (l.selesai) selesai.push(teksDari(keadaan))
    } while (JSON.stringify(keadaan) !== JSON.stringify(AWAL))
    expect(selesai).toEqual(["Ticket'in", 'Nuruma'])
    expect(tertekan).toBe("TICKET'IN<<<<<<<<<NURUMA<<<<<<")
  })
})
