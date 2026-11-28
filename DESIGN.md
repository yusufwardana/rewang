# RewangOS UI direction

Modern local worker directory for Solo Raya households. Redesign mengikuti referensi pin Pinterest Job Finder karya @siren.uix.

## Reference adaptation

Reference: https://in.pinterest.com/pin/1142929211720386873/ — Job Finder app UI (dua layar HP: beranda + detail pekerjaan). Identitas hijau lama (mint #e9f4e9, emerald #087a48, forest #163e32, canvas #f5f7f6, pavilion hero) sudah dihapus total dan diganti sistem biru di bawah.

| Elemen pin | Adaptasi di RewangOS |
|---|---|
| Header lokasi + avatar + lonceng | Header lokasi "Solo Raya" + select kecamatan di hero |
| Strip pengingat interview + countdown | Strip ketersediaan nyata "{n} pekerja tersedia hari ini" (dari data, tanpa angka inventaris) |
| Search bar + ikon filter | Search bar pill + tombol "Cari Pekerja" gradien biru |
| Chip filter pill (aktif biru) | Chip kategori pill dari data, terikat state `category` |
| Carousel kartu, satu kartu unggulan biru + kartu putih mengintip | Carousel "Direkomendasikan": kartu pertama = pekerja tersedia rating tertinggi (dihitung dari data), gradien biru |
| Kartu putih: nama, kategori, lokasi, gaji, badge Trusted | Kartu pekerja putih: nama, kategori, kecamatan, tarif/hari, rating, badge "Terverifikasi" hijau |
| Detail: logo besar, chip, 3 kolom fakta, deskripsi, CTA "Apply Now" | Detail pekerja: header gradien biru, 3 kolom fakta Layanan / Tarif per hari / Wilayah, Tentang + skill, CTA gradien biru "Hubungi via WhatsApp" (alur kredit sama) |
| Paket harga | Kartu paket kredit putih; paket unggulan ("hemat") gradien biru |

Yang sengaja TIDAK diadaptasi: tombol bookmark merah (tidak ada fitur simpan); bottom nav + tombol tengah bulat terangkat (pola aplikasi mobile, Rewang adalah website); strip countdown interview (tidak ada datanya); tab Description/Company (tidak ada data perusahaan). Data pekerja tidak punya field jam kerja, jadi kolom fakta ketiga memakai Tarif, bukan Jam Kerja.

## Identity — token biru

- Background `#F1F2F5`; permukaan putih `#FFFFFF`; permukaan sekunder `#EEF1F4`.
- Primer `#1279B8`, primer gelap `#0A5C90`; aksen gradien `#1279B8 → #0A5C90`.
- Teks `#111827`; teks sekunder `#5B6470` (≥4,5:1 di atas `#F1F2F5` 5,36:1 dan `#EEF1F4` 5,29:1); garis `#E5E9ED` (kartu dipisah shadow lembut, tanpa border keras).
- Gold `#e4bd68` hanya untuk bintang rating; badge Terverifikasi bg `#DCFCE7`, teks `#14532D`, ikon `#22C55E`; merah `#E53935` hanya ikon; tombol WhatsApp tetap hijau brand `#1F7A4D` (bukan bagian sistem primer).
- Kicker memakai primer gelap `#0A5C90` (6,37:1 di atas background); teks di atas gradien biru memakai putih penuh; badge Terverifikasi pill hijau `#DCFCE7`/`#14532D` di semua kartu (termasuk kartu unggulan biru).
- Warna status memakai token semantik di `:root` (`--success-*`, `--warning-*`, `--danger-*`, `--ok-*`, `--bad-*`, `--warn-text`, `--dark-tile`, `--dark-toast`, `--on-dark-sky`); tidak ada hex mentah untuk status di komponen.
- Favicon: SVG inline (data-URI) — kotak biru `#1279B8`, huruf R putih, aksen emas `#e4bd68`.
- DM Sans di seluruh tampilan: judul tebal rapat, isi reguler yang mudah dibaca.
- Kartu radius `1.25rem` (16–24px), chip dan tombol pill penuh, bayangan lembut, whitespace lega, satu aksi utama per layar.

## Keputusan kontras

Biru terang pin (`#2EA8E6 → #1E8FD0`) hanya dipakai sebagai aksen dekoratif: dengan teks putih kontrasnya hanya ~2,2–3,5:1, gagal 4,5:1. Semua permukaan berteks putih (tombol, chip aktif, kartu unggulan, header detail) memakai gradien yang digelapkan `#1279B8 → #0A5C90` (~4,6:1 ke atas). Teks sekunder di atas permukaan abu-abu memakai `#5B6470` (≥4,5:1); kicker memakai `#0A5C90`. Target sentuh minimum 44px; motion terbatas pada feedback interaksi dan menghormati `prefers-reduced-motion`.

## Composition

- Header putih pill berisi navigasi akun; membungkus ke baris navigasi terpisah di HP.
- Hero vertikal tanpa gambar: judul, deskripsi, strip ketersediaan, pilih kecamatan, lalu panel search putih.
- Carousel "Direkomendasikan" di atas grid direktori; kartu pekerja putih konsisten: foto/inisial, nama, kategori, kecamatan, rating, tarif, status ketersediaan, kontak terkunci/terbuka.
- Dashboard (buyer/worker/admin) dan halaman legal memakai token yang sama; status amber/merah dipertahankan sebagai makna semantik.
- Ikon mempertahankan maknanya: lokasi, kredit, search, status, WhatsApp. Tidak ada foto, logo, atau testimoni inventaris.

## Data and behavior

- Directory data and ratings come from Supabase.
- Credit purchase uses Midtrans sandbox; server verification grants credits. Contact unlock and claims use existing RPCs.
- Legal text and printable consent fields retain their content and print rules.
