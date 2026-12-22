import { useId } from 'react'

export default function Pilihan({ label, opsi, nilai, onPilih, bolehKosong = false, children }) {
  const idLabel = useId()
  return (
    <div className="kolom">
      <span id={idLabel} className="label">
        {label}
      </span>
      {children}
      <div role="group" aria-labelledby={idLabel} className="pilihan">
        {opsi.map((o) => {
          const terpilih = o.nilai === nilai
          return (
            <button
              key={o.nilai}
              type="button"
              className="chip"
              aria-pressed={terpilih}
              onClick={() => onPilih(terpilih && bolehKosong ? null : o.nilai)}
            >
              {o.label}
            </button>
          )
        })}
      </div>
    </div>
  )
}
