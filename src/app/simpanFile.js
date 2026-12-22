const LEPAS_ALAMAT_MS = 60_000

function unduh(file) {
  const url = URL.createObjectURL(file)
  const tautan = document.createElement('a')
  tautan.href = url
  tautan.download = file.name
  document.body.append(tautan)
  tautan.click()
  tautan.remove()
  // Safari membaca alamat ini setelah klik selesai, jadi tidak boleh langsung dilepas.
  setTimeout(() => URL.revokeObjectURL(url), LEPAS_ALAMAT_MS)
}

// App yang dipasang di iPhone tidak punya daftar unduhan, jadi file diserahkan ke menu Bagikan.
export async function simpanFile(isi, nama, type) {
  const file = new File([isi], nama, { type })
  if (navigator.standalone && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] })
      return `${nama} sudah diserahkan ke menu Bagikan.`
    } catch (galat) {
      if (galat.name === 'AbortError') return 'Batal dibagikan, file belum disimpan.'
      console.error(galat)
    }
  }
  unduh(file)
  return `${nama} dikirim ke unduhan.`
}
