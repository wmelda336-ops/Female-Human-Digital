# Female Human Digital

[![Project checks](https://github.com/wmelda336-ops/Female-Human-Digital/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/wmelda336-ops/Female-Human-Digital/actions/workflows/ci.yml)

Proyek web anatomi digital 3D dengan satu model perempuan dewasa yang dikendalikan melalui tinggi badan, berat badan, dan editor anatomi manual.

## Lihat hasil pengerjaan

| Halaman | Keterangan |
|---|---|
| **[Buka Website Preview](https://wmelda336-ops.github.io/Female-Human-Digital/)** | Membuka versi web yang dipublikasikan melalui GitHub Pages. |
| [Lihat Source Code](https://github.com/wmelda336-ops/Female-Human-Digital) | Kode sumber proyek pada branch utama. |
| [Status Build dan Pengujian](https://github.com/wmelda336-ops/Female-Human-Digital/actions) | Hasil build, test, audit aset Blender, dan deployment. |
| [Rencana Proyek](docs/PROJECT_PLAN.md) | Tahapan dan target pengembangan. |
| [Spesifikasi Anatomi](docs/ANATOMY_SPECIFICATION.md) | Cakupan 14 modul anatomi dan persyaratan sistem. |

> **Catatan preview:** Website adalah versi pengembangan. Jika halaman belum menampilkan versi terbaru, periksa status workflow GitHub Actions dan tunggu deployment selesai.

## Tampilan model 3D

Berikut pratinjau render model manusia 3D yang dibuat oleh pipeline Blender. Gambar diperbarui otomatis setiap kali workflow berhasil membuat dan menerbitkan model terbaru.

| Tampak depan | Tampak samping |
|---|---|
| ![Pratinjau model 3D tampak depan](https://wmelda336-ops.github.io/Female-Human-Digital/assets/fhd_model_preview_front.png) | ![Pratinjau model 3D tampak samping](https://wmelda336-ops.github.io/Female-Human-Digital/assets/fhd_model_preview_side.png) |

Render kandidat juga dibuat dari belakang dan tiga perempat; status keduanya tetap menunggu pemeriksaan visual.

**Catatan:** gambar memperlihatkan kondisi prototype saat ini, bukan hasil akhir fotorealistis. Model interaktif dapat diputar dan diperiksa melalui [Website Preview](https://wmelda336-ops.github.io/Female-Human-Digital/).

## Hasil yang sudah dikerjakan

### Fondasi website
- Aplikasi berbasis Vite dan Three.js.
- Viewer 3D dengan rotasi, zoom, pan, reset kamera, dan sudut pandang depan, belakang, kiri, serta kanan.
- Model Blender prototype otomatis dimuat sebagai model bawaan website; pengguna tetap dapat menggantinya dengan file GLB/GLTF lokal.
- Unggah model lokal berformat GLB/GLTF.
- Panel pemilihan modul anatomi dan editor parameter.
- Kontrol Lock/Unlock, Manual Override, Reset Section, Reset Dimensions, dan Reset All.

### Sistem anatomi dan dimensi tubuh
- 14 modul anatomi tersedia di konfigurasi proyek.
- Tinggi badan dapat diatur 110–250 cm dan berat badan 30–450 kg melalui slider maupun input angka.
- Profil BMI ditampilkan sebagai indikator umum; bukan pengukuran komposisi tubuh atau prediksi bentuk anatomi.
- Bagian yang dikunci tidak ditimpa ketika dimensi tubuh atau parameter modul diubah.
- Nilai parameter morph dibatasi pada rentang 0 sampai 1.
- Perubahan parameter disimpan pada state modul dan diterapkan ke viewer ketika target tersedia.

### Editor material kulit dan rambut
- Panel Identity menyediakan pemilih warna kulit dan kontrol roughness material.
- Panel Hair menyediakan warna rambut, roughness, visibilitas mesh rambut, serta slider panjang dan volume rambut kepala.
- Panel Hands menyediakan slider curl individual untuk ibu jari dan setiap jari pada tangan kiri dan kanan melalui tulang rig masing-masing.
- Panel Feet menyediakan slider curl individual untuk setiap jari kaki kiri dan kanan.
- Kontrol panjang dan volume rambut tetap tersedia di antarmuka. Generator kini membuat prototype scalp strand yang jarang, pendek, dan diposisikan pada ellipsoid bagian atas kepala; hasilnya belum boleh dianggap lulus QA visual atau sebagai sistem grooming produksi.
- Material di-clone ketika model dimuat agar perubahan editor tidak menimpa material sumber GLB.
- Kontrol material mengikuti Lock/Manual Override pada modul aktif.

**Batasan material:** kontrol warna kulit mengubah tint material di atas peta base-color; hasil tetap dipengaruhi tekstur, pencahayaan, dan color management. Pengaturan rambut saat ini berlaku untuk mesh scalp/strand yang tersedia, bukan sistem grooming produksi.

### Peta tekstur kulit dan geometri rambut prototype
- Generator Blender membuat dan menanamkan peta **base color, normal, dan roughness** ke dalam GLB.
- Audit aset memeriksa ketiga node tekstur PBR tersebut pada material kulit.
- Generator telah ditambahkan prototype scalp strand pendek dan jarang yang mengikuti permukaan ellipsoid kepala serta menghindari belahan wajah; geometri ini masih menunggu pemeriksaan render dan browser sebelum dinyatakan stabil.
- Generator menambahkan geometri rambut vellus pada torso dan terminal hair prototype pada area mons pubis.
- Body hair memiliki varian geometri density Low/Medium/High, thickness Fine/Thick, length Short/Long, dan toggle visibilitas terpisah untuk vellus serta terminal hair.
- Modul Breast memiliki geometri areola dan nipple terpisah dengan morph target ukuran areola, proyeksi nipple, dan ukuran nipple.
- Detail tekstur helai rambut, kontrol grooming per helai, dan sistem scalp strand yang stabil belum tersedia.

**Batasan:** peta kulit masih dibuat secara prosedural, bukan hasil pemindaian/foto kulit. AO map belum tersedia. Scalp groom masih prototype; density scalp, tekstur helai, garis rambut, dan distribusi rambut tubuh lengkap belum menjadi sistem produksi.

### Model 3D dan pipeline
- Generator model dasar tersedia untuk Blender 4.x dan menghasilkan mesh tubuh, rig, aset body hair, serta prototype scalp strand jarang.
- Primary body mesh memiliki 34 shape key FHD untuk wajah, tubuh, payudara, abdomen, pinggang, pinggul, bokong, kulit, leher, punggung, lengan/tungkai, tangan, kaki, dan anatomi eksternal.
- Morph target rambut kepala belum dapat dianggap aktif pada aset GLB terbaru; perlu dipulihkan setelah geometri scalp lolos QA.
- Geometri mata terpisah terdiri dari sclera, iris, dan pupil untuk kedua mata.
- Modul Intimate memiliki geometri blockout eksternal terpisah untuk mons pubis, labia, clitoral hood, perineum, dan kontur perianal, dengan 5 morph target.
- Rig prototype mencakup tulang jari, ibu jari, dan jari kaki individual; audit memeriksa binding mesh digit ke tulang masing-masing.
- Editor Hands dan Feet mengubah rotasi tulang jari tangan/kaki secara individual, lalu menyimpan nilai pose pada state model yang sama.
- Registry morph target, state store, manifest aset, generator Blender, dan tes controller diperbarui agar kelompok target dikenali secara konsisten.
- Prototype juga mencakup armature dan ekspor GLB.
- Controller memeriksa morph target pada model yang dimuat dan melaporkan target yang tidak ditemukan.

## Checklist penyelesaian proyek

Checklist ini adalah catatan kerja aktif. Kotak hanya dicentang jika implementasi atau pemeriksaannya benar-benar sudah dilakukan dan hasilnya terverifikasi. Item yang masih dikerjakan tetap kosong; status build saja tidak otomatis berarti kualitas visual sudah lulus.

### 1. Fondasi aplikasi dan antarmuka
- [x] Aplikasi web Vite dan viewer Three.js tersedia.
- [x] Viewer mendukung rotasi, zoom, pan, reset kamera, dan sudut pandang utama.
- [x] Pemuatan model GLB/GLTF bawaan dan pemilihan file lokal tersedia.
- [x] Daftar 14 modul anatomi dan panel editor tersedia.
- [x] Kontrol lock/unlock, manual override, reset bagian, dan reset keseluruhan tersedia.
- [x] Pipeline build, test, dan deployment GitHub Actions tersedia.
- [ ] Uji end-to-end seluruh alur antarmuka pada perangkat desktop dan ponsel.
- [ ] Pastikan deployment terbaru memuat aset GLB yang sama dengan hasil build yang lolos QA.

### 2. Dimensi dan proporsi tubuh
- [x] Rentang tinggi 110–250 cm tersedia.
- [x] Rentang berat 30–450 kg tersedia.
- [x] Input angka dan slider dimensi tersinkron.
- [x] Fungsi pemetaan dimensi ke parameter morph memiliki tes batas rentang.
- [ ] Kalibrasi proporsi tinggi, berat, dan distribusi volume terhadap bentuk tubuh yang masuk akal di seluruh rentang.
- [ ] Verifikasi deformasi tubuh untuk kombinasi tinggi/berat rendah, sedang, dan ekstrem.
- [ ] Pastikan tidak ada mesh tembus, celah, atau distorsi pada rentang ekstrem.

### 3. Model manusia 3D inti
- [x] Generator Blender/MPFB dan ekspor GLB tersedia sebagai pipeline prototype.
- [x] Mesh tubuh, armature, dan shape key dasar dihasilkan oleh generator.
- [ ] Periksa render depan, samping, belakang, dan tiga perempat untuk setiap build kandidat.
- [ ] Perbaiki proporsi anatomi, sambungan mesh, topologi, dan shading seluruh tubuh.
- [ ] Pastikan model tampil sebagai geometri manusia 3D tanpa artefak atau bagian yang menutupi tubuh.
- [ ] Validasi skala, orientasi, titik pusat, dan framing kamera pada viewer.
- [ ] Capai kualitas visual realistis/fotorealistis yang konsisten pada seluruh sudut pandang.

### 4. Morph target dan rig
- [x] Registry morph target dan controller tersedia.
- [x] Sistem armature dan kontrol pose jari tangan/kaki tersedia pada prototype.
- [ ] Audit semua nama morph target antara UI, GLB, dan generator.
- [ ] Uji setiap morph secara individual dan kombinasi agar deformasi halus serta tidak merusak mesh.
- [ ] Uji lock, manual override, reset, dan persistensi nilai untuk semua modul.
- [ ] Uji gerak rig pada pose dasar dan rentang gerak sendi yang wajar.

### 5. Anatomi dan detail permukaan
- [x] Struktur 14 modul anatomi dan kontrol dasarnya tersedia.
- [x] Peta tekstur PBR prosedural base color, normal, dan roughness dibuat pada pipeline prototype.
- [ ] Tinjau dan sempurnakan anatomi wajah, leher, torso, punggung, anggota gerak, tangan, dan kaki.
- [ ] Sempurnakan detail anatomi payudara, abdomen, pinggang, pinggul, dan bokong.
- [ ] Sempurnakan anatomi eksternal dan detail permukaan secara proporsional.
- [ ] Tingkatkan tekstur kulit, variasi warna, pori, lipatan, kerutan, dan detail usia secara natural.
- [ ] Tambahkan dan QA peta ambient occlusion serta detail material tambahan bila diperlukan.
- [ ] Lakukan pemeriksaan anatomi dan kualitas visual seluruh bagian.

### 6. Rambut kepala dan rambut tubuh
- [x] Kontrol rambut tersedia pada struktur antarmuka.
- [x] Generator telah diperbaiki agar tidak lagi mengekspor geometri scalp strand yang menghasilkan massa hitam berlebihan.
- [ ] QA dan sempurnakan prototype scalp strands pendek/jarang yang kini mengikuti ellipsoid kepala; lanjutkan ke hair cards/cap hanya jika render menunjukkan kebutuhan.
- [ ] Uji garis rambut, arah tumbuh, panjang, volume, ketebalan, warna, dan visibilitas rambut kepala.
- [ ] Pastikan rambut tidak menutupi wajah atau menyatu menjadi massa hitam.
- [ ] Sempurnakan distribusi rambut vellus dan terminal pada area tubuh.
- [ ] Uji variasi density, thickness, length, warna, dan lock untuk setiap bagian rambut.

### 7. QA, performa, dan rilis
- [x] Tes unit dan build aplikasi tersedia pada CI.
- [x] Audit pipeline Blender diwajibkan gagal jika pemeriksaan aset inti tidak terpenuhi.
- [ ] Build Blender terbaru berhasil dan menghasilkan GLB serta laporan QA.
- [ ] Render QA terbaru lulus pemeriksaan visual depan dan samping.
- [ ] Uji GLB di browser nyata: material, morph, rig, dan performa.
- [ ] Uji ponsel Android dan desktop untuk responsivitas dan stabilitas WebGL.
- [ ] Periksa ukuran aset, waktu muat, frame rate, dan penggunaan memori.
- [ ] Perbaiki seluruh bug kritis/tinggi yang ditemukan selama QA.
- [ ] Dokumentasi, preview, dan status README sesuai dengan versi yang benar-benar terdeploy.
- [ ] Rilis akhir disetujui setelah seluruh item wajib selesai dan diverifikasi.

**Kriteria selesai proyek:** seluruh item wajib di atas dicentang, workflow CI/deployment berhasil, GLB terbaru telah diuji di browser, dan pemeriksaan visual menunjukkan model manusia 3D realistis tanpa artefak utama. Item yang belum lolos verifikasi tidak boleh dicentang hanya karena kode sudah ditulis.

## Status pengembangan

| Komponen | Status |
|---|---|
| Fondasi website dan viewer 3D | Tersedia; model prototype dimuat otomatis saat deployment |
| 14 modul anatomi pada antarmuka | Tersedia |
| State store, dimensi tubuh, lock dan override | Diimplementasikan; pengujian integrasi berlanjut |
| Generator model dasar Blender | Tersedia sebagai prototype |
| Shape key/morph target prototype | 34 target FHD pada tubuh + 2 rambut scalp; perlu pemeriksaan deformasi visual |
| Build dan deployment terbaru | Periksa [GitHub Actions](https://github.com/wmelda336-ops/Female-Human-Digital/actions) |
| Editor material kulit/rambut dasar | Diimplementasikan; perlu QA pada GLB bertekstur |
| Kontrol panjang/volume rambut kepala | Kontrol UI tersedia; geometri scalp sementara dinonaktifkan dan perlu dibangun ulang |
| Kontrol body hair | Density, thickness, length, warna/roughness, dan visibilitas per jenis tersedia melalui varian mesh |
| Peta tekstur kulit PBR | Base color, normal, roughness tertanam di GLB; belum peta hasil pemindaian dan belum ada AO |
| Geometri mata | Sclera, iris, dan pupil dibuat sebagai objek terpisah; posisi masih dalam tahap QA visual |
| Geometri scalp dan strand rambut prototype | Prototype strand pendek/jarang telah ditambahkan; menunggu QA visual dan browser |
| Geometri body hair vellus/terminal | Blockout tersedia dan dirig; density Low/Medium/High, thickness Fine/Thick, length Short/Long, visibilitas terpisah |
| Geometri anatomi eksternal | Blockout dengan 5 morph target; wajib ditinjau dan disempurnakan secara anatomi |
| Detail areola dan nipple | Geometri terpisah dengan 3 morph target; perlu QA anatomi dan visual |
| Model anatomi fotorealistis produksi | Belum selesai |
| Validasi anatomi dan kualitas deformasi | Belum selesai |

**Penting:** Morph target hanya menghasilkan perubahan visual jika model GLB yang dimuat memiliki nama target yang sesuai. Distribusi rambut tubuh yang lebih lengkap dan penyempurnaan anatomi eksternal masih membutuhkan geometri, material, tekstur, serta tinjauan anatomi khusus; blockout saat ini belum tervalidasi secara medis. Prototype saat ini belum merupakan model fotorealistis atau model yang tervalidasi secara medis.

## Model bawaan website

Pada deployment GitHub Pages, workflow mengambil GLB yang dihasilkan oleh job Blender dan menyalinnya ke `dist/assets/fhd_base_mesh_prototype.glb` setelah job Blender berhasil. Viewer memuat aset tersebut secara otomatis. Untuk preview lokal, jalankan generator Blender terlebih dahulu dan salin GLB hasilnya ke `public/assets/fhd_base_mesh_prototype.glb`; jika aset lokal belum dibuat, gunakan tombol pemilih model untuk memuat GLB/GLTF. Model ini masih blockout prototype, bukan anatomi fotorealistis atau aset tervalidasi medis.

## Cara menjalankan secara lokal

Persyaratan: Node.js versi yang kompatibel dengan Vite dan npm.

```bash
npm install
npm run dev
```

Untuk memeriksa proyek:

```bash
npm test
npm run build
npm run audit
```

## Teknologi

- JavaScript, Vite
- Three.js dan WebGL
- Blender 4.x untuk pembuatan prototype
- GLB/GLTF, armature, shape keys/morph targets
- GitHub Actions dan GitHub Pages

## Prinsip proyek

- Satu model manusia digital yang berkelanjutan, bukan kumpulan model terpisah.
- Perubahan dimensi tubuh dan kontrol manual bekerja pada model yang sama.
- Variasi anatomi alami dihormati; tidak ada satu bentuk tubuh atau anatomi yang dianggap sebagai bentuk ideal universal.
- Hasil akhir harus melalui pemeriksaan visual, teknis, dan kualitas deformasi sebelum dinyatakan siap.
