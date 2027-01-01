# Multi-Reference AI Generator

## Tujuan
Menambahkan modul generator gambar AI yang terpisah dari viewer anatomi 3D. Modul menerima 6–10 foto referensi, memberi peran pada tiap foto, lalu mengirim paket referensi dan instruksi ke backend generasi gambar.

## Keputusan arsitektur
- Frontend utama tetap Vite + JavaScript; modul dibuat terisolasi agar tidak mengubah state atau model 3D Female Human Digital.
- Backend terpisah menggunakan Python + FastAPI.
- Workflow generasi memakai ComfyUI sebagai orkestrator lokal/server GPU.
- Tidak menggunakan Google Colab.
- Adapter model dibuat terpisah. Model/API hanya boleh dipilih setelah lisensi, batas jumlah gambar, dukungan image conditioning, biaya, dan kebutuhan GPU diverifikasi.
- File referensi tidak dikirim ke layanan pihak ketiga tanpa konfigurasi dan persetujuan pengguna.

## Slot referensi (maksimum 10)
1. Identitas wajah
2. Bentuk dan proporsi tubuh
3. Warna kulit dan tekstur
4. Detail kulit alami
5. Pakaian bagian atas
6. Pakaian bagian bawah
7. Outfit lengkap
8. Pose dan gestur
9. Rambut dan ciri fisik
10. Referensi tambahan

Setiap slot menyimpan: file, peran, bobot pengaruh, status aktif/nonaktif, status lock, dan catatan prompt. Bobot tidak boleh dianggap sebagai jaminan matematis bahwa model akan mematuhi referensi.

## Alur kerja
1. Validasi jumlah, tipe, ukuran, dan dimensi file.
2. Tampilkan preview dan metadata setiap referensi.
3. Pengguna memilih peran, bobot, lock, dan prompt tambahan.
4. Backend membuat job dan menyimpan file sementara secara aman.
5. Adapter workflow mengirim gambar serta instruksi ke ComfyUI/model yang dipilih.
6. Hasil, log, dan status job dikembalikan ke UI.
7. Pengguna dapat mengunduh hasil atau mengulang generasi dengan pengaturan yang diperbarui.

## API backend yang direncanakan
- GET /api/health — status backend dan koneksi workflow.
- POST /api/jobs — menerima multipart upload dan konfigurasi 6–10 referensi.
- GET /api/jobs/{job_id} — status dan hasil job.
- DELETE /api/jobs/{job_id} — menghapus job dan berkas sementara.

## Keamanan dan privasi
- Validasi MIME berdasarkan isi file, bukan hanya ekstensi.
- Batas ukuran per file dan total upload.
- Nama file acak; jangan gunakan nama file pengguna sebagai path.
- Penyimpanan sementara dengan masa retensi yang dapat dikonfigurasi.
- Endpoint penghapusan file dan job.
- Jangan mencatat isi gambar, token, atau data pribadi ke log.
- Batasi akses API dengan autentikasi sebelum deployment publik.
- Unggah hanya foto yang pengguna berhak gunakan; jangan gunakan untuk peniruan identitas tanpa izin.

## Tahapan implementasi
1. Spesifikasi, kontrak data, dan desain UI.
2. Frontend slot 10 foto, preview, validasi, bobot, lock, dan prompt.
3. Backend FastAPI untuk upload, validasi, job, dan penghapusan.
4. Adapter ComfyUI dan workflow model yang telah diverifikasi.
5. Integrasi frontend-backend dan progress job.
6. Pengujian unit, integrasi, keamanan upload, dan browser Android/desktop.
7. Dokumentasi deployment server GPU dan biaya operasional.

## Batasan yang harus dinyatakan
Menerima 10 foto di UI tidak otomatis berarti satu model dapat mengondisikan generasi dengan 10 foto secara langsung. Workflow dapat memerlukan penggabungan bertahap, ekstraksi fitur, adapter khusus, atau layanan model yang mendukung banyak gambar. Kualitas identitas, pose, anatomi, dan pakaian harus diuji dengan dataset berizin sebelum fitur dinyatakan siap.

## Kriteria selesai
- UI menerima 6–10 referensi dan menampilkan preview.
- Peran, bobot, lock, dan prompt tersimpan konsisten.
- Backend memvalidasi file dan dapat membuat/menghapus job.
- Status dan hasil generasi tampil di UI.
- Workflow model benar-benar berjalan pada server yang tersedia.
- Tes otomatis lulus dan README menjelaskan setup, konfigurasi, privasi, serta batasan.
- Modul tidak mengubah atau merusak viewer 3D yang sudah ada.
