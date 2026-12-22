import { useEffect } from 'react'

export function useJudul(judul) {
  useEffect(() => {
    document.title = judul ? `${judul} | Ticket'in` : "Ticket'in"
  }, [judul])
}
