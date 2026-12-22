import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { bukaDb, hapusDb } from '../data/db.js'
import { supabase } from '../data/supabase.js'
import { mulaiSync } from '../data/sync.js'

const KUNCI_PEMILIK = 'tiket-pemilik'
const KonteksSesi = createContext(null)

export const useSesi = () => useContext(KonteksSesi)

function bacaPemilik() {
  try {
    return JSON.parse(localStorage.getItem(KUNCI_PEMILIK))
  } catch {
    return null
  }
}

export function PenyediaSesi({ children }) {
  // Pemilik diingat terpisah dari token, karena token kedaluwarsa tidak bisa diperbarui saat offline.
  const [pemilik, setPemilik] = useState(bacaPemilik)
  const [dbSiap, setDbSiap] = useState(false)
  const [galatDb, setGalatDb] = useState(false)
  const [sesiHabis, setSesiHabis] = useState(false)
  const [sedangKeluar, setSedangKeluar] = useState(false)
  const keluarSengaja = useRef(false)
  const hentikanSync = useRef(null)
  const id = pemilik?.id

  const akhiriSesi = useCallback(() => {
    localStorage.removeItem(KUNCI_PEMILIK)
    setSesiHabis(!keluarSengaja.current)
    setPemilik(null)
  }, [])

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((kejadian, sesi) => {
      if (sesi) {
        const baru = { id: sesi.user.id, email: sesi.user.email }
        localStorage.setItem(KUNCI_PEMILIK, JSON.stringify(baru))
        setSesiHabis(false)
        setPemilik((lama) => (lama?.id === baru.id ? lama : baru))
      } else if (kejadian === 'SIGNED_OUT') {
        akhiriSesi()
      }
    })
    return () => data.subscription.unsubscribe()
  }, [akhiriSesi])

  useEffect(() => {
    if (!id) return
    let batal = false
    setDbSiap(false)
    setGalatDb(false)
    bukaDb(id).then(
      (db) => {
        if (batal) return
        hentikanSync.current = mulaiSync(db, akhiriSesi)
        setDbSiap(true)
        // Tanpa ini browser boleh menghapus antrean saat penyimpanan perangkat penuh.
        if (!__DEMO__) navigator.storage?.persist?.()
      },
      (galat) => {
        console.error(galat)
        if (!batal) setGalatDb(true)
      },
    )
    return () => {
      batal = true
      hentikanSync.current?.()
      hentikanSync.current = null
    }
  }, [id, akhiriSesi])

  const keluar = useCallback(async () => {
    keluarSengaja.current = true
    setSedangKeluar(true)
    hentikanSync.current?.()
    try {
      await hapusDb()
      await supabase.auth.signOut({ scope: 'local' })
    } finally {
      akhiriSesi()
      setSedangKeluar(false)
      keluarSengaja.current = false
    }
  }, [akhiriSesi])

  const nilai = useMemo(
    () => ({ pemilik, dbSiap, galatDb, sesiHabis, sedangKeluar, keluar }),
    [pemilik, dbSiap, galatDb, sesiHabis, sedangKeluar, keluar],
  )
  return <KonteksSesi value={nilai}>{children}</KonteksSesi>
}
