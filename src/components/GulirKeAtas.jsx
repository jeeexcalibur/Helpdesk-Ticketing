import { useLayoutEffect, useRef } from 'react'
import { useLocation, useNavigationType } from 'react-router-dom'

// Pindah layar di dalam app tidak mengembalikan posisi gulir, jadi detail bisa terbuka di tengah.
export default function GulirKeAtas() {
  const { pathname } = useLocation()
  const jenis = useNavigationType()
  const sebelumnya = useRef(pathname)
  useLayoutEffect(() => {
    if (sebelumnya.current === pathname) return
    sebelumnya.current = pathname
    if (jenis !== 'POP') window.scrollTo(0, 0)
  }, [pathname, jenis])
  return null
}
