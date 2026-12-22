import { Link } from 'react-router-dom'
import { umurHari } from '../domain/nggantung.js'
import { labelStatus, nomorTiket } from '../domain/status.js'
import { waktu } from './waktu.js'

export default function KartuTiket({
  tiket,
  kirim,
  lewatBatas,
  solusi = false,
  waktuSelesai = false,
  keadaan,
}) {
  const status = labelStatus(tiket.status)
  const rincian = [waktuSelesai ? `${status} ${waktu(tiket.closed_at)}` : status, tiket.location]
    .filter(Boolean)
    .join(' · ')
  return (
    <li>
      <Link className="kartu" to={`/tiket/${tiket.id}`} state={keadaan}>
        <span className="baris-atas">
          <span className="nomor">{nomorTiket(tiket.seq)}</span>
          {kirim.gagal.has(tiket.id) && <span className="teks-bahaya">Gagal kirim</span>}
          {tiket.seq != null && kirim.antre.has(tiket.id) && <span>Belum sinkron</span>}
          {tiket.priority === 'tinggi' && <span className="teks-bahaya">Prioritas tinggi</span>}
        </span>
        <span className="judul-kartu">{tiket.title}</span>
        <span className="rincian">
          <span className={tiket.status === 'menunggu' ? 'teks-menunggu' : undefined}>{rincian}</span>
          {lewatBatas && (
            <span className="teks-menunggu"> · sudah {umurHari(tiket, Date.now())} hari</span>
          )}
        </span>
        {solusi && tiket.solution && <span className="cuplikan">Solusi: {tiket.solution}</span>}
      </Link>
    </li>
  )
}
