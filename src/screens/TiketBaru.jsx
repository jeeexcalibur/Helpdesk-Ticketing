import { Link, useNavigate } from 'react-router-dom'
import FormTiket from '../components/FormTiket.jsx'
import { useJudul } from '../components/useJudul.js'
import { buatTiket } from '../data/db.js'

const KOSONG = {
  title: '',
  category_id: null,
  priority: 'normal',
  location: '',
  reporter: '',
  note: '',
}

export default function TiketBaru() {
  useJudul('Tiket baru')
  const pindah = useNavigate()

  async function simpan(isian) {
    await buatTiket(isian)
    pindah('/', { replace: true })
  }

  return (
    <div className="halaman halaman-sempit">
      <header className="kepala-kecil">
        <Link className="tombol" to="/">
          Batal
        </Link>
        <h1>Tiket baru</h1>
      </header>
      <main>
        <FormTiket
          awal={KOSONG}
          tombol="Simpan tiket"
          pesanGagal="Tiket gagal disimpan di perangkat ini. Coba simpan lagi."
          onSimpan={simpan}
        />
      </main>
    </div>
  )
}
