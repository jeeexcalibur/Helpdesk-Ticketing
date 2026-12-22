import { Link } from 'react-router-dom'
import Menu from '../components/Menu.jsx'
import StatusSync, { useKeadaanSync } from '../components/StatusSync.jsx'
import { useJudul } from '../components/useJudul.js'
import { bacaOutbox, bacaTiket, pernahDitarik } from '../data/db.js'
import { useData } from '../data/useData.js'
import { labelStatus, nomorTiket, urutkanBeranda } from '../domain/status.js'

async function ambilBeranda() {
  const [tiket, outbox, ditarik] = await Promise.all([bacaTiket(), bacaOutbox(), pernahDitarik()])
  return {
    daftar: urutkanBeranda(tiket),
    gagalKirim: new Set(outbox.filter((op) => op.galat).map((op) => op.tiketId)),
    ditarik,
  }
}

function KartuTiket({ tiket, gagal }) {
  const rincian = [labelStatus(tiket.status), tiket.location].filter(Boolean).join(' · ')
  return (
    <li>
      <Link className="kartu" to={`/tiket/${tiket.id}`}>
        <span className="baris-atas">
          <span className="nomor">{nomorTiket(tiket.seq)}</span>
          {gagal && <span className="teks-bahaya">Gagal kirim</span>}
          {tiket.priority === 'tinggi' && <span className="teks-bahaya">Prioritas tinggi</span>}
        </span>
        <span className="judul-kartu">{tiket.title}</span>
        <span className={tiket.status === 'menunggu' ? 'rincian menunggu' : 'rincian'}>
          {rincian}
        </span>
      </Link>
    </li>
  )
}

export default function Beranda() {
  useJudul('Tiket saya')
  const { data, galat } = useData(ambilBeranda)
  const keadaan = useKeadaanSync()

  const jumlah = data?.daftar.length ?? 0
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
                <strong>{jumlah}</strong> <span>tiket terbuka</span>
              </>
            )}
          </p>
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
            {data.daftar.map((t) => (
              <KartuTiket key={t.id} tiket={t} gagal={data.gagalKirim.has(t.id)} />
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
