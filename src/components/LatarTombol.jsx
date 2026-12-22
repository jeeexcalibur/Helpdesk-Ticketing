import { useEffect, useRef } from 'react'
import { bolehBergerak } from '../app/gerakan.js'
import { dengarkan } from '../app/ketik.js'
import { WARNA_KETIK } from '../app/warnaKetik.js'
import { HAPUS, TUTS } from '../domain/ketikan.js'

const SISI = 46
const JARAK = 56
const RADIUS = 12
const TEBAL_GELOMBANG = 70
const KECEPATAN = 0.62
const JAUH_GELOMBANG = 900
const LAMA_HURUF = 1700
const KEPEKATAN_MAKS = 2
const WARNA_DASAR = '#3047E2'
// Batas terang ini menjaga teks header tetap di atas kontras 4,5.
const WARNA_TERANG = '#3D55EA'
const WARNA_TULISAN = '#141A4A'
const HURUF = '900 24px "M PLUS Rounded 1c", sans-serif'

function siapkan(kanvas) {
  const wadah = kanvas.parentElement
  const x = kanvas.getContext('2d')
  const dasar = document.createElement('canvas')
  let kotak = []
  let gelombang = []
  let huruf = []
  let bingkai = 0
  let urutanWarna = 0

  function petak(kuas, k, kecil = 0) {
    kuas.beginPath()
    kuas.roundRect(k.x + kecil, k.y + kecil, SISI - kecil * 2, SISI - kecil * 2, RADIUS)
    kuas.fill()
  }

  function sesuaikan() {
    const { clientWidth: lebar, clientHeight: tinggi } = wadah
    if (!lebar || !tinggi) return
    const padat = Math.min(devicePixelRatio, KEPEKATAN_MAKS)
    kanvas.width = dasar.width = Math.round(lebar * padat)
    kanvas.height = dasar.height = Math.round(tinggi * padat)
    const geser = (lebar % JARAK) / 2 - JARAK / 2
    kotak = []
    for (let y = -JARAK / 2; y < tinggi; y += JARAK) {
      for (let k = geser; k < lebar; k += JARAK) kotak.push({ x: k, y })
    }
    const kuas = dasar.getContext('2d')
    for (const c of [kuas, x]) c.setTransform(padat, 0, 0, padat, 0, 0)
    kuas.fillStyle = WARNA_DASAR
    for (const k of kotak) petak(kuas, k)
    huruf = []
    gambar(performance.now())
  }

  function gambar(kini) {
    const { clientWidth: lebar, clientHeight: tinggi } = wadah
    x.clearRect(0, 0, lebar, tinggi)
    x.drawImage(dasar, 0, 0, lebar, tinggi)

    gelombang = gelombang.filter((g) => (kini - g.mulai) * KECEPATAN < JAUH_GELOMBANG)
    x.fillStyle = WARNA_TERANG
    for (const k of gelombang.length ? kotak : []) {
      let terang = 0
      for (const g of gelombang) {
        const depan = Math.max(0, kini - g.mulai) * KECEPATAN
        const selisih = Math.hypot(k.x + SISI / 2 - g.x, k.y + SISI / 2 - g.y) - depan
        terang += Math.exp(-((selisih / TEBAL_GELOMBANG) ** 2)) * (1 - depan / JAUH_GELOMBANG) * g.kuat
      }
      if (terang < 0.03) continue
      x.globalAlpha = Math.min(1, terang)
      petak(x, k)
    }

    huruf = huruf.filter((h) => kini - h.mulai < LAMA_HURUF)
    x.font = HURUF
    x.textAlign = 'center'
    x.textBaseline = 'middle'
    for (const h of huruf) {
      const p = Math.max(0, kini - h.mulai) / LAMA_HURUF
      x.globalAlpha = Math.min(1, p * 14) * (1 - p) ** 1.4
      x.fillStyle = h.warna
      petak(x, h.kotak, 5 * Math.max(0, 1 - p * 10))
      x.fillStyle = WARNA_TULISAN
      x.fillText(h.tulisan, h.kotak.x + SISI / 2, h.kotak.y + SISI / 2 + 2)
    }
    x.globalAlpha = 1
    bingkai = gelombang.length || huruf.length ? requestAnimationFrame(gambar) : 0
  }

  // Petak berwarna hanya boleh menyala di tempat yang tidak ditimpa teks atau tombol.
  function kotakBebas() {
    const asal = wadah.getBoundingClientRect()
    const isi = [...wadah.querySelectorAll('h1, p, a, button, form, .keypad')].map((e) =>
      e.getBoundingClientRect(),
    )
    return kotak.filter((k) => {
      const kiri = k.x + asal.left
      const atas = k.y + asal.top
      return (
        k.x >= 0 &&
        k.y >= 0 &&
        kiri + SISI <= asal.right &&
        atas + SISI <= asal.bottom &&
        !isi.some(
          (r) => kiri < r.right + 4 && kiri + SISI > r.left - 4 && atas < r.bottom + 4 && atas + SISI > r.top - 4,
        )
      )
    })
  }

  function saatKetikan({ jenis, tuts, selesai }) {
    if (jenis === 'segar' || !bolehBergerak()) return
    const asal = wadah.getBoundingClientRect()
    const sumber = (wadah.querySelector('.keypad') ?? wadah).getBoundingClientRect()
    const kini = performance.now()
    gelombang.push({
      x: sumber.left - asal.left + sumber.width / 2,
      y: sumber.top - asal.top + sumber.height / 2,
      mulai: kini,
      kuat: selesai || jenis === 'tolak' ? 1 : 0.55,
    })
    const tulisan = jenis === 'tuts' && TUTS[tuts] !== HAPUS ? TUTS[tuts] : ''
    if (tulisan) {
      const terpakai = new Set(huruf.map((h) => h.kotak))
      const bebas = kotakBebas().filter((k) => !terpakai.has(k))
      const pilihan = bebas[Math.floor(Math.random() * bebas.length)]
      const warna = WARNA_KETIK[urutanWarna++ % WARNA_KETIK.length]
      if (pilihan) huruf.push({ kotak: pilihan, tulisan, warna, mulai: kini })
    }
    if (!bingkai) bingkai = requestAnimationFrame(gambar)
  }

  sesuaikan()
  const pengamat = new ResizeObserver(sesuaikan)
  pengamat.observe(wadah)
  const berhenti = dengarkan(saatKetikan)
  return () => {
    berhenti()
    pengamat.disconnect()
    cancelAnimationFrame(bingkai)
  }
}

export default function LatarTombol() {
  const kanvas = useRef(null)
  useEffect(() => siapkan(kanvas.current), [])
  return <canvas ref={kanvas} className="latar-tombol" aria-hidden="true" />
}
