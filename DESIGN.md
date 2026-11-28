# RewangOS UI direction

Modern local worker directory for Solo Raya households. Redesign total 28 Nov 2026
mengikuti tiga referensi: Job Finder @siren.uix (home + list/detail) dan pola
Bidyava (grid ubin, daftar baris, tab tersegmentasi — pola saja, palet tetap biru).
Beranda + detail (commit `6f40b39`), perbaikan kontras (`d83daa69`), dashboard
(`4cdbb98c`), wizard/auth/legal (commit ini) — semuanya dalam sistem yang sama.

## Reference adaptation

Referensi 1 — Job Finder home: https://in.pinterest.com/pin/1142929211720386873/
Referensi 2 — Job Finder list + detail (layar yang sama, @siren.uix).
Referensi 3 — Bidyava (aplikasi ujian, palet kuning-oranye): yang diambil hanya
polanya — hero gradien, grid 6 ubin kategori pastel berikon, kartu horizontal,
daftar baris berikon, tab tersegmentasi. Palet kuning-oranye TIDAK dipakai.

| Elemen referensi | Adaptasi di RewangOS |
|---|---|
| Ref 1 header lokasi + avatar + lonceng | Header pill "Lokasi saya" + select kecamatan (pindah dari hero); avatar diganti saldo kredit + tombol Masuk/Akun; tanpa lonceng (tidak ada data notifikasi) |
| Ref 1 strip pengingat interview + countdown | Strip ketersediaan nyata "{n} pekerja tersedia hari ini" (dari data, tanpa angka inventaris) |
| Ref 1 search bar + ikon filter | Search pill + tombol filter di kanan yang menggulir ke filter; di bawahnya baris filter pill kategori yang bisa di-scroll horizontal |
| Ref 1 chip filter pill (aktif biru) | Chip kategori pill dari data, terikat state `category`; tab tersegmentasi Semua / Tersedia hari ini / Kontak terbuka di atas daftar (pola ref 3) |
| Ref 1 carousel kartu, satu kartu unggulan biru + kartu putih mengintip | Carousel "Direkomendasikan": kartu pertama = pekerja tersedia rating tertinggi (dihitung dari data), gradien biru; header "Lihat semua" |
| Ref 1 "Latest Post" | Seksi direktori "Pekerja terbaru" + hitungan nyata "{n} pekerja ditemukan" (pola ref 2 "212 Jobs Found") |
| Ref 1 bottom nav + tombol tengah bulat terangkat | Bottom nav HANYA di HP (≤690px): Beranda / Daftar / Cari (FAB terangkat) / Kredit / Akun; desktop tetap header |
| Ref 2 daftar kartu + tombol Apply | Kartu pekerja horizontal: avatar + nama/kategori/kecamatan/rating di kiri, tarif + status di kolom kanan, tombol "Buka kontak, 1 kredit" ala Apply di strip bawah (alur kredit sama) |
| Ref 2 detail: logo besar, chip, 3 kolom fakta, tab Description/Company, "Apply Now" | Detail pekerja: header gradien biru (nama, kategori, rating • job • pengalaman), 3 kolom fakta Layanan / Tarif per hari / Wilayah, tab tersegmentasi Tentang / Review (dari data; tidak ada data perusahaan), CTA gradien biru "Buka kontak…" (alur kredit sama) |
| Ref 3 grid 6 ubin kategori pastel berikon | Seksi "Layanan apa yang dicari?": 6 kategori terbanyak dari data, tiap ubin berisi ikon (dipetakan dari nama kategori), nama, dan jumlah pekerja nyata; klik mengatur filter kategori |
| Ref 3 kartu horizontal | Kartu paket kredit jadi scroll horizontal di HP, grid 3 kolom di desktop |
| Ref 3 daftar baris berikon + tab tersegmentasi | "Cara kerja" jadi daftar 3 baris berikon (ikon + judul + deskripsi + chevron); tab tersegmentasi dipakai di daftar dan di detail |
| Paket harga | Kartu paket kredit putih; paket unggulan ("hemat") gradien biru |

Yang sengaja TIDAK diadaptasi: tombol bookmark merah (tidak ada fitur simpan);
strip countdown interview (tidak ada datanya); warna kuning-oranye Bidyava
(palet tetap biru); foto/logo/testimoni inventaris; jam kerja di kolom fakta
(data pekerja tidak punya field jam kerja — dipakai Tarif).

## Identity — token biru

- Background `#F1F2F5`; permukaan putih `#FFFFFF`; permukaan sekunder `#EEF1F4`.
- Primer `#1279B8`, primer gelap `#0A5C90`; aksen gradien `#1279B8 → #0A5C90`.
- Teks `#111827`; teks sekunder `#5B6470` (≥4,5:1 di atas `#F1F2F5` 5,36:1 dan `#EEF1F4` 5,29:1); garis `#E5E9ED` (kartu dipisah shadow lembut, tanpa border keras).
- Ubin kategori memakai tint biru pastel (`#E3EFF8`, `#DCE9F5`, `#E8F1F8`, `#DDEAF6`, `#E6EEF6`, `#DFEDF7`) dengan teks gelap; ikon di atas putih 75% — kontras teks tetap ≥4,5:1.
- Gold `#e4bd68` hanya untuk bintang rating; badge Terverifikasi bg `#DCFCE7`, teks `#14532D`, ikon `#22C55E`; merah `#E53935` hanya ikon; tombol WhatsApp tetap hijau brand `#1F7A4D` (bukan bagian sistem primer).
- Kicker memakai primer gelap `#0A5C90` (6,37:1 di atas background); teks di atas gradien biru memakai putih penuh; badge Terverifikasi pill hijau `#DCFCE7`/`#14532D` di semua kartu (termasuk kartu unggulan biru).
- Warna status memakai token semantik di `:root` (`--success-*`, `--warning-*`, `--danger-*`, `--ok-*`, `--bad-*`, `--warn-text`, `--dark-tile`, `--dark-toast`, `--on-dark-sky`); tidak ada hex mentah untuk status di komponen.
- Favicon: SVG inline (data-URI) — kotak biru `#1279B8`, huruf R putih, aksen emas `#e4bd68`.
- DM Sans di seluruh tampilan: judul tebal rapat, isi reguler yang mudah dibaca.
- Kartu radius `1.25rem` (16–24px), chip dan tombol pill penuh, bayangan lembut, whitespace lega, satu aksi utama per layar.

## Keputusan kontras

Biru terang pin (`#2EA8E6 → #1E8FD0`) hanya dipakai sebagai aksen dekoratif: dengan teks putih kontrasnya hanya ~2,2–3,5:1, gagal 4,5:1. Semua permukaan berteks putih (tombol, chip aktif, kartu unggulan, header detail, tab tersegmentasi aktif, FAB bottom nav) memakai gradien yang digelapkan `#1279B8 → #0A5C90` (~4,6:1 ke atas). Teks sekunder di atas permukaan abu-abu memakai `#5B6470` (≥4,5:1); kicker memakai `#0A5C90`. Target sentuh minimum 44px; motion terbatas pada feedback interaksi dan menghormati `prefers-reduced-motion`.

Tabel kontras (rumus WCAG, dihitung 28 Nov 2026 — semua kombinasi baru lolos ≥4,5:1):

| Kombinasi | Rasio | Keterangan |
|---|---|---|
| Putih vs `#1279B8` | 4,72:1 | Teks di atas gradien terang, tombol utama, tab aktif, chip aktif, FAB |
| Putih vs `#0A5C90` | 7,13:1 | Teks di atas gradien gelap, angka langkah wizard aktif |
| `#0A5C90` vs `#F1F2F5` | 6,37:1 | Kicker, tautan "Lihat semua", judul wizard |
| `#0A5C90` vs `#E3EFF8` | 6,10:1 | Strip ketersediaan, ikon tile pastel |
| `#5B6470` vs `#F1F2F5` / `#EEF1F4` / putih | 5,36 / 5,29 / 6,00:1 | Teks sekunder di semua permukaan |
| `#111827` vs ubin pastel | 14,38–15,52:1 | Nama ubin kategori |
| `#5B6470` vs ubin pastel | 4,86–5,25:1 | Hitungan pekerja di ubin |
| Putih vs `#0F2A3D` (toast) | 14,80:1 | Teks toast |
| `#7DD3FC` vs `#0F2A3D` | 8,88:1 | Ikon cek toast |
| `#14532D` vs `#DCFCE7` | 8,30:1 | Badge Terverifikasi |
| `#111827` vs putih | 17,74:1 | Chip keahlian belum terpilih, teks utama kartu |

Perbaikan kontras yang sudah diterapkan: teks aksen `#1279B8` di atas background
halaman (`4,21:1`) diganti `#0A5C90` (`6,37:1`) di 7 tempat (tautan hero
"Daftar jadi pekerja", "Lihat semua" ×2, kicker ×4) dan judul wizard.
Tindak lanjut yang belum dikerjakan: bintang rating emas `#e4bd68` di atas
`#EEF1F4` hanya `1,57:1` — sudah begitu sejak redesign 27 Nov 2026 (bukan
regresi redesign ini); pengganti `#9A6700` pun hanya `4,29:1` di atas
`#EEF1F4`, jadi butuh emas yang lebih gelap bila mau diperbaiki.

## Composition

- Header putih pill berisi brand, pill lokasi, navigasi akun, dan saldo kredit; membungkus ke baris navigasi terpisah di HP.
- Hero ringkas: judul, deskripsi, strip ketersediaan, baris lokasi, lalu panel search putih (search pill + filter pill kategori).
- Grid ubin kategori (6 ubin) di bawah hero; carousel "Direkomendasikan" di atas grid direktori; kartu pekerja putih konsisten: foto/inisial, nama, kategori, kecamatan, rating, tarif, status ketersediaan, kontak terkunci/terbuka.
- Daftar memakai tab tersegmentasi (Semua / Tersedia hari ini / Kontak terbuka) + filter rail kategori/kecamatan di desktop; kartu daftar horizontal ala ref 2.
- Detail pekerja memakai tab Tentang / Review; paket kredit scroll horizontal di HP.
- Bottom nav hanya HP; toast naik di atas bottom nav (`bottom: 6rem` di ≤690px) dan halaman diberi `padding-bottom` agar footer tidak tertutup.
- Dashboard (buyer/worker/admin), wizard pendaftaran, dan halaman legal memakai token yang sama; status amber/merah dipertahankan sebagai makna semantik.
- Ikon mempertahankan maknanya: lokasi, kredit, search, status, WhatsApp. Tidak ada foto, logo, atau testimoni inventaris.

## Dashboard — penyatuan dialek (28 Nov 2026)

Dashboard sebelumnya memakai dialek kedua (border keras, radius kecil, nav
kotak); kini disatukan dengan beranda tanpa mengubah isi, urutan, atau alur
panel mana pun (antrean, KPI, notifikasi, pengajuan, undangan, klaim — semua
tetap; semua pemanggilan RPC tetap):

- Panel dan kartu KPI: radius `1.25rem` / `1rem`, shadow lembut, tanpa border
  keras (mobile `1rem`).
- Ikon KPI jadi tile pastel biru (`#E3EFF8` + `#0A5C90`, `2.75rem`, radius
  `.9rem`, sama seperti `.tile-icon` / `.how-icon` beranda).
- Grid KPI worker yang hanya 3 item memakai modifier 3 kolom
  (`.dashboard-kpi-grid--worker`) supaya tidak ada kolom keempat yang kosong.
- Nav sidebar jadi pill penuh (`999px`) + ikon tile; item aktif biru solid +
  teks putih (ikon aktif putih di atas tile putih translusen, bukan emas).
- Mobile nav bawah disamakan dengan bottom nav beranda (latar putih 92% +
  blur, item aktif biru solid + teks putih); item dan rutenya tidak berubah.
- Baris daftar/notifikasi jadi row-item ala Bidyava: ikon tile pastel di kiri
  (`.dashboard-record-icon`), judul + subteks di tengah, status + aksi di
  kanan. Ikon per jenis baris: notifikasi Bel, order CreditCard, kontak
  MessageCircle, klaim CircleHelp, antrean pendaftaran Users, perubahan
  profil BriefcaseBusiness, izin BadgeCheck.
- Banner profil worker memakai gradien biru `#1279B8 → #0A5C90` (teks putih),
  radius `1.25rem`.
- Tombol utama dan outline jadi pill (`999px`); tombol mini dan logout
  `.75rem`; kartu auth radius `1.25rem` + shadow.
- Label ketersediaan di-Indonesiakan di semua tempat: "Tersedia"/"Sibuk"
  (toggle worker, catatan formulir, tombol admin "Set Tersedia"/"Set Sibuk",
  pratinjau input manual). Teks legal yang menyebut "Open Job atau Busy"
  sengaja TIDAK diubah (butuh keputusan sendiri).
- Tautan `/admin/input-pekerja` sudah ada di dashboard admin (heading +
  aksi panel Pekerja) — tidak ditambah.

## Wizard / auth / legal (28 Nov 2026)

Wizard pendaftaran (`WorkerWizard`, dipakai jalur admin dan jalur mandiri
`/daftar-pekerja`) dan halaman legal disamakan ke sistem baru; alur 3 langkah,
validasi, upload, dan pemanggilan RPC tidak berubah:

- Langkah wizard jadi segmented pills (pola ref 3): container pill
  `surface-2`, langkah aktif biru solid + teks putih, angka langkah aktif di
  atas tile putih + teks `#0A5C90`. Perilaku progres dan `aria-current` tetap.
- Kartu form/gate/pratinjau: radius `1.25rem` + shadow, tanpa border keras;
  footer kartu pratinjau mengikuti radius baru.
- Tombol utama wizard jadi pill (`999px`), tombol sekunder `.75rem`;
  pesan, kotak toggle/konsen, dan portofolio `.75rem`.
- Pilihan keahlian jadi pill chips (hanya di `.intake-skills`; kotak konsen
  dan toggle tetap baris): chip belum terpilih putih + teks gelap, terpilih
  biru solid + teks putih (via `:has(input:checked)`; input tetap bisa
  difokuskan keyboard).
- Pratinjau kartu seperti kartu pekerja beranda: inisial avatar putih di
  atas biru (bukan emas), badge Terverifikasi pill hijau, kategori dan tarif
  biru di atas putih.
- Judul halaman wizard memakai `#0A5C90` (kontras `6,37:1`).
- Input wizard tetap ber-border `#9AA3AB` (perbaikan batch 1 dipertahankan).
- Tombol Google (`.google-signin`, dipakai semua peran) radius `.75rem`;
  divider "atau" tetap.
- Halaman legal: `line-height` `1.65 → 1.7`, kartu dokumen radius `1.25rem`;
  `max-width 44rem` sudah ada. Isi teks legal dan aturan print TIDAK berubah.

## Penyimpangan dari brief yang dicatat

- Bottom nav: FAB tengah adalah "Cari" (fokus ke search), bukan "Daftar jadi
  pekerja" seperti brief; jalur pendaftaran tetap ada lewat tombol hero
  "Daftar jadi pekerja". Bottom nav juga tidak memuat tautan Admin (admin
  tetap bisa lewat header-nav).
- Header-nav di HP dibungkus ke baris kedua penuh, bukan disembunyikan
  seperti brief — navigasi tetap terjangkau, hanya memakan ruang vertikal.
- Tab "Review" di detail pekerja selalu tampil, bukan hanya bila ada data —
  tetapi dengan empty state berlabel ("Belum ada review untuk pekerja ini."),
  bukan tab kosong. Tab direset ke "Tentang" setiap kali detail dibuka.
- Bintang rating emas `#e4bd68` di atas `#EEF1F4` hanya `1,57:1` (lihat
  catatan di tabel kontras) — tindak lanjut, bukan regresi.

## Data and behavior

- Directory data and ratings come from Supabase.
- Credit purchase uses Midtrans sandbox; server verification grants credits. Contact unlock and claims use existing RPCs.
- Legal text and printable consent fields retain their content and print rules.
- Semua angka di UI (jumlah tersedia, jumlah ditemukan, jumlah per kategori, jumlah review) dihitung dari data Supabase; tidak ada angka inventaris.

## Redesign Brewly — mobile PWA (28 Nov 2026)

Keputusan founder 28 Nov 2026 15:57 WIB: "Tetap biru RewangOS, layout ikut
Brewly". Referensi: 10 layar aplikasi kopi Brewly (onboarding, home, menu,
detail produk, cart, track order, rewards, food & snacks, wishlist, profile).
Yang diadopsi hanya bahasa layout-nya; palet hijau-krem Brewly TIDAK dipakai,
token biru di atas tetap berlaku. Commit: PWA `e0012df6`, wizard/legal
`886e78bc`, beranda/detail/kredit `96d367ae`, dashboard `6dd481f8` +
`2f3909a1`. Semua deployment Vercel READY; logika bisnis tidak berubah.

- App shell mobile-first: konten max-width 480px di tengah (min-width 521px:
  border samping + shadow, backdrop luar `#E2E7EB`); di HP memenuhi layar.
  Dialog dibatasi 30rem. Bottom nav selalu tampil di semua lebar (Beranda /
  Daftar / Kredit / Akun), gerbang peran tetap; FAB "Cari" dihapus, search
  pill tetap di beranda. Header tetap tidak sticky (keputusan batch 3).
- Beranda: kategori jadi daftar baris (ikon pastel + nama + jumlah nyata +
  chevron); daftar pekerja jadi baris ala menu Brewly (foto 4rem + nama +
  badge + kategori + kecamatan + rating, tarif + status kanan, tombol bulat
  "+" gradien yang membuka detail). Strip kontak/unlock/WA di kartu daftar
  dihapus — alur itu tetap lengkap di modal detail.
- Detail pekerja: foto besar 11rem di atas, nama + tarif, rating, 3 kolom
  fakta Layanan/Tarif/Wilayah, tab Tentang/Review, CTA gradien "Buka kontak".
- Kredit: kartu saldo gradien biru "Kredit saya: N" + daftar "Cara dapat
  kredit" (teks lama verbatim); paket jadi baris item + pilih; modal checkout
  berisi ringkasan "Paket / Total = harga paket" tanpa fee apa pun.
- Dashboard: kartu header profil gradien (avatar + nama + email + peran),
  KPI pertama gradien ala kartu Rewards, klaim garansi jadi timeline 3
  langkah (Dikirim → Ditinjau admin → Keputusan) dari status yang sudah ada,
  RolePicker jadi kartu putih, seksi "Izin tampil" dibungkus + highlight
  massal. Item aktif bottom nav dashboard = pill biru muda (bukan blok biru
  penuh); penyamaan harfiah kelas `.bottom-nav` butuh edit DashboardShell.tsx
  (belum dilakukan).
- Wizard: CTA utama gradien penuh (di HP jadi kolom, CTA di atas), progress
  bar tipis di bawah langkah tersegmentasi, pratinjau disamakan kartu beranda,
  label email login + chip "Opsional". Legal: dokumen jadi daftar baris
  (tile ikon + judul + chevron); isi teks legal dan aturan print tidak berubah.
- PWA: `public/manifest.webmanifest` (standalone, theme `#1279B8`),
  `public/icon.svg` (decode persis favicon), `public/sw.js` (cache
  "rewangos-v1": aset statis cache-first, navigasi/HTML network-first,
  API/Supabase/Midtrans network-only, hapus cache lama saat activate),
  registrasi SW di main.tsx (guard + try/catch), link manifest + meta Apple
  di index.html, pengecualian rewrite `/sw.js`, `/manifest.webmanifest`,
  `/icon.svg` di vercel.json.
- Bintang rating DIPERBAIKI (cacat lama 1,57:1 selesai): emas baru
  `--gold-strong` `#946200` — 4,62:1 di atas `#EEF1F4`, 5,24:1 di atas putih;
  di atas gradien biru bintang memakai putih. `#e4bd68` lama tinggal sebagai
  aksen dekoratif. Catatan: pekerja dashboard menghitung `#8A5A00` (5,93:1 di
  atas putih, 5,23:1 di atas `#EEF1F4`) sebagai alternatif yang juga lolos.

Yang sengaja TIDAK diadaptasi: fitur favorit/wishlist (tidak ada di RewangOS);
lonceng notifikasi (tidak ada datanya); ikon PNG 192/512 untuk install prompt
Android (manifest hanya SVG "any" — Chrome umumnya minta PNG; usulan, bukan
aturan); precache di SW (sengaja konservatif: cache saat pertama diminta).

Penyimpangan dari brief yang dicatat:
- Detail hanya bisa dibuka lewat tombol "+" (44px), bukan tap seluruh baris.
- Pill kredit di header disembunyikan di dalam shell (saldo tampil di kartu
  "Kredit saya" + modal checkout); akses kredit lewat bottom nav.
- Progress bar wizard adalah tambahan visual (langkah pill-nya sendiri sudah
  jelas); bisa dihapus (1 div + 2 baris CSS) bila dirasa redundan.
- Di HP, tombol "Kembali" wizard tampil di bawah CTA (urutan DOM tetap
  Kembali dulu).
- Aturan CSS lama `.package-scroll` kini tidak terpakai tapi dibiarkan di
  index.css; `.worker-card` masih dipakai carousel.
- Label admin "Izin tampil · Profil tampil" masih menyesatkan (hanya
  mencerminkan listing_active, bukan consent) — belum diperbaiki.
