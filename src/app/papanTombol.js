import {
  CanvasTexture,
  Color,
  DirectionalLight,
  ExtrudeGeometry,
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  Raycaster,
  SRGBColorSpace,
  Scene,
  Shape,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three'
import { JUMLAH_TOMBOL, aturTombol } from '../domain/keypad.js'
import { HAPUS, TUTS } from '../domain/ketikan.js'
import { bolehBergerak } from './gerakan.js'
import { dengarkan, tundaKetikan } from './ketik.js'
import { WARNA_KETIK } from './warnaKetik.js'

const KOLOM = 4
const BARIS = JUMLAH_TOMBOL / KOLOM
const JARAK = 1.16
const TERBENAM = -0.26
const LEBAR_PANDANG = 6.4
const TINGGI_PANDANG = 5.3
const ARAH_KAMERA = new Vector3(-2.2, 6.2, 5.2).normalize()
const PUSAT = new Vector3(0.05, -0.1, 0.34)
const JEDA_TEKAN = 130
const ASAL_SAPAAN = new Vector3(-3, 0, 2)
const JARAK_GULIR = 300
const JEDA_SETELAH_SENTUH = 1800

const WARNA_STATUS = { baru: '#FFFFFF', dikerjakan: '#8FE3FF', menunggu: '#FFD45C' }
const WARNA_KOSONG = '#3B51E8'
const WARNA_PAPAN = '#16238F'
const WARNA_ANGKA = '#141A4A'
const WARNA_ANGKA_TINGGI = '#B71C2F'
const WARNA_HURUF = '#C6CEFF'
const WARNA_TOLAK = '#FF6A52'
// Mengalikan warna tekstur: putih membiarkannya apa adanya.
const HURUF_TERANG = new Color('#FFFFFF')
const HURUF_GELAP = new Color(WARNA_ANGKA)
const HURUF = '"M PLUS Rounded 1c", sans-serif'

const melambat = (t) => 1 - (1 - t) ** 3
const melenting = (t) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2
const makinCepat = (t) => t * t
const rata = (t) => t

function kotakBulat(lebar, tinggi, radius) {
  const x = lebar / 2
  const y = tinggi / 2
  const s = new Shape()
  s.moveTo(-x + radius, -y)
  s.lineTo(x - radius, -y)
  s.quadraticCurveTo(x, -y, x, -y + radius)
  s.lineTo(x, y - radius)
  s.quadraticCurveTo(x, y, x - radius, y)
  s.lineTo(-x + radius, y)
  s.quadraticCurveTo(-x, y, -x, y - radius)
  s.lineTo(-x, -y + radius)
  s.quadraticCurveTo(-x, -y, -x + radius, -y)
  return s
}

function bentukKeycap() {
  const bentuk = new ExtrudeGeometry(kotakBulat(0.98, 0.98, 0.16), {
    depth: 0.5,
    bevelSize: 0.035,
    bevelThickness: 0.05,
    bevelSegments: 4,
    curveSegments: 8,
  })
  bentuk.rotateX(-Math.PI / 2)
  const titik = bentuk.attributes.position
  for (let i = 0; i < titik.count; i++) {
    const y = titik.getY(i)
    const susut = 1 - (0.24 * Math.max(0, y)) / 0.55
    titik.setX(i, titik.getX(i) * susut)
    titik.setZ(i, titik.getZ(i) * susut - 0.03 * y)
  }
  bentuk.computeVertexNormals()
  return bentuk
}

function buatTekstur(lukis) {
  const kanvas = document.createElement('canvas')
  kanvas.width = 256
  kanvas.height = 256
  const x = kanvas.getContext('2d')
  x.textAlign = 'center'
  x.textBaseline = 'middle'
  lukis(x)
  const tekstur = new CanvasTexture(kanvas)
  tekstur.colorSpace = SRGBColorSpace
  tekstur.anisotropy = 8
  return tekstur
}

const gambarAngka = ({ angka, tinggi }) =>
  buatTekstur((x) => {
    x.fillStyle = tinggi ? WARNA_ANGKA_TINGGI : WARNA_ANGKA
    x.font = `900 ${angka.length < 3 ? 150 : 360 / angka.length}px ${HURUF}`
    x.fillText(angka, 128, 134)
  })

const gambarHuruf = (tuts) =>
  buatTekstur((x) => {
    x.fillStyle = WARNA_HURUF
    if (tuts !== HAPUS) {
      x.font = `900 140px ${HURUF}`
      x.fillText(tuts, 128, 136)
      return
    }
    x.strokeStyle = WARNA_HURUF
    x.lineWidth = 22
    x.lineCap = 'round'
    x.lineJoin = 'round'
    x.beginPath()
    x.moveTo(196, 128)
    x.lineTo(66, 128)
    x.moveTo(112, 80)
    x.lineTo(64, 128)
    x.lineTo(112, 176)
    x.stroke()
  })

function buatPapan() {
  const gambar = new WebGLRenderer({ antialias: true, alpha: true })
  const kanvas = gambar.domElement
  gambar.shadowMap.enabled = true
  gambar.shadowMap.type = PCFShadowMap

  const dunia = new Scene()
  const kamera = new PerspectiveCamera(30, 1, 0.1, 60)
  dunia.add(new HemisphereLight('#FFFFFF', '#2B41DD', 1.9))
  const lampu = new DirectionalLight('#FFFFFF', 2.4)
  lampu.position.set(-3, 8, 5)
  lampu.castShadow = true
  lampu.shadow.mapSize.set(1024, 1024)
  lampu.shadow.radius = 4
  Object.assign(lampu.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5 })
  dunia.add(lampu)

  const alas = new Mesh(
    new ExtrudeGeometry(kotakBulat(KOLOM * JARAK + 0.4, BARIS * JARAK + 0.4, 0.3), {
      depth: 0.4,
      bevelSize: 0.06,
      bevelThickness: 0.06,
      bevelSegments: 3,
    }),
    new MeshStandardMaterial({ color: WARNA_PAPAN, roughness: 0.62 }),
  )
  alas.rotation.x = -Math.PI / 2
  alas.position.y = -0.52
  alas.receiveShadow = true
  const badanPapan = new Group()
  badanPapan.add(alas)
  dunia.add(badanPapan)

  const keycap = bentukKeycap()
  const permukaan = new PlaneGeometry(0.66, 0.66)
  const tombol = Array.from({ length: JUMLAH_TOMBOL }, (_, i) => {
    const grup = new Group()
    const badan = new Mesh(keycap, new MeshStandardMaterial({ color: WARNA_KOSONG, roughness: 0.42 }))
    badan.castShadow = true
    badan.receiveShadow = true
    const angka = new Mesh(
      permukaan,
      new MeshBasicMaterial({ transparent: true, depthWrite: false }),
    )
    angka.rotation.x = -Math.PI / 2
    angka.position.set(0, 0.556, -0.015)
    const huruf = gambarHuruf(TUTS[i])
    angka.material.map = huruf
    grup.add(badan, angka)
    grup.position.set(
      ((i % KOLOM) - (KOLOM - 1) / 2) * JARAK,
      TERBENAM,
      (Math.floor(i / KOLOM) - (BARIS - 1) / 2) * JARAK,
    )
    badanPapan.add(grup)
    return { grup, badan, angka, huruf, isi: null, tinggi: TERBENAM, tekan: 0 }
  })

  let gerak = []
  let langsung = false
  let bingkai = 0
  let sebelumnya = 0
  let wadah = null
  let pemilikKini = null
  let ids = []
  let baruDipasang = false
  let saatBuka = null
  let ditekan = null
  let digeser = false
  const miring = { x: 0, z: 0, gulir: 0 }

  function gambarBingkai(kini) {
    const selisih = Math.min(0.033, (kini - sebelumnya) / 1000)
    sebelumnya = kini
    for (const g of [...gerak]) {
      g.waktu += selisih
      if (g.waktu < 0) continue
      const p = Math.min(1, g.waktu / g.lama)
      g.ubah(g.irama(p))
      if (p < 1) continue
      gerak = gerak.filter((x) => x !== g)
      g.usai?.()
    }
    gambar.render(dunia, kamera)
    bingkai = gerak.length > 0 ? requestAnimationFrame(gambarBingkai) : 0
  }

  function segarkan() {
    if (!wadah || bingkai) return
    sebelumnya = performance.now()
    bingkai = requestAnimationFrame(gambarBingkai)
  }

  function gerakkan(tanda, lama, ubah, { irama = melambat, tunda = 0, usai } = {}) {
    gerak = gerak.filter((g) => g.tanda !== tanda)
    if (langsung || !bolehBergerak()) {
      ubah(1)
      usai?.()
    } else {
      gerak.push({ tanda, lama, ubah, irama, usai, waktu: -tunda })
    }
    segarkan()
  }

  const letakkan = (t) => {
    t.grup.position.y = t.tinggi - t.tekan
  }

  function tinggikan(t, tujuan, lama, opsi) {
    const awal = t.tinggi
    gerakkan(
      `tinggi-${tombol.indexOf(t)}`,
      lama,
      (p) => {
        t.tinggi = awal + (tujuan - awal) * p
        letakkan(t)
      },
      opsi,
    )
  }

  function rambatkan(asal, kuat, tunda = 0) {
    for (const t of tombol) {
      const jauh = t.grup.position.distanceTo(asal)
      if (t.grup.position === asal || t === ditekan) continue
      gerakkan(
        `tekan-${tombol.indexOf(t)}`,
        0.45,
        (p) => {
          t.tekan = Math.sin(p * Math.PI * 2) * kuat * (1 - p) * Math.max(0.2, 1 - jauh / 6)
          letakkan(t)
        },
        { tunda: tunda + jauh * 0.075, irama: rata, usai: () => letakkan(t) },
      )
    }
  }

  function tampilkan(t) {
    const batalWarna = `warna-${tombol.indexOf(t)}`
    gerak = gerak.filter((g) => g.tanda !== batalWarna)
    const { material } = t.angka
    if (material.map !== t.huruf) material.map.dispose()
    material.map = t.isi ? gambarAngka(t.isi) : t.huruf
    material.color.copy(HURUF_TERANG)
    t.badan.material.color.set(t.isi ? WARNA_STATUS[t.isi.status] : WARNA_KOSONG)
  }

  function munculkan(t, tunda, ikutMerambat) {
    gerakkan(`isi-${tombol.indexOf(t)}`, 0.01, () => {}, {
      tunda,
      usai() {
        tampilkan(t)
        tinggikan(t, 0, 0.5, { irama: melenting })
        if (ikutMerambat) rambatkan(t.grup.position, 0.12)
      },
    })
  }

  function benamkan(t, tunda, kuat, penerus) {
    const batalMuncul = `isi-${tombol.indexOf(t)}`
    gerak = gerak.filter((g) => g.tanda !== batalMuncul)
    tinggikan(t, TERBENAM, 0.14, {
      irama: makinCepat,
      tunda,
      usai() {
        tampilkan(t)
        rambatkan(t.grup.position, kuat)
        if (penerus) munculkan(t, 0.3, false)
      },
    })
  }

  function kedipkan(t, tunda) {
    let berganti = false
    gerakkan(
      `isi-${tombol.indexOf(t)}`,
      0.4,
      (p) => {
        t.tekan = Math.sin(p * Math.PI) * 0.3
        letakkan(t)
        if (p < 0.5 || berganti) return
        berganti = true
        tampilkan(t)
      },
      { irama: rata, tunda },
    )
  }

  const miringkan = () => {
    badanPapan.rotation.set(miring.x + miring.gulir, 0, miring.z)
  }

  function condongkan(x, z, lama, irama) {
    const awal = { ...miring }
    gerakkan(
      'miring',
      lama,
      (p) => {
        miring.x = awal.x + (x - awal.x) * p
        miring.z = awal.z + (z - awal.z) * p
        miringkan()
      },
      { irama },
    )
  }

  function tekan(t) {
    ditekan = t
    const awal = t.tekan
    const dalam = t.isi ? 0.3 : 0.16
    gerakkan(`tekan-${tombol.indexOf(t)}`, 0.07, (p) => {
      t.tekan = awal + (dalam - awal) * p
      letakkan(t)
    })
    nyalakan(t, WARNA_KETIK[urutanWarna++ % WARNA_KETIK.length], 1.3)
    condongkan(t.grup.position.z * 0.035, t.grup.position.x * -0.035, 0.12)
  }

  function lepaskan() {
    if (!ditekan) return
    const t = ditekan
    const awal = t.tekan
    ditekan = null
    gerakkan(
      `tekan-${tombol.indexOf(t)}`,
      0.35,
      (p) => {
        t.tekan = awal * (1 - p)
        letakkan(t)
      },
      { irama: melenting },
    )
    rambatkan(t.grup.position, 0.16)
    condongkan(0, 0, 0.45, melenting)
  }

  // Warna tombol berisi tiket punya arti status, jadi hanya tombol huruf yang boleh menyala.
  function nyalakan(t, warna, lama, tunda = 0) {
    if (t.isi || !bolehBergerak()) return
    const dari = new Color(warna)
    const ke = new Color(WARNA_KOSONG)
    gerakkan(
      `warna-${tombol.indexOf(t)}`,
      lama,
      (p) => {
        if (t.isi) return
        t.badan.material.color.lerpColors(dari, ke, p)
        t.angka.material.color.lerpColors(HURUF_GELAP, HURUF_TERANG, p)
      },
      { irama: makinCepat, tunda },
    )
  }

  function sapukanWarna(tunda = 0) {
    tombol.forEach((t, i) => {
      const urut = (i % KOLOM) + Math.floor(i / KOLOM)
      nyalakan(t, WARNA_KETIK[urut % WARNA_KETIK.length], 0.9, tunda + urut * 0.08)
    })
  }

  let urutanWarna = 0
  function ketuk(i) {
    const t = tombol[i]
    if (t === ditekan || !bolehBergerak()) return
    const awal = t.tekan
    gerakkan(
      `tekan-${i}`,
      0.26,
      (p) => {
        t.tekan = awal * (1 - p) + Math.sin(p * Math.PI) * 0.24
        letakkan(t)
      },
      { irama: rata },
    )
    nyalakan(t, WARNA_KETIK[urutanWarna++ % WARNA_KETIK.length], 1.3)
    const { x, z } = t.grup.position
    gerakkan(
      'miring',
      0.3,
      (p) => {
        const kuat = Math.sin(p * Math.PI) * 0.014
        badanPapan.rotation.set(miring.x + miring.gulir + z * kuat, 0, miring.z - x * kuat)
      },
      { irama: rata, usai: miringkan },
    )
  }

  function tolak() {
    if (!bolehBergerak()) return
    for (const t of tombol) nyalakan(t, WARNA_TOLAK, 0.9)
    gerakkan(
      'geleng',
      0.5,
      (p) => {
        badanPapan.position.x = Math.sin(p * Math.PI * 6) * 0.22 * (1 - p)
      },
      { irama: rata },
    )
  }

  function saatKetikan({ jenis, tuts, selesai }) {
    if (jenis === 'tuts') ketuk(tuts)
    if (jenis === 'acak') ketuk(Math.floor(Math.random() * JUMLAH_TOMBOL))
    if (jenis === 'tolak') tolak()
    if (selesai) {
      rambatkan(tombol[tuts].grup.position, 0.2, 0.2)
      sapukanWarna(0.25)
    }
  }

  function sapa(tunda) {
    if (!bolehBergerak()) return
    rambatkan(ASAL_SAPAAN, 0.36, tunda)
    sapukanWarna(tunda)
  }

  function atur(pemilik, daftar) {
    const pertama = pemilik !== pemilikKini
    if (pertama) kosongkan()
    pemilikKini = pemilik
    const isiBaru = new Map(
      daftar.map((t) => [
        t.id,
        { id: t.id, status: t.status, angka: String(t.seq ?? ''), tinggi: t.priority === 'tinggi' },
      ]),
    )
    ids = aturTombol(ids, [...isiBaru.keys()])
    // Perubahan dari layar lain baru dimainkan setelah papan sempat terlihat.
    const baruTampil = baruDipasang
    let tunda = baruTampil ? 0.35 : 0
    let berubah = false
    baruDipasang = false
    tombol.forEach((t, i) => {
      const lama = t.isi
      const baru = isiBaru.get(ids[i]) ?? null
      if (JSON.stringify(lama) === JSON.stringify(baru)) return
      t.isi = baru
      berubah = true
      if (!lama) munculkan(t, tunda, !pertama)
      else if (lama.id !== baru?.id) benamkan(t, tunda, daftar.length ? 0.24 : 0.5, baru)
      else kedipkan(t, tunda)
      tunda += 0.09
    })
    if (baruTampil && !berubah) sapa(0.2)
  }

  function selesaikanGerak() {
    langsung = true
    while (gerak.length > 0) {
      const g = gerak.shift()
      g.ubah(1)
      g.usai?.()
    }
    langsung = false
  }

  function kosongkan() {
    gerak = []
    ids = []
    for (const t of tombol) {
      Object.assign(t, { isi: null, tinggi: TERBENAM, tekan: 0 })
      tampilkan(t)
      letakkan(t)
    }
  }

  function sesuaikanUkuran() {
    const lebar = wadah?.clientWidth
    const tinggi = wadah?.clientHeight
    if (!lebar || !tinggi) return
    gambar.setPixelRatio(Math.min(devicePixelRatio, 2))
    gambar.setSize(lebar, tinggi, false)
    kamera.aspect = lebar / tinggi
    const separuh = Math.tan((kamera.fov * Math.PI) / 360)
    const jauh = Math.max(LEBAR_PANDANG / 2 / (separuh * kamera.aspect), TINGGI_PANDANG / 2 / separuh)
    kamera.position.copy(ARAH_KAMERA).multiplyScalar(jauh).add(PUSAT)
    kamera.lookAt(PUSAT)
    kamera.updateProjectionMatrix()
    // Mengubah ukuran mengosongkan kanvas, jadi digambar saat itu juga supaya tidak berkedip.
    gambar.render(dunia, kamera)
    segarkan()
  }

  const sinar = new Raycaster()
  const titik = new Vector2()
  function tombolDi(e) {
    const r = kanvas.getBoundingClientRect()
    titik.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2)
    sinar.setFromCamera(titik, kamera)
    const badan = sinar.intersectObjects(tombol.map((t) => t.badan))[0]?.object
    return tombol.find((t) => t.badan === badan)
  }

  kanvas.addEventListener('pointerdown', (e) => {
    const t = tombolDi(e)
    digeser = false
    tundaKetikan(JEDA_SETELAH_SENTUH)
    if (t) tekan(t)
  })
  kanvas.addEventListener('pointermove', (e) => {
    const t = tombolDi(e)
    if (e.pointerType === 'mouse') kanvas.style.cursor = t?.isi ? 'pointer' : ''
    if (!ditekan || !t || t === ditekan) return
    lepaskan()
    digeser = true
    tundaKetikan(JEDA_SETELAH_SENTUH)
    tekan(t)
  })
  for (const kejadian of ['pointerup', 'pointercancel', 'pointerleave']) {
    kanvas.addEventListener(kejadian, lepaskan)
  }
  kanvas.addEventListener('click', (e) => {
    const id = tombolDi(e)?.isi?.id
    if (!id || digeser) return
    setTimeout(() => saatBuka?.(id), bolehBergerak() ? JEDA_TEKAN : 0)
  })
  kanvas.addEventListener('webglcontextrestored', segarkan)
  const pengamat = new ResizeObserver(sesuaikanUkuran)

  function saatGulir() {
    miring.gulir = bolehBergerak() ? 0.24 * Math.min(1, Math.max(0, scrollY) / JARAK_GULIR) : 0
    miringkan()
    segarkan()
  }
  function saatTetikus(e) {
    if (e.pointerType !== 'mouse' || ditekan || !bolehBergerak()) return
    condongkan((e.clientY / innerHeight - 0.5) * 0.16, (0.5 - e.clientX / innerWidth) * 0.22, 0.5)
  }
  function saatTerlihat() {
    if (document.visibilityState === 'visible') sapa(0.15)
  }

  let berhentiDengar = null

  return {
    atur,
    pasang(tempat, pemilik, buka) {
      if (pemilik !== pemilikKini) {
        kosongkan()
        pemilikKini = null
      }
      wadah = tempat
      saatBuka = buka
      baruDipasang = true
      wadah.append(kanvas)
      sesuaikanUkuran()
      pengamat.observe(wadah)
      window.addEventListener('scroll', saatGulir, { passive: true })
      window.addEventListener('pointermove', saatTetikus, { passive: true })
      document.addEventListener('visibilitychange', saatTerlihat)
      berhentiDengar = dengarkan(saatKetikan)
      saatGulir()
    },
    lepas() {
      berhentiDengar?.()
      window.removeEventListener('scroll', saatGulir)
      window.removeEventListener('pointermove', saatTetikus)
      document.removeEventListener('visibilitychange', saatTerlihat)
      lepaskan()
      selesaikanGerak()
      cancelAnimationFrame(bingkai)
      bingkai = 0
      pengamat.disconnect()
      kanvas.remove()
      wadah = null
      saatBuka = null
    },
  }
}

let papan = null

// Satu papan dipakai terus, supaya beranda bisa memainkan perubahan yang dibuat di layar lain.
export async function ambilPapan() {
  await document.fonts.load(`900 40px ${HURUF}`, `0123456789${TUTS.join('')}`).catch(() => {})
  papan ??= buatPapan()
  return papan
}
