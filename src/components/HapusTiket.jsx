import { useRef, useState } from 'react'
import { hapusTiket } from '../data/db.js'

export default function HapusTiket({ tiketId, onTerhapus }) {
  const dialog = useRef(null)
  const [gagal, setGagal] = useState(false)

  function tanya() {
    setGagal(false)
    dialog.current.showModal()
  }

  async function hapus() {
    setGagal(false)
    try {
      await hapusTiket(tiketId)
    } catch (galat) {
      console.error(galat)
      setGagal(true)
      return
    }
    onTerhapus()
  }

  return (
    <div className="hapus-tiket">
      <button type="button" className="tombol tombol-bahaya" onClick={tanya}>
        Hapus tiket
      </button>
      <dialog
        ref={dialog}
        className="dialog"
        aria-labelledby="judul-hapus"
        aria-describedby="akibat-hapus"
      >
        <h2 id="judul-hapus">Hapus tiket ini?</h2>
        <p id="akibat-hapus">
          Tiket hilang dari daftar, rekap, dan CSV di semua perangkat, dan tidak bisa dikembalikan
          lewat app.
        </p>
        {gagal && (
          <p className="galat" role="alert">
            Tiket gagal dihapus dari perangkat ini. Coba lagi.
          </p>
        )}
        <div className="aksi-dialog">
          <button type="button" className="tombol" autoFocus onClick={() => dialog.current.close()}>
            Batal
          </button>
          <button type="button" className="tombol tombol-bahaya" onClick={hapus}>
            Ya, hapus tiket
          </button>
        </div>
      </dialog>
    </div>
  )
}
