const KOLOM_EDIT = ['title', 'category_id', 'priority', 'location']

// Hanya kolom yang diubah yang dikirim, supaya edit di perangkat lain tidak tertimpa.
export function perubahanTiket(awal, isian) {
  const perubahan = {}
  for (const kolom of KOLOM_EDIT) {
    const nilai = typeof isian[kolom] === 'string' ? isian[kolom].trim() : isian[kolom]
    if (nilai !== awal[kolom]) perubahan[kolom] = nilai
  }
  return perubahan
}
