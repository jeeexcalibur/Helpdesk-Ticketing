import { useEffect, useRef, useState } from 'react'
import { hapusFoto, tambahFoto } from '../data/db.js'
import { ambilAlamatFoto } from '../data/foto.js'
import { GalatFormatFoto, kompresFoto } from '../domain/foto.js'
import { waktu } from './waktu.js'

function useAlamatFoto(foto) {
  const [alamat, setAlamat] = useState({ url: null, galat: false })
  const [percobaan, setPercobaan] = useState(0)
  const { id, path } = foto

  useEffect(() => {
    let batal = false
    let lepas = null
    setAlamat({ url: null, galat: false })
    ambilAlamatFoto({ id, path }, { paksaBaru: percobaan > 0 }).then(
      (hasil) => {
        if (batal) hasil.lepas?.()
        else {
          lepas = hasil.lepas
          setAlamat({ url: hasil.url, galat: false })
        }
      },
      () => {
        if (!batal) setAlamat({ url: null, galat: true })
      },
    )
    return () => {
      batal = true
      lepas?.()
    }
  }, [id, path, percobaan])

  const cobaLagi = () => setPercobaan((n) => n + 1)
  useEffect(() => {
    if (!alamat.galat) return
    window.addEventListener('online', cobaLagi)
    return () => window.removeEventListener('online', cobaLagi)
  }, [alamat.galat])

  return { ...alamat, cobaLagi, saatGagalTampil: () => setAlamat({ url: null, galat: true }) }
}

function KotakFoto({ foto, nama, onBuka }) {
  const { url, galat, cobaLagi, saatGagalTampil } = useAlamatFoto(foto)
  return (
    <li className="kotak-foto">
      {url ? (
        <button
          type="button"
          className="bingkai-foto"
          aria-label={`Buka ${nama}`}
          onClick={() => onBuka({ foto, nama, url })}
        >
          <img src={url} alt="" onError={saatGagalTampil} />
        </button>
      ) : galat ? (
        <button
          type="button"
          className="bingkai-foto bingkai-kosong"
          aria-label={`${nama} belum bisa dimuat. Coba lagi`}
          onClick={cobaLagi}
        >
          Belum bisa dimuat. Coba lagi
        </button>
      ) : (
        <div className="bingkai-foto bingkai-kosong">Memuat foto</div>
      )}
      {foto.gagal && <span className="teks-bahaya">Gagal kirim</span>}
      {foto.antre && !foto.gagal && <span>Belum terkirim</span>}
    </li>
  )
}

function DialogFoto({ dibuka, onTutup }) {
  const dialog = useRef(null)
  const [konfirmasi, setKonfirmasi] = useState(false)
  const [gagal, setGagal] = useState(false)

  useEffect(() => {
    if (!dibuka) return
    setKonfirmasi(false)
    setGagal(false)
    dialog.current.showModal()
  }, [dibuka])

  async function hapus() {
    setGagal(false)
    try {
      await hapusFoto(dibuka.foto.id)
      dialog.current.close()
    } catch (galat) {
      console.error(galat)
      setGagal(true)
    }
  }

  return (
    <dialog ref={dialog} className="dialog dialog-foto" aria-labelledby="judul-foto" onClose={onTutup}>
      {dibuka && (
        <>
          <h2 id="judul-foto">{konfirmasi ? 'Hapus foto ini?' : dibuka.nama}</h2>
          <img src={dibuka.url} alt={dibuka.nama} />
          <p className="petunjuk">
            {konfirmasi
              ? 'Foto terhapus dari semua perangkat dan tidak bisa dikembalikan.'
              : `Ditambahkan ${waktu(dibuka.foto.created_at)}`}
          </p>
          {gagal && (
            <p className="galat" role="alert">
              Foto gagal dihapus dari perangkat ini. Coba lagi.
            </p>
          )}
          <div className="aksi-dialog">
            {konfirmasi ? (
              <>
                <button key="batal" type="button" className="tombol" autoFocus onClick={() => setKonfirmasi(false)}>
                  Batal
                </button>
                <button key="ya" type="button" className="tombol tombol-bahaya" onClick={hapus}>
                  Ya, hapus foto
                </button>
              </>
            ) : (
              <>
                <button key="tutup" type="button" className="tombol" onClick={() => dialog.current.close()}>
                  Tutup
                </button>
                <button
                  key="hapus"
                  type="button"
                  className="tombol tombol-bahaya"
                  onClick={() => setKonfirmasi(true)}
                >
                  Hapus foto
                </button>
              </>
            )}
          </div>
        </>
      )}
    </dialog>
  )
}

export default function FotoTiket({ tiketId, daftar }) {
  const [sisa, setSisa] = useState(0)
  const [galat, setGalat] = useState([])
  const [dibuka, setDibuka] = useState(null)
  const kamera = useRef(null)
  const galeri = useRef(null)
  const judul = useRef(null)
  const jumlah = useRef(daftar.length)

  // Kotak foto yang dihapus ikut hilang, jadi fokus keyboard dipindah ke judul bagian ini.
  useEffect(() => {
    if (daftar.length < jumlah.current && document.activeElement === document.body) {
      judul.current?.focus()
    }
    jumlah.current = daftar.length
  }, [daftar.length, dibuka])

  async function tambah(e) {
    const file = [...e.target.files]
    // Dikosongkan supaya memilih file yang sama lagi tetap memicu onChange.
    e.target.value = ''
    if (file.length === 0) return
    const pesan = new Set()
    setGalat([])
    for (const [i, f] of file.entries()) {
      setSisa(file.length - i)
      try {
        await tambahFoto(tiketId, await kompresFoto(f))
      } catch (sebab) {
        console.error(sebab)
        pesan.add(
          sebab instanceof GalatFormatFoto
            ? `${f.name} tidak bisa dibaca. Pakai foto JPG atau PNG.`
            : `${f.name} gagal disimpan. Cek sisa memori perangkat, lalu coba lagi.`,
        )
      }
    }
    setSisa(0)
    setGalat([...pesan])
  }

  const menyiapkan = sisa > 0
  return (
    <section>
      <h2 ref={judul} tabIndex={-1}>
        Foto
      </h2>
      {daftar.length > 0 && (
        <ul className="daftar-foto">
          {daftar.map((f, i) => (
            <KotakFoto
              key={f.id}
              foto={f}
              nama={`Foto ${i + 1} dari ${daftar.length}`}
              onBuka={setDibuka}
            />
          ))}
        </ul>
      )}
      <p className="petunjuk">
        {daftar.length === 0 && 'Belum ada foto. '}
        Pastikan password, PIN, dan data nasabah tidak terlihat di foto.
      </p>
      <div className="baris-simpan">
        <button
          type="button"
          className="tombol khusus-sentuh"
          disabled={menyiapkan}
          onClick={() => kamera.current.click()}
        >
          Ambil foto
        </button>
        <button
          type="button"
          className="tombol"
          disabled={menyiapkan}
          onClick={() => galeri.current.click()}
        >
          Pilih foto
        </button>
        <span role="status">{menyiapkan && `Menyiapkan ${sisa} foto`}</span>
      </div>
      {galat.map((pesan) => (
        <p key={pesan} className="galat" role="alert">
          {pesan}
        </p>
      ))}
      <input
        ref={kamera}
        type="file"
        accept="image/*"
        capture="environment"
        aria-label="Ambil foto dengan kamera"
        hidden
        onChange={tambah}
      />
      <input
        ref={galeri}
        type="file"
        accept="image/*"
        multiple
        aria-label="Pilih foto dari perangkat"
        hidden
        onChange={tambah}
      />
      <DialogFoto dibuka={dibuka} onTutup={() => setDibuka(null)} />
    </section>
  )
}
