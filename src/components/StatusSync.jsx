import { useSyncExternalStore } from 'react'
import { bacaKeadaan, cobaLagi, saatKeadaanBerubah } from '../data/sync.js'

export const useKeadaanSync = () => useSyncExternalStore(saatKeadaanBerubah, bacaKeadaan)

export default function StatusSync() {
  const keadaan = useKeadaanSync()
  return (
    <div role="status" className="wadah-status">
      {keadaan === 'offline' && (
        <p className="pesan-sync">Offline, akan dikirim saat ada sinyal</p>
      )}
      {keadaan === 'gagal' && (
        <div className="pesan-sync">
          <p>Belum tersinkron. Data aman di HP ini.</p>
          <button type="button" className="tombol" onClick={cobaLagi}>
            Coba lagi
          </button>
        </div>
      )}
      {keadaan === 'ditolak' && (
        <p className="pesan-sync">
          Server menolak sebagian perubahan. Alasannya ada di tiket atau kategori bertanda Gagal
          kirim.
        </p>
      )}
    </div>
  )
}
