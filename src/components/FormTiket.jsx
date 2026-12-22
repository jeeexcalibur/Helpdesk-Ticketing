import { useState } from 'react'
import { bacaKategori, bacaTiket } from '../data/db.js'
import { useData } from '../data/useData.js'
import { pilihanKategori } from '../domain/kategori.js'
import { PRIORITAS } from '../domain/status.js'
import Pilihan from './Pilihan.jsx'

const JUMLAH_LOKASI = 4

async function ambilPilihan(idKategori) {
  const [kategori, tiket] = await Promise.all([bacaKategori(), bacaTiket()])
  const lokasi = tiket
    .filter((t) => t.location)
    .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))
    .map((t) => t.location)
  return {
    kategori: pilihanKategori(kategori, idKategori),
    lokasi: [...new Set(lokasi)].slice(0, JUMLAH_LOKASI),
  }
}

export default function FormTiket({ awal, tombol, pesanGagal, onSimpan, edit = false }) {
  const { data } = useData(ambilPilihan, awal.category_id)
  const [isian, setIsian] = useState(awal)
  const [galat, setGalat] = useState(null)
  const [menyimpan, setMenyimpan] = useState(false)

  const isi = (nama, nilai) => {
    setIsian((lama) => ({ ...lama, [nama]: nilai }))
    setGalat((lama) => (lama?.kolom === nama ? null : lama))
  }
  const dariKolom = (e) => isi(e.target.name, e.target.value)

  async function simpan(e) {
    e.preventDefault()
    if (menyimpan) return
    if (!isian.title.trim()) {
      setGalat({ kolom: 'title', pesan: 'Judul belum diisi.' })
      document.getElementById('title').focus()
      return
    }
    setMenyimpan(true)
    setGalat(null)
    try {
      await onSimpan(isian)
    } catch (e) {
      console.error(e)
      setGalat({ kolom: null, pesan: pesanGagal })
      setMenyimpan(false)
    }
  }

  const galatJudul = galat?.kolom === 'title'

  return (
    <form className="formulir" onSubmit={simpan} noValidate>
      <div className="kolom">
        <label className="label" htmlFor="title">
          Judul
        </label>
        <input
          id="title"
          name="title"
          value={isian.title}
          onChange={dariKolom}
          autoFocus={!edit}
          autoComplete="off"
          required
          aria-invalid={galatJudul}
          aria-describedby={galatJudul ? 'galat-judul' : undefined}
        />
        {galatJudul && (
          <p id="galat-judul" className="galat" role="alert">
            {galat.pesan}
          </p>
        )}
      </div>

      <Pilihan
        label="Kategori (opsional)"
        opsi={data?.kategori ?? []}
        nilai={isian.category_id}
        onPilih={(v) => isi('category_id', v)}
        bolehKosong
      >
        {data?.kategori.length === 0 && (
          <p className="petunjuk">Kategori belum termuat. Tiket tetap bisa disimpan.</p>
        )}
      </Pilihan>

      <Pilihan
        label="Prioritas"
        opsi={PRIORITAS}
        nilai={isian.priority}
        onPilih={(v) => isi('priority', v)}
      />

      <div className="kolom">
        <label className="label" htmlFor="location">
          Lokasi (opsional)
        </label>
        {data?.lokasi.length > 0 && (
          <div className="pilihan" role="group" aria-label="Lokasi yang baru dipakai">
            {data.lokasi.map((l) => (
              <button
                key={l}
                type="button"
                className="chip"
                aria-pressed={isian.location === l}
                onClick={() => isi('location', isian.location === l ? '' : l)}
              >
                {l}
              </button>
            ))}
          </div>
        )}
        <input
          id="location"
          name="location"
          value={isian.location}
          onChange={dariKolom}
          autoComplete="off"
        />
      </div>

      {!edit && (
        <>
          <div className="kolom">
            <label className="label" htmlFor="reporter">
              Pelapor (opsional)
            </label>
            <input
              id="reporter"
              name="reporter"
              value={isian.reporter}
              onChange={dariKolom}
              autoComplete="off"
              aria-describedby="petunjuk-pelapor"
            />
            <p id="petunjuk-pelapor" className="petunjuk">
              Cukup unit atau perannya.
            </p>
          </div>

          <div className="kolom">
            <label className="label" htmlFor="note">
              Catatan (opsional)
            </label>
            <textarea
              id="note"
              name="note"
              rows={4}
              value={isian.note}
              onChange={dariKolom}
              aria-describedby="petunjuk-catatan"
            />
            <p id="petunjuk-catatan" className="petunjuk">
              Jangan tulis password, PIN, atau data nasabah.
            </p>
          </div>
        </>
      )}

      <div className="bilah-bawah">
        {galat && !galatJudul && (
          <p className="galat" role="alert">
            {galat.pesan}
          </p>
        )}
        <button type="submit" className="tombol tombol-utama" disabled={menyimpan}>
          {tombol}
        </button>
      </div>
    </form>
  )
}
