import { useEffect, useState } from 'react'
import { saatBerubah } from './db.js'

export function useData(ambil, kunci) {
  const [hasil, setHasil] = useState({ data: undefined, galat: null })

  useEffect(() => {
    let aktif = true
    let terakhir = 0
    async function muat() {
      const giliran = ++terakhir
      try {
        const data = await ambil(kunci)
        if (aktif && giliran === terakhir) setHasil({ data, galat: null })
      } catch (galat) {
        if (aktif && giliran === terakhir) setHasil({ data: undefined, galat })
      }
    }
    muat()
    const lepas = saatBerubah(muat)
    return () => {
      aktif = false
      lepas()
    }
  }, [ambil, kunci])

  return hasil
}
