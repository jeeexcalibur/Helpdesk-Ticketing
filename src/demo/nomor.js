const BULAN = ['JAN', 'FEB', 'MAR', 'APR', 'MEI', 'JUN', 'JUL', 'AGU', 'SEP', 'OKT', 'NOV', 'DES']
const WITA_MS = 8 * 60 * 60 * 1000

function awalanNomor(waktu) {
  const w = new Date(Date.parse(waktu) + WITA_MS)
  return `${BULAN[w.getUTCMonth()]}${String(w.getUTCFullYear()).slice(-2)}-`
}

// Aturannya sama dengan trigger di supabase/migrations/003_nomor_bulanan.sql.
export function nomorBerikut(tiket, waktu) {
  const awalan = awalanNomor(waktu)
  const terpakai = tiket
    .filter((t) => t.code?.startsWith(awalan))
    .map((t) => Number(t.code.slice(awalan.length)))
  return awalan + String(Math.max(0, ...terpakai) + 1).padStart(3, '0')
}
