import { Link } from 'react-router-dom'
import { useSesi } from '../app/sesi.jsx'
import InfoDemo from '../components/InfoDemo.jsx'
import KartuTiket from '../components/KartuTiket.jsx'
import Keypad from '../components/Keypad.jsx'
import LatarTombol from '../components/LatarTombol.jsx'
import Menu from '../components/Menu.jsx'
import NamaKetik from '../components/NamaKetik.jsx'
import StatusSync, { useKeadaanSync } from '../components/StatusSync.jsx'
import TombolJeda from '../components/TombolJeda.jsx'
import VersiBaru from '../components/VersiBaru.jsx'
import { useGerakAngka, useGerakDaftar } from '../components/useGerakDaftar.js'
import { useJudul } from '../components/useJudul.js'
import { bacaDaftar } from '../data/db.js'
import { useData } from '../data/useData.js'
import { nggantung } from '../domain/nggantung.js'
import { terbuka, urutkanBeranda } from '../domain/status.js'

export default function Beranda() {
  useJudul()
  const { pemilik } = useSesi()
  const { data, galat } = useData(bacaDaftar)
  const keadaan = useKeadaanSync()

  const daftar = data ? urutkanBeranda(data.tiket) : []
  const jumlah = daftar.length
  const sekarang = Date.now()
  const lewatBatas = new Set(
    daftar.filter((t) => nggantung(t, data.batasHari, sekarang)).map((t) => t.id),
  )
  // Tiket selesai tidak ada di daftar, padahal pesan "Gagal kirim" menyuruh mencarinya.
  const selesaiGagal = data
    ? data.tiket.filter((t) => !terbuka(t) && data.kirim.gagal.has(t.id))
    : []
  const kosong = data && jumlah === 0
  const menungguTarikan = kosong && !data.ditarik
  const memuat = !galat && (!data || (menungguTarikan && keadaan !== 'gagal' && keadaan !== 'offline'))
  // Angka baru ditampilkan setelah data server pernah masuk, supaya tidak menyebut 0 yang keliru.
  const angkaPasti = data && !menungguTarikan
  const elemenDaftar = useGerakDaftar(angkaPasti ? daftar.map((t) => t.id) : null)
  const elemenAngka = useGerakAngka(angkaPasti ? jumlah : null)

  return (
    <div className={angkaPasti && kosong ? 'halaman halaman-kosong' : 'halaman'}>
      <header className="kepala">
        <LatarTombol />
        <div className="isi-kepala">
          <div className="baris-kepala">
            <NamaKetik />
            <TombolJeda />
            <Menu />
          </div>
          <Keypad pemilik={pemilik.id} daftar={angkaPasti ? daftar : null} />
          <p className="hitungan">
            {angkaPasti && (
              <>
                <strong ref={elemenAngka}>{jumlah}</strong>{' '}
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
          <div className="baris-cari">
            <Link className="tombol-cari" to="/cari">
              Cari tiket atau solusi
            </Link>
            <Link className="tombol" to="/riwayat">
              Riwayat
            </Link>
          </div>
        </div>
      </header>

      <main className="isi">
        {__DEMO__ && <InfoDemo />}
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
          <ul className="daftar" ref={elemenDaftar}>
            {daftar.map((t) => (
              <KartuTiket
                key={t.id}
                tiket={t}
                kirim={data.kirim}
                lewatBatas={lewatBatas.has(t.id)}
              />
            ))}
          </ul>
        )}
        {selesaiGagal.length > 0 && (
          <section className="bagian-daftar">
            <h2>Sudah selesai, tapi gagal kirim</h2>
            <ul className="daftar">
              {selesaiGagal.map((t) => (
                <KartuTiket key={t.id} tiket={t} kirim={data.kirim} />
              ))}
            </ul>
          </section>
        )}
      </main>

      <div className="bilah-bawah">
        <VersiBaru />
        <nav aria-label="Aksi utama">
          <Link className="tombol-pil" to="/baru">
            Tiket baru
          </Link>
        </nav>
      </div>
    </div>
  )
}
