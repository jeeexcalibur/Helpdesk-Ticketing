import { useState } from 'react'
import { Link } from 'react-router-dom'
import KartuTiket from '../components/KartuTiket.jsx'
import StatusSync, { useKeadaanSync } from '../components/StatusSync.jsx'
import { useJudul } from '../components/useJudul.js'
import { bacaDaftar } from '../data/db.js'
import { useData } from '../data/useData.js'
import { namaBulan } from '../domain/rekap.js'
import { kelompokBulan, tiketSelesai } from '../domain/riwayat.js'

const SEKALI_TAMPIL = 50
const KEADAAN = { asal: '/riwayat' }

export default function Riwayat() {
  useJudul('Riwayat tiket')
  const [batasTampil, setBatasTampil] = useState(SEKALI_TAMPIL)
  const { data, galat } = useData(bacaDaftar)
  const keadaan = useKeadaanSync()

  const selesai = data ? tiketSelesai(data.tiket) : []
  const kosong = data && selesai.length === 0
  const menungguTarikan = kosong && !data.ditarik
  const memuat = !galat && (!data || (menungguTarikan && keadaan !== 'gagal' && keadaan !== 'offline'))

  let pesan = `${selesai.length} tiket selesai, terbaru di atas`
  if (memuat) pesan = 'Memuat tiket'
  else if (menungguTarikan) pesan = 'Tiket dari server belum pernah dimuat di perangkat ini.'
  else if (kosong) pesan = 'Belum ada tiket yang selesai.'

  return (
    <div className="halaman">
      <header className="kepala-kecil">
        <Link className="tombol" to="/">
          Kembali
        </Link>
        <h1>Riwayat tiket</h1>
      </header>
      <main className="isi">
        <StatusSync />
        {galat ? (
          <p className="galat" role="alert">
            Tiket tidak bisa dibaca dari perangkat ini. Muat ulang halaman.
          </p>
        ) : (
          <p className="keterangan-hasil" role="status">
            {pesan}
          </p>
        )}
        {kelompokBulan(selesai.slice(0, batasTampil)).map(({ bulan, tiket }) => (
          <section key={bulan} className="bagian-daftar">
            <h2>{namaBulan(bulan)}</h2>
            <ul className="daftar">
              {tiket.map((t) => (
                <KartuTiket
                  key={t.id}
                  tiket={t}
                  kirim={data.kirim}
                  solusi
                  waktuSelesai
                  keadaan={KEADAAN}
                />
              ))}
            </ul>
          </section>
        ))}
        {selesai.length > batasTampil && (
          <button
            type="button"
            className="tombol"
            onClick={() => setBatasTampil(batasTampil + SEKALI_TAMPIL)}
          >
            Tampilkan {Math.min(SEKALI_TAMPIL, selesai.length - batasTampil)} tiket berikutnya
          </button>
        )}
      </main>
    </div>
  )
}
