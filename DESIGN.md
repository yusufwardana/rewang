# Design System: RewangOS

## 1. Visual Theme & Atmosphere

RewangOS is a mobile-first directory for finding local household workers in Solo Raya. Keep the interface practical, calm, and approachable: a clean white working surface, cool gray page canvas, strong readable text, and the established RewangOS blue for actions. Density is balanced (5/10), layout variation is restrained (3/10), and motion is quiet (2/10). The attached mobile reference informs the home-screen rhythm—location and account controls, prominent search, one clear promotion, service categories, popular workers, and a persistent bottom bar. Its teal palette and invented service content do not replace RewangOS identity or data.

**Referensi terukur (30 Nov 2026):** kolase 6 layar aplikasi live (beranda, akun buyer, pilih paket kredit, daftar pekerja, profil worker, menu akun), 1024×1536 px, viewport CSS 819×1229 @ dsf 1.25. Token warna, kontras, dan dua temuan di bawah diukur langsung dari screenshot ini (antislop-pixel: `shots.py` PREFLIGHT PASS, `measure.py` 35 blok; OCR tidak tersedia di mesin ini, teks dibaca visual). Nilai ukur adalah bukti render; nilai kanonik tetap token CSS di `index.css`.

The product remains Indonesian and locally grounded. Use real service categories, worker details, prices, availability, ratings, and promotion data from the application. Never invent inventory, reviews, profile photography, or claims.

## 2. Color Palette & Roles

- **Cool Mist Canvas** (`#F1F2F5`) — page background and space around the app shell.
- **White Surface** (`#FFFFFF`) — cards, navigation, dialogs, and input backgrounds.
- **Soft Gray Surface** (`#EEF1F4`) — grouped controls and quiet secondary surfaces.
- **Rewang Blue** (`#1279B8`) — brand color, primary actions, selected navigation, and links where contrast permits.
- **Deep Rewang Blue** (`#0A5C90`) — high-contrast active states, focus rings, text links, and the dark end of blue gradients.
- **Charcoal Ink** (`#111827`) — headings and primary content; never use pure black.
- **Muted Slate** (`#5B6470`) — secondary copy and metadata.
- **Whisper Border** (`#E5E9ED`) — subtle separators; prefer spacing and soft elevation over hard outlines.
- **Rating Gold** (`#946200`) — rating stars only; use white stars on blue surfaces.
- **Verified Green** (`#DCFCE7` background, `#14532D` text) — verification state only.

Use one brand accent family: RewangOS blue. Do not introduce the reference's teal, unrelated warm grays, purple, neon, or decorative multi-color gradients. Blue gradients may use only `#1279B8 → #0A5C90`; white text must remain legible across the full surface. Status colors retain their semantic meaning and stay limited to status indicators.

### Terukur dari screenshot (30 Nov 2026)

Nilai render di bawah diukur dari kolase 6 layar live; selisih kecil dari token kanonik berasal dari gradasi dan kompresi JPEG, bukan perubahan desain. Biru render terukur `#0158A7–#0259A8` (tombol/heading) dan `#015AA9` (header) adalah ujung gelap gradasi `#1279B8 → #0A5C90`.

| Terukur | Peran | Kanonik |
|---|---|---|
| `#F5F8FD` | Latar halaman | `#F1F2F5` |
| `#FBFCFE` | Kartu putih | `#FFFFFF` |
| `#ECF0F9` | Kolom pencarian | `#FFFFFF` |
| `#0158A7` | Tombol primer / aksen biru | `#1279B8` |
| `#0166C3 → #025CAE` | Gradasi kartu promo | `#1279B8 → #0A5C90` |
| `#0F74D2 → #014A93` | Gradasi kartu Kredit Kontak | `#1279B8 → #0A5C90` |
| `#E0FAE1` | Latar badge Tersedia | `#E6F4EB` |
| `#A8DBFF` | Pill kategori (mis. Baby Sitter) | — |
| `#227FDE` | Avatar inisial | — |

Kontras terukur (WCAG, dihitung dari token kanonik): putih di `#1279B8` **4,72:1** (AA), putih di `#0A5C90` **7,13:1** (AAA), ink di putih **17,74:1**, muted `#5B6470` di putih **6,00:1** (di latar **5,36:1**), emas rating `#946200` di putih **5,24:1**, hijau OK `#216342` di `#E6F4EB` **6,32:1**. Semua pasangan teks lolos AA; putih di `#1279B8` hanya untuk teks ≥14px atau tebal.

## 3. Typography Rules

- **Display and headings:** DM Sans, bold; compact but not cramped. Establish hierarchy with weight and size rather than oversized display text.
- **Body:** DM Sans, regular; relaxed line-height around `1.55`. Keep descriptions short and easy to scan on a phone.
- **Metadata:** DM Sans, medium; use `#5B6470` and preserve readable contrast.
- Use the existing DM Sans family throughout; do not add a second typeface or serif to the product UI.
- Body text should not fall below `14px`; prioritize `15–16px` for normal reading and keep tap labels clear at mobile widths.

## 4. Component Stylings

- **Buttons:** Primary actions use Rewang Blue with white text; use Deep Rewang Blue where needed to meet contrast. Secondary actions use a white or soft-gray surface with a clear label. Buttons are pill-shaped for prominent actions; compact controls may use a `12px` radius. Minimum touch target is `44 × 44px`. Press feedback may translate down by `1px`; no glow or custom cursor.
- **Cards:** White surface, `20px` corner radius, and a soft shadow (`0 8px 24px rgba(17, 24, 39, 0.08)`). Use elevation to group meaningful content, not every line of text. Worker rows keep worker identity, location, rating, availability, and price easy to scan.
- **Inputs:** Label above the field where a separate label is needed. Search is a high-contrast white pill with a clear search action and a distinct filter control. Focus uses a visible Deep Rewang Blue ring. Validation appears inline below the field.
- **Category navigation:** Follow the reference's compact, icon-led category treatment. Keep each item a simple navigable row with a pastel blue icon tile, category name, and chevron; avoid a row of three equal promotional tiles. On narrow screens, use one column to preserve readable labels and comfortable touch targets.
- **Service promotion:** One prominent banner at a time, using an existing RewangOS promotion and asset. Keep text and image in separate spatial zones, provide one clear CTA, and preserve readable contrast. Do not copy the sample's invented English copy or service illustration.
- **Worker imagery:** Use the worker's real photo when available; otherwise use the established initials avatar. Do not substitute stock photos or generated portraits for real directory data.
- **Bottom navigation:** Fixed white bar with safe-area padding, four existing destinations (Beranda, Daftar, Kredit, Akun), and a pill highlight for the active destination. Keep it above page content and ensure the final content can scroll clear of it.
- **Loading, empty, and error states:** Use layout-matched skeletons while loading; explain empty results plainly and show a relevant next action; report errors inline with a retry path when available. Avoid generic spinner-only screens.
- **Alamat email di kartu profil (temuan 30 Nov 2026):** email tidak boleh terpotong di tengah domain — di screenshot akun buyer, `ysvnsd@gmail.com` terbelah menjadi `ysvnsd@gmail.` / `com`. Perbaikan: satu baris dengan ellipsis + alamat lengkap di `title`, atau turunkan ukuran font dan izinkan wrap hanya di antara kata. Jangan biarkan satu fragmen domain (`com`, `id`) sendirian di baris baru.
- **Judul ringkasan paket (temuan 30 Nov 2026):** di halaman Beli Kredit, kartu ringkasan menampilkan judul generik `Paket` padahal isinya `Paket Hemat • 5 nomor WhatsApp`. Perbaikan: judul ringkasan harus memakai nama paket yang dipilih (`Paket Satuan` / `Paket Hemat` / `Paket Usaha`), bukan label generik — dan tampil **bertumpuk seperti referensi**: nama paket tebal di atas, jumlah kontak di bawah (`5 nomor WhatsApp`), bukan satu baris label + nilai. Baris Total tetap satu baris (`Total` kiri, harga kanan).

## 5. Layout Principles

- Design for a phone viewport first. The app shell fills the phone and is capped at `480px` on wider screens; wider contexts center the shell instead of stretching mobile content.
- Keep the home screen in this order: location/account row, search, current promotion, service categories, popular workers. The first viewport should make location and search immediately available.
- Use a consistent `16px` side gutter on phones, generous separation between sections, and tighter spacing within related controls. Worker information should not be clipped or crowded by price and action controls.
- Use CSS Grid for structured layouts; avoid percentage-based `calc()` layout hacks. Category items stack into one column at narrow widths. Avoid equal three-column card rows.
- Keep all elements in distinct spatial zones. No text/image overlap, floating content over the worker list, or horizontal page overflow.
- Respect mobile safe areas. Fixed navigation must not cover the last card, dialog action, or form field; dialogs stay within the viewport and scroll internally when necessary.
- Use the existing routes, labels, data, and interaction model. The reference is composition guidance, not permission to invent features such as favorites, notifications, or new account controls.

## 6. Motion & Interaction

- Use short transitions for color, opacity, and transform (about `150–220ms`) to communicate hover, focus, selection, and press states.
- Animate only `transform` and `opacity`; avoid layout shifts. Do not add looping shimmer, pulse, floating, typewriter, or perpetual animation to static home content.
- Respect `prefers-reduced-motion` and keep the same functionality without animation.
- Keyboard focus remains visible. Interactive rows, icons, and controls need a clear focus and pressed state in addition to color changes.

## 7. Anti-Patterns (Banned)

- No teal reskin, purple/neon accents, glowing buttons, or decorative gradient text.
- No pure-black text, low-contrast metadata, or gold rating stars on pale gray surfaces.
- No three-equal-column feature tiles, cramped mobile grids, clipped labels, or horizontal page scrolling.
- No invented worker names, round-number inventory, fabricated ratings, stock portraits, fake testimonials, or broken image links.
- No emoji as interface icons; use the project's icon set.
- No generic placeholder product names or AI marketing clichés such as “Seamless,” “Elevate,” “Unleash,” or “Next-Gen.”
- No filler prompts, bouncing arrows, unrelated animation loops, overlapping content, or custom mouse cursors.
- No new feature or navigation item unless it exists in RewangOS behavior and data.
