export const SISI_MAKS = 1600
export const BATAS_BYTE = 300 * 1024

const KUALITAS = [0.82, 0.72, 0.62, 0.52]
const PENGECILAN = 0.8
const SISI_MIN = 640

export class GalatFormatFoto extends Error {}

export function ukuranMuat(lebar, tinggi, sisiMaks) {
  const skala = Math.min(1, sisiMaks / Math.max(lebar, tinggi))
  return {
    lebar: Math.max(1, Math.round(lebar * skala)),
    tinggi: Math.max(1, Math.round(tinggi * skala)),
  }
}

// Kualitas diturunkan dulu, baru ukurannya, supaya tulisan kecil di foto tetap terbaca.
export async function cariYangMuat(buatJpeg, batas = BATAS_BYTE) {
  let hasil = null
  for (let sisi = SISI_MAKS; sisi >= SISI_MIN; sisi = Math.round(sisi * PENGECILAN)) {
    for (const kualitas of KUALITAS) {
      hasil = await buatJpeg(sisi, kualitas)
      if (hasil.size <= batas) return hasil
    }
  }
  return hasil
}

function keJpeg(kanvas, kualitas) {
  return new Promise((selesai, gagal) => {
    kanvas.toBlob(
      (blob) => (blob ? selesai(blob) : gagal(new Error('Kanvas tidak bisa disimpan sebagai JPEG'))),
      'image/jpeg',
      kualitas,
    )
  })
}

// Piksel digambar ulang ke kanvas, jadi EXIF termasuk lokasi tidak ikut ke file hasil.
export async function kompresFoto(file) {
  let gambar
  try {
    gambar = await createImageBitmap(file, { imageOrientation: 'from-image' })
  } catch (galat) {
    throw new GalatFormatFoto('Foto tidak bisa dibaca', { cause: galat })
  }

  const kanvas = document.createElement('canvas')
  let sisiTergambar = null
  try {
    return await cariYangMuat((sisi, kualitas) => {
      if (sisi !== sisiTergambar) {
        const { lebar, tinggi } = ukuranMuat(gambar.width, gambar.height, sisi)
        kanvas.width = lebar
        kanvas.height = tinggi
        const konteks = kanvas.getContext('2d')
        // JPEG tidak punya transparansi, tanpa alas putih area kosong PNG menjadi hitam.
        konteks.fillStyle = '#fff'
        konteks.fillRect(0, 0, lebar, tinggi)
        konteks.imageSmoothingQuality = 'high'
        konteks.drawImage(gambar, 0, 0, lebar, tinggi)
        sisiTergambar = sisi
      }
      return keJpeg(kanvas, kualitas)
    })
  } finally {
    gambar.close()
    // Safari di iPhone menahan memori kanvas sampai ukurannya dinolkan.
    kanvas.width = 0
    kanvas.height = 0
  }
}
