// Helper tampilan worker yang dipakai beranda (App.tsx) dan halaman direktori
// (components/DirectoryPage.tsx): tipe + pemetaan baris DB + format + foto.
// Dipindah verbatim dari App.tsx (29 Nov 2026) supaya tidak ada duplikasi
// dan tidak ada impor sirkular antara App dan DirectoryPage.
import { slugFromName } from "./worker-intake";
import { normalizeServiceSchedule, type ServiceSchedule } from "./service-schedule";

export type Worker = {
  id: string;
  slug?: string;
  name: string;
  category: string;
  district: string;
  rate: number;
  rating: number;
  jobs: number;
  contactOpens: number;
  verified: boolean;
  available: boolean;
  desc?: string;
  experience?: string;
  skills?: string[];
  portfolio?: string;
  photo?: string;
  phone: string;
  gender?: string;
  initials: string;
  color: string;
  reviews?: { name: string; area: string; text: string; stars: number }[];
  serviceSchedule?: ServiceSchedule | null;
};

export type WorkerRow = {
  id: number | string;
  nama: string | null;
  kategori: string | null;
  kecamatan: string | null;
  tarif_harian: number | string | null;
  is_verified: boolean | null;
  is_available: boolean | null;
  jenis_kelamin: string | null;
  rating: number | string | null;
  total_job: number | string | null;
  contact_opens: number | string | null;
  deskripsi: string | null;
  pengalaman: string | null;
  keahlian: string[] | null;
  portofolio: string | null;
  foto_profil_url?: string | null;
  slug?: string | null;
  reviews: { name: string; area: string; text: string; stars: number }[] | null;
  jadwal_layanan?: unknown;
};

export type ReviewSummary = { avg: number; count: number };

export function mapWorker(row: WorkerRow): Worker {
  const name = row.nama?.trim() || "Pekerja";
  const initials = name.split(/\s+/).slice(0, 2).map(part => part[0] ?? "").join("").toUpperCase();
  return {
    id: String(row.id),
    slug: row.slug?.trim() || undefined,
    name,
    category: row.kategori?.trim() || "Lainnya",
    district: row.kecamatan?.trim() || "Solo Raya",
    rate: Number(row.tarif_harian ?? 0),
    rating: Number(row.rating ?? 0),
    jobs: Number(row.total_job ?? 0),
    contactOpens: Number(row.contact_opens ?? 0),
    verified: Boolean(row.is_verified),
    available: Boolean(row.is_available),
    desc: row.deskripsi?.trim() || undefined,
    experience: row.pengalaman?.trim() || undefined,
    skills: row.keahlian ?? [],
    portfolio: row.portofolio?.trim() || undefined,
    photo: row.foto_profil_url || undefined,
    // Data asli 28 Nov 2026: isi kolom workers.reviews adalah data seed
    // (semua bintang 5, tanpa alur pengiriman ulasan asli; tabel worker_reviews
    // ada tapi tidak pernah ditulis/dibaca aplikasi). Disembunyikan sampai ada
    // ulasan asli; tab Review memakai kondisi kosong yang sudah ada.
    reviews: [],
    phone: "",
    gender: row.jenis_kelamin ?? undefined,
    serviceSchedule: normalizeServiceSchedule(row.jadwal_layanan),
    initials,
    color: "var(--primary-2)",
  };
}

export function profileUrl(w: Worker): string {
  return `/profil/${w.slug ?? slugFromName(w.name)}`;
}

export function formatIDR(n:number){ return "Rp " + n.toLocaleString("id-ID"); }
export function formatReviewAvg(avg:number){ return avg.toLocaleString("id-ID",{minimumFractionDigits:1,maximumFractionDigits:1}); }

// Foto profil asli saja; pemanggil menampilkan inisial jika foto belum ada.
export function workerPhoto(w: Worker): string | undefined {
  return w.photo?.trim() || undefined;
}

// ---------------------------------------------------------------------------
// Rekomendasi berdasarkan lokasi saat ini (4 Des 2026).
// Pekerja hanya menyimpan kecamatan (view workers_directory tidak menyimpan
// kabupaten), jadi "terdekat" dihitung per wilayah administratif, bukan
// jarak meter: kecamatan sama dulu, lalu kabupaten sama, lalu sisanya.
// Kabupaten pekerja dipetakan dari kecamatan lewat tabel wilayah
// (pemanggil menyediakan kabupatenOf, seperti DirectoryPage).
// ---------------------------------------------------------------------------

// Area terdeteksi dari GPS + reverse geocode (Nominatim): kecamatan dan
// kabupaten/kota apa adanya dari alamat, sebelum normalisasi.
export type DetectedArea = {
  kecamatan: string;
  kabupaten: string;
};

// Samakan nama wilayah untuk perbandingan: huruf kecil, buang awalan
// "Kecamatan/Kec./Kabupaten/Kab./Kota", rapikan spasi. Menangani Nominatim
// yang kadang mengembalikan "Kabupaten Wonogiri" dan kadang "Wonogiri",
// serta "Kecamatan Jebres" vs "Jebres" di database.
export function normalizeAreaName(value: string): string {
  return value
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^(kecamatan|kec\.?|kabupaten|kab\.?|kota)\s+/, "")
    .trim();
}

// Tingkat kedekatan pekerja terhadap area terdeteksi:
// 0 = kecamatan sama, 1 = kabupaten sama (kecamatan beda), 2 = lainnya.
// Tanpa area terdeteksi semuanya tingkat 2 (bukan rekomendasi).
export function proximityTier(district: string, kabupaten: string, area: DetectedArea | null): number {
  if (!area) return 2;
  const kecamatan = normalizeAreaName(area.kecamatan);
  const kab = normalizeAreaName(area.kabupaten);
  if (kecamatan && normalizeAreaName(district) === kecamatan) return 0;
  if (kab && normalizeAreaName(kabupaten) === kab) return 1;
  return 2;
}

// Pembanding urutan rekomendasi: tingkat kedekatan dulu, lalu rating ulasan
// asli (tanpa ulasan = 0), lalu jumlah kontak dibuka, lalu nama.
export function compareByProximity(
  a: Worker,
  b: Worker,
  area: DetectedArea | null,
  kabupatenOf: (kecamatan: string) => string,
  reviewSummaries: Record<string, ReviewSummary>,
): number {
  const tierDiff = proximityTier(a.district, kabupatenOf(a.district), area)
    - proximityTier(b.district, kabupatenOf(b.district), area);
  if (tierDiff !== 0) return tierDiff;
  const aReview = reviewSummaries[a.id];
  const bReview = reviewSummaries[b.id];
  const aAvg = (aReview?.count ?? 0) > 0 ? aReview.avg : 0;
  const bAvg = (bReview?.count ?? 0) > 0 ? bReview.avg : 0;
  return bAvg - aAvg
    || b.contactOpens - a.contactOpens
    || a.name.localeCompare(b.name, "id");
}

// Pekerja terdekat (maks `limit`): hanya tingkat 0/1 — pekerja di luar
// kecamatan/kabupaten pengguna bukan rekomendasi dan tidak ditampilkan
// sebagai "terdekat". Mengembalikan [] bila tidak ada yang dekat.
export function nearestWorkers(
  workers: Worker[],
  area: DetectedArea | null,
  kabupatenOf: (kecamatan: string) => string,
  reviewSummaries: Record<string, ReviewSummary>,
  limit: number,
): Worker[] {
  if (!area) return [];
  return [...workers]
    .sort((a, b) => compareByProximity(a, b, area, kabupatenOf, reviewSummaries))
    .filter(w => proximityTier(w.district, kabupatenOf(w.district), area) < 2)
    .slice(0, limit);
}
