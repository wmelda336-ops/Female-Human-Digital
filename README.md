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
- Tinggi badan dapat diatur 110–250 cm dan berat badan 30–180 kg melalui slider maupun input angka.
- Profil BMI ditampilkan sebagai indikator umum; bukan pengukuran komposisi tubuh atau prediksi bentuk anatomi.
- Bagian yang dikunci tidak ditimpa ketika dimensi tubuh atau parameter modul diubah.
- Nilai parameter morph dibatasi pada rentang 0 sampai 1.
- Perubahan parameter disimpan pada state modul dan diterapkan ke viewer ketika target tersedia.

### Editor material kulit dan rambut
- Panel Identity menyediakan pemilih warna kulit dan kontrol roughness material.
- Panel Hair menyediakan warna rambut, roughness, visibilitas mesh rambut, serta slider panjang dan volume rambut kepala.
- Panel Hands menyediakan slider curl individual untuk ibu jari dan setiap jari pada tangan kiri dan kanan melalui tulang rig masing-masing.
- Panel Feet menyediakan slider curl individual untuk setiap jari kaki kiri dan kanan.
- Slider panjang dan volume terhubung ke morph target **Hair_Length** dan **Hair_Volume** pada mesh strand.
- Material di-clone ketika model dimuat agar perubahan editor tidak menimpa material sumber GLB.
- Kontrol material mengikuti Lock/Manual Override pada modul aktif.

**Batasan material:** kontrol warna kulit mengubah tint material di atas peta base-color; hasil tetap dipengaruhi tekstur, pencahayaan, dan color management. Pengaturan rambut saat ini berlaku untuk mesh scalp/strand yang tersedia, bukan sistem grooming produksi.

### Peta tekstur kulit dan geometri rambut prototype
- Generator Blender membuat dan menanamkan peta **base color, normal, dan roughness** ke dalam GLB.
- Audit aset memeriksa ketiga node tekstur PBR tersebut pada material kulit.
- Scalp cap dan strand rambut menjadi mesh terpisah; strand sisi/belakang dibuat lebih panjang.
- Generator menambahkan geometri rambut vellus pada torso dan terminal hair prototype pada area mons pubis.
- Body hair memiliki varian geometri density Low/Medium/High, thickness Fine/Thick, length Short/Long, dan toggle visibilitas terpisah untuk vellus serta terminal hair.
- Modul Breast memiliki geometri areola dan nipple terpisah dengan morph target ukuran areola, proyeksi nipple, dan ukuran nipple.
- Mesh strand scalp memiliki dua morph target untuk panjang dan volume; detail tekstur helai rambut belum tersedia.

**Batasan:** peta kulit masih dibuat secara prosedural, bukan hasil pemindaian/foto kulit. AO map belum tersedia. Scalp groom masih prototype; density scalp, tekstur helai, garis rambut, dan distribusi rambut tubuh lengkap belum menjadi sistem produksi.

### Model 3D dan pipeline
- Generator model dasar tersedia untuk Blender 4.x dan menghasilkan mesh tubuh, rig, serta aset rambut.
- Primary body mesh memiliki 34 shape key FHD untuk wajah, tubuh, payudara, abdomen, pinggang, pinggul, bokong, kulit, leher, punggung, lengan/tungkai, tangan, kaki, dan anatomi eksternal.
- Mesh strand rambut memiliki 2 morph target tambahan untuk panjang dan volume.
- Geometri mata terpisah terdiri dari sclera, iris, dan pupil untuk kedua mata.
- Modul Intimate memiliki geometri blockout eksternal terpisah untuk mons pubis, labia, clitoral hood, perineum, dan kontur perianal, dengan 5 morph target.
- Rig prototype mencakup tulang jari, ibu jari, dan jari kaki individual; audit memeriksa binding mesh digit ke tulang masing-masing.
- Editor Hands dan Feet mengubah rotasi tulang jari tangan/kaki secara individual, lalu menyimpan nilai pose pada state model yang sama.
- Registry morph target, state store, manifest aset, generator Blender, dan tes controller diperbarui agar kelompok target dikenali secara konsisten.
- Prototype juga mencakup armature dan ekspor GLB.
- Controller memeriksa morph target pada model yang dimuat dan melaporkan target yang tidak ditemukan.

## Status pengembangan

| Komponen | Status |
|---|---|
| Fondasi website dan viewer 3D | Tersedia; model prototype dimuat otomatis saat deployment |
| 14 modul anatomi pada antarmuka | Tersedia |
| State store, preset usia, lock dan override | Diimplementasikan; pengujian integrasi berlanjut |
| Generator model dasar Blender | Tersedia sebagai prototype |
| Shape key/morph target prototype | 34 target FHD pada tubuh + 2 rambut scalp; perlu pemeriksaan deformasi visual |
| Build dan deployment terbaru | Periksa [GitHub Actions](https://github.com/wmelda336-ops/Female-Human-Digital/actions) |
| Editor material kulit/rambut dasar | Diimplementasikan; perlu QA pada GLB bertekstur |
| Kontrol panjang/volume rambut kepala | Morph target nyata tersedia pada mesh strand prototype; perlu QA deformasi |
| Kontrol body hair | Density, thickness, length, warna/roughness, dan visibilitas per jenis tersedia melalui varian mesh |
| Peta tekstur kulit PBR | Base color, normal, roughness tertanam di GLB; belum peta hasil pemindaian dan belum ada AO |
| Geometri mata | Sclera, iris, dan pupil dibuat sebagai objek terpisah; posisi masih dalam tahap QA visual |
| Geometri scalp dan strand rambut prototype | Tersedia; panjang/volume dapat diedit, kualitas groom masih prototype |
| Geometri body hair vellus/terminal | Blockout tersedia dan dirig; density Low/Medium/High, thickness Fine/Thick, length Short/Long, visibilitas terpisah |
| Geometri anatomi eksternal | Blockout dengan 5 morph target; wajib ditinjau dan disempurnakan secara anatomi |
| Detail areola dan nipple | Geometri terpisah dengan 3 morph target; perlu QA anatomi dan visual |
| Model anatomi fotorealistis produksi | Belum selesai |
| Validasi anatomi dan kualitas deformasi | Belum selesai |

**Penting:** preset usia berisi nilai awal ilustratif, bukan aturan biologis atau prediksi perubahan tubuh setiap orang. Morph target hanya menghasilkan perubahan visual jika model GLB yang dimuat memiliki nama target yang sesuai. Distribusi rambut tubuh yang lebih lengkap dan penyempurnaan anatomi eksternal masih membutuhkan geometri, material, tekstur, serta tinjauan anatomi khusus; blockout saat ini belum tervalidasi secara medis. Prototype saat ini belum merupakan model fotorealistis atau model yang tervalidasi secara medis.

## Model bawaan website

Pada deployment GitHub Pages, workflow mengambil GLB yang dihasilkan oleh job Blender dan menyalinnya ke `dist/assets/fhd_base_mesh_prototype.glb`. Viewer memuat aset tersebut secara otomatis. Untuk preview lokal, jalankan generator Blender terlebih dahulu dan salin GLB hasilnya ke `public/assets/fhd_base_mesh_prototype.glb`; jika aset lokal belum dibuat, gunakan tombol pemilih model untuk memuat GLB/GLTF. Model ini masih blockout prototype, bukan anatomi fotorealistis atau aset tervalidasi medis.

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
- Perubahan preset usia dan kontrol manual bekerja pada model yang sama.
- Variasi anatomi alami dihormati; tidak ada satu bentuk tubuh atau anatomi yang dianggap sebagai bentuk ideal universal.
- Hasil akhir harus melalui pemeriksaan visual, teknis, dan kualitas deformasi sebelum dinyatakan siap.
