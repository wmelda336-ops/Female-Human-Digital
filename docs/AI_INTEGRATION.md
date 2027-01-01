# Integrasi AI (pengembangan)

Website memiliki panel perintah AI yang mengubah instruksi bahasa sehari-hari menjadi nilai morph target yang tervalidasi. API key tidak pernah dikirim ke browser.

## Menjalankan backend AI

1. Gunakan Node.js 20 atau lebih baru.
2. Salin `.env.example` menjadi `.env` dan atur `OPENAI_API_KEY` pada server. Jangan commit API key.
3. Jalankan `node api/server.mjs`.

Backend berjalan pada port 8787 dan menerima POST `/api/anatomy-command`. Atur `CORS_ORIGIN` ke origin frontend yang tepat. Untuk frontend yang sudah dipublikasikan, set `VITE_AI_API_URL` saat build ke URL endpoint backend, misalnya `https://server-anda.example/api/anatomy-command`.

## Batas integrasi saat ini

- Output AI dibatasi pada daftar morph target yang diizinkan dan nilai 0 sampai 1.
- Frontend memeriksa pemetaan target ke modul dan menghormati Lock/Manual Override.
- State store dan model 3D yang sama diperbarui; tidak membuat model kedua.
- Jika GLB tidak memiliki morph target, state dapat berubah tetapi mesh tidak dapat berubah secara visual.
- Versi ini menafsirkan perintah teks. Analisis gambar referensi, pembuatan aset, dan analisis upload model belum diaktifkan.
- GitHub Pages hanya hosting statis; backend yang menyimpan API key harus di-host terpisah.
- Sebelum backend dibuka ke publik, tambahkan autentikasi, rate limiting, kontrol log, dan batas penggunaan.
