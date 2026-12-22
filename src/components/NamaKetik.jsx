import { useEffect, useRef, useSyncExternalStore } from 'react'
import { aturTerlihat, dengarkan, teksJudul } from '../app/ketik.js'
import { NAMA_APP } from '../domain/ketikan.js'

export default function NamaKetik() {
  const judul = useRef(null)
  const teks = useSyncExternalStore(dengarkan, teksJudul)

  useEffect(() => {
    const pengamat = new IntersectionObserver(([masuk]) => aturTerlihat(masuk.isIntersecting))
    pengamat.observe(judul.current)
    return () => {
      pengamat.disconnect()
      aturTerlihat(true)
    }
  }, [])

  return (
    <h1 ref={judul} className="nama-ketik">
      <span className="hanya-pembaca">{NAMA_APP}</span>
      <span aria-hidden="true">
        {teks}
        {teks !== NAMA_APP && <span className="kursor" />}
      </span>
    </h1>
  )
}
