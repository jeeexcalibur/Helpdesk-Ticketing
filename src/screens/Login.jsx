import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { useSesi } from '../app/sesi.jsx'
import { pancarkan, tundaKetikan } from '../app/ketik.js'
import Keypad from '../components/Keypad.jsx'
import LatarTombol from '../components/LatarTombol.jsx'
import NamaKetik from '../components/NamaKetik.jsx'
import TombolJeda from '../components/TombolJeda.jsx'
import { useJudul } from '../components/useJudul.js'
import { supabase } from '../data/supabase.js'

const TANPA_TIKET = []
const JEDA_SETELAH_MENGETIK = 2500

function pesanGalat(galat) {
  if (galat.code === 'invalid_credentials') return 'Email atau password salah.'
  if (galat.code === 'email_not_confirmed') {
    return 'Email ini belum dikonfirmasi. Konfirmasi dulu di dashboard Supabase.'
  }
  if (galat.status === 429) return 'Terlalu banyak percobaan. Tunggu sebentar, lalu coba lagi.'
  if (!galat.status || galat.status >= 500) {
    return 'Server tidak bisa dihubungi. Cek sinyal, lalu coba lagi.'
  }
  return `Belum bisa masuk. Jawaban server: ${galat.message}`
}

export default function Login() {
  useJudul('Masuk')
  const { pemilik, sesiHabis } = useSesi()
  const [memeriksa, setMemeriksa] = useState(false)
  const [galat, setGalat] = useState(null)

  if (pemilik) return <Navigate to="/" replace />

  async function masuk(e) {
    e.preventDefault()
    const isian = new FormData(e.currentTarget)
    setMemeriksa(true)
    setGalat(null)
    const { error } = await supabase.auth.signInWithPassword({
      email: isian.get('email').trim(),
      password: isian.get('password'),
    })
    if (error) {
      setGalat(pesanGalat(error))
      pancarkan({ jenis: 'tolak' })
      setMemeriksa(false)
    }
  }

  // Tombol yang bergerak dipilih acak, supaya papan tidak membocorkan isi password.
  function ikutMengetik() {
    tundaKetikan(JEDA_SETELAH_MENGETIK)
    pancarkan({ jenis: 'acak' })
  }

  return (
    <main className="login">
      <LatarTombol />
      <header className="login-kepala">
        <Keypad pemilik={null} daftar={TANPA_TIKET} />
        <NamaKetik />
        <p>Masuk untuk membuka catatan kerjaanmu.</p>
      </header>
      <form className="formulir" onSubmit={masuk} onInput={ikutMengetik}>
        {sesiHabis && !galat && (
          <p className="pesan-sync" role="status">
            Sesi berakhir. Masuk lagi, tiket di perangkat ini masih tersimpan.
          </p>
        )}
        <div className="kolom">
          <label className="label" htmlFor="email">
            Email
          </label>
          <input id="email" name="email" type="email" autoComplete="username" required />
        </div>
        <div className="kolom">
          <label className="label" htmlFor="password">
            Password
          </label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
          />
        </div>
        {galat && (
          <p className="galat" role="alert">
            {galat}
          </p>
        )}
        <button type="submit" className="tombol tombol-utama" disabled={memeriksa}>
          {memeriksa ? 'Memeriksa' : 'Masuk'}
        </button>
      </form>
      <TombolJeda />
    </main>
  )
}
