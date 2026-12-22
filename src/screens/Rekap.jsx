import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { simpanFile } from '../app/simpanFile.js'
import KartuTiket from '../components/KartuTiket.jsx'
import StatusSync, { useKeadaanSync } from '../components/StatusSync.jsx'
import { useJudul } from '../components/useJudul.js'
import { bacaRekap } from '../data/db.js'
import { useData } from '../data/useData.js'
import { buatCsv } from '../domain/csv.js'
import { nggantung } from '../domain/nggantung.js'
import {
  daftarBulan,
  hitungRekap,
  namaBulan,
  rentangBulan,
  rentangTanggal,
  tanggalBulan,
  tiketDiRentang,
  tulisDurasi,
} from '../domain/rekap.js'
import { urutkanBeranda } from '../domain/status.js'

function Baris({ label, children }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  )
}

function Ringkasan({ data, bulan }) {
  const rekap = useMemo(() => hitungRekap(data, rentangBulan(bulan)), [data, bulan])
  return (
    <>
      <div className="angka-rekap" role="status">
        <p>
          <strong>{rekap.masuk}</strong> tiket masuk
        </p>
        <p className="angka-selesai">
          <strong>{rekap.selesai}</strong> tiket selesai
        </p>
      </div>
      <section>
        <h2>Waktu penyelesaian</h2>
        {rekap.selesai === 0 ? (
          <p className="petunjuk">Belum bisa dihitung, tidak ada tiket yang selesai di bulan ini.</p>
        ) : (
          <>
            <dl className="rincian-tiket">
              <Baris label="Median">{tulisDurasi(rekap.medianDurasi)}</Baris>
              <Baris label="Median tanpa waktu Menunggu">{tulisDurasi(rekap.medianTanpaMenunggu)}</Baris>
            </dl>
            <p className="petunjuk">
              Nilai tengah dari {rekap.selesai} tiket selesai, dihitung sejak dicatat sampai ditutup.
            </p>
          </>
        )}
      </section>
      <section>
        <h2>Tiket masuk per kategori</h2>
        {rekap.masuk === 0 ? (
          <p className="petunjuk">Tidak ada tiket masuk di bulan ini.</p>
        ) : (
          <dl className="rincian-tiket angka-rapi">
            {rekap.perKategori.map((k) => (
              <Baris key={k.label} label={k.label}>
                {k.jumlah}
              </Baris>
            ))}
          </dl>
        )}
      </section>
    </>
  )
}

function periksaRentang(awal, akhir) {
  if (!awal || !akhir) return 'Isi kedua tanggal dulu.'
  if (awal > akhir) return 'Tanggal akhir harus sama atau setelah tanggal awal.'
  return null
}

function ExportCsv({ data, bulan }) {
  const [tanggal, setTanggal] = useState(() => tanggalBulan(bulan))
  const [pesan, setPesan] = useState(null)
  const [gagal, setGagal] = useState(false)
  const salah = periksaRentang(tanggal.awal, tanggal.akhir)
  const isi = salah ? [] : tiketDiRentang(data.tiket, rentangTanggal(tanggal.awal, tanggal.akhir))

  const ubah = (e) => {
    setTanggal({ ...tanggal, [e.target.name]: e.target.value })
    setPesan(null)
    setGagal(false)
  }

  async function unduh(e) {
    e.preventDefault()
    setGagal(false)
    try {
      const nama = `tiket-${tanggal.awal}-sampai-${tanggal.akhir}.csv`
      setPesan(await simpanFile(buatCsv(isi, data.kategori), nama, 'text/csv'))
    } catch (galat) {
      console.error(galat)
      setGagal(true)
    }
  }

  return (
    <form className="kolom" onSubmit={unduh} noValidate>
      <h2>Export CSV</h2>
      <div className="baris-tanggal">
        {[
          ['awal', 'Dari tanggal'],
          ['akhir', 'Sampai tanggal'],
        ].map(([nama, label]) => (
          <div key={nama} className="kolom">
            <label className="label" htmlFor={`tanggal-${nama}`}>
              {label}
            </label>
            <input
              id={`tanggal-${nama}`}
              name={nama}
              type="date"
              max="9999-12-31"
              value={tanggal[nama]}
              onChange={ubah}
              aria-invalid={Boolean(salah)}
              aria-describedby="isi-csv"
            />
          </div>
        ))}
      </div>
      <p id="isi-csv" role="status" className={salah ? 'galat' : 'petunjuk'}>
        {salah ??
          (isi.length === 0
            ? 'Tidak ada tiket yang masuk atau selesai di rentang ini.'
            : `Berisi ${isi.length} tiket yang masuk atau selesai di rentang ini.`)}
      </p>
      <div className="baris-simpan">
        <button type="submit" className="tombol" disabled={isi.length === 0}>
          Unduh CSV
        </button>
      </div>
      <p role="status" className="wadah-status">
        {pesan}
      </p>
      {gagal && (
        <p className="galat" role="alert">
          CSV gagal dibuat di perangkat ini. Coba lagi.
        </p>
      )}
    </form>
  )
}

function MasihTerbuka({ data, bulan }) {
  const daftar = urutkanBeranda(data.tiket)
  const sekarang = Date.now()
  return (
    <section>
      <h2>Masih terbuka sekarang: {daftar.length} tiket</h2>
      <p className="petunjuk">
        {daftar.length === 0
          ? 'Semua tiket sudah selesai.'
          : 'Semua tiket yang belum selesai saat ini, dari bulan mana pun.'}
      </p>
      <ul className="daftar">
        {daftar.map((t) => (
          <KartuTiket
            key={t.id}
            tiket={t}
            kirim={data.kirim}
            lewatBatas={nggantung(t, data.batasHari, sekarang)}
            keadaan={{ asal: `/rekap?bulan=${bulan}` }}
          />
        ))}
      </ul>
    </section>
  )
}

export default function Rekap() {
  useJudul('Rekap bulanan')
  const [parameter, setParameter] = useSearchParams()
  const { data, galat } = useData(bacaRekap)
  const keadaan = useKeadaanSync()

  const terputus = keadaan === 'gagal' || keadaan === 'offline'
  // Angka baru dihitung setelah data server pernah masuk, supaya rekap tidak menyebut jumlah yang kurang.
  const siap = data?.ditarik
  const pilihan = siap ? daftarBulan(data.tiket, Date.now()) : []
  const diminta = parameter.get('bulan')
  const bulan = pilihan.includes(diminta) ? diminta : pilihan[0]

  return (
    <div className="halaman">
      <header className="kepala-kecil">
        <Link className="tombol" to="/">
          Kembali
        </Link>
        <h1>Rekap bulanan</h1>
      </header>
      <main className="isi">
        <StatusSync />
        {galat && (
          <p className="galat" role="alert">
            Tiket tidak bisa dibaca dari perangkat ini. Muat ulang halaman.
          </p>
        )}
        {!galat && !siap && (
          <p className="keterangan" role="status">
            {data && terputus
              ? 'Rekap belum bisa dihitung. Tiket dari server belum pernah dimuat di perangkat ini.'
              : 'Memuat tiket'}
          </p>
        )}
        {siap && data.tiket.length === 0 && (
          <p className="keterangan">Belum ada tiket yang dicatat, jadi belum ada yang direkap.</p>
        )}
        {siap && data.tiket.length > 0 && (
          <div className="dua-kolom">
            <div className="tumpuk">
              <div className="kolom">
                <label className="label" htmlFor="bulan">
                  Bulan
                </label>
                <select
                  id="bulan"
                  value={bulan}
                  onChange={(e) => setParameter({ bulan: e.target.value }, { replace: true })}
                >
                  {pilihan.map((b) => (
                    <option key={b} value={b}>
                      {namaBulan(b)}
                    </option>
                  ))}
                </select>
                {terputus && (
                  <p className="petunjuk">
                    Dihitung dari data di perangkat ini. Perubahan dari perangkat lain mungkin belum
                    masuk.
                  </p>
                )}
              </div>
              <Ringkasan data={data} bulan={bulan} />
              <ExportCsv key={bulan} data={data} bulan={bulan} />
            </div>
            <div className="tumpuk">
              <MasihTerbuka data={data} bulan={bulan} />
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
