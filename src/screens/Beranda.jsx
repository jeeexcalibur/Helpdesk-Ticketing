import { Link } from 'react-router-dom'
import KartuTiket from '../components/KartuTiket.jsx'
import Menu from '../components/Menu.jsx'
import StatusSync, { useKeadaanSync } from '../components/StatusSync.jsx'
import { useJudul } from '../components/useJudul.js'
import { bacaDaftar } from '../data/db.js'
import { useData } from '../data/useData.js'
import { nggantung } from '../domain/nggantung.js'
import { urutkanBeranda } from '../domain/status.js'

export default function Beranda() {
  useJudul('Tiket saya')
  const { data, galat } = useData(bacaDaftar)
  const keadaan = useKeadaanSync()

  const daftar = data ? urutkanBeranda(data.tiket) : []
  const jumlah = daftar.length
  const sekarang = Date.now()
  const lewatBatas = new Set(
    daftar.filter((t) => nggantung(t, data.batasHari, sekarang)).map((t) => t.id),
  )
  const kosong = data && jumlah === 0
  const menungguTarikan = kosong && !data.ditarik
  const memuat = !galat && (!data || (menungguTarikan && keadaan !== 'gagal' && keadaan !== 'offline'))
  // Angka baru ditampilkan setelah data server pernah masuk, supaya tidak menyebut 0 yang keliru.
  const angkaPasti = data && !menungguTarikan

  return (
    <div className="halaman">
      <header className="kepala">
        <div className="isi-kepala">
          <div className="baris-kepala">
            <h1>Tiket saya</h1>
            <Menu />
          </div>
          <p className="hitungan">
            {angkaPasti && (
              <>
                <strong>{jumlah}</strong>{' '}
                <span>
                  tiket terbuka
                  {jumlah > 0 && (
                    <span className="hitungan-lewat">
                      {lewatBatas.size === 0 ? 'belum ada yang' : lewatBatas.size} lewat {data.batasHari}{' '}
                      hari
                    </span>
                  )}
                </span>
              </>
            )}
          </p>
          <Link className="tombol-cari" to="/cari">
            Cari tiket atau solusi
          </Link>
        </div>
      </header>

      <main className="isi">
        <StatusSync />
        {galat && (
          <p className="galat" role="alert">
            Tiket tidak bisa dibaca dari perangkat ini. Muat ulang halaman.
          </p>
        )}
        {memuat && (
          <p className="keterangan" role="status">
            Memuat tiket
          </p>
        )}
        {kosong && !memuat && (
          <p className="keterangan">
            {menungguTarikan
              ? 'Tiket dari server belum pernah dimuat di perangkat ini. Kamu tetap bisa mencatat tiket baru.'
              : 'Belum ada tiket terbuka.'}
          </p>
        )}
        {jumlah > 0 && (
          <ul className="daftar">
            {daftar.map((t) => (
              <KartuTiket
                key={t.id}
                tiket={t}
                gagal={data.gagalKirim.has(t.id)}
                lewatBatas={lewatBatas.has(t.id)}
              />
            ))}
          </ul>
        )}
      </main>

      <nav className="bilah-bawah" aria-label="Aksi utama">
        <Link className="tombol-pil" to="/baru">
          Tiket baru
        </Link>
      </nav>
    </div>
  )
}
