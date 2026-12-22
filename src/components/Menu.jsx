import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useSesi } from '../app/sesi.jsx'
import { jumlahAntrean } from '../data/db.js'

export default function Menu() {
  const { pemilik, keluar } = useSesi()
  const [buka, setBuka] = useState(false)
  const [belumTerkirim, setBelumTerkirim] = useState(0)
  const wadah = useRef(null)
  const tombol = useRef(null)
  const dialog = useRef(null)

  useEffect(() => {
    if (!buka) return
    const saatTekan = (e) => {
      if (e.key !== 'Escape') return
      setBuka(false)
      tombol.current?.focus()
    }
    const saatKlikLuar = (e) => {
      if (!wadah.current?.contains(e.target)) setBuka(false)
    }
    document.addEventListener('keydown', saatTekan)
    document.addEventListener('pointerdown', saatKlikLuar)
    return () => {
      document.removeEventListener('keydown', saatTekan)
      document.removeEventListener('pointerdown', saatKlikLuar)
    }
  }, [buka])

  async function mintaKeluar() {
    const jumlah = await jumlahAntrean()
    if (jumlah === 0) {
      keluar()
      return
    }
    setBelumTerkirim(jumlah)
    setBuka(false)
    dialog.current.showModal()
  }

  return (
    <div className="menu" ref={wadah}>
      <button
        type="button"
        ref={tombol}
        className="tombol"
        aria-expanded={buka}
        aria-controls="isi-menu"
        onClick={() => setBuka(!buka)}
      >
        Menu
      </button>
      <div id="isi-menu" className="isi-menu" hidden={!buka}>
        <p>{pemilik?.email}</p>
        <Link className="tombol" to="/rekap">
          Rekap bulanan
        </Link>
        <Link className="tombol" to="/pengaturan">
          Pengaturan
        </Link>
        {!__DEMO__ && (
          <button type="button" className="tombol" onClick={mintaKeluar}>
            Keluar
          </button>
        )}
      </div>
      <dialog
        ref={dialog}
        className="dialog"
        aria-labelledby="judul-keluar"
        onClose={() => tombol.current?.focus()}
      >
        <h2 id="judul-keluar">Keluar sebelum terkirim?</h2>
        <p>
          {belumTerkirim} perubahan belum sampai ke server. Kalau keluar sekarang, perubahan itu
          hilang.
        </p>
        <div className="aksi-dialog">
          <button type="button" className="tombol" onClick={() => dialog.current.close()}>
            Batal
          </button>
          <button type="button" className="tombol tombol-bahaya" onClick={keluar}>
            Hapus dan keluar
          </button>
        </div>
      </dialog>
    </div>
  )
}
