import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'

export default function Keypad({ pemilik, daftar }) {
  const wadah = useRef(null)
  const [papan, setPapan] = useState(null)
  const [gagal, setGagal] = useState(false)
  const pindah = useNavigate()

  useEffect(() => {
    let batal = false
    import('../app/papanTombol.js')
      .then((m) => m.ambilPapan())
      .then(
        (hasil) => {
          if (!batal) setPapan(hasil)
        },
        (galat) => {
          console.warn('Keypad 3D tidak bisa ditampilkan.', galat)
          if (!batal) setGagal(true)
        },
      )
    return () => {
      batal = true
    }
  }, [])

  useEffect(() => {
    if (!papan) return
    papan.pasang(wadah.current, pemilik, (id) => pindah(`/tiket/${id}`))
    return () => papan.lepas()
  }, [papan, pemilik, pindah])

  useEffect(() => {
    if (papan && daftar) papan.atur(pemilik, daftar)
  }, [papan, pemilik, daftar])

  // Daftar di bawahnya memuat tiket yang sama, jadi pembaca layar cukup membaca daftar itu.
  return gagal ? null : <div ref={wadah} className="keypad" aria-hidden="true" />
}
