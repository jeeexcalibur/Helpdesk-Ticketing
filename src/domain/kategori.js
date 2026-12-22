const samakan = (nama) => nama.trim().toLocaleLowerCase('id')

export function urutkanKategori(daftar) {
  return [...daftar].sort((a, b) => a.name.localeCompare(b.name, 'id'))
}

export function periksaNamaKategori(nama, daftar, idSendiri = null) {
  if (!nama.trim()) return 'Nama kategori belum diisi.'
  const kembar = daftar.find((k) => k.id !== idSendiri && samakan(k.name) === samakan(nama))
  if (!kembar) return null
  return kembar.archived
    ? `${kembar.name} sudah ada di arsip. Aktifkan lagi dari sana.`
    : `${kembar.name} sudah ada.`
}

// Kategori yang diarsipkan tetap ditawarkan kalau sedang dipakai tiket yang diedit.
export function pilihanKategori(daftar, idDipakai = null) {
  return urutkanKategori(daftar.filter((k) => !k.archived || k.id === idDipakai)).map((k) => ({
    nilai: k.id,
    label: k.archived ? `${k.name} (diarsipkan)` : k.name,
  }))
}
