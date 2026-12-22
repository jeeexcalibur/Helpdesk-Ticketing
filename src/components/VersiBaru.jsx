import { useSyncExternalStore } from 'react'
import { bacaVersiBaru, pakaiVersiBaru, saatVersiBerubah } from '../app/versi.js'

// Hanya dipasang di beranda: di layar ini tidak ada ketikan yang bisa hilang saat dimuat ulang.
export default function VersiBaru() {
  const ada = useSyncExternalStore(saatVersiBerubah, bacaVersiBaru)
  return (
    <div role="status" className="wadah-status">
      {ada && (
        <div className="pesan-sync pesan-versi">
          <p>Versi baru siap dipakai.</p>
          <button type="button" className="tombol" onClick={pakaiVersiBaru}>
            Muat ulang
          </button>
        </div>
      )}
    </div>
  )
}
