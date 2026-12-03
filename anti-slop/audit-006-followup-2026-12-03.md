# Tindak lanjut Audit 006: temuan 1 dan 2

Tanggal: 3 Desember 2026, Asia/Jakarta. Pengguna menyetujui kedua temuan untuk diperbaiki. Laporan awal: [Audit 006](<D:/Project/rewang/anti-slop/audit-006-2026-12-03.md>).

## Perubahan

1. **Temuan 1 diperbaiki.** Halaman umum dan dashboard memakai token --app-shell-width sebesar 480px, dengan margin tengah dan lebar penuh pada layar yang lebih kecil. Batas yang sama juga berlaku pada rentang 481 sampai 520px, sehingga tidak ada lagi selisih antara shell dan navigasi di rentang tersebut. Implementasi: [index.css:51](<D:/Project/rewang/index.css:51>) dan [index.css:74](<D:/Project/rewang/index.css:74>).
2. **Temuan 2 diperbaiki.** Dashboard menjadi named inline-size container. Breakpoint mengikuti lebar shell, sehingga navigasi bawah, susunan kartu, tabel, dan ukuran judul tetap memakai komposisi ponsel pada monitor lebar. Navigasi dan shell memakai token lebar yang sama; gutter utama 16px dan ruang aman navigasi memakai token yang sudah ada. Implementasi: [dashboard.css:1](<D:/Project/rewang/dashboard.css:1>), [dashboard.css:180](<D:/Project/rewang/dashboard.css:180>), dan [dashboard.css:322](<D:/Project/rewang/dashboard.css:322>).
3. Aturan empat kolom berbasis viewport pada jadwal worker dihapus agar isian hari, status tutup, jam mulai, dan jam selesai tetap dalam dua kolom yang muat di shell. Perubahan hanya kelas layout pada [RoleDashboards.tsx:509](<D:/Project/rewang/RoleDashboards.tsx:509>).

Alasan keputusan: satu lebar shell menjaga konsistensi antarrute; container query mengikuti ruang yang benar-benar tersedia; navigasi bawah mempertahankan akses seluruh tab; token clearance menjaga kontrol terakhir dapat digulir hingga terlihat. Palet, font, data, rute, dan handler aplikasi mengikuti implementasi yang sudah ada.

## Verifikasi layout di browser

Pengujian menggunakan Chromium 158 melalui agent-browser pada aplikasi lokal [localhost](http://127.0.0.1:5173/), dengan DPR 1. Dashboard memakai komponen DashboardShell asli dalam fixture browser berlabel DATA PENGUJIAN, tanpa sesi akun. Isi kartu adalah penanda data uji; tidak ada data akun atau transaksi yang diubah.

Sebelum perubahan, pada viewport 1440px root dashboard berukuran 1440px, sidebar tampil, dan navigasi bawah tersembunyi. Sesudah perubahan, seluruh pemeriksaan geometri lulus untuk **36 kombinasi: 3 konfigurasi navigasi (buyer, worker, admin) dikali 12 lebar layar**.

| Lebar viewport | Shell dashboard | Navigasi bawah | Sidebar | Judul utama |
| --- | --- | --- | --- | --- |
| 1440, 1024, 768, 701, 700, 600, 521, 520, 480px | 480px | 480px, tampil | Tersembunyi | 26,4px |
| 390px | 390px | 390px, tampil | Tersembunyi | 26,4px |
| 380px | 380px | 380px, tampil | Tersembunyi | 26,4px |
| 320px | 320px | 320px, tampil | Tersembunyi | 26,4px |

Pemeriksaan setiap kombinasi: lebar sesuai min(viewport, 480px), posisi di tengah, navigasi tampil, lebar dan posisi navigasi sejajar shell, sidebar tersembunyi, ukuran judul stabil, tidak ada overflow horizontal halaman, dan sisi bawah navigasi berada pada dasar viewport.

Pemeriksaan scroll tambahan pada 1440, 390, dan 320px: navigasi tetap berada pada dasar viewport; kontrol akhir fixture bisa digulir hingga bagian bawahnya berada di atas navigasi. Tombol navigasi admin pada 390px terukur sekitar 71,92 x 44px.

Direktori asli diperiksa pada 1440, 768, 600, 521, 520, 480, 390, dan 320px. Beranda asli diperiksa pada 1440, 520, 390, dan 320px. Lebar halaman dan navigasi cocok pada seluruh ukuran tersebut, tanpa overflow halaman.

Interaksi yang dijalankan: navigasi publik menuju beranda/direktori; tab Transaksi pada fixture mengubah judul dan memanggil callback payments; menu Ganti membuka dan menutup daftar tiga tujuan dashboard. Browser melaporkan errors: [] setelah pemeriksaan. Fungsi login, pembayaran, pengiriman formulir, dan data akun terautentikasi tidak diuji.

Screenshot desktop dan ponsel dibuat sebagai artefak sementara. Model sesi tidak mendukung input gambar, sehingga review lead memakai pengukuran DOM, computed style, dan snapshot aksesibilitas; screenshot tidak diklaim sudah diperiksa secara visual.

## Build dan tes

- **Build produksi lulus:** npm run build menjalankan tsc -b dan vite build, exit code 0. Vite tetap memberi peringatan chunk lebih dari 500kB.
- **Pemeriksa mekanis impeccable:** dijalankan sekali atas tiga berkas yang diubah, hasil [] dan exit code 0.
- **git diff --check lulus.**
- **Suite tes belum hijau:** npm test menghasilkan 3 lulus dan 15 gagal. Seluruh kegagalan dashboard berhenti saat pemuatan modul dengan error Unexpected import: ./lib/job-categories pada [dashboard-harness.cjs:76](<D:/Project/rewang/tests/support/dashboard-harness.cjs:76>).
- **Baseline dikonfirmasi:** 15 tes dashboard dijalankan kembali memakai sumber RoleDashboards dari HEAD, melalui REWANG_TEST_SOURCE_ROOT dalam direktori sementara. Kelima belasnya gagal dengan error yang sama sebelum logika uji dijalankan. Perubahan layout ini tidak menambah impor tersebut. Harness tes tidak diubah dalam cakupan dua temuan ini.

Tes baseline yang gagal:

1. draft remains open while claim submission is pending
2. failed claim preserves the entered evidence and enables retry
3. rejected claim Promise preserves draft and releases busy state
4. successful claim alone closes the form and clears evidence
5. duplicate submit events cannot send the same claim twice
6. admin next page uses the last visible claim cursor without dropping lookahead
7. admin history switches query mode and resets its pagination cursor
8. admin page load errors show retry rather than an empty-queue assertion
9. previous page restores its earlier cursor
10. buyer account reports an RPC rejection inside the still-open claim form
11. saved claim remains successful when refreshing account history fails
12. admin result message follows the returned decision rather than the clicked action
13. a cancelled page response cannot overwrite the new history page
14. buyer claim draft stays mounted and survives tab navigation during a failed request
15. admin parent refresh preserves the selected history view

## Delivery Gate untuk perubahan yang disetujui

- PASS, R-03: geometri shell dan navigasi lulus pada 36 kombinasi fixture, tanpa overflow halaman; kontrol akhir berada di atas navigasi saat halaman digulir sampai bawah.
- PASS, R-35: aplikasi dijalankan, build lulus, pemeriksaan ukuran dan interaksi dicatat; kegagalan suite dan batas verifikasi dilaporkan.
- PASS, R-37: lebar 480px, DM Sans, palet, dan arah desain aplikasi yang sudah ada dipertahankan.
- PASS, R-17/R-23/R-36/R-38: angka laporan berasal dari pengukuran; fixture ditandai data uji; tidak ada aset atau klaim produk baru.
- PASS, R-33 dan Quality Locks dalam cakupan: perubahan ditulis langsung di sumber, dengan satu token lebar untuk shell dan navigasi serta alasan layout yang dicatat.

Status review sumber independen: selesai, tidak ada temuan penting pada diff dalam cakupan dua perbaikan. Reviewer menelusuri token lebar dan border-box, container query, posisi fixed navigasi, reflow jadwal/tabel/kartu, serta jalur impor CSS pada rute asli. Gambar fixture juga tidak dapat dibaca oleh model reviewer; tidak ada klaim inspeksi visual screenshot.

Status produk: perbaikan layout nomor 1 dan 2 telah diverifikasi dalam cakupan di atas. Laporan ini tidak menyatakan seluruh tes proyek lulus atau seluruh dashboard akun telah diuji.

## Tambahan: halaman input pekerja

Halaman /admin/input-pekerja dilaporkan masih melebar setelah commit 9b9d6ed. Rute ini memakai .intake-page tersendiri, sehingga perbaikan .dashboard-root sebelumnya belum menjangkaunya. Baseline browser pada viewport 1440px: root 1440px, konten 1120px, dan formulir/pratinjau tersusun berdampingan.

Perbaikan lanjutan pada [index.css:74](<D:/Project/rewang/index.css:74>) memasukkan .intake-page ke shell bersama dengan batas 480px, margin tengah, dan border/shadow yang sama. [admin-worker.css:1](<D:/Project/rewang/admin-worker.css:1>) memakai container intake, gutter 16px per sisi, header yang dapat membungkus, serta ukuran judul/padding dan breakpoint yang mengikuti ruang kontainer. Formulir dan pratinjau tersusun ke bawah. Pendaftaran mandiri yang memakai kelas dan wizard yang sama ikut mendapat layout konsisten.

Bukti verifikasi tambahan:

- PASS, R-03: **60 kombinasi** komponen WorkerWizard asli, yaitu mode admin dan mandiri, masing-masing tiga langkah, pada lebar 1440, 1024, 768, 600, 521, 520, 480, 390, 360, dan 320px. Lebar root sesuai min(viewport, 480px), posisi tengah, judul 32px, field dan pratinjau tersusun satu kolom, formulir muat, dan tidak ada elemen terlihat melewati sisi shell atau overflow horizontal halaman.
- PASS, R-35: panel Ketentuan Worker dibuka dan ditutup pada lebar 390px; panel tetap muat di shell. Tombol Kembali mengubah langkah Verifikasi ke Pekerjaan. Browser melaporkan errors: [].
- PASS, build: npm run build berhasil, termasuk pemeriksaan TypeScript; pemeriksa mekanis impeccable atas dua stylesheet menghasilkan []; git diff --check lulus.
- Suite tetap 3 lulus dan 15 gagal dengan error baseline Unexpected import: ./lib/job-categories yang telah dijelaskan di atas. Perubahan lanjutan hanya CSS, tanpa perubahan kode harness atau impor JavaScript.
- Batas: browser audit tidak memiliki sesi admin. Pengukuran memakai WorkerWizard asli dengan pembungkus kelas halaman yang sama dan penanda pengujian; tidak ada login, penyimpanan pekerja, pengiriman formulir, atau perubahan backend. Verifikasi memakai geometri DOM, computed style, dan snapshot aksesibilitas, tanpa klaim inspeksi screenshot atau perangkat fisik.

Review sumber lanjutan: selesai, tidak ada temuan penting berdasarkan diff terhadap HEAD 9b9d6ed. Reviewer menelusuri shell 480px dan border-box, cakupan container intake, gutter, pembungkusan header, fieldset dan kontrol, pendaftaran mandiri, jalur impor CSS, serta media query forced-colors yang dipertahankan. Reviewer tidak menjalankan browser/build/tes; bukti runtime berasal dari pemeriksaan lead di atas.
