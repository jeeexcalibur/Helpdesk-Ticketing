import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { PILIHAN_ANIMASI, bacaAnimasi, perangkatMengurangi, simpanAnimasi } from '../app/gerakan.js'
import Backup from '../components/Backup.jsx'
import StatusSync from '../components/StatusSync.jsx'
import { useJudul } from '../components/useJudul.js'
import {
  bacaBatasHari,
  bacaKategori,
  bacaOutbox,
  pernahDitarik,
  simpanBatasHari,
  simpanKategori,
} from '../data/db.js'
import { useData } from '../data/useData.js'
import { periksaNamaKategori, urutkanKategori } from '../domain/kategori.js'
import { BATAS_HARI_MAKS, bacaIsianBatasHari } from '../domain/nggantung.js'

const GAGAL_SIMPAN = 'Gagal disimpan di perangkat ini. Coba lagi.'

async function ambilPengaturan() {
  const [batasHari, kategori, outbox, ditarik] = await Promise.all([
    bacaBatasHari(),
    bacaKategori(),
    bacaOutbox(),
    pernahDitarik(),
  ])
  const galat = new Map(outbox.filter((op) => op.kategoriId && op.galat).map((op) => [op.kategoriId, op.galat]))
  return { batasHari, kategori: urutkanKategori(kategori), galat, ditarik }
}

function Animasi() {
  const [nilai, setNilai] = useState(bacaAnimasi)
  const [gagal, setGagal] = useState(false)

  function pilih(e) {
    try {
      simpanAnimasi(e.target.value)
      setNilai(e.target.value)
      setGagal(false)
    } catch (sebab) {
      console.error(sebab)
      setGagal(true)
    }
  }

  return (
    <div className="kolom">
      <label className="label" htmlFor="animasi">
        Gerakan di app
      </label>
      <select id="animasi" value={nilai} onChange={pilih} aria-describedby="petunjuk-animasi">
        {PILIHAN_ANIMASI.map((p) => (
          <option key={p.nilai} value={p.nilai}>
            {p.label}
          </option>
        ))}
      </select>
      <p id="petunjuk-animasi" className="petunjuk">
        {nilai === 'ikut' && perangkatMengurangi()
          ? 'Perangkat ini meminta animasi dikurangi, jadi animasi di app mati. Pilih "Selalu nyala" kalau tetap mau melihatnya.'
          : 'Berlaku di perangkat ini saja.'}
      </p>
      {gagal && (
        <p className="galat" role="alert">
          {GAGAL_SIMPAN}
        </p>
      )}
    </div>
  )
}

function BatasHari({ batasHari }) {
  const [draf, setDraf] = useState(null)
  const [pesan, setPesan] = useState(null)
  const [galat, setGalat] = useState(null)
  const nilai = draf ?? String(batasHari)

  async function simpan(e) {
    e.preventDefault()
    const hari = bacaIsianBatasHari(nilai)
    if (hari === null) {
      setGalat(`Isi angka bulat 1 sampai ${BATAS_HARI_MAKS}.`)
      document.getElementById('batas-hari').focus()
      return
    }
    try {
      await simpanBatasHari(hari)
      setDraf(null)
      setPesan('Batas hari tersimpan.')
    } catch (sebab) {
      console.error(sebab)
      setGalat(GAGAL_SIMPAN)
    }
  }

  return (
    <form className="kolom" onSubmit={simpan} noValidate>
      <label className="label" htmlFor="batas-hari">
        Batas hari
      </label>
      <div className="baris-simpan">
        <input
          id="batas-hari"
          className="isian-angka"
          inputMode="numeric"
          autoComplete="off"
          value={nilai}
          onChange={(e) => {
            setDraf(e.target.value)
            setGalat(null)
            setPesan(null)
          }}
          aria-invalid={Boolean(galat)}
          aria-describedby="petunjuk-batas"
        />
        <button type="submit" className="tombol" disabled={nilai === String(batasHari)}>
          Simpan batas
        </button>
        <span role="status">{pesan}</span>
      </div>
      {galat && (
        <p className="galat" role="alert">
          {galat}
        </p>
      )}
      <p id="petunjuk-batas" className="petunjuk">
        Tiket terbuka yang umurnya lewat batas ini ditandai di beranda. Berlaku di perangkat ini saja.
      </p>
    </form>
  )
}

function FormNama({ id, label, awal = '', daftar, idSendiri = null, tombol, onSimpan, onBatal }) {
  const [nama, setNama] = useState(awal)
  const [galat, setGalat] = useState(null)

  async function simpan(e) {
    e.preventDefault()
    const salah = periksaNamaKategori(nama, daftar, idSendiri)
    if (salah) {
      setGalat(salah)
      document.getElementById(id).focus()
      return
    }
    try {
      await onSimpan(nama.trim())
      setNama(awal)
    } catch (sebab) {
      console.error(sebab)
      setGalat(GAGAL_SIMPAN)
    }
  }

  return (
    <form
      className="kolom form-nama"
      onSubmit={simpan}
      onKeyDown={(e) => e.key === 'Escape' && onBatal?.()}
      noValidate
    >
      <label className="label" htmlFor={id}>
        {label}
      </label>
      <input
        id={id}
        value={nama}
        autoFocus={Boolean(onBatal)}
        autoComplete="off"
        onChange={(e) => {
          setNama(e.target.value)
          setGalat(null)
        }}
        aria-invalid={Boolean(galat)}
        aria-describedby={galat ? `galat-${id}` : undefined}
      />
      {galat && (
        <p id={`galat-${id}`} className="galat" role="alert">
          {galat}
        </p>
      )}
      <div className="baris-simpan">
        <button type="submit" className="tombol">
          {tombol}
        </button>
        {onBatal && (
          <button type="button" className="tombol" onClick={onBatal}>
            Batal
          </button>
        )}
      </div>
    </form>
  )
}

function Kategori({ kategori, galatKirim }) {
  const [diedit, setDiedit] = useState(null)
  const [pesan, setPesan] = useState(null)
  const [gagal, setGagal] = useState(false)
  const judul = useRef(null)
  const aktif = kategori.filter((k) => !k.archived)
  const arsip = kategori.filter((k) => k.archived)

  function tutupEdit(id) {
    setDiedit(null)
    requestAnimationFrame(() => document.getElementById(`ubah-${id}`)?.focus())
  }

  async function pindahArsip(k, archived) {
    setGagal(false)
    try {
      await simpanKategori({ id: k.id, archived })
      setPesan(archived ? `${k.name} diarsipkan.` : `${k.name} aktif lagi.`)
      judul.current?.focus()
    } catch (sebab) {
      console.error(sebab)
      setGagal(true)
    }
  }

  const alasan = (k) =>
    galatKirim.has(k.id) && (
      <p className="galat">
        Gagal kirim. {galatKirim.get(k.id)}
      </p>
    )

  return (
    <section>
      <h2 ref={judul} tabIndex={-1}>
        Kategori
      </h2>
      <p className="petunjuk">
        Kategori di arsip tidak ditawarkan untuk tiket baru. Tiket lama tetap memakainya.
      </p>
      <p role="status" className="wadah-status">
        {pesan}
      </p>
      {gagal && (
        <p className="galat" role="alert">
          {GAGAL_SIMPAN}
        </p>
      )}
      <ul className="daftar-kategori">
        {aktif.map((k) => (
          <li key={k.id}>
            {diedit === k.id ? (
              <FormNama
                id={`nama-${k.id}`}
                label={`Nama baru untuk ${k.name}`}
                awal={k.name}
                daftar={kategori}
                idSendiri={k.id}
                tombol="Simpan nama"
                onBatal={() => tutupEdit(k.id)}
                onSimpan={async (name) => {
                  if (name !== k.name) await simpanKategori({ id: k.id, name })
                  setPesan(name === k.name ? null : `${k.name} diganti menjadi ${name}.`)
                  tutupEdit(k.id)
                }}
              />
            ) : (
              <>
                <span className="nama-kategori">{k.name}</span>
                <button
                  id={`ubah-${k.id}`}
                  type="button"
                  className="tombol"
                  aria-label={`Ubah nama ${k.name}`}
                  onClick={() => setDiedit(k.id)}
                >
                  Ubah
                </button>
                <button
                  type="button"
                  className="tombol"
                  aria-label={`Arsipkan ${k.name}`}
                  onClick={() => pindahArsip(k, true)}
                >
                  Arsipkan
                </button>
                {alasan(k)}
              </>
            )}
          </li>
        ))}
      </ul>

      <FormNama
        id="kategori-baru"
        label="Tambah kategori"
        daftar={kategori}
        tombol="Tambah"
        onSimpan={async (name) => {
          await simpanKategori({ name })
          setPesan(`${name} ditambahkan.`)
        }}
      />

      {arsip.length > 0 && (
        <>
          <h3>Arsip</h3>
          <ul className="daftar-kategori">
            {arsip.map((k) => (
              <li key={k.id}>
                <span className="nama-kategori">{k.name}</span>
                <button
                  type="button"
                  className="tombol"
                  aria-label={`Aktifkan lagi ${k.name}`}
                  onClick={() => pindahArsip(k, false)}
                >
                  Aktifkan lagi
                </button>
                {alasan(k)}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}

export default function Pengaturan() {
  useJudul('Pengaturan')
  const { data, galat } = useData(ambilPengaturan)

  return (
    <div className="halaman halaman-sempit">
      <header className="kepala-kecil">
        <Link className="tombol" to="/">
          Kembali
        </Link>
        <h1>Pengaturan</h1>
      </header>
      <main className="isi">
        <StatusSync />
        {galat && (
          <p className="galat" role="alert">
            Pengaturan tidak bisa dibaca dari perangkat ini. Muat ulang halaman.
          </p>
        )}
        {!galat && !data && (
          <p className="keterangan" role="status">
            Memuat pengaturan
          </p>
        )}
        {data && (
          <div className="tumpuk">
            <section>
              <h2>Tiket nggantung</h2>
              <BatasHari batasHari={data.batasHari} />
            </section>
            <section>
              <h2>Animasi</h2>
              <Animasi />
            </section>
            {data.ditarik ? (
              <Kategori kategori={data.kategori} galatKirim={data.galat} />
            ) : (
              <section>
                <h2>Kategori</h2>
                <p className="petunjuk">
                  Kategori belum termuat dari server. Buka lagi setelah sinkron selesai.
                </p>
              </section>
            )}
            <Backup />
          </div>
        )}
      </main>
    </div>
  )
}
