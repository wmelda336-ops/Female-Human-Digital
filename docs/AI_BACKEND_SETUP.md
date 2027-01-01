# Backend AI Female Human Digital

## Status
Source backend tersedia pada `api/server.mjs`. Backend menggunakan Node.js native `fetch` dan OpenAI Responses API; tidak ada API key di repository. Backend belum online hanya karena source code sudah masuk GitHub. Website GitHub Pages juga belum terhubung sampai URL backend dikonfigurasi pada frontend dan diuji.

## Deploy menggunakan Render
1. Buka Render Dashboard dan pilih **New → Blueprint**.
2. Hubungkan repository `wmelda336-ops/Female-Human-Digital` dari GitHub.
3. Render membaca konfigurasi `render.yaml` dan menyiapkan layanan `female-human-digital-ai`.
4. Isi Environment Secret `OPENAI_API_KEY` dengan API key OpenAI secara langsung di Render. Jangan menaruhnya di GitHub atau mengirimkannya lewat chat.
5. Pastikan `OPENAI_MODEL` bernilai `gpt-4.1-mini` dan `CORS_ORIGIN` bernilai `https://wmelda336-ops.github.io`.
6. Setelah deploy, uji alamat `https://NAMA-LAYANAN.onrender.com/health`. Hasil yang diharapkan memuat `ok: true`.

**Catatan biaya:** pilihan paket, persyaratan kartu pembayaran, dan ketersediaan paket gratis mengikuti kebijakan Render saat deployment. Jika Render meminta kartu dan Anda tidak ingin menambahkannya, jangan lanjutkan atau memasukkan detail pembayaran; backend tetap belum aktif sampai ada host yang bisa digunakan.

## Endpoint
- `GET /health` — pemeriksaan status layanan.
- `POST /api/anatomy-command` — instruksi anatomi dan maksimal empat gambar referensi JPG/PNG/WebP (maksimal 3 MB per gambar).

Contoh body:
```json
{
  "instruction": "Tolong jelaskan perubahan proporsi torso secara realistis.",
  "images": []
}
```

Respons berupa `explanation` dan daftar `changes` yang hanya memakai morph target terdaftar. Backend tidak dapat membuat morph target yang tidak tersedia pada GLB, dan tidak mengubah mesh/tekstur secara langsung.

## Menjalankan lokal
```bash
npm install
OPENAI_API_KEY="isi-secara-lokal" npm run start:api
```
Buka `http://localhost:8787/health` untuk pemeriksaan. Jangan commit file `.env` atau API key.
