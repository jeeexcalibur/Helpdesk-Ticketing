const KUNCI = 'tiket-animasi'
const dikurangi = matchMedia('(prefers-reduced-motion: reduce)')

export const PILIHAN_ANIMASI = [
  { nilai: 'ikut', label: 'Ikuti pengaturan perangkat' },
  { nilai: 'nyala', label: 'Selalu nyala' },
  { nilai: 'mati', label: 'Selalu mati' },
]

let pilihan = 'ikut'
try {
  pilihan = localStorage.getItem(KUNCI) ?? 'ikut'
} catch {
  pilihan = 'ikut'
}

export const bacaAnimasi = () => pilihan
export const perangkatMengurangi = () => dikurangi.matches
export const bolehBergerak = () => (pilihan === 'ikut' ? !dikurangi.matches : pilihan === 'nyala')

function terapkan() {
  document.documentElement.dataset.gerak = bolehBergerak() ? 'ya' : 'tidak'
}

export function simpanAnimasi(nilai) {
  localStorage.setItem(KUNCI, nilai)
  pilihan = nilai
  terapkan()
}

export function siapkanGerakan() {
  terapkan()
  dikurangi.addEventListener('change', terapkan)
  // Safari di iPhone baru menjalankan gaya :active kalau halaman punya pendengar sentuhan.
  document.addEventListener('touchstart', () => {}, { passive: true })
}
