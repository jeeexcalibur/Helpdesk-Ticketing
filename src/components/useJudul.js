import { useEffect } from 'react'

export function useJudul(judul) {
  useEffect(() => {
    document.title = `${judul} | Tiket IT support`
  }, [judul])
}
