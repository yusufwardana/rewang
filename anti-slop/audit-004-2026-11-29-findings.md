GATE: OFF (no build active)

# Audit 004: complete automated findings

29 November 2026, Asia/Jakarta. Local production build of commit `2564782`. This is an audit, with no application-source fixes or formal waivers. The checks produce repeated findings at different widths; these are not distinct product defects. See [the prioritized report](<D:/Project/rewang/anti-slop/audit-004-2026-11-29.md>).

The skill’s marketing-page rules also flag operational directory and login screens. Keep the raw findings open as recorded; apply the interpretation in the main report before making changes.

## Complete open FAIL register

### Homepage: full check

169 FAIL, 68 WARN. [Authoritative JSON](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/report.json>).

**1440×900: 40 FAIL**

1. **flush** — its button sits 0px above the rule on top of section.packages-band.mt-12
   - Target: `main > section.home-top.mx-auto > div.popular-home.mt-6 > a.cta-gradient.mt-4`.
   - Suggested change: give the section its padding at the edge where the ground changes (the closing call keeps a clear gap above the footer) [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/1440-18-flush.jpg>).
2. **nav** — no nav bar across the top of the first screen (a header with the brand, the section links and the main action)
   - Target: `(the first screen)`.
   - Suggested change: make the nav one bar from the content's left edge to its right edge, with every link and action inside it
3. **card-layout** — 4 of 4 cards drawn one way (one panel, ground, placement and fragment): copies of one card
   - Target: `main > section.home-top.mx-auto > div.popular-home.mt-6 > div.popular-grid.mt-3`.
   - Suggested change: a card layout at most twice on a page: build the other sections another way [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/1440-19-card-layout.jpg>).
4. **button-styles** — 4 button styles on the page: pill, fill #1279b8 x1 ("Masuk"); pill, fill #ffffff x2 ("Lihat Paket Hemat"); pill, fill gradient x1 ("Lihat semua pekerja"); pill, outline #1279b8 x1 ("Install aplikasi")
   - Target: `(the page)`.
   - Suggested change: one primary and one secondary button: one shape, one height per size, one label size [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/1440-01-button-styles.jpg>).
5. **cta** — the last section before the footer ends with no button
   - Target: `div#root > div.rewang-page.overflow-x-clip > main > section.mx-auto.w-full:nth-of-type(4)`.
   - Suggested change: add the action: a button in the hero, one on every priced item, one in the closing section [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/1440-29-cta.jpg>).
6. **copy-headline** — "RewangOS" does not name what is sold (pekerja, tenaga pocokan, direktori, tenaga, from flags)
   - Target: `section.home-top.mx-auto > div.home-greeting > div.home-greeting-text > h1.home-greeting-name`.
   - Suggested change: put the category noun in the h1 (and who it is for, or where), in 2 to 8 words [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/1440-02-copy-headline.jpg>).
7. **copy-actions** — 3 actions in the hero ("Masuk", "Lihat Paket Hemat", "Lihat semua pekerja"); at most 2
   - Target: `main > section.home-top.mx-auto > div.popular-home.mt-6 > a.cta-gradient.mt-4`.
   - Suggested change: few actions, one wording: at most 2 in the hero, the main action word for word in nav, hero and close [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/1440-20-copy-actions.jpg>).
8. **heading-scale** — an h2 at 24px, as large as the h1 (21.6px) or larger
   - Target: `section.home-top.mx-auto > div.popular-home.mt-6 > div.flex.flex-wrap > h2.font-display.text-2xl`.
   - Suggested change: size headings by level: the h1 largest, one size per level, each level below the one above [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/1440-03-heading-scale.jpg>).
9. **heading-scale** — an h3 at 24px, as large as the smallest h2 (24px) or larger (and 2 more like it: "Tiga langkah, langsung b", "Bandingkan informasi pro")
   - Target: `div.mx-auto.w-full > div.flex.items-end > div > h3.font-display.text-2xl`.
   - Suggested change: size headings by level: the h1 largest, one size per level, each level below the one above [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/1440-21-heading-scale.jpg>).
10. **text-contrast** — body text in #5b6470 on #ffffff reads 6:1 (needs 7:1); 6 like it, like "Kredit tidak kedaluwar", "Ketik keahlian atau pi", "Beli paket kredit deng"
   - Target: `ul.how-rows.mt-3 > li.how-row:nth-of-type(1) > span.how-copy > span.how-desc`.
   - Suggested change: body text in the ink at 7:1 or more; grey (4.5:1 or more) only for captions and labels [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/1440-27-text-contrast.jpg>).
11. **hover-move** — a linked card or photo shows no change on hover (209x244): it does not lift, its photograph does not zoom, nothing darkens or draws (the page carries no data-motion: link assets/motion/motion.css after cards.css and put data-motion on <html>); 4 of the page's linked cards and photos do the same: "Bu Dewi Lestari Baby Sitter ★ ", "Bu Endang Sulastri Baby Sitter", "Bu Marni Wijaya Tenaga Rewang ", "Bu Ratna Anggraini Tenaga Rewa"
   - Target: `section.home-top.mx-auto > div.popular-home.mt-6 > div.popular-grid.mt-3 > a.popular-card:nth-of-type(1)`.
   - Suggested change: every linked card and linked photo answers the pointer: give the card class="card" (or the tile its media class) so motion.css lifts it 2px and zooms its photo; hover a linked card up 2px (translateY(-2px)) and zoom its photo to 1.02-1.03 inside its frame; no rotate, no 3D tilt, no growing card [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/1440-41-hover-move.jpg>).
12. **field-label** — a input[type=text] without a label you can see: only a placeholder ("Cari pekerja atau layanan") names it
   - Target: `input#worker-search`.
   - Suggested change: put a <label for> with the field's name above it (references/system.md, Forms); a placeholder is no label [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/1440-04-field-label.jpg>).
13. **focus-visible** — Tab stop 3, input "Cari nama atau kategori": it shows no change when focused
   - Target: `input#worker-search`.
   - Suggested change: keep the kit's ring (system.css :focus-visible, 2px in --action, there at once); a control that hides itself shows on focus [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/1440-37-focus-visible.jpg>).
14. **hero-screen** — the hero ends at 1222px on a 900px screen, 322px below the fold: it ends at the fold, 1px either way (SR-1)
   - Target: `div#root > div.rewang-page.overflow-x-clip > main > section.home-top.mx-auto`.
   - Suggested change: make the hero exactly one screen (height: 100svh, its content fitted inside), never taller or shorter [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/1440-rhythm-01-hero-screen.jpg>).
15. **section-height** — the section is 189px tall (0.2 screens), 711px short of one screen (900px): every section after the hero is one screen or two, 2px either way (SR-2)
   - Target: `div#root > div.rewang-page.overflow-x-clip > footer.site-footer`.
   - Suggested change: set the section to one screen or two (height: calc(var(--h,1) * 100vh), --h 1 or 2) and cut or split its content to fit [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/1440-rhythm-05-section-height.jpg>).
16. **section-height** — the section is 438px tall (0.5 screens), 462px short of one screen (900px): every section after the hero is one screen or two, 2px either way (SR-2)
   - Target: `div#root > div.rewang-page.overflow-x-clip > main > section.mx-auto.w-full:nth-of-type(4)`.
   - Suggested change: set the section to one screen or two (height: calc(var(--h,1) * 100vh), --h 1 or 2) and cut or split its content to fit [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/1440-rhythm-06-section-height.jpg>).
17. **section-height** — the section is 455px tall (0.5 screens), 445px short of one screen (900px): every section after the hero is one screen or two, 2px either way (and 1 more like it: "KREDIT KONTAKPilih jumla") (SR-2)
   - Target: `div#root > div.rewang-page.overflow-x-clip > main > section.mx-auto.w-full:nth-of-type(3)`.
   - Suggested change: set the section to one screen or two (height: calc(var(--h,1) * 100vh), --h 1 or 2) and cut or split its content to fit [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/1440-rhythm-07-section-height.jpg>).
18. **section-height** — the section starts at 2226px, 426px below the screen grid (2 x 900px): sections start on whole screens (SR-2)
   - Target: `div#root > div.rewang-page.overflow-x-clip > main > section.mx-auto.w-full:nth-of-type(3)`.
   - Suggested change: make every section above it exactly one or two screens tall, so this one starts on a whole screen [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/1440-rhythm-08-section-height.jpg>).
19. **section-height** — the section starts at 3119px, 419px below the screen grid (3 x 900px): sections start on whole screens (SR-2)
   - Target: `div#root > div.rewang-page.overflow-x-clip > footer.site-footer`.
   - Suggested change: make every section above it exactly one or two screens tall, so this one starts on a whole screen [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/1440-rhythm-09-section-height.jpg>).
20. **section-height** — the section starts at 1270px, 370px below the screen grid (1 x 900px): sections start on whole screens (and 1 more like it: "SEBELUM MENGHUBUNGIBandi") (SR-2)
   - Target: `div#root > div.rewang-page.overflow-x-clip > main > section.packages-band.mt-12`.
   - Suggested change: make every section above it exactly one or two screens tall, so this one starts on a whole screen [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/1440-rhythm-10-section-height.jpg>).
21. **section-height** — the section's content does not fit it: its lowest content ends 435px below its top, past 383px (the section less 72px of bottom padding) (SR-2)
   - Target: `div#root > div.rewang-page.overflow-x-clip > main > section.mx-auto.w-full:nth-of-type(3)`.
   - Suggested change: fit the content above the section's bottom padding (--padb), or make it two screens (.g2) in two groups [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/1440-rhythm-11-section-height.jpg>).
22. **section-height** — the section's content does not fit it: its lowest content ends 161px below its top, past 117px (the section less 72px of bottom padding) (and 1 more like it: "KREDIT KONTAKPilih jumla") (SR-2)
   - Target: `div#root > div.rewang-page.overflow-x-clip > footer.site-footer`.
   - Suggested change: fit the content above the section's bottom padding (--padb), or make it two screens (.g2) in two groups [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/1440-rhythm-12-section-height.jpg>).
23. **one-section** — the screen at scroll 2226px (the top of section 3) shows 438px of section 4 and the content of 2 sections, over 24px each beside section 3: a screen shows one section (another may peek 8px, 24px WARN) (SR-4)
   - Target: `div#root > div.rewang-page.overflow-x-clip > main > section.mx-auto.w-full:nth-of-type(4)`.
   - Suggested change: make each section exactly one screen or two, so a screen shows one section and no neighbour peeks [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/1440-rhythm-13-one-section.jpg>).
24. **one-section** — the screen at scroll 1800px (stride 2) shows 426px of section 2 and the content of 2 sections, over 24px each beside section 3: a screen shows one section (another may peek 8px, 24px WARN) (SR-4)
   - Target: `div#root > div.rewang-page.overflow-x-clip > main > section.packages-band.mt-12`.
   - Suggested change: make each section exactly one screen or two, so a screen shows one section and no neighbour peeks [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/1440-rhythm-14-one-section.jpg>).
25. **one-section** — the screen at scroll 900px (stride 1) shows 322px of section 1 and the content of 2 sections, over 24px each beside section 2: a screen shows one section (another may peek 8px, 24px WARN) (and 1 more like it: scroll 2496px) (SR-4)
   - Target: `div#root > div.rewang-page.overflow-x-clip > main > section.home-top.mx-auto`.
   - Suggested change: make each section exactly one screen or two, so a screen shows one section and no neighbour peeks [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/1440-rhythm-15-one-section.jpg>).
26. **one-section** — a band: a box 90% of the section wide on a ground of its own that holds only text: the section's own ground is the band (SR-4)
   - Target: `main > section.packages-band.mt-12 > div.mx-auto.w-full > div.credit-balance`.
   - Suggested change: put every block of <main> in a <section>, and give a band its own section instead of a ground inside one [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/1440-rhythm-16-one-section.jpg>).
27. **one-section** — a band: a box 90% of the section wide on a ground of its own that holds the heading or the intro: the section's own ground is the band (SR-4)
   - Target: `div.rewang-page.overflow-x-clip > main > section.mx-auto.w-full:nth-of-type(4) > div.rounded-xl.border`.
   - Suggested change: put every block of <main> in a <section>, and give a band its own section instead of a ground inside one [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/1440-rhythm-17-one-section.jpg>).
28. **one-heading** — the hero holds an h2 (1): its heading is the h1, and an h2 opens the next section (SR-5)
   - Target: `section.home-top.mx-auto > div.popular-home.mt-6 > div.flex.flex-wrap > h2.font-display.text-2xl`.
   - Suggested change: give each section one h2, first in its .wrap, and the hero only its h1 [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/1440-rhythm-18-one-heading.jpg>).
29. **container-edges** — the content of section 1 runs 505px from the left and 505px from the right (read from its outermost blocks: no .wrap): the margin is 64-120px at 1440px (one container, equal margins, 2px either way) (SR-6)
   - Target: `div#root > div.rewang-page.overflow-x-clip > main > section.home-top.mx-auto`.
   - Suggested change: use one container on every section and the nav (.wrap): one margin left and right, 64-120px on a desktop, 16-24px on a phone [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/1440-rhythm-19-container-edges.jpg>).
30. **container-edges** — the content of section 3 runs 505px from the left and 505px from the right (read from its outermost blocks: no .wrap): the margin is 64-120px at 1440px (one container, equal margins, 2px either way) (and 3 more like it: "SEBELUM MENGHUBUNGIBandi", "KREDIT KONTAKPilih jumla", "RewangOSDirektori Tenaga") (SR-6)
   - Target: `div#root > div.rewang-page.overflow-x-clip > main > section.mx-auto.w-full:nth-of-type(3)`.
   - Suggested change: use one container on every section and the nav (.wrap): one margin left and right, 64-120px on a desktop, 16-24px on a phone [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/1440-rhythm-20-container-edges.jpg>).
31. **container-edges** — a <div> at the top of the page, outside header.nav, main, footer.closing and nav.actionbar (SR-6)
   - Target: `div#root`.
   - Suggested change: build the page as header.nav, a main of sections (each one in-flow .wrap plus background layers) and footer.closing [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/1440-rhythm-21-container-edges.jpg>).
32. **container-edges** — the section needs exactly one in-flow child .wrap (it has 5 in-flow children, 0 .wrap) (and 4 more like it: "KREDIT KONTAKPilih jumla", "CARA KERJATiga langkah, ", "SEBELUM MENGHUBUNGIBandi") (SR-6)
   - Target: `div#root > div.rewang-page.overflow-x-clip > main > section.home-top.mx-auto`.
   - Suggested change: build the page as header.nav, a main of sections (each one in-flow .wrap plus background layers) and footer.closing [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/1440-rhythm-22-container-edges.jpg>).
33. **container-edges** — 4 text blocks start on a left line at x 606, 101px from the container's left: text starts on the container's left, or on one split line (x 694, 732, 770) (also "Pembayaran diproses melalui Midt", "Satu kredit membuka satu kontak", "Kredit tidak kedaluwarsa selama ") (SR-6)
   - Target: `ul.how-rows.mt-3 > li.how-row:nth-of-type(1) > span.how-copy > span.how-title`.
   - Suggested change: start the text on the container's left, or on the one split line every split shares [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/1440-rhythm-23-container-edges.jpg>).
34. **container-edges** — 8 text blocks start on a left line at x 582, 77px from the container's left: text starts on the container's left, or on one split line (x 694, 732, 770) (also "Direktori Tenaga Pocokan Lokal S", "1. Cari Pekerja", "Ketik keahlian atau pilih katego") (and 4 more like it: x 549, x 538, x 529) (SR-6)
   - Target: `div.mx-auto.flex > div.flex.items-center > div > p.font-display.text-lg`.
   - Suggested change: start the text on the container's left, or on the one split line every split shares [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/1440-rhythm-24-container-edges.jpg>).
35. **container-edges** — a box over half the container wide runs 505-935px, not on the container's lines at 481-959px (SR-6)
   - Target: `main > section.packages-band.mt-12 > div.mx-auto.w-full > div.credit-balance`.
   - Suggested change: run the picture or box from the container's left line to its right line, or put it in a row or a split [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/1440-rhythm-25-container-edges.jpg>).
36. **container-edges** — a box over half the container wide runs 505-935px, not on the container's lines at 481-959px (and 4 more like it: "Satu kredit membuka satu", "Paket Satuan1 nomor What", "Paket Hemat5 nomor Whats") (SR-6)
   - Target: `div.mx-auto.w-full > div.mt-5:nth-of-type(3) > ul.how-rows.mt-3 > li.how-row:nth-of-type(1)`.
   - Suggested change: run the picture or box from the container's left line to its right line, or put it in a row or a split [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/1440-rhythm-26-container-edges.jpg>).
37. **row-lines** — a row of 3 items: its last item ends at 826px, the container's right line at 935px (2px either way) (SR-7)
   - Target: `div.rewang-page.overflow-x-clip > main > section.home-top.mx-auto > div.cat-circles`.
   - Suggested change: start the row's first item on the container's left line and end its last on the right line, every item one height [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/1440-rhythm-27-row-lines.jpg>).
38. **row-lines** — a row of 4 items: its first item starts at 538px, the container's left line at 505px; its last item ends at 902px, the container's right line at 935px (2px either way) (SR-7)
   - Target: `main > section.mx-auto.w-full:nth-of-type(4) > div.rounded-xl.border > dl.mt-6.grid`.
   - Suggested change: start the row's first item on the container's left line and end its last on the right line, every item one height [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/1440-rhythm-28-row-lines.jpg>).
39. **split-pair** — the two columns of the split start 17px apart at the top (centred on each other): a split's columns are top-aligned, 8px either way (SR-8)
   - Target: `div.rewang-page.overflow-x-clip > main > section.home-top.mx-auto > div.promo-banner`.
   - Suggested change: top-align both columns of the split (align-items: start) [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/1440-rhythm-29-split-pair.jpg>).
40. **split-pair** — the split's columns are off the page's one pair of lines: its left column ends at 772px, not 24px before the right one (746px) or a column before it (708px) (SR-8)
   - Target: `div.rewang-page.overflow-x-clip > main > section.home-top.mx-auto > div.promo-banner`.
   - Suggested change: start every split's right column on one shared line (wrap.left + k x (width + 24) / 12, k 5, 6 or 7; 6 on a place page) and end the left one 24px before it [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/1440-rhythm-30-split-pair.jpg>).

**1024×768: 12 FAIL**

41. **flush** — its button sits 0px above the rule on top of section.packages-band.mt-12
   - Target: `main > section.home-top.mx-auto > div.popular-home.mt-6 > a.cta-gradient.mt-4`.
   - Suggested change: give the section its padding at the edge where the ground changes (the closing call keeps a clear gap above the footer) [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/1024-04-flush.jpg>).
42. **flush** — its last line sits 0px above the lower edge of section.mx-auto.w-full:nth-of-type(3), where the ground changes to section.mx-auto.w-full:nth-of-type(4)
   - Target: `main > section.mx-auto.w-full:nth-of-type(3) > ol.how-rows.mt-5 > li.how-row:nth-of-type(3)`.
   - Suggested change: give the section its padding at the edge where the ground changes (the closing call keeps a clear gap above the footer) [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/1024-15-flush.jpg>).
43. **nav** — no nav bar across the top of the first screen (a header with the brand, the section links and the main action)
   - Target: `(the first screen)`.
   - Suggested change: make the nav one bar from the content's left edge to its right edge, with every link and action inside it
44. **card-layout** — 4 of 4 cards drawn one way (one panel, ground, placement and fragment): copies of one card
   - Target: `main > section.home-top.mx-auto > div.popular-home.mt-6 > div.popular-grid.mt-3`.
   - Suggested change: a card layout at most twice on a page: build the other sections another way [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/1024-05-card-layout.jpg>).
45. **button-styles** — 4 button styles on the page: pill, fill #1279b8 x1 ("Masuk"); pill, fill #ffffff x2 ("Lihat Paket Hemat"); pill, fill gradient x1 ("Lihat semua pekerja"); pill, outline #1279b8 x1 ("Install aplikasi")
   - Target: `(the page)`.
   - Suggested change: one primary and one secondary button: one shape, one height per size, one label size [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/1024-01-button-styles.jpg>).
46. **cta** — the last section before the footer ends with no button
   - Target: `div#root > div.rewang-page.overflow-x-clip > main > section.mx-auto.w-full:nth-of-type(4)`.
   - Suggested change: add the action: a button in the hero, one on every priced item, one in the closing section [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/1024-17-cta.jpg>).
47. **copy-actions** — 3 actions in the hero ("Masuk", "Lihat Paket Hemat", "Lihat semua pekerja"); at most 2
   - Target: `main > section.home-top.mx-auto > div.popular-home.mt-6 > a.cta-gradient.mt-4`.
   - Suggested change: few actions, one wording: at most 2 in the hero, the main action word for word in nav, hero and close [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/1024-06-copy-actions.jpg>).
48. **heading-scale** — an h2 at 24px, as large as the h1 (21.6px) or larger
   - Target: `section.home-top.mx-auto > div.popular-home.mt-6 > div.flex.flex-wrap > h2.font-display.text-2xl`.
   - Suggested change: size headings by level: the h1 largest, one size per level, each level below the one above [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/1024-02-heading-scale.jpg>).
49. **heading-scale** — an h3 at 24px, as large as the smallest h2 (24px) or larger (and 2 more like it: "Tiga langkah, langsung b", "Bandingkan informasi pro")
   - Target: `div.mx-auto.w-full > div.flex.items-end > div > h3.font-display.text-2xl`.
   - Suggested change: size headings by level: the h1 largest, one size per level, each level below the one above [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/1024-07-heading-scale.jpg>).
50. **contrast** — body text over a effect reads at 1.1:1 at its worst tenth (needs 4.5:1), on a busy ground
   - Target: `div.package-rows.mt-5 > button.package-row.featured-card > span.package-row-copy > span.package-row-desc.featured-muted`.
   - Suggested change: put the text on a calm part of the picture, or on a solid panel [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/1024-10-contrast.jpg>).
51. **contrast** — body text over a effect reads at 1.1:1 at its worst tenth (needs 4.5:1)
   - Target: `div.package-rows.mt-5 > button.package-row.featured-card > span.package-row-copy > span.package-row-per.text-white`.
   - Suggested change: put the text on a calm part of the picture, or on a solid panel [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/1024-11-contrast.jpg>).
52. **text-contrast** — body text in #5b6470 on #ffffff reads 6:1 (needs 7:1); 6 like it, like "Kredit tidak kedaluwar", "Ketik keahlian atau pi", "Beli paket kredit deng"
   - Target: `ul.how-rows.mt-3 > li.how-row:nth-of-type(1) > span.how-copy > span.how-desc`.
   - Suggested change: body text in the ink at 7:1 or more; grey (4.5:1 or more) only for captions and labels [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/1024-12-text-contrast.jpg>).

**820×1180: 40 FAIL**

53. **flush** — its button sits 0px above the lower edge of section.home-top.mx-auto, where the ground changes to section.packages-band.mt-12
   - Target: `main > section.home-top.mx-auto > div.popular-home.mt-6 > a.cta-gradient.mt-4`.
   - Suggested change: give the section its padding at the edge where the ground changes (the closing call keeps a clear gap above the footer) [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/820-06-flush.jpg>).
54. **flush** — its last line sits 0px above the lower edge of section.mx-auto.w-full:nth-of-type(3), where the ground changes to section.mx-auto.w-full:nth-of-type(4)
   - Target: `main > section.mx-auto.w-full:nth-of-type(3) > ol.how-rows.mt-5 > li.how-row:nth-of-type(3)`.
   - Suggested change: give the section its padding at the edge where the ground changes (the closing call keeps a clear gap above the footer) [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/820-12-flush.jpg>).
55. **nav** — no nav bar across the top of the first screen (a header with the brand, the section links and the main action)
   - Target: `(the first screen)`.
   - Suggested change: make the nav one bar from the content's left edge to its right edge, with every link and action inside it
56. **no-visual** — no picture, effect or mock in this section; a feature section needs a visual
   - Target: `div#root > div.rewang-page.overflow-x-clip > main > section.mx-auto.w-full:nth-of-type(3)`.
   - Suggested change: give the section a visual: a UI fragment on a ground, real icons, or a photograph that fits [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/820-13-no-visual.jpg>).
57. **text-only** — the closing section is only text: no picture, icon, mock or effect in it
   - Target: `div#root > div.rewang-page.overflow-x-clip > main > section.mx-auto.w-full:nth-of-type(4)`.
   - Suggested change: give the section a visual: a photograph that fits, the real icons, or a UI fragment on a ground [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/820-14-text-only.jpg>).
58. **card-layout** — 4 of 4 cards drawn one way (one panel, ground, placement and fragment): copies of one card
   - Target: `main > section.home-top.mx-auto > div.popular-home.mt-6 > div.popular-grid.mt-3`.
   - Suggested change: a card layout at most twice on a page: build the other sections another way [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/820-01-card-layout.jpg>).
59. **button-styles** — 4 button styles on the page: pill, fill #1279b8 x1 ("Masuk"); pill, fill #ffffff x2 ("Lihat Paket Hemat"); pill, fill gradient x1 ("Lihat semua pekerja"); pill, outline #1279b8 x1 ("Install aplikasi")
   - Target: `(the page)`.
   - Suggested change: one primary and one secondary button: one shape, one height per size, one label size [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/820-02-button-styles.jpg>).
60. **cta** — the last section before the footer ends with no button
   - Target: `div#root > div.rewang-page.overflow-x-clip > main > section.mx-auto.w-full:nth-of-type(4)`.
   - Suggested change: add the action: a button in the hero, one on every priced item, one in the closing section [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/820-15-cta.jpg>).
61. **copy-actions** — 3 actions in the hero ("Masuk", "Lihat Paket Hemat", "Lihat semua pekerja"); at most 2
   - Target: `main > section.home-top.mx-auto > div.popular-home.mt-6 > a.cta-gradient.mt-4`.
   - Suggested change: few actions, one wording: at most 2 in the hero, the main action word for word in nav, hero and close [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/820-07-copy-actions.jpg>).
62. **heading-scale** — an h2 at 24px, as large as the h1 (21.6px) or larger
   - Target: `section.home-top.mx-auto > div.popular-home.mt-6 > div.flex.flex-wrap > h2.font-display.text-2xl`.
   - Suggested change: size headings by level: the h1 largest, one size per level, each level below the one above [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/820-03-heading-scale.jpg>).
63. **heading-scale** — an h3 at 24px, as large as the smallest h2 (24px) or larger (and 2 more like it: "Tiga langkah, langsung b", "Bandingkan informasi pro")
   - Target: `div.mx-auto.w-full > div.flex.items-end > div > h3.font-display.text-2xl`.
   - Suggested change: size headings by level: the h1 largest, one size per level, each level below the one above [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/820-08-heading-scale.jpg>).
64. **text-contrast** — body text in #5b6470 on #ffffff reads 6:1 (needs 7:1); 6 like it, like "Kredit tidak kedaluwar", "Ketik keahlian atau pi", "Beli paket kredit deng"
   - Target: `ul.how-rows.mt-3 > li.how-row:nth-of-type(1) > span.how-copy > span.how-desc`.
   - Suggested change: body text in the ink at 7:1 or more; grey (4.5:1 or more) only for captions and labels [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/820-09-text-contrast.jpg>).
65. **hero-screen** — the hero ends at 1222px on a 1180px screen, 42px below the fold: it ends at the fold, 1px either way (SR-1)
   - Target: `div#root > div.rewang-page.overflow-x-clip > main > section.home-top.mx-auto`.
   - Suggested change: make the hero exactly one screen (height: 100svh, its content fitted inside), never taller or shorter [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/820-rhythm-01-hero-screen.jpg>).
66. **section-height** — the section is 189px tall (0.2 screens), 991px short of one screen (1180px): every section after the hero is one screen or two, 2px either way (SR-2)
   - Target: `div#root > div.rewang-page.overflow-x-clip > footer.site-footer`.
   - Suggested change: set the section to one screen or two (height: calc(var(--h,1) * 100vh), --h 1 or 2) and cut or split its content to fit [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/820-rhythm-03-section-height.jpg>).
67. **section-height** — the section is 438px tall (0.4 screens), 742px short of one screen (1180px): every section after the hero is one screen or two, 2px either way (SR-2)
   - Target: `div#root > div.rewang-page.overflow-x-clip > main > section.mx-auto.w-full:nth-of-type(4)`.
   - Suggested change: set the section to one screen or two (height: calc(var(--h,1) * 100vh), --h 1 or 2) and cut or split its content to fit [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/820-rhythm-04-section-height.jpg>).
68. **section-height** — the section is 455px tall (0.4 screens), 725px short of one screen (1180px): every section after the hero is one screen or two, 2px either way (and 1 more like it: "KREDIT KONTAKPilih jumla") (SR-2)
   - Target: `div#root > div.rewang-page.overflow-x-clip > main > section.mx-auto.w-full:nth-of-type(3)`.
   - Suggested change: set the section to one screen or two (height: calc(var(--h,1) * 100vh), --h 1 or 2) and cut or split its content to fit [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/820-rhythm-05-section-height.jpg>).
69. **section-height** — the section starts at 3119px, 421px above the screen grid (3 x 1180px): sections start on whole screens (SR-2)
   - Target: `div#root > div.rewang-page.overflow-x-clip > footer.site-footer`.
   - Suggested change: make every section above it exactly one or two screens tall, so this one starts on a whole screen [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/820-rhythm-06-section-height.jpg>).
70. **section-height** — the section starts at 2681px, 321px below the screen grid (2 x 1180px): sections start on whole screens (SR-2)
   - Target: `div#root > div.rewang-page.overflow-x-clip > main > section.mx-auto.w-full:nth-of-type(4)`.
   - Suggested change: make every section above it exactly one or two screens tall, so this one starts on a whole screen [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/820-rhythm-07-section-height.jpg>).
71. **section-height** — the section starts at 2226px, 134px above the screen grid (2 x 1180px): sections start on whole screens (and 1 more like it: "KREDIT KONTAKPilih jumla") (SR-2)
   - Target: `div#root > div.rewang-page.overflow-x-clip > main > section.mx-auto.w-full:nth-of-type(3)`.
   - Suggested change: make every section above it exactly one or two screens tall, so this one starts on a whole screen [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/820-rhythm-08-section-height.jpg>).
72. **section-height** — the section's content does not fit it: its lowest content ends 435px below its top, past 383px (the section less 72px of bottom padding) (SR-2)
   - Target: `div#root > div.rewang-page.overflow-x-clip > main > section.mx-auto.w-full:nth-of-type(3)`.
   - Suggested change: fit the content above the section's bottom padding (--padb), or make it two screens (.g2) in two groups [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/820-rhythm-09-section-height.jpg>).
73. **section-height** — the section's content does not fit it: its lowest content ends 161px below its top, past 117px (the section less 72px of bottom padding) (and 1 more like it: "KREDIT KONTAKPilih jumla") (SR-2)
   - Target: `div#root > div.rewang-page.overflow-x-clip > footer.site-footer`.
   - Suggested change: fit the content above the section's bottom padding (--padb), or make it two screens (.g2) in two groups [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/820-rhythm-10-section-height.jpg>).
74. **one-section** — the screen at scroll 2216px (the top of section 3) shows 438px of section 4 and the content of 3 sections, over 24px each beside section 3: a screen shows one section (another may peek 8px, 24px WARN) (SR-4)
   - Target: `div#root > div.rewang-page.overflow-x-clip > main > section.mx-auto.w-full:nth-of-type(4)`.
   - Suggested change: make each section exactly one screen or two, so a screen shows one section and no neighbour peeks [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/820-rhythm-11-one-section.jpg>).
75. **one-section** — the screen at scroll 1270px (the top of section 2) shows 224px of section 3 and the content of 2 sections, over 24px each beside section 2: a screen shows one section (another may peek 8px, 24px WARN) (SR-4)
   - Target: `div#root > div.rewang-page.overflow-x-clip > main > section.mx-auto.w-full:nth-of-type(3)`.
   - Suggested change: make each section exactly one screen or two, so a screen shows one section and no neighbour peeks [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/820-rhythm-12-one-section.jpg>).
76. **one-section** — the screen at scroll 1180px (stride 1) shows 134px of section 3 and the content of 3 sections, over 24px each beside section 2: a screen shows one section (another may peek 8px, 24px WARN) (SR-4)
   - Target: `div#root > div.rewang-page.overflow-x-clip > main > section.mx-auto.w-full:nth-of-type(3)`.
   - Suggested change: make each section exactly one screen or two, so a screen shows one section and no neighbour peeks [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/820-rhythm-13-one-section.jpg>).
77. **one-section** — a band: a box 90% of the section wide on a ground of its own that holds only text: the section's own ground is the band (SR-4)
   - Target: `main > section.packages-band.mt-12 > div.mx-auto.w-full > div.credit-balance`.
   - Suggested change: put every block of <main> in a <section>, and give a band its own section instead of a ground inside one [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/820-rhythm-14-one-section.jpg>).
78. **one-section** — a band: a box 90% of the section wide on a ground of its own that holds the heading or the intro: the section's own ground is the band (SR-4)
   - Target: `div.rewang-page.overflow-x-clip > main > section.mx-auto.w-full:nth-of-type(4) > div.rounded-xl.border`.
   - Suggested change: put every block of <main> in a <section>, and give a band its own section instead of a ground inside one [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/820-rhythm-15-one-section.jpg>).
79. **one-heading** — the hero holds an h2 (1): its heading is the h1, and an h2 opens the next section (SR-5)
   - Target: `section.home-top.mx-auto > div.popular-home.mt-6 > div.flex.flex-wrap > h2.font-display.text-2xl`.
   - Suggested change: give each section one h2, first in its .wrap, and the hero only its h1 [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/820-rhythm-16-one-heading.jpg>).
80. **one-heading** — headings of two sections show whole on one screen at 6 of 45 scroll positions (13.3%; at scroll 350, 400, 450, 500px), here with "Pekerja Populer": at most 3% on a desktop (SR-5)
   - Target: `div.mx-auto.w-full > div.credit-balance > div > p.credit-balance-value`.
   - Suggested change: make the sections one screen tall so their headings sit a screen apart and two never share one [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/820-rhythm-17-one-heading.jpg>).
81. **container-edges** — the content of section 1 runs 195px from the left and 195px from the right (read from its outermost blocks: no .wrap): the margin is 64-120px at 820px (one container, equal margins, 2px either way) (SR-6)
   - Target: `div#root > div.rewang-page.overflow-x-clip > main > section.home-top.mx-auto`.
   - Suggested change: use one container on every section and the nav (.wrap): one margin left and right, 64-120px on a desktop, 16-24px on a phone [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/820-rhythm-18-container-edges.jpg>).
82. **container-edges** — the content of section 3 runs 195px from the left and 195px from the right (read from its outermost blocks: no .wrap): the margin is 64-120px at 820px (one container, equal margins, 2px either way) (and 3 more like it: "SEBELUM MENGHUBUNGIBandi", "KREDIT KONTAKPilih jumla", "RewangOSDirektori Tenaga") (SR-6)
   - Target: `div#root > div.rewang-page.overflow-x-clip > main > section.mx-auto.w-full:nth-of-type(3)`.
   - Suggested change: use one container on every section and the nav (.wrap): one margin left and right, 64-120px on a desktop, 16-24px on a phone [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/820-rhythm-19-container-edges.jpg>).
83. **container-edges** — a <div> at the top of the page, outside header.nav, main, footer.closing and nav.actionbar (SR-6)
   - Target: `div#root`.
   - Suggested change: build the page as header.nav, a main of sections (each one in-flow .wrap plus background layers) and footer.closing [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/820-rhythm-20-container-edges.jpg>).
84. **container-edges** — the section needs exactly one in-flow child .wrap (it has 5 in-flow children, 0 .wrap) (and 4 more like it: "KREDIT KONTAKPilih jumla", "CARA KERJATiga langkah, ", "SEBELUM MENGHUBUNGIBandi") (SR-6)
   - Target: `div#root > div.rewang-page.overflow-x-clip > main > section.home-top.mx-auto`.
   - Suggested change: build the page as header.nav, a main of sections (each one in-flow .wrap plus background layers) and footer.closing [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/820-rhythm-21-container-edges.jpg>).
85. **container-edges** — 4 text blocks start on a left line at x 296, 101px from the container's left: text starts on the container's left, or on one split line (x 384, 422, 460) (also "Pembayaran diproses melalui Midt", "Satu kredit membuka satu kontak", "Kredit tidak kedaluwarsa selama ") (SR-6)
   - Target: `ul.how-rows.mt-3 > li.how-row:nth-of-type(1) > span.how-copy > span.how-title`.
   - Suggested change: start the text on the container's left, or on the one split line every split shares [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/820-rhythm-22-container-edges.jpg>).
86. **container-edges** — 8 text blocks start on a left line at x 272, 77px from the container's left: text starts on the container's left, or on one split line (x 384, 422, 460) (also "Direktori Tenaga Pocokan Lokal S", "1. Cari Pekerja", "Ketik keahlian atau pilih katego") (and 4 more like it: x 239, x 228, x 219) (SR-6)
   - Target: `div.mx-auto.flex > div.flex.items-center > div > p.font-display.text-lg`.
   - Suggested change: start the text on the container's left, or on the one split line every split shares [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/820-rhythm-23-container-edges.jpg>).
87. **container-edges** — a box over half the container wide runs 195-625px, not on the container's lines at 171-649px (SR-6)
   - Target: `main > section.packages-band.mt-12 > div.mx-auto.w-full > div.credit-balance`.
   - Suggested change: run the picture or box from the container's left line to its right line, or put it in a row or a split [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/820-rhythm-24-container-edges.jpg>).
88. **container-edges** — a box over half the container wide runs 195-625px, not on the container's lines at 171-649px (and 4 more like it: "Satu kredit membuka satu", "Paket Satuan1 nomor What", "Paket Hemat5 nomor Whats") (SR-6)
   - Target: `div.mx-auto.w-full > div.mt-5:nth-of-type(3) > ul.how-rows.mt-3 > li.how-row:nth-of-type(1)`.
   - Suggested change: run the picture or box from the container's left line to its right line, or put it in a row or a split [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/820-rhythm-25-container-edges.jpg>).
89. **row-lines** — a row of 3 items: its last item ends at 516px, the container's right line at 625px (2px either way) (SR-7)
   - Target: `div.rewang-page.overflow-x-clip > main > section.home-top.mx-auto > div.cat-circles`.
   - Suggested change: start the row's first item on the container's left line and end its last on the right line, every item one height [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/820-rhythm-26-row-lines.jpg>).
90. **row-lines** — a row of 4 items: its first item starts at 228px, the container's left line at 195px; its last item ends at 592px, the container's right line at 625px (2px either way) (SR-7)
   - Target: `main > section.mx-auto.w-full:nth-of-type(4) > div.rounded-xl.border > dl.mt-6.grid`.
   - Suggested change: start the row's first item on the container's left line and end its last on the right line, every item one height [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/820-rhythm-27-row-lines.jpg>).
91. **split-pair** — the two columns of the split start 17px apart at the top (centred on each other): a split's columns are top-aligned, 8px either way (SR-8)
   - Target: `div.rewang-page.overflow-x-clip > main > section.home-top.mx-auto > div.promo-banner`.
   - Suggested change: top-align both columns of the split (align-items: start) [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/820-rhythm-28-split-pair.jpg>).
92. **split-pair** — the split's columns are off the page's one pair of lines: its left column ends at 462px, not 24px before the right one (436px) or a column before it (398px) (SR-8)
   - Target: `div.rewang-page.overflow-x-clip > main > section.home-top.mx-auto > div.promo-banner`.
   - Suggested change: start every split's right column on one shared line (wrap.left + k x (width + 24) / 12, k 5, 6 or 7; 6 on a place page) and end the left one 24px before it [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/820-rhythm-29-split-pair.jpg>).

**768×1024: 40 FAIL**

93. **flush** — its button sits 0px above the lower edge of section.home-top.mx-auto, where the ground changes to section.packages-band.mt-12
   - Target: `main > section.home-top.mx-auto > div.popular-home.mt-6 > a.cta-gradient.mt-4`.
   - Suggested change: give the section its padding at the edge where the ground changes (the closing call keeps a clear gap above the footer) [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/768-04-flush.jpg>).
94. **flush** — its last line sits 0px above the lower edge of section.mx-auto.w-full:nth-of-type(3), where the ground changes to section.mx-auto.w-full:nth-of-type(4)
   - Target: `main > section.mx-auto.w-full:nth-of-type(3) > ol.how-rows.mt-5 > li.how-row:nth-of-type(3)`.
   - Suggested change: give the section its padding at the edge where the ground changes (the closing call keeps a clear gap above the footer) [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/768-11-flush.jpg>).
95. **nav** — no nav bar across the top of the first screen (a header with the brand, the section links and the main action)
   - Target: `(the first screen)`.
   - Suggested change: make the nav one bar from the content's left edge to its right edge, with every link and action inside it
96. **no-visual** — no picture, effect or mock in this section; a feature section needs a visual
   - Target: `div#root > div.rewang-page.overflow-x-clip > main > section.mx-auto.w-full:nth-of-type(3)`.
   - Suggested change: give the section a visual: a UI fragment on a ground, real icons, or a photograph that fits [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/768-12-no-visual.jpg>).
97. **text-only** — the closing section is only text: no picture, icon, mock or effect in it
   - Target: `div#root > div.rewang-page.overflow-x-clip > main > section.mx-auto.w-full:nth-of-type(4)`.
   - Suggested change: give the section a visual: a photograph that fits, the real icons, or a UI fragment on a ground [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/768-14-text-only.jpg>).
98. **card-layout** — 4 of 4 cards drawn one way (one panel, ground, placement and fragment): copies of one card
   - Target: `main > section.home-top.mx-auto > div.popular-home.mt-6 > div.popular-grid.mt-3`.
   - Suggested change: a card layout at most twice on a page: build the other sections another way [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/768-01-card-layout.jpg>).
99. **button-styles** — 4 button styles on the page: pill, fill #1279b8 x1 ("Masuk"); pill, fill #ffffff x2 ("Lihat Paket Hemat"); pill, fill gradient x1 ("Lihat semua pekerja"); pill, outline #1279b8 x1 ("Install aplikasi")
   - Target: `(the page)`.
   - Suggested change: one primary and one secondary button: one shape, one height per size, one label size [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/768-02-button-styles.jpg>).
100. **cta** — the last section before the footer ends with no button
   - Target: `div#root > div.rewang-page.overflow-x-clip > main > section.mx-auto.w-full:nth-of-type(4)`.
   - Suggested change: add the action: a button in the hero, one on every priced item, one in the closing section [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/768-15-cta.jpg>).
101. **copy-actions** — 3 actions in the hero ("Masuk", "Lihat Paket Hemat", "Lihat semua pekerja"); at most 2
   - Target: `main > section.home-top.mx-auto > div.popular-home.mt-6 > a.cta-gradient.mt-4`.
   - Suggested change: few actions, one wording: at most 2 in the hero, the main action word for word in nav, hero and close [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/768-05-copy-actions.jpg>).
102. **heading-scale** — an h2 at 24px, as large as the h1 (21.6px) or larger
   - Target: `section.home-top.mx-auto > div.popular-home.mt-6 > div.flex.flex-wrap > h2.font-display.text-2xl`.
   - Suggested change: size headings by level: the h1 largest, one size per level, each level below the one above [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/768-03-heading-scale.jpg>).
103. **heading-scale** — an h3 at 24px, as large as the smallest h2 (24px) or larger (and 2 more like it: "Tiga langkah, langsung b", "Bandingkan informasi pro")
   - Target: `div.mx-auto.w-full > div.flex.items-end > div > h3.font-display.text-2xl`.
   - Suggested change: size headings by level: the h1 largest, one size per level, each level below the one above [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/768-06-heading-scale.jpg>).
104. **text-contrast** — body text in #5b6470 on #ffffff reads 6:1 (needs 7:1); 6 like it, like "Kredit tidak kedaluwar", "Ketik keahlian atau pi", "Beli paket kredit deng"
   - Target: `ul.how-rows.mt-3 > li.how-row:nth-of-type(1) > span.how-copy > span.how-desc`.
   - Suggested change: body text in the ink at 7:1 or more; grey (4.5:1 or more) only for captions and labels [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/768-07-text-contrast.jpg>).
105. **hero-screen** — the hero ends at 1222px on a 1024px screen, 198px below the fold: it ends at the fold, 1px either way (SR-1)
   - Target: `div#root > div.rewang-page.overflow-x-clip > main > section.home-top.mx-auto`.
   - Suggested change: make the hero exactly one screen (height: 100svh, its content fitted inside), never taller or shorter [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/768-rhythm-01-hero-screen.jpg>).
106. **section-height** — the section is 189px tall (0.2 screens), 835px short of one screen (1024px): every section after the hero is one screen or two, 2px either way (SR-2)
   - Target: `div#root > div.rewang-page.overflow-x-clip > footer.site-footer`.
   - Suggested change: set the section to one screen or two (height: calc(var(--h,1) * 100vh), --h 1 or 2) and cut or split its content to fit [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/768-rhythm-05-section-height.jpg>).
107. **section-height** — the section is 438px tall (0.4 screens), 586px short of one screen (1024px): every section after the hero is one screen or two, 2px either way (SR-2)
   - Target: `div#root > div.rewang-page.overflow-x-clip > main > section.mx-auto.w-full:nth-of-type(4)`.
   - Suggested change: set the section to one screen or two (height: calc(var(--h,1) * 100vh), --h 1 or 2) and cut or split its content to fit [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/768-rhythm-06-section-height.jpg>).
108. **section-height** — the section is 455px tall (0.4 screens), 569px short of one screen (1024px): every section after the hero is one screen or two, 2px either way (and 1 more like it: "KREDIT KONTAKPilih jumla") (SR-2)
   - Target: `div#root > div.rewang-page.overflow-x-clip > main > section.mx-auto.w-full:nth-of-type(3)`.
   - Suggested change: set the section to one screen or two (height: calc(var(--h,1) * 100vh), --h 1 or 2) and cut or split its content to fit [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/768-rhythm-07-section-height.jpg>).
109. **section-height** — the section starts at 2681px, 391px above the screen grid (3 x 1024px): sections start on whole screens (SR-2)
   - Target: `div#root > div.rewang-page.overflow-x-clip > main > section.mx-auto.w-full:nth-of-type(4)`.
   - Suggested change: make every section above it exactly one or two screens tall, so this one starts on a whole screen [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/768-rhythm-08-section-height.jpg>).
110. **section-height** — the section starts at 1270px, 246px below the screen grid (1 x 1024px): sections start on whole screens (SR-2)
   - Target: `div#root > div.rewang-page.overflow-x-clip > main > section.packages-band.mt-12`.
   - Suggested change: make every section above it exactly one or two screens tall, so this one starts on a whole screen [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/768-rhythm-09-section-height.jpg>).
111. **section-height** — the section starts at 2226px, 178px below the screen grid (2 x 1024px): sections start on whole screens (and 1 more like it: "RewangOSDirektori Tenaga") (SR-2)
   - Target: `div#root > div.rewang-page.overflow-x-clip > main > section.mx-auto.w-full:nth-of-type(3)`.
   - Suggested change: make every section above it exactly one or two screens tall, so this one starts on a whole screen [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/768-rhythm-10-section-height.jpg>).
112. **section-height** — the section's content does not fit it: its lowest content ends 435px below its top, past 383px (the section less 72px of bottom padding) (SR-2)
   - Target: `div#root > div.rewang-page.overflow-x-clip > main > section.mx-auto.w-full:nth-of-type(3)`.
   - Suggested change: fit the content above the section's bottom padding (--padb), or make it two screens (.g2) in two groups [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/768-rhythm-11-section-height.jpg>).
113. **section-height** — the section's content does not fit it: its lowest content ends 161px below its top, past 117px (the section less 72px of bottom padding) (and 1 more like it: "KREDIT KONTAKPilih jumla") (SR-2)
   - Target: `div#root > div.rewang-page.overflow-x-clip > footer.site-footer`.
   - Suggested change: fit the content above the section's bottom padding (--padb), or make it two screens (.g2) in two groups [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/768-rhythm-12-section-height.jpg>).
114. **one-section** — the screen at scroll 2226px (the top of section 3) shows 438px of section 4 and the content of 3 sections, over 24px each beside section 3: a screen shows one section (another may peek 8px, 24px WARN) (SR-4)
   - Target: `div#root > div.rewang-page.overflow-x-clip > main > section.mx-auto.w-full:nth-of-type(4)`.
   - Suggested change: make each section exactly one screen or two, so a screen shows one section and no neighbour peeks [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/768-rhythm-13-one-section.jpg>).
115. **one-section** — the screen at scroll 2048px (stride 2) shows 391px of section 4 and the content of 3 sections, over 24px each beside section 3: a screen shows one section (another may peek 8px, 24px WARN) (SR-4)
   - Target: `div#root > div.rewang-page.overflow-x-clip > main > section.mx-auto.w-full:nth-of-type(4)`.
   - Suggested change: make each section exactly one screen or two, so a screen shows one section and no neighbour peeks [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/768-rhythm-14-one-section.jpg>).
116. **one-section** — the screen at scroll 2372px (the top of section 4) shows 309px of section 3 and the content of 3 sections, over 24px each beside section 4: a screen shows one section (another may peek 8px, 24px WARN) (and 2 more like it: scroll 1024px, scroll 1270px) (SR-4)
   - Target: `div#root > div.rewang-page.overflow-x-clip > main > section.mx-auto.w-full:nth-of-type(3)`.
   - Suggested change: make each section exactly one screen or two, so a screen shows one section and no neighbour peeks [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/768-rhythm-15-one-section.jpg>).
117. **one-section** — a band: a box 90% of the section wide on a ground of its own that holds only text: the section's own ground is the band (SR-4)
   - Target: `main > section.packages-band.mt-12 > div.mx-auto.w-full > div.credit-balance`.
   - Suggested change: put every block of <main> in a <section>, and give a band its own section instead of a ground inside one [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/768-rhythm-16-one-section.jpg>).
118. **one-section** — a band: a box 90% of the section wide on a ground of its own that holds the heading or the intro: the section's own ground is the band (SR-4)
   - Target: `div.rewang-page.overflow-x-clip > main > section.mx-auto.w-full:nth-of-type(4) > div.rounded-xl.border`.
   - Suggested change: put every block of <main> in a <section>, and give a band its own section instead of a ground inside one [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/768-rhythm-17-one-section.jpg>).
119. **one-heading** — the hero holds an h2 (1): its heading is the h1, and an h2 opens the next section (SR-5)
   - Target: `section.home-top.mx-auto > div.popular-home.mt-6 > div.flex.flex-wrap > h2.font-display.text-2xl`.
   - Suggested change: give each section one h2, first in its .wrap, and the hero only its h1 [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/768-rhythm-18-one-heading.jpg>).
120. **one-heading** — headings of two sections show whole on one screen at 2 of 48 scroll positions (4.2%; at scroll 550, 600px), here with "Pekerja Populer": at most 3% on a desktop (SR-5)
   - Target: `div.mx-auto.w-full > div.credit-balance > div > p.credit-balance-value`.
   - Suggested change: make the sections one screen tall so their headings sit a screen apart and two never share one [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/768-rhythm-19-one-heading.jpg>).
121. **container-edges** — the content of section 1 runs 169px from the left and 169px from the right (read from its outermost blocks: no .wrap): the margin is 64-120px at 768px (one container, equal margins, 2px either way) (SR-6)
   - Target: `div#root > div.rewang-page.overflow-x-clip > main > section.home-top.mx-auto`.
   - Suggested change: use one container on every section and the nav (.wrap): one margin left and right, 64-120px on a desktop, 16-24px on a phone [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/768-rhythm-20-container-edges.jpg>).
122. **container-edges** — the content of section 3 runs 169px from the left and 169px from the right (read from its outermost blocks: no .wrap): the margin is 64-120px at 768px (one container, equal margins, 2px either way) (and 3 more like it: "SEBELUM MENGHUBUNGIBandi", "KREDIT KONTAKPilih jumla", "RewangOSDirektori Tenaga") (SR-6)
   - Target: `div#root > div.rewang-page.overflow-x-clip > main > section.mx-auto.w-full:nth-of-type(3)`.
   - Suggested change: use one container on every section and the nav (.wrap): one margin left and right, 64-120px on a desktop, 16-24px on a phone [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/768-rhythm-21-container-edges.jpg>).
123. **container-edges** — a <div> at the top of the page, outside header.nav, main, footer.closing and nav.actionbar (SR-6)
   - Target: `div#root`.
   - Suggested change: build the page as header.nav, a main of sections (each one in-flow .wrap plus background layers) and footer.closing [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/768-rhythm-22-container-edges.jpg>).
124. **container-edges** — the section needs exactly one in-flow child .wrap (it has 5 in-flow children, 0 .wrap) (and 4 more like it: "KREDIT KONTAKPilih jumla", "CARA KERJATiga langkah, ", "SEBELUM MENGHUBUNGIBandi") (SR-6)
   - Target: `div#root > div.rewang-page.overflow-x-clip > main > section.home-top.mx-auto`.
   - Suggested change: build the page as header.nav, a main of sections (each one in-flow .wrap plus background layers) and footer.closing [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/768-rhythm-23-container-edges.jpg>).
125. **container-edges** — 4 text blocks start on a left line at x 270, 101px from the container's left: text starts on the container's left, or on one split line (x 358, 396, 434) (also "Pembayaran diproses melalui Midt", "Satu kredit membuka satu kontak", "Kredit tidak kedaluwarsa selama ") (SR-6)
   - Target: `ul.how-rows.mt-3 > li.how-row:nth-of-type(1) > span.how-copy > span.how-title`.
   - Suggested change: start the text on the container's left, or on the one split line every split shares [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/768-rhythm-24-container-edges.jpg>).
126. **container-edges** — 8 text blocks start on a left line at x 246, 77px from the container's left: text starts on the container's left, or on one split line (x 358, 396, 434) (also "Direktori Tenaga Pocokan Lokal S", "1. Cari Pekerja", "Ketik keahlian atau pilih katego") (and 4 more like it: x 213, x 202, x 193) (SR-6)
   - Target: `div.mx-auto.flex > div.flex.items-center > div > p.font-display.text-lg`.
   - Suggested change: start the text on the container's left, or on the one split line every split shares [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/768-rhythm-25-container-edges.jpg>).
127. **container-edges** — a box over half the container wide runs 169-599px, not on the container's lines at 145-623px (SR-6)
   - Target: `main > section.packages-band.mt-12 > div.mx-auto.w-full > div.credit-balance`.
   - Suggested change: run the picture or box from the container's left line to its right line, or put it in a row or a split [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/768-rhythm-26-container-edges.jpg>).
128. **container-edges** — a box over half the container wide runs 169-599px, not on the container's lines at 145-623px (and 4 more like it: "Satu kredit membuka satu", "Paket Satuan1 nomor What", "Paket Hemat5 nomor Whats") (SR-6)
   - Target: `div.mx-auto.w-full > div.mt-5:nth-of-type(3) > ul.how-rows.mt-3 > li.how-row:nth-of-type(1)`.
   - Suggested change: run the picture or box from the container's left line to its right line, or put it in a row or a split [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/768-rhythm-27-container-edges.jpg>).
129. **row-lines** — a row of 3 items: its last item ends at 490px, the container's right line at 599px (2px either way) (SR-7)
   - Target: `div.rewang-page.overflow-x-clip > main > section.home-top.mx-auto > div.cat-circles`.
   - Suggested change: start the row's first item on the container's left line and end its last on the right line, every item one height [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/768-rhythm-28-row-lines.jpg>).
130. **row-lines** — a row of 4 items: its first item starts at 202px, the container's left line at 169px; its last item ends at 566px, the container's right line at 599px (2px either way) (SR-7)
   - Target: `main > section.mx-auto.w-full:nth-of-type(4) > div.rounded-xl.border > dl.mt-6.grid`.
   - Suggested change: start the row's first item on the container's left line and end its last on the right line, every item one height [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/768-rhythm-29-row-lines.jpg>).
131. **split-pair** — the two columns of the split start 17px apart at the top (centred on each other): a split's columns are top-aligned, 8px either way (SR-8)
   - Target: `div.rewang-page.overflow-x-clip > main > section.home-top.mx-auto > div.promo-banner`.
   - Suggested change: top-align both columns of the split (align-items: start) [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/768-rhythm-30-split-pair.jpg>).
132. **split-pair** — the split's columns are off the page's one pair of lines: its left column ends at 436px, not 24px before the right one (410px) or a column before it (372px) (SR-8)
   - Target: `div.rewang-page.overflow-x-clip > main > section.home-top.mx-auto > div.promo-banner`.
   - Suggested change: start every split's right column on one shared line (wrap.left + k x (width + 24) / 12, k 5, 6 or 7; 6 on a place page) and end the left one 24px before it [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/768-rhythm-31-split-pair.jpg>).

**390×844: 37 FAIL**

133. **flush** — its last line sits 0px above the lower edge of section.mx-auto.w-full:nth-of-type(3), where the ground changes to section.mx-auto.w-full:nth-of-type(4)
   - Target: `main > section.mx-auto.w-full:nth-of-type(3) > ol.how-rows.mt-5 > li.how-row:nth-of-type(3)`.
   - Suggested change: give the section its padding at the edge where the ground changes (the closing call keeps a clear gap above the footer) [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/390-16-flush.jpg>).
134. **nav** — no nav bar across the top of the first screen (a header with the brand, the section links and the main action)
   - Target: `(the first screen)`.
   - Suggested change: make the nav one bar from the content's left edge to its right edge, with every link and action inside it
135. **no-visual** — no picture, effect or mock in this section; a feature section needs a visual
   - Target: `div#root > div.rewang-page.overflow-x-clip > main > section.mx-auto.w-full:nth-of-type(3)`.
   - Suggested change: give the section a visual: a UI fragment on a ground, real icons, or a photograph that fits [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/390-17-no-visual.jpg>).
136. **text-only** — the closing section is only text: no picture, icon, mock or effect in it
   - Target: `div#root > div.rewang-page.overflow-x-clip > main > section.mx-auto.w-full:nth-of-type(4)`.
   - Suggested change: give the section a visual: a photograph that fits, the real icons, or a UI fragment on a ground [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/390-20-text-only.jpg>).
137. **card-layout** — 4 of 4 cards drawn one way (one panel, ground, placement and fragment): copies of one card
   - Target: `main > section.home-top.mx-auto > div.popular-home.mt-6 > div.popular-grid.mt-3`.
   - Suggested change: a card layout at most twice on a page: build the other sections another way [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/390-06-card-layout.jpg>).
138. **button-styles** — 4 button styles on the page: pill, fill #1279b8 x1 ("Masuk"); pill, fill #ffffff x2 ("Lihat Paket Hemat"); pill, fill gradient x1 ("Lihat semua pekerja"); pill, outline #1279b8 x1 ("Install aplikasi")
   - Target: `(the page)`.
   - Suggested change: one primary and one secondary button: one shape, one height per size, one label size [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/390-01-button-styles.jpg>).
139. **cta** — the last section before the footer ends with no button
   - Target: `div#root > div.rewang-page.overflow-x-clip > main > section.mx-auto.w-full:nth-of-type(4)`.
   - Suggested change: add the action: a button in the hero, one on every priced item, one in the closing section [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/390-21-cta.jpg>).
140. **copy-actions** — 3 actions in the hero ("Masuk", "Lihat Paket Hemat", "Lihat semua pekerja"); at most 2
   - Target: `main > section.home-top.mx-auto > div.popular-home.mt-6 > a.cta-gradient.mt-4`.
   - Suggested change: few actions, one wording: at most 2 in the hero, the main action word for word in nav, hero and close [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/390-07-copy-actions.jpg>).
141. **heading-scale** — an h2 at 24px, as large as the h1 (21.6px) or larger
   - Target: `section.home-top.mx-auto > div.popular-home.mt-6 > div.flex.flex-wrap > h2.font-display.text-2xl`.
   - Suggested change: size headings by level: the h1 largest, one size per level, each level below the one above [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/390-02-heading-scale.jpg>).
142. **heading-scale** — an h3 at 24px, as large as the smallest h2 (24px) or larger (and 2 more like it: "Tiga langkah, langsung b", "Bandingkan informasi pro")
   - Target: `div.mx-auto.w-full > div.flex.items-end > div > h3.font-display.text-2xl`.
   - Suggested change: size headings by level: the h1 largest, one size per level, each level below the one above [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/390-08-heading-scale.jpg>).
143. **off-grid** — left edge at 30px, 14px off the page margin at 16px (27 elements, like div.promo-banner); 1 more in this section off the grid too (span.cat-circle-icon at 30px)
   - Target: `section.home-top.mx-auto > div.cat-circles > a.cat-circle:nth-of-type(1) > span.cat-circle-icon`.
   - Suggested change: move it onto the page margin, or the column edge its section uses [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/390-03-off-grid.jpg>).
144. **contrast** — body text over a effect reads at 1.1:1 at its worst tenth (needs 4.5:1)
   - Target: `div.mx-auto.w-full > div.credit-balance > div > p.credit-balance-note`.
   - Suggested change: put the text on a calm part of the picture, or on a solid panel [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/390-09-contrast.jpg>).
145. **text-contrast** — body text in #5b6470 on #ffffff reads 6:1 (needs 7:1); 6 like it, like "Kredit tidak kedaluwar", "Ketik keahlian atau pi", "Beli paket kredit deng"
   - Target: `ul.how-rows.mt-3 > li.how-row:nth-of-type(1) > span.how-copy > span.how-desc`.
   - Suggested change: body text in the ink at 7:1 or more; grey (4.5:1 or more) only for captions and labels [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/390-13-text-contrast.jpg>).
146. **hero-screen** — the hero ends at 1236px on a 844px screen, 392px below the fold: it ends at the fold, 1px either way (SR-1)
   - Target: `div#root > div.rewang-page.overflow-x-clip > main > section.home-top.mx-auto`.
   - Suggested change: make the hero exactly one screen (height: 100svh, its content fitted inside), never taller or shorter [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/390-rhythm-01-hero-screen.jpg>).
147. **section-height** — the section is 197px tall (0.2 screens), 647px short of one screen (844px): every section after the hero is one screen or two, 2px either way (SR-2)
   - Target: `div#root > div.rewang-page.overflow-x-clip > footer.site-footer`.
   - Suggested change: set the section to one screen or two (height: calc(var(--h,1) * 100vh), --h 1 or 2) and cut or split its content to fit [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/390-rhythm-05-section-height.jpg>).
148. **section-height** — the section is 462px tall (0.5 screens), 382px short of one screen (844px): every section after the hero is one screen or two, 2px either way (SR-2)
   - Target: `div#root > div.rewang-page.overflow-x-clip > main > section.mx-auto.w-full:nth-of-type(4)`.
   - Suggested change: set the section to one screen or two (height: calc(var(--h,1) * 100vh), --h 1 or 2) and cut or split its content to fit [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/390-rhythm-06-section-height.jpg>).
149. **section-height** — the section is 498px tall (0.6 screens), 346px short of one screen (844px): every section after the hero is one screen or two, 2px either way (and 1 more like it: "KREDIT KONTAKPilih jumla") (SR-2)
   - Target: `div#root > div.rewang-page.overflow-x-clip > main > section.mx-auto.w-full:nth-of-type(3)`.
   - Suggested change: set the section to one screen or two (height: calc(var(--h,1) * 100vh), --h 1 or 2) and cut or split its content to fit [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/390-rhythm-07-section-height.jpg>).
150. **section-height** — the section starts at 1284px, 404px above the screen grid (2 x 844px): sections start on whole screens (SR-2)
   - Target: `div#root > div.rewang-page.overflow-x-clip > main > section.packages-band.mt-12`.
   - Suggested change: make every section above it exactly one or two screens tall, so this one starts on a whole screen [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/390-rhythm-08-section-height.jpg>).
151. **section-height** — the section starts at 2810px, 278px below the screen grid (3 x 844px): sections start on whole screens (SR-2)
   - Target: `div#root > div.rewang-page.overflow-x-clip > main > section.mx-auto.w-full:nth-of-type(4)`.
   - Suggested change: make every section above it exactly one or two screens tall, so this one starts on a whole screen [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/390-rhythm-09-section-height.jpg>).
152. **section-height** — the section starts at 2312px, 220px above the screen grid (3 x 844px): sections start on whole screens (and 1 more like it: "RewangOSDirektori Tenaga") (SR-2)
   - Target: `div#root > div.rewang-page.overflow-x-clip > main > section.mx-auto.w-full:nth-of-type(3)`.
   - Suggested change: make every section above it exactly one or two screens tall, so this one starts on a whole screen [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/390-rhythm-10-section-height.jpg>).
153. **section-height** — the section's content does not fit it: its lowest content ends 478px below its top, past 384px (the section less 48px of bottom padding and the 66px action bar) (SR-2)
   - Target: `div#root > div.rewang-page.overflow-x-clip > main > section.mx-auto.w-full:nth-of-type(3)`.
   - Suggested change: fit the content above the section's bottom padding (--padb), or make it two screens (.g2) in two groups [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/390-rhythm-11-section-height.jpg>).
154. **section-height** — the section's content does not fit it: its lowest content ends 157px below its top, past 83px (the section less 48px of bottom padding and the 66px action bar) (and 2 more like it: "KREDIT KONTAKPilih jumla", "SEBELUM MENGHUBUNGIBandi") (SR-2)
   - Target: `div#root > div.rewang-page.overflow-x-clip > footer.site-footer`.
   - Suggested change: fit the content above the section's bottom padding (--padb), or make it two screens (.g2) in two groups [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/390-rhythm-12-section-height.jpg>).
155. **one-section** — the screen at scroll 844px (stride 1) shows 338px of section 2 and the heading of section 2 whole and the content of 2 sections, over 24px each beside section 1: a screen shows one section (another may peek 8px, 24px WARN) (SR-4)
   - Target: `div.mx-auto.w-full > div.credit-balance > div > p.credit-balance-value`.
   - Suggested change: make each section exactly one screen or two, so a screen shows one section and no neighbour peeks [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/390-rhythm-13-one-section.jpg>).
156. **one-section** — the screen at scroll 2312px (the top of section 3) shows 280px of section 4 and the content of 2 sections, over 24px each beside section 3: a screen shows one section (another may peek 8px, 24px WARN) (SR-4)
   - Target: `div#root > div.rewang-page.overflow-x-clip > main > section.mx-auto.w-full:nth-of-type(4)`.
   - Suggested change: make each section exactly one screen or two, so a screen shows one section and no neighbour peeks [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/390-rhythm-14-one-section.jpg>).
157. **one-section** — the screen at scroll 2713px (the top of section 4) shows 197px of section 5 and the content of 3 sections, over 24px each beside section 4: a screen shows one section (another may peek 8px, 24px WARN) (and 1 more like it: scroll 1688px) (SR-4)
   - Target: `div#root > div.rewang-page.overflow-x-clip > footer.site-footer`.
   - Suggested change: make each section exactly one screen or two, so a screen shows one section and no neighbour peeks [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/390-rhythm-15-one-section.jpg>).
158. **one-section** — a band: a box 92% of the section wide on a ground of its own that holds the heading or the intro: the section's own ground is the band (SR-4)
   - Target: `div.rewang-page.overflow-x-clip > main > section.mx-auto.w-full:nth-of-type(4) > div.rounded-xl.border`.
   - Suggested change: put every block of <main> in a <section>, and give a band its own section instead of a ground inside one [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/390-rhythm-16-one-section.jpg>).
159. **one-heading** — the hero holds an h2 (1): its heading is the h1, and an h2 opens the next section (SR-5)
   - Target: `section.home-top.mx-auto > div.popular-home.mt-6 > div.flex.flex-wrap > h2.font-display.text-2xl`.
   - Suggested change: give each section one h2, first in its .wrap, and the hero only its h1 [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/390-rhythm-17-one-heading.jpg>).
160. **container-edges** — a <div> at the top of the page, outside header.nav, main, footer.closing and nav.actionbar (SR-6)
   - Target: `div#root`.
   - Suggested change: build the page as header.nav, a main of sections (each one in-flow .wrap plus background layers) and footer.closing [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/390-rhythm-18-container-edges.jpg>).
161. **container-edges** — the section needs exactly one in-flow child .wrap (it has 5 in-flow children, 0 .wrap) (SR-6)
   - Target: `div#root > div.rewang-page.overflow-x-clip > main > section.home-top.mx-auto`.
   - Suggested change: build the page as header.nav, a main of sections (each one in-flow .wrap plus background layers) and footer.closing [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/390-rhythm-19-container-edges.jpg>).
162. **container-edges** — the section needs exactly one in-flow child .wrap (it has 1 in-flow child, 0 .wrap) (and 3 more like it: "CARA KERJATiga langkah, ", "SEBELUM MENGHUBUNGIBandi", "RewangOSDirektori Tenaga") (SR-6)
   - Target: `div#root > div.rewang-page.overflow-x-clip > main > section.packages-band.mt-12`.
   - Suggested change: build the page as header.nav, a main of sections (each one in-flow .wrap plus background layers) and footer.closing [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/390-rhythm-20-container-edges.jpg>).
163. **container-edges** — 10 text blocks start on a left line at x 93, 77px from the container's left: text starts on the container's left, or on one split line (x 175, 207, 239) (also "Pembayaran diproses melalui Midt", "Satu kredit membuka satu kontak", "Kredit tidak kedaluwarsa selama ") (SR-6)
   - Target: `ul.how-rows.mt-3 > li.how-row:nth-of-type(1) > span.how-copy > span.how-title`.
   - Suggested change: start the text on the container's left, or on the one split line every split shares [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/390-rhythm-21-container-edges.jpg>).
164. **container-edges** — 2 text blocks start on a left line at x 68, 52px from the container's left: text starts on the container's left, or on one split line (x 175, 207, 239) (also "Direktori Tenaga Pocokan Lokal S") (SR-6)
   - Target: `div.mx-auto.flex > div.flex.items-center > div > p.font-display.text-lg`.
   - Suggested change: start the text on the container's left, or on the one split line every split shares [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/390-rhythm-22-container-edges.jpg>).
165. **container-edges** — 5 text blocks start on a left line at x 41, 25px from the container's left: text starts on the container's left, or on one split line (x 175, 207, 239) (also "Bandingkan informasi profil lebi", "Setiap profil menampilkan data y", "Kategori") (and 1 more like it: x 36) (SR-6)
   - Target: `main > section.mx-auto.w-full:nth-of-type(4) > div.rounded-xl.border > p.text-xs.font-bold`.
   - Suggested change: start the text on the container's left, or on the one split line every split shares [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/390-rhythm-23-container-edges.jpg>).
166. **row-lines** — a row of 3 items: its last item ends at 283px, the container's right line at 374px (2px either way) (SR-7)
   - Target: `div.rewang-page.overflow-x-clip > main > section.home-top.mx-auto > div.cat-circles`.
   - Suggested change: start the row's first item on the container's left line and end its last on the right line, every item one height [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/390-rhythm-24-row-lines.jpg>).
167. **row-lines** — a row of 2 items: its first item starts at 41px, the container's left line at 16px; its last item ends at 349px, the container's right line at 374px (2px either way) (SR-7)
   - Target: `main > section.mx-auto.w-full:nth-of-type(4) > div.rounded-xl.border > dl.mt-6.grid`.
   - Suggested change: start the row's first item on the container's left line and end its last on the right line, every item one height [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/390-rhythm-25-row-lines.jpg>).
168. **split-pair** — the two columns of the split start 17px apart at the top (centred on each other): a split's columns are top-aligned, 8px either way (SR-8)
   - Target: `div.rewang-page.overflow-x-clip > main > section.home-top.mx-auto > div.promo-banner`.
   - Suggested change: top-align both columns of the split (align-items: start) [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/390-rhythm-26-split-pair.jpg>).
169. **split-pair** — the split's columns are off the page's one pair of lines: its left column ends at 238px, not 24px before the right one (215px) or a column before it (183px) (SR-8)
   - Target: `div.rewang-page.overflow-x-clip > main > section.home-top.mx-auto > div.promo-banner`.
   - Suggested change: start every split's right column on one shared line (wrap.left + k x (width + 24) / 12, k 5, 6 or 7; 6 on a place page) and end the left one 24px before it [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/consistency/390-rhythm-27-split-pair.jpg>).

### Directory: quick check

40 FAIL, 21 WARN. [Authoritative JSON](<D:/Project/rewang/.taste-skill/audit-2026-11-29/directory/report.json>).

**1440×900: 25 FAIL**

170. **card-layout** — 10 of 10 cards drawn one way (one panel, ground, placement and fragment): copies of one card
   - Target: `section.mx-auto.w-full > div.directory-layout.mt-5 > div.min-w-0 > div.worker-grid.min-w-0`.
   - Suggested change: a card layout at most twice on a page: build the other sections another way [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/directory/1440-07-card-layout.jpg>).
171. **cta** — the hero has no button (the nav's does not count)
   - Target: `div#root > div.rewang-page.overflow-x-clip > main > section.mx-auto.w-full`.
   - Suggested change: add the action: a button in the hero, one on every priced item, one in the closing section [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/directory/1440-01-cta.jpg>).
172. **copy-headline** — the page has no visible h1
   - Target: `(the page)`.
   - Suggested change: put the category noun in the h1 (and who it is for, or where), in 2 to 8 words
173. **text-contrast** — a caption, label or muted line in #1279b8 on #f1f2f5 reads 4.21:1 (needs 4.5:1)
   - Target: `div.rewang-page.overflow-x-clip > main > section.mx-auto.w-full > a.profile-back`.
   - Suggested change: body text in the ink at 7:1 or more; grey (4.5:1 or more) only for captions and labels [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/directory/1440-02-text-contrast.jpg>).
174. **field-label** — a input[type=number] without a label you can see: only a placeholder ("Min Rp") names it
   - Target: `div.filter-fields.mt-4:nth-of-type(2) > fieldset.min-w-0 > div.flex.items-center > input.min-w-0.flex-1:nth-of-type(1)`.
   - Suggested change: put a <label for> with the field's name above it (references/system.md, Forms); a placeholder is no label [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/directory/1440-03-field-label.jpg>).
175. **field-label** — a input[type=number] without a label you can see: only a placeholder ("Max Rp") names it
   - Target: `div.filter-fields.mt-4:nth-of-type(2) > fieldset.min-w-0 > div.flex.items-center > input.min-w-0.flex-1:nth-of-type(2)`.
   - Suggested change: put a <label for> with the field's name above it (references/system.md, Forms); a placeholder is no label [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/directory/1440-04-field-label.jpg>).
176. **focus-hidden** — Tab stop 13, "Terpopuler Termurah Termahal Rating tertinggi" is wholly under div#root > div.rewang-page.overflow-x-clip > nav.bottom-nav: a keyboard user cannot see where they are
   - Target: `aside.filter-rail.min-w-0 > div.filter-fields.mt-4:nth-of-type(2) > label.block.min-w-0:nth-of-type(6) > select.w-full.min-w-0`.
   - Suggested change: a focused control must stay in view: nothing fixed may cover it (the header is opaque and --nav tall; leave room under it) [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/directory/1440-09-focus-hidden.jpg>).
177. **focus-hidden** — Tab stop 17, "Lihat profil Bu Ratna Anggraini" is wholly under div#root > div.rewang-page.overflow-x-clip > nav.bottom-nav: a keyboard user cannot see where they are
   - Target: `div.min-w-0 > div.worker-grid.min-w-0 > article.worker-row.worker-row--full:nth-of-type(4) > a.worker-row-add`.
   - Suggested change: a focused control must stay in view: nothing fixed may cover it (the header is opaque and --nav tall; leave room under it) [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/directory/1440-10-focus-hidden.jpg>).
178. **focus-hidden** — Tab stop 21, "Lihat profil Pak Bambang Hermawan" is wholly under div#root > div.rewang-page.overflow-x-clip > nav.bottom-nav: a keyboard user cannot see where they are
   - Target: `div.min-w-0 > div.worker-grid.min-w-0 > article.worker-row.worker-row--full:nth-of-type(8) > a.worker-row-add`.
   - Suggested change: a focused control must stay in view: nothing fixed may cover it (the header is opaque and --nav tall; leave room under it) [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/directory/1440-11-focus-hidden.jpg>).
179. **hero-screen** — the hero ends at 2453px on a 900px screen, 1553px below the fold: it ends at the fold, 1px either way (SR-1)
   - Target: `div#root > div.rewang-page.overflow-x-clip > main > section.mx-auto.w-full`.
   - Suggested change: make the hero exactly one screen (height: 100svh, its content fitted inside), never taller or shorter [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/directory/1440-rhythm-01-hero-screen.jpg>).
180. **section-height** — the section is 189px tall (0.2 screens), 711px short of one screen (900px): every section after the hero is one screen or two, 2px either way (SR-2)
   - Target: `div#root > div.rewang-page.overflow-x-clip > footer.site-footer`.
   - Suggested change: set the section to one screen or two (height: calc(var(--h,1) * 100vh), --h 1 or 2) and cut or split its content to fit [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/directory/1440-rhythm-02-section-height.jpg>).
181. **section-height** — the section starts at 2453px, 247px above the screen grid (3 x 900px): sections start on whole screens (SR-2)
   - Target: `div#root > div.rewang-page.overflow-x-clip > footer.site-footer`.
   - Suggested change: make every section above it exactly one or two screens tall, so this one starts on a whole screen
182. **section-height** — the section's content does not fit it: its lowest content ends 161px below its top, past 117px (the section less 72px of bottom padding) (SR-2)
   - Target: `div#root > div.rewang-page.overflow-x-clip > footer.site-footer`.
   - Suggested change: fit the content above the section's bottom padding (--padb), or make it two screens (.g2) in two groups
183. **one-section** — the screen at scroll 1800px (stride 2) shows 189px of section 2 and the content of 2 sections, over 24px each beside section 1: a screen shows one section (another may peek 8px, 24px WARN) (SR-4)
   - Target: `div#root > div.rewang-page.overflow-x-clip > footer.site-footer`.
   - Suggested change: make each section exactly one screen or two, so a screen shows one section and no neighbour peeks [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/directory/1440-rhythm-03-one-section.jpg>).
184. **one-section** — the screen at scroll 1830px (the top of section 2) shows 189px of section 2 and the content of 2 sections, over 24px each beside section 1: a screen shows one section (another may peek 8px, 24px WARN) (SR-4)
   - Target: `div#root > div.rewang-page.overflow-x-clip > footer.site-footer`.
   - Suggested change: make each section exactly one screen or two, so a screen shows one section and no neighbour peeks
185. **one-section** — a band: a box 90% of the section wide on a ground of its own that holds only text: the section's own ground is the band (SR-4)
   - Target: `div.rewang-page.overflow-x-clip > main > section.mx-auto.w-full > div.segmented-tabs.mt-5`.
   - Suggested change: put every block of <main> in a <section>, and give a band its own section instead of a ground inside one
186. **one-heading** — the hero holds an h2 (1): its heading is the h1, and an h2 opens the next section (SR-5)
   - Target: `section.mx-auto.w-full > div.flex.flex-wrap > div > h2.mt-1.font-display`.
   - Suggested change: give each section one h2, first in its .wrap, and the hero only its h1 [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/directory/1440-rhythm-04-one-heading.jpg>).
187. **container-edges** — the content of section 1 runs 505px from the left and 505px from the right (read from its outermost blocks: no .wrap): the page's container starts at 481px; the margin is 64-120px at 1440px (one container, equal margins, 2px either way) (SR-6)
   - Target: `div#root > div.rewang-page.overflow-x-clip > main > section.mx-auto.w-full`.
   - Suggested change: use one container on every section and the nav (.wrap): one margin left and right, 64-120px on a desktop, 16-24px on a phone [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/directory/1440-rhythm-05-container-edges.jpg>).
188. **container-edges** — the content of section 2 runs 481px from the left and 481px from the right (read from its outermost blocks: no .wrap): the margin is 64-120px at 1440px (one container, equal margins, 2px either way) (SR-6)
   - Target: `div#root > div.rewang-page.overflow-x-clip > footer.site-footer`.
   - Suggested change: use one container on every section and the nav (.wrap): one margin left and right, 64-120px on a desktop, 16-24px on a phone
189. **container-edges** — a <div> at the top of the page, outside header.nav, main, footer.closing and nav.actionbar (SR-6)
   - Target: `div#root`.
   - Suggested change: build the page as header.nav, a main of sections (each one in-flow .wrap plus background layers) and footer.closing
190. **container-edges** — the section needs exactly one in-flow child .wrap (it has 4 in-flow children, 0 .wrap) (SR-6)
   - Target: `div#root > div.rewang-page.overflow-x-clip > main > section.mx-auto.w-full`.
   - Suggested change: build the page as header.nav, a main of sections (each one in-flow .wrap plus background layers) and footer.closing
191. **container-edges** — the section needs exactly one in-flow child .wrap (it has 1 in-flow child, 0 .wrap) (SR-6)
   - Target: `div#root > div.rewang-page.overflow-x-clip > footer.site-footer`.
   - Suggested change: build the page as header.nav, a main of sections (each one in-flow .wrap plus background layers) and footer.closing
192. **container-edges** — 1 text block starts on a left line at x 589, 108px from the container's left: text starts on the container's left, or on one split line (x 690, 732, 774) (SR-6)
   - Target: `section.mx-auto.w-full > div.directory-layout.mt-5 > div.min-w-0 > p.mt-4.text-center`.
   - Suggested change: start the text on the container's left, or on the one split line every split shares
193. **container-edges** — 3 text blocks start on a left line at x 557, 76px from the container's left: text starts on the container's left, or on one split line (x 690, 732, 774) (also "Direktori Tenaga Pocokan Lokal S", "Bu Yanti Susanti") (and 1 more like it: x 498) (SR-6)
   - Target: `div.mx-auto.flex > div.flex.items-center > div > p.font-display.text-lg`.
   - Suggested change: start the text on the container's left, or on the one split line every split shares
194. **container-edges** — "Menampilkan 1–10 dari 13 pekerja" is set centred across 430px, over half the 430px container: text that wide is set left (SR-6)
   - Target: `section.mx-auto.w-full > div.directory-layout.mt-5 > div.min-w-0 > p.mt-4.text-center`.
   - Suggested change: set the text left (text-align: start)

**390×844: 5 FAIL**

195. **collide** — the words "Pak Bambang Hermawan" lie over "Sopir Harian": two lines in one place
   - Target: `div.worker-grid.min-w-0 > article.worker-row.worker-row--full:nth-of-type(8) > div.worker-row-info.min-w-0 > h3.worker-row-name`.
   - Suggested change: on a phone nothing lies on anything else: let the section grow with its content (min-height for its screens, never a fixed height; --hm: 2 when it needs two) or cut what it holds; keep pictures and cards off the buttons; pad the page under a fixed bar by the bar's height (top: the first section; end: the footer) [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/directory/390-10-collide.jpg>).
196. **no-visual** — no picture, effect or mock in this section; a feature section needs a visual
   - Target: `div#root > div.rewang-page.overflow-x-clip > main > section.mx-auto.w-full`.
   - Suggested change: give the section a visual: a UI fragment on a ground, real icons, or a photograph that fits [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/directory/390-08-no-visual.jpg>).
197. **cta** — the hero has no button (the nav's does not count)
   - Target: `div#root > div.rewang-page.overflow-x-clip > main > section.mx-auto.w-full`.
   - Suggested change: add the action: a button in the hero, one on every priced item, one in the closing section [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/directory/390-01-cta.jpg>).
198. **off-grid** — left edge at 20px, 4px off the page margin at 16px (18 elements, like p.text-sm)
   - Target: `main > section.mx-auto.w-full > div.segmented-tabs.mt-5 > button.segmented-tab.segmented-tab--active`.
   - Suggested change: move it onto the page margin, or the column edge its section uses [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/directory/390-02-off-grid.jpg>).
199. **text-contrast** — a caption, label or muted line in #1279b8 on #f1f2f5 reads 4.21:1 (needs 4.5:1)
   - Target: `div.rewang-page.overflow-x-clip > main > section.mx-auto.w-full > a.profile-back`.
   - Suggested change: body text in the ink at 7:1 or more; grey (4.5:1 or more) only for captions and labels [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/directory/390-03-text-contrast.jpg>).

**320×640 narrow walk: 10 FAIL**

200. **collide** — the words "Bu Dewi Lestari" lie over "Baby Sitter": two lines in one place
   - Target: `div.worker-grid.min-w-0 > article.worker-row.worker-row--full:nth-of-type(1) > div.worker-row-info.min-w-0 > h3.worker-row-name`.
   - Suggested change: on a phone nothing lies on anything else: let the section grow with its content (min-height for its screens, never a fixed height; --hm: 2 when it needs two) or cut what it holds; keep pictures and cards off the buttons; pad the page under a fixed bar by the bar's height (top: the first section; end: the footer) [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/directory/narrow-320-03-collide.jpg>).
201. **collide** — the words "Bu Endang Sulastri" lie over "Baby Sitter": two lines in one place
   - Target: `div.worker-grid.min-w-0 > article.worker-row.worker-row--full:nth-of-type(2) > div.worker-row-info.min-w-0 > h3.worker-row-name`.
   - Suggested change: on a phone nothing lies on anything else: let the section grow with its content (min-height for its screens, never a fixed height; --hm: 2 when it needs two) or cut what it holds; keep pictures and cards off the buttons; pad the page under a fixed bar by the bar's height (top: the first section; end: the footer) [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/directory/narrow-320-04-collide.jpg>).
202. **collide** — the words "Bu Marni Wijaya" lie over "Tenaga Rewang Hajatan": two lines in one place
   - Target: `div.worker-grid.min-w-0 > article.worker-row.worker-row--full:nth-of-type(3) > div.worker-row-info.min-w-0 > h3.worker-row-name`.
   - Suggested change: on a phone nothing lies on anything else: let the section grow with its content (min-height for its screens, never a fixed height; --hm: 2 when it needs two) or cut what it holds; keep pictures and cards off the buttons; pad the page under a fixed bar by the bar's height (top: the first section; end: the footer)
203. **collide** — the words "Bu Ratna Anggraini" lie over "Tenaga Rewang Hajatan": two lines in one place
   - Target: `div.worker-grid.min-w-0 > article.worker-row.worker-row--full:nth-of-type(4) > div.worker-row-info.min-w-0 > h3.worker-row-name`.
   - Suggested change: on a phone nothing lies on anything else: let the section grow with its content (min-height for its screens, never a fixed height; --hm: 2 when it needs two) or cut what it holds; keep pictures and cards off the buttons; pad the page under a fixed bar by the bar's height (top: the first section; end: the footer)
204. **collide** — the words "Bu Siti Rahayu" lie over "IRT / Asisten Rumah Tangga": two lines in one place
   - Target: `div.worker-grid.min-w-0 > article.worker-row.worker-row--full:nth-of-type(5) > div.worker-row-info.min-w-0 > h3.worker-row-name`.
   - Suggested change: on a phone nothing lies on anything else: let the section grow with its content (min-height for its screens, never a fixed height; --hm: 2 when it needs two) or cut what it holds; keep pictures and cards off the buttons; pad the page under a fixed bar by the bar's height (top: the first section; end: the footer)
205. **collide** — the words "Bu Yanti Susanti" lie over "IRT / Asisten Rumah Tangga": two lines in one place
   - Target: `div.worker-grid.min-w-0 > article.worker-row.worker-row--full:nth-of-type(6) > div.worker-row-info.min-w-0 > h3.worker-row-name`.
   - Suggested change: on a phone nothing lies on anything else: let the section grow with its content (min-height for its screens, never a fixed height; --hm: 2 when it needs two) or cut what it holds; keep pictures and cards off the buttons; pad the page under a fixed bar by the bar's height (top: the first section; end: the footer)
206. **collide** — the words "Pak Ahmad Fauzi" lie over "Kuli Harian": two lines in one place
   - Target: `div.worker-grid.min-w-0 > article.worker-row.worker-row--full:nth-of-type(7) > div.worker-row-info.min-w-0 > h3.worker-row-name`.
   - Suggested change: on a phone nothing lies on anything else: let the section grow with its content (min-height for its screens, never a fixed height; --hm: 2 when it needs two) or cut what it holds; keep pictures and cards off the buttons; pad the page under a fixed bar by the bar's height (top: the first section; end: the footer)
207. **collide** — the words "Pak Bambang Hermawan" lie over "Sopir Harian": two lines in one place
   - Target: `div.worker-grid.min-w-0 > article.worker-row.worker-row--full:nth-of-type(8) > div.worker-row-info.min-w-0 > h3.worker-row-name`.
   - Suggested change: on a phone nothing lies on anything else: let the section grow with its content (min-height for its screens, never a fixed height; --hm: 2 when it needs two) or cut what it holds; keep pictures and cards off the buttons; pad the page under a fixed bar by the bar's height (top: the first section; end: the footer)
208. **collide** — the words "Pak Budi Santoso" lie over "Tukang Bangunan": two lines in one place
   - Target: `div.worker-grid.min-w-0 > article.worker-row.worker-row--full:nth-of-type(9) > div.worker-row-info.min-w-0 > h3.worker-row-name`.
   - Suggested change: on a phone nothing lies on anything else: let the section grow with its content (min-height for its screens, never a fixed height; --hm: 2 when it needs two) or cut what it holds; keep pictures and cards off the buttons; pad the page under a fixed bar by the bar's height (top: the first section; end: the footer)
209. **collide** — the words "Pak Slamet Riyadi" lie over "Tukang Kebun": two lines in one place
   - Target: `div.worker-grid.min-w-0 > article.worker-row.worker-row--full:nth-of-type(10) > div.worker-row-info.min-w-0 > h3.worker-row-name`.
   - Suggested change: on a phone nothing lies on anything else: let the section grow with its content (min-height for its screens, never a fixed height; --hm: 2 when it needs two) or cut what it holds; keep pictures and cards off the buttons; pad the page under a fixed bar by the bar's height (top: the first section; end: the footer)

Skipped by quick mode: scroll-linked (stepping); scroll-reveal (the reveal walk; IntersectionObserver reveals are read); hover-spill; hidden-visual; loop-pause; forms; reduced-motion; the dead-IntersectionObserver walk (hidden content is read with scripts off and under reduced motion); hover-move.

### Sign-in: quick check

26 FAIL, 9 WARN. [Authoritative JSON](<D:/Project/rewang/.taste-skill/audit-2026-11-29/login/report.json>).

**1440×900: 22 FAIL**

210. **hero-fill** — the next section shows on the first screen: it starts at 161px on a 900px screen (the hero ends at 124px)
   - Target: `div#root > main.dashboard-auth-page > form.dashboard-auth-card`.
   - Suggested change: let the hero fill the first screen alone (min-height: 100svh, less above it): nothing of the next section on load [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/login/1440-01-hero-fill.jpg>).
211. **cta** — the hero has no button (the nav's does not count)
   - Target: `div#root > main.dashboard-auth-page > div`.
   - Suggested change: add the action: a button in the hero, one on every priced item, one in the closing section [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/login/1440-02-cta.jpg>).
212. **copy-headline** — "Masuk ke RewangOS" does not name what is sold (akun, from flags)
   - Target: `div#root > main.dashboard-auth-page > form.dashboard-auth-card > h1`.
   - Suggested change: put the category noun in the h1 (and who it is for, or where), in 2 to 8 words [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/login/1440-03-copy-headline.jpg>).
213. **copy-fact** — the first screen holds no number, price, date, place, platform or genre
   - Target: `div#root > main.dashboard-auth-page > form.dashboard-auth-card > h1`.
   - Suggested change: put one hard fact from the brief on the first screen: a number, a price, a date, the place, the platforms it runs on or a game's genre; take it from the brief or remove the claim [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/login/1440-04-copy-fact.jpg>).
214. **text-contrast** — a caption, label or muted line in #1279b8 on #f1f2f5 reads 4.21:1 (needs 4.5:1)
   - Target: `div#root > main.dashboard-auth-page > div > a.profile-back`.
   - Suggested change: body text in the ink at 7:1 or more; grey (4.5:1 or more) only for captions and labels [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/login/1440-05-text-contrast.jpg>).
215. **hero-screen** — the hero ends at 124px on a 900px screen, 776px above the fold: it ends at the fold, 1px either way (SR-1)
   - Target: `div#root > main.dashboard-auth-page > div`.
   - Suggested change: make the hero exactly one screen (height: 100svh, its content fitted inside), never taller or shorter [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/login/1440-rhythm-01-hero-screen.jpg>).
216. **hero-screen** — 739px of the next section shows on the first screen (from 161px on a 900px screen): nothing below the hero shows at load (SR-1)
   - Target: `div#root > main.dashboard-auth-page > form.dashboard-auth-card`.
   - Suggested change: end the hero at the fold so nothing of the next section shows at load (hero height: 100svh)
217. **section-height** — the section is 620px tall (0.7 screens), 280px short of one screen (900px): every section after the hero is one screen or two, 2px either way (SR-2)
   - Target: `div#root > main.dashboard-auth-page > form.dashboard-auth-card`.
   - Suggested change: set the section to one screen or two (height: calc(var(--h,1) * 100vh), --h 1 or 2) and cut or split its content to fit [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/login/1440-rhythm-02-section-height.jpg>).
218. **section-height** — the section starts at 161px, 161px below the screen grid (0 x 900px): sections start on whole screens (SR-2)
   - Target: `div#root > main.dashboard-auth-page > form.dashboard-auth-card`.
   - Suggested change: make every section above it exactly one or two screens tall, so this one starts on a whole screen
219. **section-height** — the section starts at 20px, 20px below the screen grid (0 x 900px): sections start on whole screens (SR-2)
   - Target: `div#root > main.dashboard-auth-page > div`.
   - Suggested change: make every section above it exactly one or two screens tall, so this one starts on a whole screen
220. **section-height** — the section's content does not fit it: its lowest content ends 588px below its top, past 548px (the section less 72px of bottom padding) (SR-2)
   - Target: `div#root > main.dashboard-auth-page > form.dashboard-auth-card`.
   - Suggested change: fit the content above the section's bottom padding (--padb), or make it two screens (.g2) in two groups
221. **one-section** — the screen at scroll 0px (stride 0) shows 104px of section 1 beside section 2: a screen shows one section (another may peek 8px, 24px WARN) (SR-4)
   - Target: `div#root > main.dashboard-auth-page > div`.
   - Suggested change: make each section exactly one screen or two, so a screen shows one section and no neighbour peeks [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/login/1440-rhythm-03-one-section.jpg>).
222. **one-section** — a <div> sits directly in <main>: every part of <main> is a <section> (SR-4)
   - Target: `div#root > main.dashboard-auth-page > div`.
   - Suggested change: put every block of <main> in a <section>, and give a band its own section instead of a ground inside one
223. **one-section** — a <form> sits directly in <main>: every part of <main> is a <section> (SR-4)
   - Target: `div#root > main.dashboard-auth-page > form.dashboard-auth-card`.
   - Suggested change: put every block of <main> in a <section>, and give a band its own section instead of a ground inside one
224. **container-edges** — the content of section 2 runs 542px from the left and 542px from the right (read from its outermost blocks: no .wrap): the margin is 64-120px at 1440px (one container, equal margins, 2px either way) (SR-6)
   - Target: `div#root > main.dashboard-auth-page > form.dashboard-auth-card`.
   - Suggested change: use one container on every section and the nav (.wrap): one margin left and right, 64-120px on a desktop, 16-24px on a phone [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/login/1440-rhythm-04-container-edges.jpg>).
225. **container-edges** — a <div> at the top of the page, outside header.nav, main, footer.closing and nav.actionbar (SR-6)
   - Target: `div#root`.
   - Suggested change: build the page as header.nav, a main of sections (each one in-flow .wrap plus background layers) and footer.closing
226. **container-edges** — the section needs exactly one in-flow child .wrap (it has 2 in-flow children, 0 .wrap) (SR-6)
   - Target: `div#root > main.dashboard-auth-page > div`.
   - Suggested change: build the page as header.nav, a main of sections (each one in-flow .wrap plus background layers) and footer.closing
227. **container-edges** — the section needs exactly one in-flow child .wrap (it has 8 in-flow children, 0 .wrap) (SR-6)
   - Target: `div#root > main.dashboard-auth-page > form.dashboard-auth-card`.
   - Suggested change: build the page as header.nav, a main of sections (each one in-flow .wrap plus background layers) and footer.closing
228. **container-edges** — "← Beranda" runs 510-583px, outside the container lines of section 1 at 542-898px: full width is for background layers and grounds only (SR-6)
   - Target: `div#root > main.dashboard-auth-page > div > a.profile-back`.
   - Suggested change: keep it inside the container lines (.wrap): full width is for background layers and grounds only
229. **container-edges** — 1 text block starts on a left line at x 706, 164px from the container's left: text starts on the container's left, or on one split line (x 700, 732, 764) (SR-6)
   - Target: `main.dashboard-auth-page > form.dashboard-auth-card > div.auth-divider > span`.
   - Suggested change: start the text on the container's left, or on the one split line every split shares
230. **container-edges** — 2 text blocks start on a left line at x 576, 34px from the container's left: text starts on the container's left, or on one split line (x 700, 732, 764) (also "Mencari pekerja dan membuka kont") (SR-6)
   - Target: `div.mt-2.grid > label.role-option.flex:nth-of-type(1) > span > small.block.text-xs`.
   - Suggested change: start the text on the container's left, or on the one split line every split shares
231. **container-edges** — 2 text blocks start on a left line at x 555, 13px from the container's left: text starts on the container's left, or on one split line (x 700, 732, 764) (also "UserMencari pekerja dan membuka ") (SR-6)
   - Target: `div.mt-5 > fieldset > div.mt-2.grid > label.role-option.flex:nth-of-type(1)`.
   - Suggested change: start the text on the container's left, or on the one split line every split shares

**390×844: 4 FAIL**

232. **hero-fill** — the next section shows on the first screen: it starts at 161px on a 844px screen (the hero ends at 124px)
   - Target: `div#root > main.dashboard-auth-page > form.dashboard-auth-card`.
   - Suggested change: let the hero fill the first screen alone (min-height: 100svh, less above it): nothing of the next section on load [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/login/390-01-hero-fill.jpg>).
233. **text-only** — the closing section is only text: no picture, icon, mock or effect in it
   - Target: `div#root > main.dashboard-auth-page > form.dashboard-auth-card`.
   - Suggested change: give the section a visual: a photograph that fits, the real icons, or a UI fragment on a ground [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/login/390-02-text-only.jpg>).
234. **cta** — the hero has no button (the nav's does not count)
   - Target: `div#root > main.dashboard-auth-page > div`.
   - Suggested change: add the action: a button in the hero, one on every priced item, one in the closing section [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/login/390-03-cta.jpg>).
235. **text-contrast** — a caption, label or muted line in #1279b8 on #f1f2f5 reads 4.21:1 (needs 4.5:1)
   - Target: `div#root > main.dashboard-auth-page > div > a.profile-back`.
   - Suggested change: body text in the ink at 7:1 or more; grey (4.5:1 or more) only for captions and labels [Checker crop](<D:/Project/rewang/.taste-skill/audit-2026-11-29/login/390-04-text-contrast.jpg>).

Skipped by quick mode: scroll-linked (stepping); scroll-reveal (the reveal walk; IntersectionObserver reveals are read); hover-spill; hidden-visual; loop-pause; forms; reduced-motion; the dead-IntersectionObserver walk (hidden content is read with scripts off and under reduced motion); hover-move.

## Performance FAIL rows

- **1440px / JS parsed: 1052.7 KiB.** 2 files, 535K gz
- **1440px / images without width+height: 6.** Z, 2Q==, Z
- **390px / JS parsed: 1052.7 KiB.** 2 files, 10.3K gz
- **390px / images without width+height: 6.** Z, 2Q==, Z
- **390px / oversized images (natural > 2.2x shown): 5.** Z 640px for 136; 2Q== 640px for 173; Z 640px for 173

[Full performance output](<D:/Project/rewang/.taste-skill/audit-2026-11-29/perf.txt>).

## Tool execution limitation

The layout stress runner returned exit 2: `Cannot read properties of undefined (reading 'map')`. It returned `container: no .wrap` for 1440px, then attempted `res.sections.map` even though the early no-container return has no `sections`. It stopped after the first screenshot. No kit files were changed and no stress pass is claimed. [Partial layout result](<D:/Project/rewang/.taste-skill/audit-2026-11-29/layout.json>).

## WARNs and waivers

No formal waivers were added. The rendered-homepage copy linter emitted no WARN or FAIL, only one rhythm INFO. Full checker WARNs are retained in the authoritative JSON above; their important caveats are in the prioritized report.
