// Tiket yang salah satu perubahannya ditolak server hanya masuk `gagal`.
export function keadaanKirim(outbox) {
  const gagal = new Set()
  const antre = new Set()
  for (const { tiketId, galat } of outbox) {
    if (tiketId) (galat ? gagal : antre).add(tiketId)
  }
  for (const id of gagal) antre.delete(id)
  return { gagal, antre }
}

// Tiket terhapus muncul lagi kalau server menolaknya, karena di server tiket itu masih ada.
export const tiketTampil = (tiket, gagal) => !tiket.deleted_at || gagal.has(tiket.id)
