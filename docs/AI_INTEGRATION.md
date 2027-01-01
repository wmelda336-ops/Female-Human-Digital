# Integrasi AI (pengembangan)

Female Human Digital memakai AI yang sudah tersedia melalui OpenAI API. Website tidak melatih model AI sendiri. Backend meneruskan instruksi teks dan, bila disertakan, hingga empat foto referensi berlabel ke model vision-capable melalui Responses API.

## Menjalankan backend AI

1. Gunakan Node.js 20 atau lebih baru.
2. Atur variabel lingkungan `OPENAI_API_KEY` pada server. Jangan commit API key atau mengirimkannya ke browser.
3. Opsional: atur `OPENAI_MODEL` ke model yang tersedia di akun API Anda dan `CORS_ORIGIN` ke origin frontend yang tepat.
4. Jalankan `npm run start` atau `node api/server.mjs`. Default port adalah 8787.
5. Periksa `GET /health` untuk memastikan proses backend berjalan. Pemeriksaan ini tidak membuktikan bahwa API key atau panggilan OpenAI berhasil.
6. Saat membangun frontend, atur `VITE_AI_API_URL` ke endpoint lengkap, misalnya `https://server-anda.example/api/anatomy-command`.

## Analisis foto referensi

- Maksimal empat foto JPG, PNG, atau WebP; maksimal 3 MB per gambar.
- Setiap gambar dapat diberi label Wajah, Tubuh, Pakaian, Outfit, Pose, atau Referensi umum.
- Foto dan instruksi dikirim ke backend hanya setelah pengguna menekan tombol Analisis.
- Backend memvalidasi tipe/ukuran gambar dan meneruskannya sebagai input gambar ke OpenAI Responses API.
- AI hanya mengusulkan perubahan dari daftar morph target yang diizinkan dan nilai 0 sampai 1.
- Foto tidak menghasilkan pengukuran anatomi yang presisi, mesh baru, tekstur, rig, atau model 3D fotorealistis.

## Penerapan hasil

Frontend memeriksa target terhadap daftar morph target proyek, memetakan target ke modul, dan menghormati Lock/Manual Override. Hasil diterapkan ke state model tunggal. Jika GLB tidak memiliki morph target yang cocok, state dapat tersimpan tetapi bentuk mesh tidak berubah.

## Keamanan dan batasan

- GitHub Pages hanya hosting statis; backend dan API key harus di-host terpisah.
- Sebelum backend dibuka ke publik, tambahkan autentikasi, rate limiting, batas penggunaan, dan kebijakan privasi/log yang sesuai. CORS bukan autentikasi.
- Jangan mengunggah foto orang lain tanpa izin yang sesuai. Hindari mengirim foto sensitif yang tidak diperlukan.
- Backend saat ini membatasi payload, jumlah foto, format, dan ukuran file, tetapi belum menyediakan autentikasi atau rate limiting.
- Keberhasilan build tidak membuktikan kualitas anatomi atau deformasi visual. Model GLB dan morph target tetap harus diperiksa.
