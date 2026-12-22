import { useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import FormTiket from '../components/FormTiket.jsx'
import { useJudul } from '../components/useJudul.js'
import { bacaSatuTiket, ubahTiket } from '../data/db.js'
import { useData } from '../data/useData.js'
import { perubahanTiket } from '../domain/tiket.js'

function Isi({ tiket, kembali }) {
  // Dibandingkan dengan isi saat form dibuka, supaya data yang masuk dari sinkron tidak dianggap editan.
  const [awal] = useState(tiket)
  return (
    <FormTiket
      edit
      awal={awal}
      tombol="Simpan perubahan"
      pesanGagal="Perubahan gagal disimpan di perangkat ini. Coba simpan lagi."
      onSimpan={async (isian) => {
        await ubahTiket(tiket.id, perubahanTiket(awal, isian))
        kembali()
      }}
    />
  )
}

export default function EditTiket() {
  const { id } = useParams()
  const { key, state } = useLocation()
  const pindah = useNavigate()
  const { data: tiket, galat } = useData(bacaSatuTiket, id)
  useJudul('Edit tiket')

  // Key "default" berarti halaman ini dibuka langsung, jadi tidak ada layar app untuk dimundurkan.
  const kembali = () =>
    key === 'default' ? pindah(`/tiket/${id}`, { replace: true, state }) : pindah(-1)

  return (
    <div className="halaman halaman-sempit">
      <header className="kepala-kecil">
        <button type="button" className="tombol" onClick={kembali}>
          Batal
        </button>
        <h1>Edit tiket</h1>
      </header>
      <main>
        {galat && (
          <p className="galat pesan-form" role="alert">
            Tiket tidak bisa dibaca dari perangkat ini. Muat ulang halaman.
          </p>
        )}
        {!galat && tiket === undefined && (
          <p className="keterangan" role="status">
            Memuat tiket
          </p>
        )}
        {tiket === null && (
          <p className="keterangan">
            Tiket tidak ada di perangkat ini. Kalau dibuat di perangkat lain, tunggu sampai sinkron
            selesai.
          </p>
        )}
        {tiket && <Isi key={tiket.id} tiket={tiket} kembali={kembali} />}
      </main>
    </div>
  )
}
