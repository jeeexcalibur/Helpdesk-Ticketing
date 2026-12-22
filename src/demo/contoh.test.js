import { describe, expect, it } from 'vitest'
import { STATUS, PRIORITAS } from '../domain/status.js'
import { KATEGORI_CONTOH, buatContoh } from './contoh.js'
import { nomorBerikut } from './nomor.js'

const sekarang = Date.parse('2026-12-23T02:00:00Z')

describe('nomorBerikut', () => {
  it('memakai bulan WITA dan mulai lagi dari 001', () => {
    const tiket = [{ code: 'NOV26-004' }, { code: 'NOV26-012' }, { code: null }]
    expect(nomorBerikut(tiket, '2026-11-30T15:59:59Z')).toBe('NOV26-013')
    expect(nomorBerikut(tiket, '2026-11-30T16:00:00Z')).toBe('DES26-001')
    expect(nomorBerikut([{ code: 'DES26-999' }], '2026-12-01T00:00:00Z')).toBe('DES26-1000')
  })
})

describe('buatContoh', () => {
  const { categories, tickets, status_history } = buatContoh(sekarang)

  it('nomornya unik dan urut menurut waktu dibuat', () => {
    expect(new Set(tickets.map((t) => t.code)).size).toBe(tickets.length)
    for (const bulan of new Set(tickets.map((t) => t.code.split('-')[0]))) {
      const nomor = tickets.filter((t) => t.code.startsWith(bulan)).map((t) => t.code)
      expect(nomor).toEqual([...nomor].sort())
    }
  })

  it('isinya sah dan tidak ada waktu di masa depan', () => {
    expect(categories).toHaveLength(KATEGORI_CONTOH.length)
    for (const t of tickets) {
      expect(categories.some((k) => k.id === t.category_id)).toBe(true)
      expect(STATUS.some((s) => s.nilai === t.status)).toBe(true)
      expect(PRIORITAS.some((p) => p.nilai === t.priority)).toBe(true)
      expect(Boolean(t.closed_at)).toBe(t.status === 'selesai')
      expect(Boolean(t.solution)).toBe(t.status === 'selesai')
      const jejak = status_history.filter((r) => r.ticket_id === t.id)
      const waktu = jejak.map((r) => Date.parse(r.changed_at))
      expect(jejak[0].status).toBe('baru')
      expect(jejak.at(-1).status).toBe(t.status)
      expect(waktu).toEqual([...waktu].sort((a, b) => a - b))
      expect(waktu.at(-1)).toBeLessThanOrEqual(sekarang)
    }
  })
})
