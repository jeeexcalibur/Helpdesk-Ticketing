import { useLayoutEffect, useRef } from 'react'
import { bolehBergerak } from '../app/gerakan.js'

const BATAS_KARTU_BARU = 3
const KARTU_PEMBUKA = 6
const IRAMA = 'cubic-bezier(0.2, 0.9, 0.3, 1.15)'

// Disimpan di luar komponen, supaya perubahan dari layar lain terlihat saat kembali ke beranda.
let letakTerakhir = null
let jumlahTerakhir = null

export function useGerakDaftar(ids) {
  const daftar = useRef(null)
  const kunci = ids?.join()
  useLayoutEffect(() => {
    if (kunci === undefined) return
    const kartu = new Map(kunci ? kunci.split(',').map((id, i) => [id, daftar.current.children[i]]) : [])
    const letak = new Map([...kartu].map(([id, k]) => [id, { x: k.offsetLeft, y: k.offsetTop }]))
    const lama = letakTerakhir
    letakTerakhir = letak
    if (!bolehBergerak()) return
    if (!lama) {
      ;[...kartu.values()].slice(0, KARTU_PEMBUKA).forEach((k, i) => {
        k.animate([{ transform: 'translateY(48px)', opacity: 0 }, { transform: 'none', opacity: 1 }], {
          duration: 380,
          delay: i * 60,
          easing: IRAMA,
          fill: 'backwards',
        })
      })
      return
    }

    const jumlahBaru = [...letak.keys()].filter((id) => !lama.has(id)).length
    for (const [id, kini] of letak) {
      const dulu = lama.get(id)
      if (dulu && (dulu.x !== kini.x || dulu.y !== kini.y)) {
        const awal = `translate(${dulu.x - kini.x}px, ${dulu.y - kini.y}px)`
        kartu.get(id).animate([{ transform: awal }, { transform: 'none' }], {
          duration: 340,
          easing: IRAMA,
        })
      } else if (!dulu && jumlahBaru <= BATAS_KARTU_BARU) {
        kartu.get(id).animate(
          [
            { transform: 'scale(0.9)', opacity: 0 },
            { transform: 'none', opacity: 1 },
          ],
          { duration: 300, easing: IRAMA },
        )
      }
    }
  }, [kunci])
  return daftar
}

export function useGerakAngka(jumlah) {
  const angka = useRef(null)
  useLayoutEffect(() => {
    if (jumlah === null) return
    const lama = jumlahTerakhir
    jumlahTerakhir = jumlah
    if (lama === null || lama === jumlah || !bolehBergerak()) return
    angka.current.animate(
      [
        { transform: `translateY(${jumlah > lama ? 60 : -60}%) scaleY(0.6)`, opacity: 0 },
        { transform: 'none', opacity: 1 },
      ],
      { duration: 380, easing: IRAMA },
    )
  }, [jumlah])
  return angka
}
