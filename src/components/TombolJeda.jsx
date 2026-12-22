import { useSyncExternalStore } from 'react'
import { bolehBergerak } from '../app/gerakan.js'
import { dengarkan, jedaKetikan, ketikanDijeda } from '../app/ketik.js'

export default function TombolJeda() {
  const dijeda = useSyncExternalStore(dengarkan, ketikanDijeda)
  if (!bolehBergerak()) return null

  const label = dijeda ? 'Putar animasi ketikan' : 'Jeda animasi ketikan'
  return (
    <button
      type="button"
      className="tombol-jeda"
      aria-label={label}
      title={label}
      onClick={() => jedaKetikan(!dijeda)}
    >
      <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">
        {dijeda ? (
          <path d="M8 5.2v13.6a1 1 0 0 0 1.5.9l11-6.8a1 1 0 0 0 0-1.8l-11-6.8a1 1 0 0 0-1.5.9z" />
        ) : (
          <path d="M7 4h2a1.5 1.5 0 0 1 1.5 1.5v13A1.5 1.5 0 0 1 9 20H7a1.5 1.5 0 0 1-1.5-1.5v-13A1.5 1.5 0 0 1 7 4zm8 0h2a1.5 1.5 0 0 1 1.5 1.5v13A1.5 1.5 0 0 1 17 20h-2a1.5 1.5 0 0 1-1.5-1.5v-13A1.5 1.5 0 0 1 15 4z" />
        )}
      </svg>
    </button>
  )
}
