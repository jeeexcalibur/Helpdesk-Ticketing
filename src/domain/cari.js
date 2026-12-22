export const TANPA_KATEGORI = 'tanpa'
export const SARINGAN_KOSONG = { kata: '', status: '', kategori: '', prioritas: '' }

const huruf = (teks) => teks.toLocaleLowerCase('id')

export function adaFilter({ status, kategori, prioritas }) {
  return Boolean(status || kategori || prioritas)
}

export function saringTiket(daftar, { kata, status, kategori, prioritas }) {
  const potongan = huruf(kata).split(/\s+/).filter(Boolean)
  return daftar
    .filter((t) => {
      if (status && t.status !== status) return false
      if (prioritas && t.priority !== prioritas) return false
      if (kategori && (t.category_id ?? TANPA_KATEGORI) !== kategori) return false
      if (potongan.length === 0) return true
      const isi = huruf([t.title, t.note, t.solution].join('\n'))
      return potongan.every((p) => isi.includes(p))
    })
    .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))
}
