# Instruksi untuk coding agent

Proyek: aplikasi tiket pribadi untuk kerjaan IT support. Sebelum menulis kode, baca `PRD.md`, `SPEC.md`, lalu `TASKS.md`. Kerjakan satu tahap per sesi dan centang tugas yang selesai. Tugas bertanda [PEMILIK] jangan dikerjakan, minta pemilik melakukannya.

## antislop
Sumber: https://github.com/miqdadbadjuber/anti-slop (commit 39f240b, lisensi MIT).

Mode: **during** (pilihan untuk proyek ini, jangan ditanyakan lagi).

Sebelum mengerjakan UI, teks, atau komentar kode, baca skill yang relevan:
- Wajib: `.agents/skills/antislop/SKILL.md`
- UI dan visual: `.agents/skills/antislop-ui/SKILL.md`
- Teks di layar: `.agents/skills/antislop-copywriting/SKILL.md`
- Aksesibilitas: `.agents/skills/antislop-human/SKILL.md`
- Layout HP: `.agents/skills/antislop-layoutmobile/SKILL.md`
- Komentar kode: `.agents/skills/antislop-code/SKILL.md`

Arah desain ada di `DESIGN.md`. Sebelum menyatakan selesai, jalankan Delivery Gate dari skill inti.

## Aturan proyek
- Jangan menaruh secret di repo. Service role key Supabase tidak boleh ada di frontend.
- Data contoh harus karangan. Jangan memakai data kerja asli.
- Tanya dulu sebelum menambah layanan pihak ketiga (analytics, error tracking, API AI).
