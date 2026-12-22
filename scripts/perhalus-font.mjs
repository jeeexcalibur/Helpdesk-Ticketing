// Tabel gasp bawaan font ini mematikan penghalusan tepi atas dan bawah huruf di Windows,
// jadi hurufnya tampak kasar di layar berskala 100 sampai 125 persen.
// Jalankan ulang setelah memperbarui @fontsource/m-plus-rounded-1c: node scripts/perhalus-font.mjs
import { copyFileSync, readFileSync, writeFileSync } from 'node:fs'
import { brotliCompressSync, brotliDecompressSync, constants } from 'node:zlib'

const ASAL = new URL('../node_modules/@fontsource/m-plus-rounded-1c/', import.meta.url)
const TUJUAN = new URL('../src/fonts/', import.meta.url)
const KEPALA = 48
const TAG_GLYF = 10
const TAG_LOCA = 11
const TAG_GASP = 17
const TAG_BEBAS = 63
const GASP_LAMA = '00000001ffff0002'
// Versi 1, semua ukuran, DOGRAY ditambah SYMMETRIC_SMOOTHING.
const GASP_BARU = '00010001ffff000a'

function perhalus(asal) {
  const jumlahTabel = asal.readUInt16BE(12)
  const panjangData = asal.readUInt32BE(20)
  let baca = KEPALA
  let posisi = 0
  let gasp = -1
  const angka = () => {
    let nilai = 0
    let bita
    do {
      bita = asal[baca++]
      nilai = nilai * 128 + (bita & 127)
    } while (bita & 128)
    return nilai
  }
  for (let i = 0; i < jumlahTabel; i++) {
    const tanda = asal[baca++]
    const tag = tanda & 63
    if (tag === TAG_BEBAS) baca += 4
    const tanpaUbahan = tag === TAG_GLYF || tag === TAG_LOCA ? 3 : 0
    const panjangAsli = angka()
    const panjang = tanda >> 6 === tanpaUbahan ? panjangAsli : angka()
    if (tag === TAG_GASP) gasp = posisi
    posisi += panjang
  }

  const data = brotliDecompressSync(asal.subarray(baca, baca + panjangData))
  if (gasp < 0 || data.toString('hex', gasp, gasp + 8) !== GASP_LAMA) {
    throw new Error('Tabel gasp tidak seperti yang diharapkan. Cek dulu apakah font barunya masih perlu diubah.')
  }
  data.write(GASP_BARU, gasp, 'hex')
  const padat = brotliCompressSync(data, {
    params: {
      [constants.BROTLI_PARAM_MODE]: constants.BROTLI_MODE_FONT,
      [constants.BROTLI_PARAM_QUALITY]: 11,
    },
  })
  const hasil = Buffer.alloc(Math.ceil((baca + padat.length) / 4) * 4)
  asal.copy(hasil, 0, 0, baca)
  padat.copy(hasil, baca)
  hasil.writeUInt32BE(hasil.length, 8)
  hasil.writeUInt32BE(padat.length, 20)
  // Metadata dan data privat tidak ikut disalin.
  hasil.fill(0, 28, KEPALA)
  return hasil
}

for (const tebal of [500, 700, 900]) {
  const nama = `m-plus-rounded-1c-latin-${tebal}-normal.woff2`
  const hasil = perhalus(readFileSync(new URL(`files/${nama}`, ASAL)))
  writeFileSync(new URL(`m-plus-rounded-1c-${tebal}.woff2`, TUJUAN), hasil)
  console.log(nama, hasil.length)
}
copyFileSync(new URL('LICENSE', ASAL), new URL('LICENSE', TUJUAN))
