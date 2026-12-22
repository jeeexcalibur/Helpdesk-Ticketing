import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import FotoTiket from '../components/FotoTiket.jsx'
import HapusTiket from '../components/HapusTiket.jsx'
import StatusSync from '../components/StatusSync.jsx'
import { useJudul } from '../components/useJudul.js'
import { waktu } from '../components/waktu.js'
import { bacaDetail, simpanSolusi, ubahStatus } from '../data/db.js'
import { cobaLagi } from '../data/sync.js'
import { useData } from '../data/useData.js'
import { STATUS, labelPrioritas, labelStatus, nomorTiket } from '../domain/status.js'

function Solusi({ tiket }) {
  const [draf, setDraf] = useState(null)
  const [pesan, setPesan] = useState(null)
  const nilai = draf ?? tiket.solution
  const berubah = nilai !== tiket.solution

  const terbaru = useRef(null)
  useEffect(() => {
    terbaru.current = berubah ? nilai : null
  })

  // Draf ikut tersimpan saat pindah layar atau app ditutup dari HP.
  useEffect(() => {
    const simpanDraf = () => {
      if (terbaru.current === null) return
      simpanSolusi(tiket.id, terbaru.current).catch(console.error)
      terbaru.current = null
    }
    const saatSembunyi = () => {
      if (document.visibilityState === 'hidden') simpanDraf()
    }
    document.addEventListener('visibilitychange', saatSembunyi)
    return () => {
      document.removeEventListener('visibilitychange', saatSembunyi)
      simpanDraf()
    }
  }, [tiket.id])

  async function simpan(e) {
    e.preventDefault()
    try {
      await simpanSolusi(tiket.id, nilai)
      setDraf(null)
      setPesan('Solusi tersimpan.')
    } catch (e) {
      console.error(e)
      setPesan('Solusi gagal disimpan di perangkat ini. Coba lagi.')
    }
  }

  return (
    <form className="kolom" onSubmit={simpan}>
      <label className="label" htmlFor="solusi">
        Solusi
      </label>
      <textarea
        id="solusi"
        rows={5}
        value={nilai}
        onChange={(e) => {
          setDraf(e.target.value)
          setPesan(null)
        }}
        aria-describedby="petunjuk-solusi"
      />
      <p id="petunjuk-solusi" className="petunjuk">
        Jangan tulis password, PIN, atau data nasabah.
      </p>
      <div className="baris-simpan">
        <button type="submit" className="tombol tombol-utama" disabled={!berubah}>
          Simpan solusi
        </button>
        <span role="status">{pesan}</span>
      </div>
    </form>
  )
}

// Di Windows, panah dan huruf mengganti nilai tanpa membuka daftar, jadi status yang cuma dilewati ikut tercatat.
function bukaDaftar(e) {
  const mengganti = /^(Arrow|Home|End|Page)/.test(e.key) || (e.key.length === 1 && e.key !== ' ')
  if (!mengganti || e.altKey || e.ctrlKey || e.metaKey) return
  e.preventDefault()
  e.currentTarget.showPicker?.()
}

function Isi({ detail, onTerhapus }) {
  const { tiket, riwayat, kategori, foto, galat, antre } = detail
  const [galatStatus, setGalatStatus] = useState(false)
  useJudul(tiket.title)

  async function pilihStatus(status) {
    setGalatStatus(false)
    try {
      await ubahStatus(tiket.id, status)
    } catch (e) {
      console.error(e)
      setGalatStatus(true)
    }
  }

  const rincian = [
    ['Prioritas', labelPrioritas(tiket.priority)],
    ['Kategori', kategori?.name],
    ['Lokasi', tiket.location],
    ['Pelapor', tiket.reporter],
    ['Dibuat', waktu(tiket.created_at)],
    ['Selesai', tiket.closed_at && waktu(tiket.closed_at)],
  ].filter(([, nilai]) => nilai)

  return (
    <>
      <div className="judul-detail">
        <p className="nomor">
          {nomorTiket(tiket.seq)}
          {tiket.seq != null && antre && ' · Belum sinkron'}
        </p>
        <h1>{tiket.title}</h1>
      </div>

      {galat && (
        <div className="pesan-sync" role="alert">
          <p>
            <strong className="teks-bahaya">Gagal kirim.</strong> Jawaban server: {galat}
          </p>
          <button type="button" className="tombol" onClick={cobaLagi}>
            Kirim ulang
          </button>
        </div>
      )}

      <div className="dua-kolom">
        <div className="tumpuk">
          <div className="kolom">
            <label className="label" htmlFor="status">
              Status
            </label>
            <select
              id="status"
              value={tiket.status}
              onChange={(e) => pilihStatus(e.target.value)}
              onKeyDown={bukaDaftar}
            >
              {STATUS.map((s) => (
                <option key={s.nilai} value={s.nilai}>
                  {s.label}
                </option>
              ))}
            </select>
            {galatStatus && (
              <p className="galat" role="alert">
                Status gagal disimpan di perangkat ini. Coba lagi.
              </p>
            )}
          </div>
          <Solusi tiket={tiket} />
          <FotoTiket tiketId={tiket.id} daftar={foto} />
        </div>

        <div className="tumpuk">
          {tiket.note && (
            <section>
              <h2>Catatan</h2>
              <p className="teks-bebas">{tiket.note}</p>
            </section>
          )}
          <section>
            <h2>Rincian</h2>
            <dl className="rincian-tiket">
              {rincian.map(([nama, nilai]) => (
                <div key={nama}>
                  <dt>{nama}</dt>
                  <dd>{nilai}</dd>
                </div>
              ))}
            </dl>
          </section>
          <section>
            <h2>Riwayat status</h2>
            {riwayat.length === 0 ? (
              <p className="petunjuk">Riwayat belum termuat dari server.</p>
            ) : (
              <ol className="riwayat">
                {riwayat.map((r) => (
                  <li key={r.id}>
                    <span>{labelStatus(r.status)}</span>
                    <time dateTime={r.changed_at}>{waktu(r.changed_at)}</time>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>
      </div>

      <HapusTiket tiketId={tiket.id} onTerhapus={onTerhapus} />
    </>
  )
}

export default function DetailTiket() {
  const { id } = useParams()
  const { state } = useLocation()
  const { data, galat } = useData(bacaDetail, id)
  const navigate = useNavigate()
  const asal = state?.saringan ? '/cari' : (state?.asal ?? '/')

  return (
    <div className="halaman">
      <header className="kepala-kecil">
        <Link className="tombol" to={asal} state={state}>
          Kembali
        </Link>
        {data && (
          <Link className="tombol" to={`/tiket/${id}/edit`} state={state}>
            Edit tiket
          </Link>
        )}
      </header>
      <main className="isi">
        <StatusSync />
        {galat && (
          <p className="galat" role="alert">
            Tiket tidak bisa dibaca dari perangkat ini. Muat ulang halaman.
          </p>
        )}
        {!galat && data === undefined && <p role="status">Memuat tiket</p>}
        {data === null && (
          <>
            <h1>Tiket tidak ada di perangkat ini</h1>
            <p className="keterangan">
              Mungkin sudah dihapus. Kalau baru dibuat di perangkat lain, tunggu sampai sinkron
              selesai.
            </p>
          </>
        )}
        {data && (
          <Isi
            key={data.tiket.id}
            detail={data}
            onTerhapus={() => navigate(asal, { state, replace: true })}
          />
        )}
      </main>
    </div>
  )
}
