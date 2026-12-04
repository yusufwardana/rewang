import { useEffect, useMemo, useState } from "react";
import { BadgeCheck, ChevronDown, Filter, MapPin, Plus, RotateCcw, Search } from "lucide-react";
import { supabase } from "../lib/supabase";
import { emptyWilayah, loadWilayah, type WilayahData } from "../lib/wilayah";
import { loadJobCategories } from "../lib/job-categories";
import { formatIDR, formatReviewAvg, profileUrl, workerPhoto, compareByProximity } from "../lib/worker-display";
import type { DetectedArea, ReviewSummary, Worker } from "../lib/worker-display";

const PAGE_SIZE = 10;

type Availability = "semua" | "tersedia" | "sibuk";
type ListTab = "semua" | "tersedia" | "terbuka";
type SortKey = "populer" | "termurah" | "termahal" | "rating" | "terdekat";

type Filters = {
  q: string;
  kategori: string;
  kabupaten: string;
  kecamatan: string;
  min: string;
  max: string;
  avail: Availability;
  rating: string;
  tab: ListTab;
  sort: SortKey;
  page: number;
};

const DEFAULT_FILTERS: Filters = {
  q: "", kategori: "Semua", kabupaten: "Semua", kecamatan: "Semua",
  min: "", max: "", avail: "semua", rating: "", tab: "semua", sort: "populer", page: 1,
};

function parseRate(raw: string): number | null {
  const text = raw.trim();
  if (!text) return null;
  const n = Number(text);
  if (!Number.isFinite(n) || n < 0) return null;
  return Math.floor(n);
}

function readInitialFilters(): Filters {
  const params = new URLSearchParams(window.location.search);
  const next = { ...DEFAULT_FILTERS };
  const q = params.get("q");
  if (q) next.q = q;
  const kategori = params.get("kategori");
  if (kategori) next.kategori = kategori;
  const kabupaten = params.get("kabupaten");
  if (kabupaten) next.kabupaten = kabupaten;
  const kecamatan = params.get("kecamatan");
  if (kecamatan) next.kecamatan = kecamatan;
  const min = params.get("min");
  if (min !== null && parseRate(min) !== null) next.min = String(parseRate(min));
  const max = params.get("max");
  if (max !== null && parseRate(max) !== null) next.max = String(parseRate(max));
  const status = params.get("status");
  if (status === "tersedia" || status === "sibuk") next.avail = status;
  const rating = params.get("rating");
  if (rating === "3" || rating === "4" || rating === "4.5") next.rating = rating;
  const tab = params.get("tab");
  if (tab === "tersedia" || tab === "terbuka") next.tab = tab;
  const sort = params.get("sort");
  if (sort === "termurah" || sort === "termahal" || sort === "rating" || sort === "terdekat") next.sort = sort;
  const page = Number(params.get("page"));
  if (Number.isFinite(page) && page >= 1) next.page = Math.floor(page);
  return next;
}

function pageWindow(current: number, total: number): (number | "…")[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const keep = new Set<number>([1, total, current - 1, current, current + 1]);
  const ordered = [...keep].filter(p => p >= 1 && p <= total).sort((a, b) => a - b);
  const out: (number | "…")[] = [];
  let prev = 0;
  for (const p of ordered) {
    if (p - prev > 1) out.push("…");
    out.push(p);
    prev = p;
  }
  return out;
}

type DirectoryPageProps = {
  workers: Worker[];
  reviewSummaries: Record<string, ReviewSummary>;
  unlocked: string[];
  loading: boolean;
  apiNote: string;
  // Area terdeteksi dari beranda (GPS + Nominatim); null bila belum
  // terdeteksi. Dipakai urutan "Terdekat" — tanpa ini, "terdekat" jatuh
  // kembali ke "Terpopuler".
  detectedArea?: DetectedArea | null;
};

export function DirectoryPage({ workers, reviewSummaries, unlocked, loading, apiNote, detectedArea }: DirectoryPageProps) {
  const [managedCategories, setManagedCategories] = useState<string[]>([]);
  const categories = useMemo(() => ["Semua", ...(managedCategories.length ? managedCategories : [...new Set(workers.map(w => w.category).filter(Boolean))])], [workers, managedCategories]);
  const [filters, setFilters] = useState<Filters>(() => readInitialFilters());
  const [filtersExpanded, setFiltersExpanded] = useState(() => typeof window === "undefined" || window.matchMedia("(min-width: 901px)").matches);
  const [wilayah, setWilayah] = useState<WilayahData>(emptyWilayah);
  const [wilayahLoading, setWilayahLoading] = useState(true);
  const [wilayahError, setWilayahError] = useState("");
  const activeFilterCount = [
    Boolean(filters.q.trim()), filters.kategori !== "Semua", filters.kabupaten !== "Semua",
    filters.kecamatan !== "Semua", Boolean(filters.min), Boolean(filters.max), filters.avail !== "semua", Boolean(filters.rating),
  ].filter(Boolean).length;

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 901px)");
    const syncExpanded = () => setFiltersExpanded(desktop.matches);
    syncExpanded();
    desktop.addEventListener("change", syncExpanded);
    return () => desktop.removeEventListener("change", syncExpanded);
  }, []);

  // Wilayah dimuat sekali untuk pilihan kabupaten/kecamatan dan untuk
  // memetakan kecamatan pekerja ke kabupatennya (view workers_directory
  // hanya menyimpan kecamatan, bukan kabupaten).
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const data = await loadWilayah(supabase);
        if (alive) { setWilayah(data); setWilayahError(""); }
      } catch {
        if (alive) setWilayahError("Data wilayah belum bisa dimuat. Filter kabupaten dan kecamatan tidak aktif.");
      } finally {
        if (alive) setWilayahLoading(false);
      }
    })();
    return () => { alive = false; };
  }, []);

  // Kategori terkelola admin (tabel job_categories); gagal dimuat berarti
  // filter memakai kategori dari pekerja yang ada, seperti sebelumnya.
  useEffect(() => {
    let alive = true;
    loadJobCategories(supabase).then(data => { if (alive) setManagedCategories(data); }).catch(() => { if (alive) setManagedCategories([]); });
    return () => { alive = false; };
  }, []);

  // Bersihkan nilai filter yang tidak ada di data begitu data tersedia
  // (mis. tautan lama dengan kategori/kabupaten/kecamatan yang sudah tidak ada).
  useEffect(() => {
    if (workers.length > 0 && filters.kategori !== "Semua" && !categories.includes(filters.kategori)) {
      setFilters(prev => ({ ...prev, kategori: "Semua", page: 1 }));
    }
  }, [workers, categories, filters.kategori]);
  useEffect(() => {
    if (wilayah.kabupatenKota.length === 0) return;
    if (filters.kabupaten !== "Semua" && !wilayah.kabupatenKota.includes(filters.kabupaten)) {
      setFilters(prev => ({ ...prev, kabupaten: "Semua", kecamatan: "Semua", page: 1 }));
      return;
    }
    if (filters.kecamatan !== "Semua") {
      const allKecamatan = Object.values(wilayah.kecamatanByKabupaten).flat();
      if (!allKecamatan.includes(filters.kecamatan)) {
        setFilters(prev => ({ ...prev, kecamatan: "Semua", page: 1 }));
      }
    }
  }, [wilayah, filters.kabupaten, filters.kecamatan]);

  // Kabupaten pekerja dari peta kecamatan → kabupaten (first-seen).
  // Catatan: "Sidoharjo" ada di Wonogiri dan Sragen; peta memakai yang
  // pertama terlihat saat pemuatan (Sragen). Tidak ada pekerja Sidoharjo
  // saat ini, dan view tidak menyimpan kabupaten — jadi pemetaan ini
  // hanya dipakai untuk filter dan tampilan, bukan data baru.
  const kabupatenOf = (kecamatan: string) => wilayah.districts[kecamatan] ?? "Solo Raya";

  const filtered = useMemo(() => {
    const q = filters.q.trim().toLowerCase();
    const min = parseRate(filters.min);
    const max = parseRate(filters.max);
    return workers.filter(w => {
      if (filters.kategori !== "Semua" && w.category !== filters.kategori) return false;
      if (filters.kabupaten !== "Semua" && kabupatenOf(w.district) !== filters.kabupaten) return false;
      if (filters.kecamatan !== "Semua" && w.district !== filters.kecamatan) return false;
      if (min !== null && w.rate < min) return false;
      if (max !== null && w.rate > max) return false;
      if (filters.avail === "tersedia" && !w.available) return false;
      if (filters.avail === "sibuk" && w.available) return false;
      if (filters.rating) {
        const review = reviewSummaries[w.id];
        if (!review || review.count < 1 || review.avg < Number(filters.rating)) return false;
      }
      if (filters.tab === "tersedia" && !w.available) return false;
      if (filters.tab === "terbuka" && !unlocked.includes(w.id)) return false;
      if (q) {
        const hay = `${w.name} ${w.category} ${w.district} ${w.rate} ${(w.skills ?? []).join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [workers, filters, unlocked, wilayah, reviewSummaries]);

  const sorted = useMemo(() => {
    const arr = [...filtered];
    if (filters.sort === "termurah") {
      arr.sort((a, b) => a.rate - b.rate || a.name.localeCompare(b.name, "id"));
    } else if (filters.sort === "termahal") {
      arr.sort((a, b) => b.rate - a.rate || a.name.localeCompare(b.name, "id"));
    } else if (filters.sort === "rating") {
      // Ulasan asli diurutkan lebih dulu; profil tanpa ulasan tetap ditampilkan.
      arr.sort((a, b) => {
        const aReview = reviewSummaries[a.id];
        const bReview = reviewSummaries[b.id];
        const aReviewed = (aReview?.count ?? 0) > 0;
        const bReviewed = (bReview?.count ?? 0) > 0;
        return Number(bReviewed) - Number(aReviewed)
          || (aReviewed && bReviewed ? bReview.avg - aReview.avg : 0)
          || a.name.localeCompare(b.name, "id");
      });
    } else if (filters.sort === "terdekat" && detectedArea) {
      // Terdekat dari lokasi saat ini: kecamatan sama, lalu kabupaten
      // sama, lalu rating. Tanpa area terdeteksi, jatuh ke Terpopuler.
      arr.sort((a, b) => compareByProximity(a, b, detectedArea, kabupatenOf, reviewSummaries));
    } else {
      // Terpopuler: jumlah kontak dibuka, lalu tersedia dulu, lalu nama.
      arr.sort((a, b) => b.contactOpens - a.contactOpens
        || (a.available === b.available ? 0 : a.available ? -1 : 1)
        || a.name.localeCompare(b.name, "id"));
    }
    return arr;
  }, [filtered, filters.sort, reviewSummaries, detectedArea, wilayah]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const page = Math.min(Math.max(1, filters.page), totalPages);
  const pageItems = sorted.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const from = sorted.length === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const to = Math.min(page * PAGE_SIZE, sorted.length);

  // Filter tercermin di URL (replaceState, tanpa reload) supaya tautan
  // hasil filter bisa dibagikan dan tombol kembali tetap bekerja.
  useEffect(() => {
    const params = new URLSearchParams();
    if (filters.q.trim()) params.set("q", filters.q.trim());
    if (filters.kategori !== "Semua") params.set("kategori", filters.kategori);
    if (filters.kabupaten !== "Semua") params.set("kabupaten", filters.kabupaten);
    if (filters.kecamatan !== "Semua") params.set("kecamatan", filters.kecamatan);
    const min = parseRate(filters.min);
    if (min !== null) params.set("min", String(min));
    const max = parseRate(filters.max);
    if (max !== null) params.set("max", String(max));
    if (filters.avail !== "semua") params.set("status", filters.avail);
    if (filters.rating) params.set("rating", filters.rating);
    if (filters.tab !== "semua") params.set("tab", filters.tab);
    if (filters.sort !== "populer") params.set("sort", filters.sort);
    if (page > 1) params.set("page", String(page));
    const query = params.toString();
    const next = query ? `/direktori?${query}` : "/direktori";
    if (window.location.pathname + window.location.search !== next) {
      window.history.replaceState(null, "", next);
    }
  }, [filters, page]);

  const kecamatanGroups = useMemo(() => {
    if (filters.kabupaten === "Semua") return wilayah.kecamatanByKabupaten;
    const list = wilayah.kecamatanByKabupaten[filters.kabupaten];
    return list ? { [filters.kabupaten]: list } : {};
  }, [wilayah, filters.kabupaten]);

  function update(patch: Partial<Filters>) {
    setFilters(prev => ({ ...prev, ...patch, page: 1 }));
  }
  function goPage(p: number) {
    setFilters(prev => ({ ...prev, page: p }));
  }
  function resetAll() {
    setFilters(DEFAULT_FILTERS);
  }
  function onKabupatenChange(kab: string) {
    setFilters(prev => {
      const list = kab === "Semua" ? null : wilayah.kecamatanByKabupaten[kab];
      const kecamatan = prev.kecamatan === "Semua" || (list && list.includes(prev.kecamatan)) ? prev.kecamatan : "Semua";
      return { ...prev, kabupaten: kab, kecamatan, page: 1 };
    });
  }
  function onKecamatanChange(kec: string) {
    setFilters(prev => {
      if (kec === "Semua") return { ...prev, kecamatan: "Semua", page: 1 };
      const groups = Object.entries(wilayah.kecamatanByKabupaten)
        .filter(([, list]) => list.includes(kec)).map(([kab]) => kab);
      const kabupaten = groups.includes(prev.kabupaten) ? prev.kabupaten : (groups[0] ?? prev.kabupaten);
      return { ...prev, kecamatan: kec, kabupaten, page: 1 };
    });
  }

  const selectClass = "w-full min-w-0 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 py-2.5 text-sm font-semibold";

  return (
    <section className="mx-auto w-full px-4 pt-5 sm:px-6" aria-label="Direktori pekerja">
      <a href="/" className="profile-back">← Beranda</a>
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[var(--line)] pb-5">
        <div><p className="text-xs font-bold tracking-widest text-[var(--primary-2)]">DAFTAR PEKERJA</p><h1 className="mt-1 font-display text-2xl font-bold leading-tight">Daftar pekerja</h1></div>
        <p role="status" aria-live="polite" aria-atomic="true" className="text-sm text-[var(--muted)]">{!loading && !apiNote ? <><b className="text-[var(--ink)]">{sorted.length}</b> pekerja ditemukan • {unlocked.length} kontak terbuka</> : null}</p>
      </div>

      <div className="segmented-tabs mt-5" role="group" aria-label="Saring daftar pekerja">
        {(["semua", "tersedia", "terbuka"] as const).map(tab => (
          <button key={tab} type="button" aria-pressed={filters.tab === tab} onClick={() => update({ tab })} className={`segmented-tab ${filters.tab === tab ? "segmented-tab--active" : ""}`}>{tab === "semua" ? "Semua" : tab === "tersedia" ? "Tersedia" : "Kontak terbuka"}</button>
        ))}
      </div>

      <div className="directory-layout mt-5 sm:mt-6">
        <aside className="filter-rail min-w-0 p-4 sm:p-5" aria-label="Filter pekerja">
          <div className="filter-rail-head">
            <div className="filter-rail-title"><Filter size={17} aria-hidden="true" /> Filter pekerja</div>
            <button type="button" className="filter-rail-toggle" aria-expanded={filtersExpanded} aria-controls="directory-filter-fields" onClick={() => setFiltersExpanded(value => !value)}>
              <span className="filter-rail-toggle-label"><Filter size={17} aria-hidden="true" /> Filter pekerja</span>
              <span className="filter-rail-toggle-trailing">
                {activeFilterCount > 0 && <span className="filter-rail-count">{activeFilterCount} aktif</span>}
                <ChevronDown size={18} aria-hidden="true" className="filter-rail-chevron" />
              </span>
            </button>
            <button type="button" onClick={resetAll} aria-label="Atur ulang filter" title="Atur ulang filter" className="filter-rail-reset"><RotateCcw size={15} aria-hidden="true" /><span className="filter-rail-reset-label">Atur Ulang</span></button>
          </div>
          <div id="directory-filter-fields" className={`filter-fields mt-4${filtersExpanded ? " filter-fields--expanded" : ""}`}>
            <label className="block min-w-0">
              <span className="mb-2 block text-xs font-semibold text-[var(--muted)]">Cari nama atau keahlian</span>
              <span className="flex items-center gap-2 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 py-2.5">
                <Search size={16} className="shrink-0 text-[var(--primary)]" />
                <input value={filters.q} onChange={e => update({ q: e.target.value })} placeholder="Nama, layanan, atau keahlian" aria-label="Cari nama atau keahlian pekerja" className="min-w-0 flex-1 bg-transparent text-sm font-semibold outline-none" />
              </span>
            </label>
            <label className="block min-w-0">
              <span className="mb-2 block text-xs font-semibold text-[var(--muted)]">Kategori</span>
              <select value={filters.kategori} onChange={e => update({ kategori: e.target.value })} className={selectClass}>
                {categories.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </label>
            <label className="block min-w-0">
              <span className="mb-2 block text-xs font-semibold text-[var(--muted)]">Kabupaten/kota</span>
              <select value={filters.kabupaten} onChange={e => onKabupatenChange(e.target.value)} disabled={wilayahLoading} className={selectClass}>
                <option value="Semua">Semua</option>
                {wilayah.kabupatenKota.map(k => <option key={k} value={k}>{k}</option>)}
              </select>
            </label>
            <label className="block min-w-0">
              <span className="mb-2 block text-xs font-semibold text-[var(--muted)]">Kecamatan</span>
              <span className="flex items-center gap-2 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 py-2.5">
                <MapPin size={16} className="shrink-0 text-[var(--primary)]" />
                <select value={filters.kecamatan} onChange={e => onKecamatanChange(e.target.value)} disabled={wilayahLoading} aria-label="Kecamatan" className="min-w-0 flex-1 bg-transparent text-sm font-semibold">
                  <option value="Semua">Semua</option>
                  {Object.entries(kecamatanGroups).map(([kab, list]) => (
                    <optgroup key={kab} label={kab}>
                      {list.map(kec => <option key={`${kab}::${kec}`} value={kec}>{kec}</option>)}
                    </optgroup>
                  ))}
                </select>
              </span>
            </label>
            <fieldset className="min-w-0">
              <legend className="mb-2 text-xs font-semibold text-[var(--muted)]">Rentang tarif (per hari)</legend>
              <div className="flex items-end gap-2">
                <label className="block min-w-0 flex-1">
                  <span className="mb-2 block text-xs font-semibold text-[var(--muted)]">Minimum (Rp)</span>
                  <input type="number" min={0} inputMode="numeric" value={filters.min} onChange={e => update({ min: e.target.value })} placeholder="Min Rp" className="w-full min-w-0 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 py-2.5 text-sm font-semibold" />
                </label>
                <span className="pb-2.5 text-sm text-[var(--muted)]" aria-hidden="true">–</span>
                <label className="block min-w-0 flex-1">
                  <span className="mb-2 block text-xs font-semibold text-[var(--muted)]">Maksimum (Rp)</span>
                  <input type="number" min={0} inputMode="numeric" value={filters.max} onChange={e => update({ max: e.target.value })} placeholder="Max Rp" className="w-full min-w-0 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 py-2.5 text-sm font-semibold" />
                </label>
              </div>
            </fieldset>
            <label className="block min-w-0">
              <span className="mb-2 block text-xs font-semibold text-[var(--muted)]">Ketersediaan</span>
              <select value={filters.avail} onChange={e => update({ avail: e.target.value as Availability })} className={selectClass}>
                <option value="semua">Semua</option>
                <option value="tersedia">Tersedia</option>
                <option value="sibuk">Sibuk</option>
              </select>
            </label>
            <label className="block min-w-0">
              <span className="mb-2 block text-xs font-semibold text-[var(--muted)]">Rating minimum</span>
              <select value={filters.rating} onChange={e => update({ rating: e.target.value })} className={selectClass}>
                <option value="">Semua rating</option>
                <option value="3">3+</option>
                <option value="4">4+</option>
                <option value="4.5">4,5+</option>
              </select>
            </label>
            <label className="block min-w-0">
              <span className="mb-2 block text-xs font-semibold text-[var(--muted)]">Urutkan</span>
              <select value={filters.sort} onChange={e => update({ sort: e.target.value as SortKey })} className={selectClass}>
                <option value="populer">Terpopuler</option>
                {detectedArea ? <option value="terdekat">Terdekat dari kamu</option> : null}
                <option value="termurah">Termurah</option>
                <option value="termahal">Termahal</option>
                <option value="rating">Rating tertinggi</option>
              </select>
            </label>
            {wilayahError && <p role="alert" className="text-sm text-[var(--muted)]">{wilayahError}</p>}
          </div>
        </aside>

        <div className="min-w-0">
          {loading ? (
            <div className="rounded-2xl border border-dashed border-[var(--line)] bg-[var(--surface)] p-8 text-center sm:p-12">
              <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-[var(--surface-2)] text-[var(--primary)]"><Search size={24} aria-hidden="true" /></div>
              <h2 className="mt-4 font-display text-2xl font-bold">Memuat daftar pekerja</h2>
              <p role="status" className="mt-1 text-sm text-[var(--muted)]">Mengambil data profil pekerja.</p>
            </div>
          ) : apiNote ? (
            <div className="rounded-2xl border border-dashed border-[var(--line)] bg-[var(--surface)] p-8 text-center sm:p-12">
              <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-[var(--surface-2)] text-[var(--primary)]"><Search size={24} aria-hidden="true" /></div>
              <h2 className="mt-4 font-display text-2xl font-bold">Daftar pekerja belum bisa dimuat</h2>
              <p role="alert" className="mx-auto mt-1 max-w-md text-sm text-[var(--muted)]">{apiNote}</p>
              <button onClick={() => window.location.reload()} className="mt-4 rounded-lg bg-[var(--primary)] px-5 py-2.5 text-sm font-bold text-white">Muat Ulang</button>
            </div>
          ) : sorted.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[var(--line)] bg-[var(--surface)] p-8 text-center sm:p-12">
              <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-[var(--surface-2)] text-[var(--primary)]"><Search size={24} aria-hidden="true" /></div>
              <h2 className="mt-4 font-display text-2xl font-bold">Tidak ada pekerja yang cocok dengan filter ini.</h2>
              <p className="mx-auto mt-1 max-w-md text-sm text-[var(--muted)]">Coba ubah kata kunci atau longgarkan filter.</p>
              <button onClick={resetAll} className="mt-4 rounded-lg bg-[var(--primary)] px-5 py-2.5 text-sm font-bold text-white">Atur Ulang</button>
            </div>
          ) : (
            <>
              <div className="worker-grid min-w-0">
                {pageItems.map(w => {
                  const isOpen = unlocked.includes(w.id);
                  const photo = workerPhoto(w);
                  return (
                    <article key={w.id} className="worker-row worker-row--full card-hover">
                      <div className="worker-row-photo">{photo ? <img src={photo} alt="" loading="lazy" className="h-full w-full object-cover" /> : w.initials}</div>
                      <div className="worker-row-info min-w-0">
                        <h2 className="worker-row-name">{w.name}</h2>
                        <p className="worker-row-sub"><span className="worker-row-category">{w.category}</span><span className="worker-row-place"><MapPin size={13} /> {w.district}, {kabupatenOf(w.district)}</span></p>
                      </div>
                      <p className="worker-row-rate">{formatIDR(w.rate)}<span className="worker-row-per">/hari</span></p>
                      <div className="worker-row-meta">
                        {w.verified && <span className="verified-badge"><BadgeCheck size={13} /> Terverifikasi</span>}
                        {reviewSummaries[w.id]?.count ? <span className="worker-row-rating"><span className="text-[var(--gold-strong)]">★ {formatReviewAvg(reviewSummaries[w.id].avg)}</span> <span className="text-[var(--muted)]">({reviewSummaries[w.id].count} ulasan)</span></span> : null}
                        <span className={`worker-row-avail inline-block rounded-full px-2 py-0.5 text-xs font-bold ${w.available ? "bg-[var(--ok-bg)] text-[var(--ok-text)]" : "bg-[var(--bad-bg)] text-[var(--bad-text)]"}`}>{w.available ? "Tersedia" : "Sibuk"}</span>
                        {isOpen && <span className="worker-row-open">• Kontak terbuka</span>}
                      </div>
                      <a href={profileUrl(w)} aria-label={`Lihat profil ${w.name}`} className="worker-row-add"><Plus size={20} aria-hidden="true" /></a>
                    </article>
                  );
                })}
              </div>
              <p className="mt-4 text-center text-sm text-[var(--muted)]">Menampilkan {from}–{to} dari {sorted.length} pekerja</p>
              {totalPages > 1 && (
                <nav className="directory-pagination" aria-label="Halaman direktori">
                  <button type="button" disabled={page <= 1} onClick={() => goPage(page - 1)} className="directory-page-btn">‹ Sebelum</button>
                  {pageWindow(page, totalPages).map((p, i) => p === "…" ? (
                    <span key={`gap-${i}`} className="directory-page-gap" aria-hidden="true">…</span>
                  ) : (
                    <button key={p} type="button" onClick={() => goPage(p)} aria-current={p === page ? "page" : undefined} className={`directory-page-btn ${p === page ? "directory-page-btn--active" : ""}`}>{p}</button>
                  ))}
                  <button type="button" disabled={page >= totalPages} onClick={() => goPage(page + 1)} className="directory-page-btn">Berikutnya ›</button>
                </nav>
              )}
            </>
          )}
        </div>
      </div>
    </section>
  );
}
