GATE: OFF (no build active)

# Audit 005 — register temuan otomatis dashboard

29 November 2026. Snapshot komponen asli dengan data buatan dan CSS produksi; bukan sesi akun terautentikasi. Semua hasil mentah dipertahankan. Banyak rule marketing tidak sesuai layar dashboard, sehingga severity produk mengikuti [laporan utama](<D:/Project/rewang/anti-slop/audit-005-dashboard-2026-11-29.md>). Tidak ada waiver atau modifikasi kit.

## Semua FAIL checker

### buyer

44 FAIL / 30 WARN. [JSON lengkap](<D:/Project/rewang/.taste-skill/dashboard-audit/buyer/report.json>).

**1440×900**

1. **hero-fill** — the next section shows on the first screen: it starts at 217px on a 900px screen (the hero ends at 197px)
   - Target: `div.dashboard-frame > main.dashboard-main > div.dashboard-page-content > section.dashboard-profile-card`.
   - Saran checker: let the hero fill the first screen alone (min-height: 100svh, less above it): nothing of the next section on load [Crop](<D:/Project/rewang/.taste-skill/dashboard-audit/buyer/1440-01-hero-fill.jpg>).
2. **flush** — article.dashboard-kpi:nth-of-type(1) and article.dashboard-kpi:nth-of-type(2) run together: -130px between their content, on one ground
   - Target: `div.dashboard-page-content > div.dashboard-kpi-grid > article.dashboard-kpi:nth-of-type(1) > small`.
   - Saran checker: give the section its padding at the edge where the ground changes (the closing call keeps a clear gap above the footer) [Crop](<D:/Project/rewang/.taste-skill/dashboard-audit/buyer/1440-02-flush.jpg>).
3. **flush** — article.dashboard-kpi:nth-of-type(2) and article.dashboard-kpi:nth-of-type(3) run together: -130px between their content, on one ground
   - Target: `div.dashboard-page-content > div.dashboard-kpi-grid > article.dashboard-kpi:nth-of-type(2) > small`.
   - Saran checker: give the section its padding at the edge where the ground changes (the closing call keeps a clear gap above the footer) [Crop](<D:/Project/rewang/.taste-skill/dashboard-audit/buyer/1440-03-flush.jpg>).
4. **flush** — article.dashboard-kpi:nth-of-type(3) and article.dashboard-kpi:nth-of-type(4) run together: -130px between their content, on one ground
   - Target: `div.dashboard-page-content > div.dashboard-kpi-grid > article.dashboard-kpi:nth-of-type(3) > small`.
   - Saran checker: give the section its padding at the edge where the ground changes (the closing call keeps a clear gap above the footer) [Crop](<D:/Project/rewang/.taste-skill/dashboard-audit/buyer/1440-04-flush.jpg>).
5. **placeholder** — a stand-in contact printed on the page ("pembeli.audit@example.invalid"): no visitor can use it
   - Target: `div.dashboard-root > header.dashboard-topbar > div.dashboard-topbar-right > span.dashboard-user-email`.
   - Saran checker: print the real address and number, or a form or a button that names the action: never an example.com address or a number of zeros [Crop](<D:/Project/rewang/.taste-skill/dashboard-audit/buyer/1440-05-placeholder.jpg>).
6. **button-styles** — 4 button styles on one screen: soft, fill #ffffff, outline #1279b8 ("Keluar"); pill, outline #1279b8 ("Cari pekerja"); pill, fill #1279b8, outline #1279b8 ("Beli kredit"); soft, fill #1279b8, outline #1279b8 ("Buka WhatsApp"); the odd ones out: "Beli kredit", "Buka WhatsApp"
   - Target: `(one screen)`.
   - Saran checker: one primary and one secondary button: one shape, one height per size, one label size [Crop](<D:/Project/rewang/.taste-skill/dashboard-audit/buyer/1440-06-button-styles.jpg>).
7. **button-styles** — 4 button styles on the page: soft, fill #ffffff, outline #1279b8 x1 ("Keluar"); pill, outline #1279b8 x1 ("Cari pekerja"); pill, fill #1279b8, outline #1279b8 x1 ("Beli kredit"); soft, fill #1279b8, outline #1279b8 x1 ("Buka WhatsApp")
   - Target: `(the page)`.
   - Saran checker: one primary and one secondary button: one shape, one height per size, one label size [Crop](<D:/Project/rewang/.taste-skill/dashboard-audit/buyer/1440-07-button-styles.jpg>).
8. **cta** — the last section before the footer ends with no button
   - Target: `div.dashboard-frame > main.dashboard-main > div.dashboard-page-content > section.dashboard-panel:nth-of-type(4)`.
   - Saran checker: add the action: a button in the hero, one on every priced item, one in the closing section [Crop](<D:/Project/rewang/.taste-skill/dashboard-audit/buyer/1440-23-cta.jpg>).
9. **heading-scale** — h2 headings in 2 sizes, 19.2px ("Order terbaru") to 36px (x1.88)
   - Target: `div.dashboard-page-content > div.dashboard-page-heading > div:nth-of-type(1) > h2`.
   - Saran checker: size headings by level: the h1 largest, one size per level, each level below the one above [Crop](<D:/Project/rewang/.taste-skill/dashboard-audit/buyer/1440-08-heading-scale.jpg>).
10. **heading-scale** — the figure "4 kredit" is set at 24px, larger than the section headings (h2 19.2px); 3 more like it
   - Target: `div.dashboard-page-content > div.dashboard-kpi-grid > article.dashboard-kpi:nth-of-type(1) > strong`.
   - Saran checker: set figures at the h2 size or under: a stat reads as data, not as the heading [Crop](<D:/Project/rewang/.taste-skill/dashboard-audit/buyer/1440-09-heading-scale.jpg>).
11. **contrast** — body text over a effect reads at 3.3:1 at its worst tenth (needs 4.5:1)
   - Target: `main.dashboard-main > div.dashboard-page-content > section.dashboard-profile-card > span.dashboard-profile-avatar`.
   - Saran checker: put the text on a calm part of the picture, or on a solid panel [Crop](<D:/Project/rewang/.taste-skill/dashboard-audit/buyer/1440-10-contrast.jpg>).
12. **text-contrast** — a caption, label or muted line in #1279b8 on #f1f2f5 reads 4.21:1 (needs 4.5:1)
   - Target: `div.dashboard-page-content > div.dashboard-page-heading > div.dashboard-heading-actions > a.dashboard-outline`.
   - Saran checker: body text in the ink at 7:1 or more; grey (4.5:1 or more) only for captions and labels [Crop](<D:/Project/rewang/.taste-skill/dashboard-audit/buyer/1440-11-text-contrast.jpg>).
13. **section-tile** — the header and the first section fill 197px (0.22 screens at 1440x900; the section is 93px), shorter than the screen: the first screen shows 93px of it and 166px of a section further down ("Saldo kredit 4 kredit Satu kre"), its text "Saldo kredit" on screen
   - Target: `div.dashboard-frame > main.dashboard-main > div.dashboard-page-content > div.dashboard-page-heading`.
   - Saran checker: make the hero exactly one screen (height: 100svh) with its content between the nav and 24px above the fold [Crop](<D:/Project/rewang/.taste-skill/dashboard-audit/buyer/1440-26-section-tile.jpg>).
14. **section-tile** — the section is 166px tall (0.18 screens at 1440x900), shorter than the screen: its tile, held at the page's end (scroll 170px) shows 166px of it and 169px of the next section, its heading "Order terbaru" on screen
   - Target: `div.dashboard-frame > main.dashboard-main > div.dashboard-page-content > div.dashboard-kpi-grid`.
   - Saran checker: set every section after the hero to one screen or two (height: calc(var(--h,1) * 100vh)) and fit its content above --padb [Crop](<D:/Project/rewang/.taste-skill/dashboard-audit/buyer/1440-28-section-tile.jpg>).
15. **section-tile** — the section is 169px tall (0.19 screens at 1440x900), shorter than the screen: its tile, held at the page's end (scroll 170px) shows 169px of it and 169px of the next section, its heading "Kontak terakhir" on screen
   - Target: `div.dashboard-frame > main.dashboard-main > div.dashboard-page-content > section.dashboard-panel:nth-of-type(2)`.
   - Saran checker: set every section after the hero to one screen or two (height: calc(var(--h,1) * 100vh)) and fit its content above --padb [Crop](<D:/Project/rewang/.taste-skill/dashboard-audit/buyer/1440-29-section-tile.jpg>).
16. **section-tile** — the section is 169px tall (0.19 screens at 1440x900), shorter than the screen: its tile, held at the page's end (scroll 170px) shows 169px of it and 169px of the section above, its heading "Order terbaru" on screen
   - Target: `div.dashboard-frame > main.dashboard-main > div.dashboard-page-content > section.dashboard-panel:nth-of-type(3)`.
   - Saran checker: set every section after the hero to one screen or two (height: calc(var(--h,1) * 100vh)) and fit its content above --padb [Crop](<D:/Project/rewang/.taste-skill/dashboard-audit/buyer/1440-30-section-tile.jpg>).
17. **focus-ring** — ".intake-form-heading h2:focus" in AdminWorkerInput-Dv2YHo0x.css removes the focus outline and sets nothing in its place
   - Target: `.intake-form-heading h2:focus`.
   - Saran checker: keep the kit's :focus-visible ring, or put a change of the same strength (a 2px line in --action) in the rule that removes it
18. **hero-screen** — the hero ends at 1034px on a 900px screen, 134px below the fold: it ends at the fold, 1px either way (SR-1)
   - Target: `div.dashboard-root > div.dashboard-frame > main.dashboard-main > div.dashboard-page-content`.
   - Saran checker: make the hero exactly one screen (height: 100svh, its content fitted inside), never taller or shorter [Crop](<D:/Project/rewang/.taste-skill/dashboard-audit/buyer/1440-rhythm-01-hero-screen.jpg>).
19. **section-height** — the section starts at 104px, 104px below the screen grid (0 x 900px): sections start on whole screens (SR-2)
   - Target: `div.dashboard-root > div.dashboard-frame > main.dashboard-main > div.dashboard-page-content`.
   - Saran checker: make every section above it exactly one or two screens tall, so this one starts on a whole screen [Crop](<D:/Project/rewang/.taste-skill/dashboard-audit/buyer/1440-rhythm-02-section-height.jpg>).
20. **one-section** — a <div> sits directly in <main>: every part of <main> is a <section> (SR-4)
   - Target: `div.dashboard-root > div.dashboard-frame > main.dashboard-main > div.dashboard-page-content`.
   - Saran checker: put every block of <main> in a <section>, and give a band its own section instead of a ground inside one [Crop](<D:/Project/rewang/.taste-skill/dashboard-audit/buyer/1440-rhythm-03-one-section.jpg>).
21. **one-section** — a band: a box 100% of the section wide on a ground of its own that holds only text: the section's own ground is the band (SR-4)
   - Target: `div.dashboard-frame > main.dashboard-main > div.dashboard-page-content > section.dashboard-profile-card`.
   - Saran checker: put every block of <main> in a <section>, and give a band its own section instead of a ground inside one
22. **one-section** — a band: a box 100% of the section wide on a ground of its own that holds only text: the section's own ground is the band (SR-4)
   - Target: `div.dashboard-frame > main.dashboard-main > div.dashboard-page-content > section.dashboard-panel:nth-of-type(4)`.
   - Saran checker: put every block of <main> in a <section>, and give a band its own section instead of a ground inside one
23. **one-heading** — the hero holds an h2 (4): its heading is the h1, and an h2 opens the next section (SR-5)
   - Target: `div.dashboard-page-content > div.dashboard-page-heading > div:nth-of-type(1) > h2`.
   - Saran checker: give each section one h2, first in its .wrap, and the hero only its h1 [Crop](<D:/Project/rewang/.taste-skill/dashboard-audit/buyer/1440-rhythm-04-one-heading.jpg>).
24. **container-edges** — the nav's content runs 36px from the left and 36px from the right (read from its outermost blocks: no .wrap): the page's container starts at 280px; the margin is 64-120px at 1440px (one container, equal margins, 2px either way) (SR-6)
   - Target: `div.dashboard-root > header.dashboard-topbar`.
   - Saran checker: use one container on every section and the nav (.wrap): one margin left and right, 64-120px on a desktop, 16-24px on a phone [Crop](<D:/Project/rewang/.taste-skill/dashboard-audit/buyer/1440-rhythm-05-container-edges.jpg>).
25. **container-edges** — the content of section 1 runs 280px from the left and 36px from the right (read from its outermost blocks: no .wrap): 280 and 36px are not one margin; the margin is 64-120px at 1440px (one container, equal margins, 2px either way) (SR-6)
   - Target: `div.dashboard-root > div.dashboard-frame > main.dashboard-main > div.dashboard-page-content`.
   - Saran checker: use one container on every section and the nav (.wrap): one margin left and right, 64-120px on a desktop, 16-24px on a phone
26. **container-edges** — a <div> at the top of the page, outside header.nav, main, footer.closing and nav.actionbar (SR-6)
   - Target: `div.dashboard-root`.
   - Saran checker: build the page as header.nav, a main of sections (each one in-flow .wrap plus background layers) and footer.closing
27. **container-edges** — the section needs exactly one in-flow child .wrap (it has 6 in-flow children, 0 .wrap) (SR-6)
   - Target: `div.dashboard-root > div.dashboard-frame > main.dashboard-main > div.dashboard-page-content`.
   - Saran checker: build the page as header.nav, a main of sections (each one in-flow .wrap plus background layers) and footer.closing
28. **container-edges** — "RewangOS" runs 36-193px, outside the container lines of the nav at 280-1404px: full width is for background layers and grounds only (SR-6)
   - Target: `div.dashboard-root > header.dashboard-topbar > a.dashboard-brand`.
   - Saran checker: keep it inside the container lines (.wrap): full width is for background layers and grounds only
29. **container-edges** — "RewangOS" runs 86-193px, outside the container lines of the nav at 280-1404px: full width is for background layers and grounds only (SR-6)
   - Target: `div.dashboard-root > header.dashboard-topbar > a.dashboard-brand > span.dashboard-brand-word`.
   - Saran checker: keep it inside the container lines (.wrap): full width is for background layers and grounds only
30. **container-edges** — 2 text blocks start on a left line at x 744, 464px from the container's left: text starts on the container's left, or on one split line (x 758, 854, 950) (also "…-order-1 · 28 Nov 2026, 08.00") (SR-6)
   - Target: `div.dashboard-record-list > article.dashboard-record > div.dashboard-record-main > strong`.
   - Saran checker: start the text on the container's left, or on the one split line every split shares
31. **container-edges** — 2 text blocks start on a left line at x 585, 305px from the container's left: text starts on the container's left, or on one split line (x 758, 854, 950) (also "Dibuka 29 Nov 2026, 08.00 · Gara") (and 5 more like it: x 306, x 300, "Order terbaru") (SR-6)
   - Target: `div.dashboard-record-list > article.dashboard-record > div.dashboard-record-main > strong`.
   - Saran checker: start the text on the container's left, or on the one split line every split shares

**390×844**

32. **hero-fill** — the next section shows on the first screen: it starts at 249px on a 844px screen (the hero ends at 229px)
   - Target: `div.dashboard-frame > main.dashboard-main > div.dashboard-page-content > section.dashboard-profile-card`.
   - Saran checker: let the hero fill the first screen alone (min-height: 100svh, less above it): nothing of the next section on load [Crop](<D:/Project/rewang/.taste-skill/dashboard-audit/buyer/390-01-hero-fill.jpg>).
33. **flush** — article.dashboard-kpi:nth-of-type(1) and article.dashboard-kpi:nth-of-type(2) run together: -130px between their content, on one ground
   - Target: `div.dashboard-page-content > div.dashboard-kpi-grid > article.dashboard-kpi:nth-of-type(1) > small`.
   - Saran checker: give the section its padding at the edge where the ground changes (the closing call keeps a clear gap above the footer) [Crop](<D:/Project/rewang/.taste-skill/dashboard-audit/buyer/390-02-flush.jpg>).
34. **flush** — article.dashboard-kpi:nth-of-type(3) and article.dashboard-kpi:nth-of-type(4) run together: -112px between their content, on one ground
   - Target: `div.dashboard-page-content > div.dashboard-kpi-grid > article.dashboard-kpi:nth-of-type(3) > small`.
   - Saran checker: give the section its padding at the edge where the ground changes (the closing call keeps a clear gap above the footer) [Crop](<D:/Project/rewang/.taste-skill/dashboard-audit/buyer/390-03-flush.jpg>).
35. **button-styles** — 4 button styles on one screen: soft, fill #ffffff, outline #1279b8 ("Keluar"); pill, outline #1279b8 ("Cari pekerja"); pill, fill #1279b8, outline #1279b8 ("Beli kredit"); soft, fill #e3eff8 ("Ringkasan"); the odd ones out: "Beli kredit", "Ringkasan"
   - Target: `(one screen)`.
   - Saran checker: one primary and one secondary button: one shape, one height per size, one label size [Crop](<D:/Project/rewang/.taste-skill/dashboard-audit/buyer/390-04-button-styles.jpg>).
36. **button-styles** — 5 button styles on the page: soft, fill #ffffff, outline #1279b8 x1 ("Keluar"); pill, outline #1279b8 x1 ("Cari pekerja"); pill, fill #1279b8, outline #1279b8 x1 ("Beli kredit"); soft, fill #e3eff8 x1 ("Ringkasan"); soft, fill #1279b8, outline #1279b8 x1 ("Buka WhatsApp")
   - Target: `(the page)`.
   - Saran checker: one primary and one secondary button: one shape, one height per size, one label size [Crop](<D:/Project/rewang/.taste-skill/dashboard-audit/buyer/390-05-button-styles.jpg>).
37. **cta** — the last section before the footer ends with no button
   - Target: `div.dashboard-frame > main.dashboard-main > div.dashboard-page-content > section.dashboard-panel:nth-of-type(4)`.
   - Saran checker: add the action: a button in the hero, one on every priced item, one in the closing section [Crop](<D:/Project/rewang/.taste-skill/dashboard-audit/buyer/390-18-cta.jpg>).
38. **heading-scale** — h2 headings in 2 sizes, 17.3px ("Order terbaru") to 26.4px (x1.53)
   - Target: `div.dashboard-page-content > div.dashboard-page-heading > div:nth-of-type(1) > h2`.
   - Saran checker: size headings by level: the h1 largest, one size per level, each level below the one above [Crop](<D:/Project/rewang/.taste-skill/dashboard-audit/buyer/390-06-heading-scale.jpg>).
39. **contrast** — body text over a effect reads at 3.5:1 at its worst tenth (needs 4.5:1)
   - Target: `main.dashboard-main > div.dashboard-page-content > section.dashboard-profile-card > span.dashboard-profile-avatar`.
   - Saran checker: put the text on a calm part of the picture, or on a solid panel [Crop](<D:/Project/rewang/.taste-skill/dashboard-audit/buyer/390-07-contrast.jpg>).
40. **text-contrast** — a caption, label or muted line in #1279b8 on #f1f2f5 reads 4.21:1 (needs 4.5:1)
   - Target: `div.dashboard-page-content > div.dashboard-page-heading > div.dashboard-heading-actions > a.dashboard-outline`.
   - Saran checker: body text in the ink at 7:1 or more; grey (4.5:1 or more) only for captions and labels [Crop](<D:/Project/rewang/.taste-skill/dashboard-audit/buyer/390-08-text-contrast.jpg>).
41. **section-tile** — the header and the first section fill 229px (0.27 screens at 390x844; the section is 162px), shorter than the screen: the first screen shows 162px of it and 302px of a section further down ("Saldo kredit 4 kredit Satu kre"), its text "Saldo kredit" on screen
   - Target: `div.dashboard-frame > main.dashboard-main > div.dashboard-page-content > div.dashboard-page-heading`.
   - Saran checker: make the hero exactly one screen (height: 100svh) with its content between the nav and 24px above the fold [Crop](<D:/Project/rewang/.taste-skill/dashboard-audit/buyer/390-20-section-tile.jpg>).
42. **section-tile** — the section is 302px tall (0.36 screens at 390x844), shorter than the screen: its tile (the screen from its top) shows 302px of it and 150px of the next section, its heading "Order terbaru" on screen
   - Target: `div.dashboard-frame > main.dashboard-main > div.dashboard-page-content > div.dashboard-kpi-grid`.
   - Saran checker: set every section after the hero to one screen or two (height: calc(var(--h,1) * 100vh)) and fit its content above --padb [Crop](<D:/Project/rewang/.taste-skill/dashboard-audit/buyer/390-22-section-tile.jpg>).
43. **section-tile** — the section is 150px tall (0.18 screens at 390x844), shorter than the screen: its tile, held at the page's end (scroll 448px) shows 150px of it and 224px of the section above ("Saldo kredit 4 kredit Satu kre"), its text "Kontak dibuka" on screen
   - Target: `div.dashboard-frame > main.dashboard-main > div.dashboard-page-content > section.dashboard-panel:nth-of-type(2)`.
   - Saran checker: set every section after the hero to one screen or two (height: calc(var(--h,1) * 100vh)) and fit its content above --padb [Crop](<D:/Project/rewang/.taste-skill/dashboard-audit/buyer/390-23-section-tile.jpg>).
44. **section-tile** — the section is 208px tall (0.25 screens at 390x844), shorter than the screen: its tile, held at the page's end (scroll 448px) shows 208px of it and 150px of the section above, its heading "Order terbaru" on screen
   - Target: `div.dashboard-frame > main.dashboard-main > div.dashboard-page-content > section.dashboard-panel:nth-of-type(3)`.
   - Saran checker: set every section after the hero to one screen or two (height: calc(var(--h,1) * 100vh)) and fit its content above --padb [Crop](<D:/Project/rewang/.taste-skill/dashboard-audit/buyer/390-24-section-tile.jpg>).

### worker

38 FAIL / 27 WARN. [JSON lengkap](<D:/Project/rewang/.taste-skill/dashboard-audit/worker/report.json>).

**1440×900**

45. **hero-fill** — the next section shows on the first screen: it starts at 217px on a 900px screen (the hero ends at 197px)
   - Target: `div.dashboard-frame > main.dashboard-main > div.dashboard-page-content > section.worker-profile-banner`.
   - Saran checker: let the hero fill the first screen alone (min-height: 100svh, less above it): nothing of the next section on load [Crop](<D:/Project/rewang/.taste-skill/dashboard-audit/worker/1440-01-hero-fill.jpg>).
46. **flush** — article.dashboard-kpi:nth-of-type(1) and article.dashboard-kpi:nth-of-type(2) run together: -130px between their content, on one ground
   - Target: `div.dashboard-page-content > div.dashboard-kpi-grid.dashboard-kpi-grid--worker > article.dashboard-kpi:nth-of-type(1) > small`.
   - Saran checker: give the section its padding at the edge where the ground changes (the closing call keeps a clear gap above the footer) [Crop](<D:/Project/rewang/.taste-skill/dashboard-audit/worker/1440-02-flush.jpg>).
47. **flush** — article.dashboard-kpi:nth-of-type(2) and article.dashboard-kpi:nth-of-type(3) run together: -130px between their content, on one ground
   - Target: `div.dashboard-page-content > div.dashboard-kpi-grid.dashboard-kpi-grid--worker > article.dashboard-kpi:nth-of-type(2) > small`.
   - Saran checker: give the section its padding at the edge where the ground changes (the closing call keeps a clear gap above the footer) [Crop](<D:/Project/rewang/.taste-skill/dashboard-audit/worker/1440-03-flush.jpg>).
48. **placeholder** — a stand-in contact printed on the page ("pekerja.audit@example.invalid"): no visitor can use it (and 2 more like it: "PROFIL DIREKTORI Pekerja", "pekerja.audit@example.in")
   - Target: `div.dashboard-root > header.dashboard-topbar > div.dashboard-topbar-right > span.dashboard-user-email`.
   - Saran checker: print the real address and number, or a form or a button that names the action: never an example.com address or a number of zeros [Crop](<D:/Project/rewang/.taste-skill/dashboard-audit/worker/1440-04-placeholder.jpg>).
49. **cta** — the last section before the footer ends with no button
   - Target: `div.dashboard-frame > main.dashboard-main > div.dashboard-page-content > section.dashboard-panel:nth-of-type(4)`.
   - Saran checker: add the action: a button in the hero, one on every priced item, one in the closing section [Crop](<D:/Project/rewang/.taste-skill/dashboard-audit/worker/1440-23-cta.jpg>).
50. **copy-headline** — "Ruang worker" does not name what is sold (pekerja, from flags)
   - Target: `div.dashboard-frame > aside.dashboard-sidebar > div.dashboard-side-intro > h1`.
   - Saran checker: put the category noun in the h1 (and who it is for, or where), in 2 to 8 words [Crop](<D:/Project/rewang/.taste-skill/dashboard-audit/worker/1440-05-copy-headline.jpg>).
51. **copy-headings** — "Izin dan listing" names no product, part, place or section (2 headings like it; at most one brand line per page) (and 1 more like it: "Notifikasi")
   - Target: `div.dashboard-page-content > section.dashboard-panel:nth-of-type(3) > div.dashboard-panel-heading > h2`.
   - Saran checker: name the thing in every heading: the product, a part, the place or a section noun [Crop](<D:/Project/rewang/.taste-skill/dashboard-audit/worker/1440-06-copy-headings.jpg>).
52. **heading-scale** — h2 headings in 3 sizes, 19.2px ("Ketersediaan") to 36px (x1.88)
   - Target: `div.dashboard-page-content > div.dashboard-page-heading > div > h2`.
   - Saran checker: size headings by level: the h1 largest, one size per level, each level below the one above [Crop](<D:/Project/rewang/.taste-skill/dashboard-audit/worker/1440-07-heading-scale.jpg>).
53. **heading-scale** — the figure "6" is set at 24px, larger than the section headings (h2 19.2px); 1 more like it
   - Target: `div.dashboard-page-content > div.dashboard-kpi-grid.dashboard-kpi-grid--worker > article.dashboard-kpi:nth-of-type(1) > strong`.
   - Saran checker: set figures at the h2 size or under: a stat reads as data, not as the heading [Crop](<D:/Project/rewang/.taste-skill/dashboard-audit/worker/1440-08-heading-scale.jpg>).
54. **text-contrast** — a caption, label or muted line in #1279b8 on #f1f2f5 reads 4.21:1 (needs 4.5:1)
   - Target: `main.dashboard-main > div.dashboard-page-content > div.dashboard-page-heading > a.dashboard-outline`.
   - Saran checker: body text in the ink at 7:1 or more; grey (4.5:1 or more) only for captions and labels [Crop](<D:/Project/rewang/.taste-skill/dashboard-audit/worker/1440-09-text-contrast.jpg>).
55. **text-contrast** — a caption, label or muted line in #1279b8 on #e4bd68 reads 2.65:1 (needs 4.5:1)
   - Target: `main.dashboard-main > div.dashboard-page-content > section.worker-profile-banner > div.worker-avatar`.
   - Saran checker: body text in the ink at 7:1 or more; grey (4.5:1 or more) only for captions and labels [Crop](<D:/Project/rewang/.taste-skill/dashboard-audit/worker/1440-10-text-contrast.jpg>).
56. **section-tile** — the section is 169px tall (0.19 screens at 1440x900), shorter than the screen: its tile, held at the page's end (scroll 195px) shows 169px of it and 157px of the next section, its heading "Notifikasi" on screen
   - Target: `div.dashboard-frame > main.dashboard-main > div.dashboard-page-content > section.dashboard-panel:nth-of-type(3)`.
   - Saran checker: set every section after the hero to one screen or two (height: calc(var(--h,1) * 100vh)) and fit its content above --padb [Crop](<D:/Project/rewang/.taste-skill/dashboard-audit/worker/1440-29-section-tile.jpg>).
57. **section-tile** — the section is 157px tall (0.17 screens at 1440x900), shorter than the screen: its tile, held at the page's end (scroll 195px) shows 157px of it and 169px of the section above, its heading "Izin dan listing" on screen
   - Target: `div.dashboard-frame > main.dashboard-main > div.dashboard-page-content > section.dashboard-panel:nth-of-type(4)`.
   - Saran checker: set every section after the hero to one screen or two (height: calc(var(--h,1) * 100vh)) and fit its content above --padb [Crop](<D:/Project/rewang/.taste-skill/dashboard-audit/worker/1440-30-section-tile.jpg>).
58. **focus-ring** — ".intake-form-heading h2:focus" in AdminWorkerInput-Dv2YHo0x.css removes the focus outline and sets nothing in its place
   - Target: `.intake-form-heading h2:focus`.
   - Saran checker: keep the kit's :focus-visible ring, or put a change of the same strength (a 2px line in --action) in the rule that removes it
59. **hero-screen** — the hero ends at 1059px on a 900px screen, 159px below the fold: it ends at the fold, 1px either way (SR-1)
   - Target: `div.dashboard-root > div.dashboard-frame > main.dashboard-main > div.dashboard-page-content`.
   - Saran checker: make the hero exactly one screen (height: 100svh, its content fitted inside), never taller or shorter [Crop](<D:/Project/rewang/.taste-skill/dashboard-audit/worker/1440-rhythm-01-hero-screen.jpg>).
60. **section-height** — the section starts at 104px, 104px below the screen grid (0 x 900px): sections start on whole screens (SR-2)
   - Target: `div.dashboard-root > div.dashboard-frame > main.dashboard-main > div.dashboard-page-content`.
   - Saran checker: make every section above it exactly one or two screens tall, so this one starts on a whole screen [Crop](<D:/Project/rewang/.taste-skill/dashboard-audit/worker/1440-rhythm-02-section-height.jpg>).
61. **one-section** — a <div> sits directly in <main>: every part of <main> is a <section> (SR-4)
   - Target: `div.dashboard-root > div.dashboard-frame > main.dashboard-main > div.dashboard-page-content`.
   - Saran checker: put every block of <main> in a <section>, and give a band its own section instead of a ground inside one [Crop](<D:/Project/rewang/.taste-skill/dashboard-audit/worker/1440-rhythm-03-one-section.jpg>).
62. **one-section** — a band: a box 100% of the section wide on a ground of its own that holds only text: the section's own ground is the band (SR-4)
   - Target: `div.dashboard-frame > main.dashboard-main > div.dashboard-page-content > section.worker-profile-banner`.
   - Saran checker: put every block of <main> in a <section>, and give a band its own section instead of a ground inside one
63. **one-section** — a band: a box 100% of the section wide on a ground of its own that holds only text: the section's own ground is the band (and 1 more like it: "NotifikasiBelum ada noti") (SR-4)
   - Target: `div.dashboard-frame > main.dashboard-main > div.dashboard-page-content > section.dashboard-panel:nth-of-type(2)`.
   - Saran checker: put every block of <main> in a <section>, and give a band its own section instead of a ground inside one
64. **one-heading** — the hero holds an h2 (5): its heading is the h1, and an h2 opens the next section (SR-5)
   - Target: `div.dashboard-page-content > div.dashboard-page-heading > div > h2`.
   - Saran checker: give each section one h2, first in its .wrap, and the hero only its h1 [Crop](<D:/Project/rewang/.taste-skill/dashboard-audit/worker/1440-rhythm-04-one-heading.jpg>).
65. **container-edges** — the nav's content runs 36px from the left and 36px from the right (read from its outermost blocks: no .wrap): the page's container starts at 280px; the margin is 64-120px at 1440px (one container, equal margins, 2px either way) (SR-6)
   - Target: `div.dashboard-root > header.dashboard-topbar`.
   - Saran checker: use one container on every section and the nav (.wrap): one margin left and right, 64-120px on a desktop, 16-24px on a phone [Crop](<D:/Project/rewang/.taste-skill/dashboard-audit/worker/1440-rhythm-05-container-edges.jpg>).
66. **container-edges** — the content of section 1 runs 280px from the left and 36px from the right (read from its outermost blocks: no .wrap): 280 and 36px are not one margin; the margin is 64-120px at 1440px (one container, equal margins, 2px either way) (SR-6)
   - Target: `div.dashboard-root > div.dashboard-frame > main.dashboard-main > div.dashboard-page-content`.
   - Saran checker: use one container on every section and the nav (.wrap): one margin left and right, 64-120px on a desktop, 16-24px on a phone
67. **container-edges** — a <div> at the top of the page, outside header.nav, main, footer.closing and nav.actionbar (SR-6)
   - Target: `div.dashboard-root`.
   - Saran checker: build the page as header.nav, a main of sections (each one in-flow .wrap plus background layers) and footer.closing
68. **container-edges** — the section needs exactly one in-flow child .wrap (it has 6 in-flow children, 0 .wrap) (SR-6)
   - Target: `div.dashboard-root > div.dashboard-frame > main.dashboard-main > div.dashboard-page-content`.
   - Saran checker: build the page as header.nav, a main of sections (each one in-flow .wrap plus background layers) and footer.closing
69. **container-edges** — "RewangOS" runs 36-193px, outside the container lines of the nav at 280-1404px: full width is for background layers and grounds only (SR-6)
   - Target: `div.dashboard-root > header.dashboard-topbar > a.dashboard-brand`.
   - Saran checker: keep it inside the container lines (.wrap): full width is for background layers and grounds only
70. **container-edges** — "RewangOS" runs 86-193px, outside the container lines of the nav at 280-1404px: full width is for background layers and grounds only (SR-6)
   - Target: `div.dashboard-root > header.dashboard-topbar > a.dashboard-brand > span.dashboard-brand-word`.
   - Saran checker: keep it inside the container lines (.wrap): full width is for background layers and grounds only
71. **container-edges** — 2 text blocks start on a left line at x 752, 472px from the container's left: text starts on the container's left, or on one split line (x 758, 854, 950) (also "Tercatat · 28 Nov 2026, 08.00") (SR-6)
   - Target: `div.dashboard-record-list > div.dashboard-record > div.dashboard-record-main > strong`.
   - Saran checker: start the text on the container's left, or on the one split line every split shares
72. **container-edges** — 1 text block starts on a left line at x 368, 88px from the container's left: text starts on the container's left, or on one split line (x 758, 854, 950) (and 6 more like it: "Pekerja Uji", x 306, x 300) (SR-6)
   - Target: `div.dashboard-page-content > section.worker-profile-banner > div.worker-banner-copy > small`.
   - Saran checker: start the text on the container's left, or on the one split line every split shares

**390×844**

73. **hero-fill** — the next section shows on the first screen: it starts at 250px on a 844px screen (the hero ends at 230px)
   - Target: `div.dashboard-frame > main.dashboard-main > div.dashboard-page-content > section.worker-profile-banner`.
   - Saran checker: let the hero fill the first screen alone (min-height: 100svh, less above it): nothing of the next section on load [Crop](<D:/Project/rewang/.taste-skill/dashboard-audit/worker/390-01-hero-fill.jpg>).
74. **flush** — article.dashboard-kpi:nth-of-type(1) and article.dashboard-kpi:nth-of-type(2) run together: -112px between their content, on one ground
   - Target: `div.dashboard-page-content > div.dashboard-kpi-grid.dashboard-kpi-grid--worker > article.dashboard-kpi:nth-of-type(1) > small`.
   - Saran checker: give the section its padding at the edge where the ground changes (the closing call keeps a clear gap above the footer) [Crop](<D:/Project/rewang/.taste-skill/dashboard-audit/worker/390-02-flush.jpg>).
75. **row-gap** — fills 49% of its grid row and leaves 51% of it empty on the right
   - Target: `main.dashboard-main > div.dashboard-page-content > div.dashboard-kpi-grid.dashboard-kpi-grid--worker > article.dashboard-kpi:nth-of-type(3)`.
   - Saran checker: fill the row at this width: span the columns, or stack the split [Crop](<D:/Project/rewang/.taste-skill/dashboard-audit/worker/390-03-row-gap.jpg>).
76. **button-styles** — 3 button styles on one screen: soft, fill #ffffff, outline #1279b8 ("Keluar"); pill, outline #1279b8 ("Lihat direktori"); soft, fill #e3eff8 ("Ringkasan"); the odd one out: "Ringkasan"
   - Target: `(one screen)`.
   - Saran checker: one primary and one secondary button: one shape, one height per size, one label size [Crop](<D:/Project/rewang/.taste-skill/dashboard-audit/worker/390-04-button-styles.jpg>).
77. **button-styles** — 3 button styles on the page: soft, fill #ffffff, outline #1279b8 x1 ("Keluar"); pill, outline #1279b8 x1 ("Lihat direktori"); soft, fill #e3eff8 x1 ("Ringkasan")
   - Target: `(the page)`.
   - Saran checker: one primary and one secondary button: one shape, one height per size, one label size [Crop](<D:/Project/rewang/.taste-skill/dashboard-audit/worker/390-05-button-styles.jpg>).
78. **cta** — the last section before the footer ends with no button
   - Target: `div.dashboard-frame > main.dashboard-main > div.dashboard-page-content > section.dashboard-panel:nth-of-type(4)`.
   - Saran checker: add the action: a button in the hero, one on every priced item, one in the closing section [Crop](<D:/Project/rewang/.taste-skill/dashboard-audit/worker/390-16-cta.jpg>).
79. **heading-scale** — h2 headings in 3 sizes, 17.3px ("Ketersediaan") to 26.4px (x1.53)
   - Target: `div.dashboard-page-content > div.dashboard-page-heading > div > h2`.
   - Saran checker: size headings by level: the h1 largest, one size per level, each level below the one above [Crop](<D:/Project/rewang/.taste-skill/dashboard-audit/worker/390-06-heading-scale.jpg>).
80. **text-contrast** — a caption, label or muted line in #1279b8 on #f1f2f5 reads 4.21:1 (needs 4.5:1)
   - Target: `main.dashboard-main > div.dashboard-page-content > div.dashboard-page-heading > a.dashboard-outline`.
   - Saran checker: body text in the ink at 7:1 or more; grey (4.5:1 or more) only for captions and labels [Crop](<D:/Project/rewang/.taste-skill/dashboard-audit/worker/390-07-text-contrast.jpg>).
81. **text-contrast** — a caption, label or muted line in #1279b8 on #e4bd68 reads 2.65:1 (needs 4.5:1)
   - Target: `main.dashboard-main > div.dashboard-page-content > section.worker-profile-banner > div.worker-avatar`.
   - Saran checker: body text in the ink at 7:1 or more; grey (4.5:1 or more) only for captions and labels [Crop](<D:/Project/rewang/.taste-skill/dashboard-audit/worker/390-08-text-contrast.jpg>).
82. **section-tile** — the section is 142px tall (0.17 screens at 390x844), shorter than the screen: its tile, held at the page's end (scroll 491px) shows 142px of it and 150px of the section above, its heading "Izin dan listing" on screen
   - Target: `div.dashboard-frame > main.dashboard-main > div.dashboard-page-content > section.dashboard-panel:nth-of-type(4)`.
   - Saran checker: set every section after the hero to one screen or two (height: calc(var(--h,1) * 100vh)) and fit its content above --padb [Crop](<D:/Project/rewang/.taste-skill/dashboard-audit/worker/390-22-section-tile.jpg>).

### admin

42 FAIL / 20 WARN. [JSON lengkap](<D:/Project/rewang/.taste-skill/dashboard-audit/admin/report.json>).

**1440×900**

83. **hero-fill** — the next section shows on the first screen: it starts at 217px on a 900px screen (the hero ends at 197px)
   - Target: `div.dashboard-frame > main.dashboard-main > div.dashboard-page-content > section.dashboard-panel:nth-of-type(1)`.
   - Saran checker: let the hero fill the first screen alone (min-height: 100svh, less above it): nothing of the next section on load [Crop](<D:/Project/rewang/.taste-skill/dashboard-audit/admin/1440-01-hero-fill.jpg>).
84. **placeholder** — a stand-in contact printed on the page ("admin.audit@example.invalid"): no visitor can use it (and 2 more like it: "Pendaftar: pekerja.audit", "Pengaju: pekerja.audit@e")
   - Target: `div.dashboard-root > header.dashboard-topbar > div.dashboard-topbar-right > span.dashboard-user-email`.
   - Saran checker: print the real address and number, or a form or a button that names the action: never an example.com address or a number of zeros [Crop](<D:/Project/rewang/.taste-skill/dashboard-audit/admin/1440-02-placeholder.jpg>).
85. **button-styles** — 4 button styles on one screen: soft, outline #9aa3ab ("Tolak"); soft, fill #1279b8, outline #1279b8 ("Setujui"); soft, fill #ffffff, outline #1279b8 ("Keluar"); pill, outline #1279b8 ("Input pekerja"); the odd ones out: "Keluar", "Input pekerja"
   - Target: `(one screen)`.
   - Saran checker: one primary and one secondary button: one shape, one height per size, one label size [Crop](<D:/Project/rewang/.taste-skill/dashboard-audit/admin/1440-03-button-styles.jpg>).
86. **button-styles** — 4 button styles on the page: soft, fill #ffffff, outline #1279b8 x1 ("Keluar"); pill, outline #1279b8 x1 ("Input pekerja"); soft, fill #1279b8, outline #1279b8 x2 ("Setujui"); soft, outline #9aa3ab x3 ("Tolak")
   - Target: `(the page)`.
   - Saran checker: one primary and one secondary button: one shape, one height per size, one label size [Crop](<D:/Project/rewang/.taste-skill/dashboard-audit/admin/1440-04-button-styles.jpg>).
87. **copy-headline** — "Operasional" does not name what is sold (admin, from flags)
   - Target: `div.dashboard-frame > aside.dashboard-sidebar > div.dashboard-side-intro > h1`.
   - Saran checker: put the category noun in the h1 (and who it is for, or where), in 2 to 8 words [Crop](<D:/Project/rewang/.taste-skill/dashboard-audit/admin/1440-05-copy-headline.jpg>).
88. **heading-scale** — h2 headings in 2 sizes, 19.2px ("Antrean verifikasi penda") to 36px (x1.88)
   - Target: `div.dashboard-page-content > div.dashboard-page-heading > div > h2`.
   - Saran checker: size headings by level: the h1 largest, one size per level, each level below the one above [Crop](<D:/Project/rewang/.taste-skill/dashboard-audit/admin/1440-06-heading-scale.jpg>).
89. **text-contrast** — a caption, label or muted line in #1279b8 on #f1f2f5 reads 4.21:1 (needs 4.5:1)
   - Target: `main.dashboard-main > div.dashboard-page-content > div.dashboard-page-heading > a.dashboard-outline`.
   - Saran checker: body text in the ink at 7:1 or more; grey (4.5:1 or more) only for captions and labels [Crop](<D:/Project/rewang/.taste-skill/dashboard-audit/admin/1440-07-text-contrast.jpg>).
90. **text-contrast** — a caption, label or muted line in #1279b8 on #e4bd68 reads 2.65:1 (needs 4.5:1)
   - Target: `div.admin-worker-list > article.admin-worker-row > div.admin-worker-identity > span.worker-avatar.worker-avatar--small`.
   - Saran checker: body text in the ink at 7:1 or more; grey (4.5:1 or more) only for captions and labels [Crop](<D:/Project/rewang/.taste-skill/dashboard-audit/admin/1440-08-text-contrast.jpg>).
91. **section-tile** — the header and the first section fill 197px (0.22 screens at 1440x900; the section is 93px), shorter than the screen: the first screen shows 93px of it and 222px of the next section, its heading "Antrean verifikasi pendaftaran" on screen
   - Target: `div.dashboard-frame > main.dashboard-main > div.dashboard-page-content > div.dashboard-page-heading`.
   - Saran checker: make the hero exactly one screen (height: 100svh) with its content between the nav and 24px above the fold [Crop](<D:/Project/rewang/.taste-skill/dashboard-audit/admin/1440-19-section-tile.jpg>).
92. **section-tile** — the section is 222px tall (0.25 screens at 1440x900), shorter than the screen: its tile, held at the page's end (scroll 36px) shows 222px of it and 222px of the next section, its heading "Permintaan perubahan profil" on screen
   - Target: `div.dashboard-frame > main.dashboard-main > div.dashboard-page-content > section.dashboard-panel:nth-of-type(1)`.
   - Saran checker: set every section after the hero to one screen or two (height: calc(var(--h,1) * 100vh)) and fit its content above --padb [Crop](<D:/Project/rewang/.taste-skill/dashboard-audit/admin/1440-20-section-tile.jpg>).
93. **section-tile** — the section is 222px tall (0.25 screens at 1440x900), shorter than the screen: its tile, held at the page's end (scroll 36px) shows 222px of it and 222px of the section above, its heading "Antrean verifikasi pendaftaran" on screen
   - Target: `div.dashboard-frame > main.dashboard-main > div.dashboard-page-content > section.dashboard-panel:nth-of-type(2)`.
   - Saran checker: set every section after the hero to one screen or two (height: calc(var(--h,1) * 100vh)) and fit its content above --padb [Crop](<D:/Project/rewang/.taste-skill/dashboard-audit/admin/1440-21-section-tile.jpg>).
94. **field-label** — a input[type=text] without a label you can see: its <label> is hidden
   - Target: `input#registration-note-101`.
   - Saran checker: put a <label for> with the field's name above it (references/system.md, Forms); a placeholder is no label [Crop](<D:/Project/rewang/.taste-skill/dashboard-audit/admin/1440-09-field-label.jpg>).
95. **field-label** — a input[type=text] without a label you can see: its <label> is hidden
   - Target: `input#change-note-fixture-change`.
   - Saran checker: put a <label for> with the field's name above it (references/system.md, Forms); a placeholder is no label [Crop](<D:/Project/rewang/.taste-skill/dashboard-audit/admin/1440-10-field-label.jpg>).
96. **focus-ring** — ".intake-form-heading h2:focus" in AdminWorkerInput-Dv2YHo0x.css removes the focus outline and sets nothing in its place
   - Target: `.intake-form-heading h2:focus`.
   - Saran checker: keep the kit's :focus-visible ring, or put a change of the same strength (a 2px line in --action) in the rule that removes it
97. **hero-screen** — the hero ends at 884px on a 900px screen, 16px above the fold: it ends at the fold, 1px either way (SR-1)
   - Target: `div.dashboard-root > div.dashboard-frame > main.dashboard-main > div.dashboard-page-content`.
   - Saran checker: make the hero exactly one screen (height: 100svh, its content fitted inside), never taller or shorter [Crop](<D:/Project/rewang/.taste-skill/dashboard-audit/admin/1440-rhythm-01-hero-screen.jpg>).
98. **section-height** — the section starts at 104px, 104px below the screen grid (0 x 900px): sections start on whole screens (SR-2)
   - Target: `div.dashboard-root > div.dashboard-frame > main.dashboard-main > div.dashboard-page-content`.
   - Saran checker: make every section above it exactly one or two screens tall, so this one starts on a whole screen [Crop](<D:/Project/rewang/.taste-skill/dashboard-audit/admin/1440-rhythm-02-section-height.jpg>).
99. **one-section** — a <div> sits directly in <main>: every part of <main> is a <section> (SR-4)
   - Target: `div.dashboard-root > div.dashboard-frame > main.dashboard-main > div.dashboard-page-content`.
   - Saran checker: put every block of <main> in a <section>, and give a band its own section instead of a ground inside one [Crop](<D:/Project/rewang/.taste-skill/dashboard-audit/admin/1440-rhythm-03-one-section.jpg>).
100. **one-section** — a band: a box 100% of the section wide on a ground of its own that holds only text: the section's own ground is the band (SR-4)
   - Target: `div.dashboard-frame > main.dashboard-main > div.dashboard-page-content > section.dashboard-panel:nth-of-type(3)`.
   - Saran checker: put every block of <main> in a <section>, and give a band its own section instead of a ground inside one
101. **one-heading** — the hero holds an h2 (4): its heading is the h1, and an h2 opens the next section (SR-5)
   - Target: `div.dashboard-page-content > div.dashboard-page-heading > div > h2`.
   - Saran checker: give each section one h2, first in its .wrap, and the hero only its h1 [Crop](<D:/Project/rewang/.taste-skill/dashboard-audit/admin/1440-rhythm-04-one-heading.jpg>).
102. **container-edges** — the nav's content runs 36px from the left and 36px from the right (read from its outermost blocks: no .wrap): the page's container starts at 280px; the margin is 64-120px at 1440px (one container, equal margins, 2px either way) (SR-6)
   - Target: `div.dashboard-root > header.dashboard-topbar`.
   - Saran checker: use one container on every section and the nav (.wrap): one margin left and right, 64-120px on a desktop, 16-24px on a phone [Crop](<D:/Project/rewang/.taste-skill/dashboard-audit/admin/1440-rhythm-05-container-edges.jpg>).
103. **container-edges** — the content of section 1 runs 280px from the left and 36px from the right (read from its outermost blocks: no .wrap): 280 and 36px are not one margin; the margin is 64-120px at 1440px (one container, equal margins, 2px either way) (SR-6)
   - Target: `div.dashboard-root > div.dashboard-frame > main.dashboard-main > div.dashboard-page-content`.
   - Saran checker: use one container on every section and the nav (.wrap): one margin left and right, 64-120px on a desktop, 16-24px on a phone
104. **container-edges** — a <div> at the top of the page, outside header.nav, main, footer.closing and nav.actionbar (SR-6)
   - Target: `div.dashboard-root`.
   - Saran checker: build the page as header.nav, a main of sections (each one in-flow .wrap plus background layers) and footer.closing
105. **container-edges** — the section needs exactly one in-flow child .wrap (it has 5 in-flow children, 0 .wrap) (SR-6)
   - Target: `div.dashboard-root > div.dashboard-frame > main.dashboard-main > div.dashboard-page-content`.
   - Saran checker: build the page as header.nav, a main of sections (each one in-flow .wrap plus background layers) and footer.closing
106. **container-edges** — "RewangOS" runs 36-193px, outside the container lines of the nav at 280-1404px: full width is for background layers and grounds only (SR-6)
   - Target: `div.dashboard-root > header.dashboard-topbar > a.dashboard-brand`.
   - Saran checker: keep it inside the container lines (.wrap): full width is for background layers and grounds only
107. **container-edges** — "RewangOS" runs 86-193px, outside the container lines of the nav at 280-1404px: full width is for background layers and grounds only (SR-6)
   - Target: `div.dashboard-root > header.dashboard-topbar > a.dashboard-brand > span.dashboard-brand-word`.
   - Saran checker: keep it inside the container lines (.wrap): full width is for background layers and grounds only
108. **container-edges** — 4 text blocks start on a left line at x 420, 140px from the container's left: text starts on the container's left, or on one split line (x 758, 854, 950) (also "Jasa Kebersihan · Banjarsari · R", "Pendaftar: pekerja.audit@example", "Persetujuan belum tercatat") (SR-6)
   - Target: `div.dashboard-record-list > article.dashboard-record > div.dashboard-record-main > strong`.
   - Saran checker: start the text on the container's left, or on the one split line every split shares
109. **container-edges** — 3 text blocks start on a left line at x 410, 130px from the container's left: text starts on the container's left, or on one split line (x 758, 854, 950) (also "Tarif harian: Rp 125.000 → Rp 15", "Pengaju: pekerja.audit@example.i") (and 5 more like it: x 354, x 300, "Antrean verifikasi penda") (SR-6)
   - Target: `div.dashboard-record-list > article.dashboard-record > div.dashboard-record-main > strong`.
   - Saran checker: start the text on the container's left, or on the one split line every split shares

**390×844**

110. **hero-fill** — the next section shows on the first screen: it starts at 250px on a 844px screen (the hero ends at 230px)
   - Target: `div.dashboard-frame > main.dashboard-main > div.dashboard-page-content > section.dashboard-panel:nth-of-type(1)`.
   - Saran checker: let the hero fill the first screen alone (min-height: 100svh, less above it): nothing of the next section on load [Crop](<D:/Project/rewang/.taste-skill/dashboard-audit/admin/390-01-hero-fill.jpg>).
111. **no-visual** — no picture, effect or mock in this section; a feature section needs a visual
   - Target: `div.dashboard-frame > main.dashboard-main > div.dashboard-page-content > section.dashboard-panel:nth-of-type(1)`.
   - Saran checker: give the section a visual: a UI fragment on a ground, real icons, or a photograph that fits [Crop](<D:/Project/rewang/.taste-skill/dashboard-audit/admin/390-02-no-visual.jpg>).
112. **text-only** — the closing section is only text: no picture, icon, mock or effect in it
   - Target: `div.dashboard-frame > main.dashboard-main > div.dashboard-page-content > section.dashboard-panel:nth-of-type(3)`.
   - Saran checker: give the section a visual: a photograph that fits, the real icons, or a UI fragment on a ground [Crop](<D:/Project/rewang/.taste-skill/dashboard-audit/admin/390-09-text-only.jpg>).
113. **button-styles** — 5 button styles on one screen: soft, outline #9aa3ab ("Tolak"); soft, fill #1279b8, outline #1279b8 ("Setujui"); soft, fill #ffffff, outline #1279b8 ("Keluar"); pill, outline #1279b8 ("Input pekerja"); soft, fill #e3eff8 ("Pekerja 1"); the odd ones out: "Keluar", "Input pekerja", "Pekerja 1"
   - Target: `(one screen)`.
   - Saran checker: one primary and one secondary button: one shape, one height per size, one label size [Crop](<D:/Project/rewang/.taste-skill/dashboard-audit/admin/390-03-button-styles.jpg>).
114. **button-styles** — 5 button styles on the page: soft, fill #ffffff, outline #1279b8 x1 ("Keluar"); pill, outline #1279b8 x1 ("Input pekerja"); soft, fill #1279b8, outline #1279b8 x2 ("Setujui"); soft, outline #9aa3ab x3 ("Tolak"); soft, fill #e3eff8 x1 ("Pekerja 1")
   - Target: `(the page)`.
   - Saran checker: one primary and one secondary button: one shape, one height per size, one label size [Crop](<D:/Project/rewang/.taste-skill/dashboard-audit/admin/390-04-button-styles.jpg>).
115. **heading-scale** — h2 headings in 2 sizes, 17.3px ("Antrean verifikasi penda") to 26.4px (x1.53)
   - Target: `div.dashboard-page-content > div.dashboard-page-heading > div > h2`.
   - Saran checker: size headings by level: the h1 largest, one size per level, each level below the one above [Crop](<D:/Project/rewang/.taste-skill/dashboard-audit/admin/390-05-heading-scale.jpg>).
116. **centre-axis** — centred text 126px left of the middle of its page (69px against 195px)
   - Target: `div.admin-worker-list > article.admin-worker-row > div.admin-worker-status > span.dashboard-status.status-active`.
   - Saran checker: centre the block on its container (margin-inline: auto), or set it on the left grid [Crop](<D:/Project/rewang/.taste-skill/dashboard-audit/admin/390-10-centre-axis.jpg>).
117. **text-contrast** — a caption, label or muted line in #1279b8 on #f1f2f5 reads 4.21:1 (needs 4.5:1)
   - Target: `main.dashboard-main > div.dashboard-page-content > div.dashboard-page-heading > a.dashboard-outline`.
   - Saran checker: body text in the ink at 7:1 or more; grey (4.5:1 or more) only for captions and labels [Crop](<D:/Project/rewang/.taste-skill/dashboard-audit/admin/390-06-text-contrast.jpg>).
118. **text-contrast** — a caption, label or muted line in #1279b8 on #e4bd68 reads 2.65:1 (needs 4.5:1)
   - Target: `div.admin-worker-list > article.admin-worker-row > div.admin-worker-identity > span.worker-avatar.worker-avatar--small`.
   - Saran checker: body text in the ink at 7:1 or more; grey (4.5:1 or more) only for captions and labels [Crop](<D:/Project/rewang/.taste-skill/dashboard-audit/admin/390-11-text-contrast.jpg>).
119. **section-tile** — the header and the first section fill 230px (0.27 screens at 390x844; the section is 163px), shorter than the screen: the first screen shows 163px of it and 330px of the next section, its heading "Antrean verifikasi pendaftaran" on screen
   - Target: `div.dashboard-frame > main.dashboard-main > div.dashboard-page-content > div.dashboard-page-heading`.
   - Saran checker: make the hero exactly one screen (height: 100svh) with its content between the nav and 24px above the fold [Crop](<D:/Project/rewang/.taste-skill/dashboard-audit/admin/390-13-section-tile.jpg>).
120. **section-tile** — the section is 330px tall (0.39 screens at 390x844), shorter than the screen: its tile (the screen from its top) shows 330px of it and 288px of the next section, its heading "Permintaan perubahan profil" on screen
   - Target: `div.dashboard-frame > main.dashboard-main > div.dashboard-page-content > section.dashboard-panel:nth-of-type(1)`.
   - Saran checker: set every section after the hero to one screen or two (height: calc(var(--h,1) * 100vh)) and fit its content above --padb [Crop](<D:/Project/rewang/.taste-skill/dashboard-audit/admin/390-14-section-tile.jpg>).

**Intermediate sweep**

121. **off-viewport** — the page is 822px wide on a 768px screen and scrolls sideways
   - Target: `(the page)`.
   - Saran checker: keep it inside the screen at this width: let it shrink, wrap or stack

**Narrow 320×640**

122. **off-viewport** — at 320px wide it runs 155px past the screen's right edge (the page is 494px wide and scrolls sideways)
   - Target: `div.dashboard-record-list > article.dashboard-record > div.dashboard-record-side`.
   - Saran checker: keep it inside the screen at this width: let it shrink, wrap or stack [Crop](<D:/Project/rewang/.taste-skill/dashboard-audit/admin/narrow-320-01-off-viewport.jpg>).
123. **off-viewport** — at 320px wide it runs 174px past the screen's right edge (the page is 494px wide and scrolls sideways)
   - Target: `div.dashboard-record-list > article.dashboard-record > div.dashboard-record-side`.
   - Saran checker: keep it inside the screen at this width: let it shrink, wrap or stack [Crop](<D:/Project/rewang/.taste-skill/dashboard-audit/admin/narrow-320-02-off-viewport.jpg>).
124. **off-viewport** — at 320px wide it runs 167px past the screen's right edge (the page is 494px wide and scrolls sideways)
   - Target: `div.dashboard-root > nav.dashboard-mobile-nav`.
   - Saran checker: keep it inside the screen at this width: let it shrink, wrap or stack

## Batas interpretasi

- Tidak memakai skor marketing (hero, satu section per layar, dealt moment, card-layout) sebagai defect produk secara otomatis.
- Outline heading wizard intake berasal dari CSS bersama; elemen tidak ada pada snapshot dashboard.
- Label Indonesia dapat keliru dinilai oleh heuristik copy berbahasa Inggris.
- Nilai sampling kontras gradien membutuhkan review piksel yang tidak tersedia.
- Submit, event navigasi, auth, API dan operasi backend tidak dijalankan pada snapshot statis.
- Snapshot admin tidak merender WorkerListingConsent; komponen itu diaudit dari sumber.
- Hasil 320px admin melaporkan lebar dokumen 494px. Screenshot runner tidak dapat menyelesaikan bagian akhir halaman karena overflow/innerHeight berubah; lihat batas di laporan utama.

Jumlah register: 124 FAIL berulang antarukuran, bukan jumlah defect unik.
