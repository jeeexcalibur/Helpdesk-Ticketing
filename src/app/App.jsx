import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom'
import { supabase } from '../data/supabase.js'
import GulirKeAtas from '../components/GulirKeAtas.jsx'
import Beranda from '../screens/Beranda.jsx'
import Cari from '../screens/Cari.jsx'
import DetailTiket from '../screens/DetailTiket.jsx'
import EditTiket from '../screens/EditTiket.jsx'
import Login from '../screens/Login.jsx'
import Pengaturan from '../screens/Pengaturan.jsx'
import Rekap from '../screens/Rekap.jsx'
import Riwayat from '../screens/Riwayat.jsx'
import TiketBaru from '../screens/TiketBaru.jsx'
import { PenyediaSesi, useSesi } from './sesi.jsx'

function LayarPesan({ judul, children }) {
  return (
    <main className="layar-pesan">
      <h1>{judul}</h1>
      {children}
    </main>
  )
}

function Penjaga() {
  const { pemilik, dbSiap, galatDb, sedangKeluar } = useSesi()
  if (sedangKeluar) {
    return (
      <LayarPesan judul="Sedang keluar">
        <p role="status">Menghapus data tiket dari perangkat ini.</p>
      </LayarPesan>
    )
  }
  if (!pemilik) return <Navigate to="/login" replace />
  if (galatDb) {
    return (
      <LayarPesan judul="Penyimpanan perangkat tidak bisa dibuka">
        <p>
          Tiket disimpan dulu di browser ini sebelum dikirim. Pastikan kamu tidak memakai mode
          penyamaran dan memori perangkat masih ada, lalu muat ulang.
        </p>
        <button type="button" className="tombol" onClick={() => window.location.reload()}>
          Muat ulang
        </button>
      </LayarPesan>
    )
  }
  if (!dbSiap) {
    return (
      <LayarPesan judul="Tiket saya">
        <p role="status">Memuat tiket</p>
      </LayarPesan>
    )
  }
  return <Outlet />
}

export default function App() {
  if (!supabase) {
    return (
      <LayarPesan judul="Alamat server belum diisi">
        <p>Isi VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY, lalu build ulang.</p>
      </LayarPesan>
    )
  }
  return (
    <PenyediaSesi>
      <BrowserRouter>
        <GulirKeAtas />
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route element={<Penjaga />}>
            <Route path="/" element={<Beranda />} />
            <Route path="/baru" element={<TiketBaru />} />
            <Route path="/tiket/:id" element={<DetailTiket />} />
            <Route path="/tiket/:id/edit" element={<EditTiket />} />
            <Route path="/cari" element={<Cari />} />
            <Route path="/riwayat" element={<Riwayat />} />
            <Route path="/rekap" element={<Rekap />} />
            <Route path="/pengaturan" element={<Pengaturan />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </PenyediaSesi>
  )
}
