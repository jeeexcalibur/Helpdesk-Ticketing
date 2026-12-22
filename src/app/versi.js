const BATAS_TUNGGU_MS = 5000

let pendaftaran = null
let adaVersiBaru = false
const pendengar = new Set()

export const bacaVersiBaru = () => adaVersiBaru

export function saatVersiBerubah(f) {
  pendengar.add(f)
  return () => pendengar.delete(f)
}

function pantau(pekerja) {
  const periksa = () => {
    // Saat pemasangan pertama `active` masih kosong, jadi belum ada versi lama yang diganti.
    if (pekerja.state !== 'installed' || !pendaftaran.active) return
    adaVersiBaru = true
    pendengar.forEach((f) => f())
  }
  pekerja.addEventListener('statechange', periksa)
  periksa()
}

export async function daftarkanPekerja() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
  try {
    pendaftaran = await navigator.serviceWorker.register('/sw.js')
  } catch (galat) {
    console.error(galat)
    return
  }
  for (const pekerja of [pendaftaran.waiting, pendaftaran.installing]) {
    if (pekerja) pantau(pekerja)
  }
  pendaftaran.addEventListener('updatefound', () => pantau(pendaftaran.installing))
  // App di layar utama HP bisa hidup berhari-hari tanpa dimuat ulang, jadi versi dicek saat dibuka lagi.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') pendaftaran.update().catch(() => {})
  })
}

export function pakaiVersiBaru() {
  const muatUlang = () => window.location.reload()
  const pekerja = pendaftaran?.waiting
  // Kosong kalau versi barunya sudah diaktifkan dari tab lain.
  if (!pekerja) {
    muatUlang()
    return
  }
  pekerja.addEventListener('statechange', () => {
    if (pekerja.state === 'activated') muatUlang()
  })
  pekerja.postMessage({ type: 'SKIP_WAITING' })
  setTimeout(muatUlang, BATAS_TUNGGU_MS)
}
