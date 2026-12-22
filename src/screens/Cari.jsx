import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import KartuTiket from '../components/KartuTiket.jsx'
import StatusSync, { useKeadaanSync } from '../components/StatusSync.jsx'
import { useJudul } from '../components/useJudul.js'
import { bacaDaftar, bacaKategori } from '../data/db.js'
import { useData } from '../data/useData.js'
import { SARINGAN_KOSONG, TANPA_KATEGORI, adaFilter, saringTiket } from '../domain/cari.js'
import { urutkanKategori } from '../domain/kategori.js'
import { nggantung } from '../domain/nggantung.js'
import { PRIORITAS, STATUS } from '../domain/status.js'

const SEKALI_TAMPIL = 50
const JEDA_INGAT_MS = 200

async function ambilCari() {
  const [daftar, kategori] = await Promise.all([bacaDaftar(), bacaKategori()])
  return {
    ...daftar,
    kategori: urutkanKategori(kategori).map((k) => ({
      nilai: k.id,
      label: k.archived ? `${k.name} (diarsipkan)` : k.name,
    })),
  }
}

function Saringan({ label, nama, nilai, onPilih, opsi }) {
  return (
    <div className="kolom">
      <label className="label" htmlFor={nama}>
        {label}
      </label>
      <select id={nama} value={nilai} onChange={(e) => onPilih(nama, e.target.value)}>
        <option value="">Semua</option>
        {opsi.map((o) => (
          <option key={o.nilai} value={o.nilai}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  )
}

export default function Cari() {
  useJudul('Cari tiket')
  const pindah = useNavigate()
  const { state } = useLocation()
  const [bukaBaru] = useState(!state?.saringan)
  const [saringan, setSaringan] = useState({ ...SARINGAN_KOSONG, ...state?.saringan })
  const [batasTampil, setBatasTampil] = useState(SEKALI_TAMPIL)
  const { data, galat } = useData(ambilCari)
  const keadaan = useKeadaanSync()

  // Disimpan di riwayat browser supaya tombol kembali di HP memulihkan pencarian yang sama.
  useEffect(() => {
    const tunda = setTimeout(() => {
      // Alamat berganti lebih dulu daripada layar ini dilepas, jadi kartu yang baru diketuk bisa batal terbuka.
      if (window.location.pathname !== '/cari') return
      pindah('/cari', { replace: true, state: { saringan } })
    }, JEDA_INGAT_MS)
    return () => clearTimeout(tunda)
  }, [saringan, pindah])

  const ubah = (nama, nilai) => {
    setSaringan((lama) => ({ ...lama, [nama]: nilai }))
    setBatasTampil(SEKALI_TAMPIL)
  }

  const hasil = useMemo(() => (data ? saringTiket(data.tiket, saringan) : []), [data, saringan])
  const belumAdaTiket = data && data.tiket.length === 0
  const menungguTarikan = belumAdaTiket && !data.ditarik
  const memuat = !galat && (!data || (menungguTarikan && keadaan !== 'gagal' && keadaan !== 'offline'))
  const sekarang = Date.now()

  let pesanKosong = null
  if (menungguTarikan) pesanKosong = 'Tiket dari server belum pernah dimuat di perangkat ini.'
  else if (belumAdaTiket) pesanKosong = 'Belum ada tiket yang dicatat.'
  else if (hasil.length === 0) {
    pesanKosong = saringan.kata.trim()
      ? 'Tidak ketemu. Coba kata lain.'
      : 'Tidak ada tiket dengan filter ini.'
  }

  return (
    <div className="halaman">
      <header className="kepala-kecil">
        <Link className="tombol" to="/">
          Kembali
        </Link>
        <h1>Cari tiket</h1>
      </header>
      <main className="isi">
        <StatusSync />
        <form className="saringan" role="search" onSubmit={(e) => e.preventDefault()}>
          <div className="kolom">
            <label className="label" htmlFor="kata">
              Kata kunci
            </label>
            <input
              id="kata"
              type="search"
              enterKeyHint="search"
              autoComplete="off"
              autoFocus={bukaBaru}
              value={saringan.kata}
              onChange={(e) => ubah('kata', e.target.value)}
              aria-describedby="petunjuk-kata"
            />
            <p id="petunjuk-kata" className="petunjuk">
              Dicari di judul, catatan, dan solusi.
            </p>
          </div>
          <div className="baris-saringan">
            <Saringan label="Status" nama="status" nilai={saringan.status} onPilih={ubah} opsi={STATUS} />
            <Saringan
              label="Prioritas"
              nama="prioritas"
              nilai={saringan.prioritas}
              onPilih={ubah}
              opsi={PRIORITAS}
            />
            <Saringan
              label="Kategori"
              nama="kategori"
              nilai={saringan.kategori}
              onPilih={ubah}
              opsi={[
                ...(data?.kategori ?? []),
                { nilai: TANPA_KATEGORI, label: 'Tanpa kategori' },
              ]}
            />
          </div>
        </form>

        {galat && (
          <p className="galat" role="alert">
            Tiket tidak bisa dibaca dari perangkat ini. Muat ulang halaman.
          </p>
        )}
        <div className="baris-hasil">
          <p className="keterangan-hasil" role="status">
            {memuat && 'Memuat tiket'}
            {!memuat && !galat && (pesanKosong ?? `${hasil.length} tiket, terbaru di atas`)}
          </p>
          {adaFilter(saringan) && (
            <button
              type="button"
              className="tombol"
              onClick={() => {
                setSaringan({ ...SARINGAN_KOSONG, kata: saringan.kata })
                setBatasTampil(SEKALI_TAMPIL)
              }}
            >
              Hapus filter
            </button>
          )}
        </div>

        {hasil.length > 0 && (
          <ul className="daftar">
            {hasil.slice(0, batasTampil).map((t) => (
              <KartuTiket
                key={t.id}
                tiket={t}
                solusi
                kirim={data.kirim}
                lewatBatas={nggantung(t, data.batasHari, sekarang)}
                keadaan={{ saringan }}
              />
            ))}
          </ul>
        )}
        {hasil.length > batasTampil && (
          <button
            type="button"
            className="tombol"
            onClick={() => setBatasTampil(batasTampil + SEKALI_TAMPIL)}
          >
            Tampilkan {Math.min(SEKALI_TAMPIL, hasil.length - batasTampil)} tiket berikutnya
          </button>
        )}
      </main>
    </div>
  )
}
