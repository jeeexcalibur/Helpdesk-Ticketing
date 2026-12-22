import { useRef, useState } from 'react'
import { hapusDb } from '../data/db.js'
import { ulangContoh } from '../demo/server.js'

export default function InfoDemo() {
  const dialog = useRef(null)
  const [keadaan, setKeadaan] = useState('diam')

  async function ulang() {
    setKeadaan('jalan')
    try {
      await ulangContoh()
      await hapusDb()
      window.location.reload()
    } catch (galat) {
      console.error(galat)
      setKeadaan('gagal')
    }
  }

  return (
    <div className="pesan-sync">
      <p>Ini demo dengan tiket karangan. Perubahanmu hanya tersimpan di browser ini.</p>
      <button
        type="button"
        className="tombol"
        onClick={() => {
          setKeadaan('diam')
          dialog.current.showModal()
        }}
      >
        Ulang dari awal
      </button>
      <dialog
        ref={dialog}
        className="dialog"
        aria-labelledby="judul-ulang"
        aria-describedby="akibat-ulang"
      >
        <h2 id="judul-ulang">Ulang demo dari awal?</h2>
        <p id="akibat-ulang">Tiket dan foto yang kamu tambahkan hilang, lalu tiket contoh dibuat lagi.</p>
        {keadaan === 'gagal' && (
          <p className="galat" role="alert">
            Demo gagal diulang. Tutup tab Ticket&apos;in lain, lalu coba lagi.
          </p>
        )}
        <div className="aksi-dialog">
          <button type="button" className="tombol" autoFocus onClick={() => dialog.current.close()}>
            Batal
          </button>
          <button
            type="button"
            className="tombol tombol-bahaya"
            disabled={keadaan === 'jalan'}
            onClick={ulang}
          >
            Ya, ulang demo
          </button>
        </div>
      </dialog>
    </div>
  )
}
