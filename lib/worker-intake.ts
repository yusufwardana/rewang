import type { SupabaseClient } from "@supabase/supabase-js";
import { LEGAL_VERSION } from "./legal";
import { triggerNotificationEmail } from "./notifications";

export const categories = {
  "IRT / Asisten Rumah Tangga": ["Bersih rumah", "Cuci dan setrika", "Memasak"],
  "Tukang Bangunan": ["Pasang bata", "Pasang keramik", "Cat bangunan", "Plester dan aci"],
  "Tenaga Rewang Hajatan": ["Persiapan bahan", "Masak hajatan", "Prasmanan", "Cuci peralatan"],
  "Sopir Harian": ["Mobil manual", "Mobil otomatis", "Perjalanan luar kota"],
  "Tukang Kebun": ["Pangkas tanaman", "Rawat tanaman", "Potong rumput"],
  "Kuli Harian": ["Angkut barang", "Bongkar muat", "Bantu pekerjaan bangunan"],
  "Baby Sitter": ["Rawat bayi", "Dampingi balita", "Siapkan makanan anak"],
  "Perawat Lansia": ["Dampingi lansia", "Bantu mobilitas", "Bantu aktivitas harian"],
  "Jasa Kebersihan": ["Bersih kantor", "Bersih pascarenovasi", "Bersih kamar mandi"],
};

export const emptyWorker = () => ({
  nama_lengkap: "", nama_panggilan: "", no_wa: "", email: "", jenis_kelamin: "", tanggal_lahir: "",
  kategori_utama: "", kecamatan: "", kelurahan: "", kabupaten_kota: "",
  tarif_harian: "", tarif_per_jam: "", pengalaman_tahun: "", bio: "", keahlian: [] as string[],
  is_verified: false, is_available: true, izin_sebar_nomor: false,
});
export type WorkerDraft = ReturnType<typeof emptyWorker>;
export type PortfolioDraft = { id: string; file: File; title: string };
export const whatsappPattern = /^08[0-9]{8,11}$/;
export const slugFromName = (name: string) => name.normalize("NFKD").replace(/\p{M}/gu, "")
  .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
export const imageExtensions: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
export const imageAccept = Object.keys(imageExtensions).join(",");
export const imageError = (file: File) => !Object.hasOwn(imageExtensions, file.type)
  ? "Gunakan foto JPG, PNG, atau WebP."
  : !file.size || file.size > 5 * 1024 * 1024 ? "Ukuran setiap foto harus lebih dari 0 dan maksimal 5 MB." : "";
export const consentExtensions: Record<string,string> = { ...imageExtensions, "application/pdf": "pdf" };
export const consentAccept = Object.keys(consentExtensions).join(",");
export const consentError = (file: File) => !Object.hasOwn(consentExtensions,file.type)
  ? "Gunakan formulir bertanda tangan dalam format PDF, JPG, PNG, atau WebP."
  : !file.size || file.size > 5 * 1024 * 1024 ? "Ukuran formulir harus lebih dari 0 dan maksimal 5 MB." : "";

export class DuplicateWhatsApp extends Error {}

// Validasi sisi klien yang mencerminkan blok validasi pertama
// submit_worker_registration ("Invalid worker details", 22023), supaya
// pekerja mendapat pesan yang menyebut field-nya — bukan pesan generik.
// Dijalankan sebelum unggah file apa pun (gagal cepat).
export function workerDetailIssue(draft: WorkerDraft, number: string): string {
  if (draft.izin_sebar_nomor !== true) return "Centang persetujuan penayangan profil dan pembagian nomor WhatsApp.";
  const name = draft.nama_lengkap.trim();
  if (name.length < 1 || name.length > 120) return "Nama lengkap harus 1–120 karakter.";
  if (!whatsappPattern.test(number)) return "Nomor WhatsApp harus diawali 08 dan terdiri dari 10–13 digit.";
  const slug = slugFromName(name);
  if (!slug || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || slug.length > 16) return "Nama lengkap harus memuat huruf atau angka (alamat profil maksimal 16 karakter).";
  const fieldLength = (value: string) => value.trim().length;
  if (fieldLength(draft.kategori_utama) < 1 || fieldLength(draft.kategori_utama) > 100) return "Pilih kategori pekerjaan.";
  if (fieldLength(draft.kecamatan) < 1 || fieldLength(draft.kecamatan) > 100) return "Pilih kecamatan.";
  if (fieldLength(draft.kelurahan) < 1 || fieldLength(draft.kelurahan) > 100) return "Isi kelurahan atau desa (maksimal 100 karakter).";
  if (fieldLength(draft.kabupaten_kota) < 1 || fieldLength(draft.kabupaten_kota) > 100) return "Pilih kabupaten/kota.";
  if (draft.nama_panggilan.length > 60) return "Nama panggilan maksimal 60 karakter.";
  const bioLength = draft.bio.trim().length;
  if (bioLength > 200) return `Deskripsi maksimal 200 karakter (saat ini ${bioLength} karakter). Pendekkan deskripsimu.`;
  const daily = Number(draft.tarif_harian);
  if (!draft.tarif_harian.trim() || !Number.isFinite(daily) || daily < 1) return "Tarif harian harus diisi, minimal Rp1.";
  const hourly = draft.tarif_per_jam.trim() === "" ? null : Number(draft.tarif_per_jam);
  if (hourly !== null && !Number.isNaN(hourly) && hourly < 1) return "Tarif per jam minimal Rp1, atau kosongkan.";
  const years = draft.pengalaman_tahun.trim() === "" ? null : Number(draft.pengalaman_tahun);
  if (years !== null && !Number.isNaN(years) && (years < 0 || years > 100)) return "Pengalaman harus 0–100 tahun.";
  if (draft.jenis_kelamin !== "" && draft.jenis_kelamin !== "perempuan" && draft.jenis_kelamin !== "laki-laki") return "Jenis kelamin tidak dikenal.";
  if (draft.tanggal_lahir) {
    const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
    if (draft.tanggal_lahir > today) return "Tanggal lahir tidak boleh di masa depan.";
  }
  return "";
}

export async function saveWorker(
  client: SupabaseClient, adminId: string, draft: WorkerDraft,
  profile: File | null, ktp: File | null, portfolios: PortfolioDraft[], consent: File,
) {
  const number = draft.no_wa.trim();
  const { data: duplicate, error: checkError } = await client.rpc("admin_worker_phone_exists", { p_no_wa: number });
  if (checkError) throw new Error("Nomor WhatsApp belum bisa diperiksa. Coba lagi.");
  if (duplicate) throw new DuplicateWhatsApp();

  const uploadFolder = `${adminId}/${crypto.randomUUID()}`;
  const uploaded: { bucket: string; path: string }[] = [];
  let canCleanUp = true;
  const upload = async (bucket: string, name: string, file: File | null) => {
    if (!file) return null;
    const path = `${uploadFolder}/${name}.${imageExtensions[file.type]}`;
    uploaded.push({ bucket, path });
    const {error} = await client.storage.from(bucket).upload(path, file, { contentType: file.type });
    if (error) throw new Error("Foto belum bisa diunggah. Coba simpan lagi.");
    return path;
  };
  try {
    const profilePath = await upload("worker-public-media", "profil", profile);
    const ktpPath = await upload("worker-private-ktp", "ktp", ktp);
    const consentPath = `${uploadFolder}/persetujuan.${consentExtensions[consent.type]}`;
    uploaded.push({bucket:"worker-private-consent",path:consentPath});
    const {error:consentUploadError}=await client.storage.from("worker-private-consent")
      .upload(consentPath,consent,{contentType:consent.type});
    if(consentUploadError) throw new Error("Formulir persetujuan belum bisa diunggah.");
    const items = [];
    for (const [index, item] of portfolios.entries()) {
      items.push({ title: item.title.trim(), path: await upload("worker-public-media", `portofolio-${index + 1}`, item.file) });
    }
    const optionalNumber = (value: string) => value === "" ? null : Number(value);
    canCleanUp = false;
    const { data, error } = await client.rpc("admin_create_worker_with_consent", {
      p_worker: {
        ...draft, no_wa: number, slug: slugFromName(draft.nama_lengkap),
        tarif_harian: Number(draft.tarif_harian), tarif_per_jam: optionalNumber(draft.tarif_per_jam),
        pengalaman_tahun: optionalNumber(draft.pengalaman_tahun),
      },
      p_upload_folder: uploadFolder, p_profile_path: profilePath, p_ktp_path: ktpPath,
      p_portfolios: items,
      p_public_base: client.storage.from("worker-public-media").getPublicUrl("").data.publicUrl.replace(/\/$/, ""),
      p_consent_path: consentPath, p_consent_version: LEGAL_VERSION,
    });
    if (error) {
      // Keep files if the server response was lost after committing the database write.
      canCleanUp = /^[0-9A-Z]{5}$/.test(error.code) && !error.code.startsWith("08") && error.code !== "40003";
      if (error.code === "RW001") throw new DuplicateWhatsApp();
      throw new Error(canCleanUp ? "Data belum tersimpan. Periksa isian lalu coba lagi." : "Status simpan belum bisa dipastikan. Periksa nomor WhatsApp sebelum mengulang.");
    }
    return data as string;
  } catch (error) {
    if (canCleanUp) {
      await Promise.allSettled(uploaded.map(({ bucket, path }) => client.storage.from(bucket).remove([path])));
    }
    throw error;
  }
}

// Pendaftaran mandiri (jalur /daftar-pekerja): sama seperti saveWorker, tapi
// memakai RPC publik submit_worker_registration — tanpa peran admin. Pemeriksaan
// nomor duplikat dilakukan di dalam RPC; is_verified selalu false dan profil
// masuk antrean verifikasi (listing_active=false) sampai admin menyetujui.
export async function saveWorkerRegistration(
  client: SupabaseClient, ownerId: string, draft: WorkerDraft,
  profile: File | null, ktp: File | null, portfolios: PortfolioDraft[], consent: File,
) {
  const number = draft.no_wa.trim();
  const detailIssue = workerDetailIssue(draft, number);
  if (detailIssue) throw new Error(detailIssue);
  const uploadFolder = `${ownerId}/${crypto.randomUUID()}`;
  const uploaded: { bucket: string; path: string }[] = [];
  let canCleanUp = true;
  const upload = async (bucket: string, name: string, file: File | null) => {
    if (!file) return null;
    const path = `${uploadFolder}/${name}.${imageExtensions[file.type]}`;
    uploaded.push({ bucket, path });
    const {error} = await client.storage.from(bucket).upload(path, file, { contentType: file.type });
    if (error) throw new Error("Foto belum bisa diunggah. Coba simpan lagi.");
    return path;
  };
  try {
    const profilePath = await upload("worker-public-media", "profil", profile);
    const ktpPath = await upload("worker-private-ktp", "ktp", ktp);
    const consentPath = `${uploadFolder}/persetujuan.${consentExtensions[consent.type]}`;
    uploaded.push({bucket:"worker-private-consent",path:consentPath});
    const {error:consentUploadError}=await client.storage.from("worker-private-consent")
      .upload(consentPath,consent,{contentType:consent.type});
    if(consentUploadError) throw new Error("Formulir persetujuan belum bisa diunggah.");
    const items = [];
    for (const [index, item] of portfolios.entries()) {
      items.push({ title: item.title.trim(), path: await upload("worker-public-media", `portofolio-${index + 1}`, item.file) });
    }
    const optionalNumber = (value: string) => value === "" ? null : Number(value);
    canCleanUp = false;
    const { data, error } = await client.rpc("submit_worker_registration", {
      p_worker: {
        ...draft, no_wa: number, slug: slugFromName(draft.nama_lengkap),
        tarif_harian: Number(draft.tarif_harian), tarif_per_jam: optionalNumber(draft.tarif_per_jam),
        pengalaman_tahun: optionalNumber(draft.pengalaman_tahun),
        is_verified: false, is_available: true,
      },
      p_upload_folder: uploadFolder, p_profile_path: profilePath, p_ktp_path: ktpPath,
      p_portfolios: items,
      p_public_base: client.storage.from("worker-public-media").getPublicUrl("").data.publicUrl.replace(/\/$/, ""),
      p_consent_path: consentPath, p_consent_version: LEGAL_VERSION,
    });
    if (error) {
      canCleanUp = /^[0-9A-Z]{5}$/.test(error.code) && !error.code.startsWith("08") && error.code !== "40003";
      if (error.code === "RW001") throw new DuplicateWhatsApp();
      throw new Error(canCleanUp ? "Data belum tersimpan. Periksa isian lalu coba lagi." : "Status simpan belum bisa dipastikan. Periksa nomor WhatsApp sebelum mengulang.");
    }
    // Fase 4: notifikasi email ke admin (fire-and-forget; gagal kirim tidak
    // menggagalkan pendaftaran).
    triggerNotificationEmail(client);
    return data as string;
  } catch (error) {
    if (canCleanUp) {
      await Promise.allSettled(uploaded.map(({ bucket, path }) => client.storage.from(bucket).remove([path])));
    }
    throw error;
  }
}