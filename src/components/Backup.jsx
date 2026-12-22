import { useEffect, useRef, useState } from 'react'
import { simpanFile } from '../app/simpanFile.js'
import { tulisUkuran } from '../domain/backup.js'

function Kelengkapan({ hasil }) {
  const { foto, dataTerbaru, lengkap, belumTerkirim, tiket, blob, nama } = hasil
  return (
    <>
      {lengkap ? (
        <p className="label">Backup siap dan lengkap.</p>
      ) : (
        <>
          <p className="teks-menunggu">Backup ini belum lengkap.</p>
          <ul className="daftar-alasan">
            {!dataTerbaru && (
              <li>
                Data terbaru dari server tidak bisa diambil. Perubahan dari perangkat lain mungkin tidak
                ikut.
              </li>
            )}
            {foto.gagal > 0 && (
              <li>
                {foto.gagal} dari {foto.total} foto gagal diunduh.
              </li>
            )}
            {foto.hilang > 0 && <li>{foto.hilang} foto tidak ada lagi di server.</li>}
          </ul>
        </>
      )}
      <p>
        {tiket} tiket dan {foto.ikut} foto, {tulisUkuran(blob.size)}.
      </p>
      {belumTerkirim > 0 && (
        <p>{belumTerkirim} perubahan belum sampai ke server, tapi sudah ikut di file ini.</p>
      )}
      <p className="petunjuk">{nama}</p>
    </>
  )
}

export default function Backup() {
  const [kemajuan, setKemajuan] = useState(null)
  const [hasil, setHasil] = useState(null)
  const [gagal, setGagal] = useState(false)
  const [pesan, setPesan] = useState(null)
  const kendali = useRef(null)
  const judul = useRef(null)
  const tampilan = kemajuan ? 'jalan' : hasil ? 'siap' : 'awal'

  useEffect(() => () => kendali.current?.abort(), [])

  // Tombol yang baru ditekan ikut hilang saat tampilan berganti, jadi fokus keyboard dipindah ke judul.
  const sebelumnya = useRef(tampilan)
  useEffect(() => {
    if (sebelumnya.current === tampilan) return
    sebelumnya.current = tampilan
    if (document.activeElement === document.body) judul.current?.focus()
  }, [tampilan])

  async function siapkan() {
    const ini = new AbortController()
    kendali.current = ini
    setHasil(null)
    setGagal(false)
    setPesan(null)
    setKemajuan({ tahap: 'data' })
    try {
      const { buatBackup } = await import('../data/backup.js')
      const baru = await buatBackup(ini.signal, (k) => !ini.signal.aborted && setKemajuan(k))
      if (!ini.signal.aborted) setHasil(baru)
    } catch (galat) {
      if (ini.signal.aborted) return
      console.error(galat)
      setGagal(true)
    }
    if (!ini.signal.aborted) setKemajuan(null)
  }

  function batalkan() {
    kendali.current.abort()
    setKemajuan(null)
    setPesan('Backup dibatalkan.')
  }

  async function simpan() {
    setPesan(await simpanFile(hasil.blob, hasil.nama, 'application/zip'))
  }

  return (
    <section>
      <h2 ref={judul} tabIndex={-1}>
        Backup
      </h2>
      <p className="petunjuk">
        Satu file ZIP berisi semua tiket, riwayat status, kategori, dan foto. Isinya bisa dibuka siapa
        saja yang memegang file ini, jadi simpan di tempat yang aman.
      </p>
      <div role="status" className="wadah-status isi-backup">
        {kemajuan?.tahap === 'data' && <p>Mengambil data terbaru dari server</p>}
        {kemajuan?.tahap === 'foto' && <p>Mengumpulkan foto. Biarkan layar ini terbuka.</p>}
        {hasil && <Kelengkapan hasil={hasil} />}
      </div>
      {kemajuan?.tahap === 'foto' && (
        <p className="angka-rapi">
          {kemajuan.selesai} dari {kemajuan.total} foto
        </p>
      )}
      {gagal && (
        <p className="galat" role="alert">
          Backup gagal disusun di perangkat ini. Cek sisa memori, lalu coba lagi.
        </p>
      )}
      <div className="baris-simpan">
        {tampilan === 'awal' && (
          <button key="siapkan" type="button" className="tombol" onClick={siapkan}>
            Siapkan backup
          </button>
        )}
        {tampilan === 'jalan' && (
          <button key="batal" type="button" className="tombol" onClick={batalkan}>
            Batal
          </button>
        )}
        {tampilan === 'siap' && (
          <>
            {!hasil.lengkap && (
              <button key="ulang" type="button" className="tombol" onClick={siapkan}>
                Coba lagi
              </button>
            )}
            <button key="simpan" type="button" className="tombol" onClick={simpan}>
              {hasil.lengkap ? 'Simpan ZIP' : 'Simpan yang ada'}
            </button>
          </>
        )}
      </div>
      <p role="status" className="wadah-status">
        {pesan}
      </p>
    </section>
  )
}
