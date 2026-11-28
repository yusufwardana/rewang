import type { SupabaseClient } from "@supabase/supabase-js";

// Data wilayah dibaca dari tabel public.wilayah di Supabase — file ini TIDAK
// berisi baris data (bukan hardcoded). Tabel diisi migrasi
// 20261128223000_wilayah_solo_raya.sql dari file Excel founder
// (wilayah__1.xlsx + sragen.xlsx): 7 kabupaten/kota, 127 pasangan
// (kabupaten, kecamatan), 1568 kelurahan. Sampai migrasi itu diterapkan ke
// database live, loadWilayah gagal dan form lokasi tetap nonaktif.
//
// Catatan nama kembar: ada 126 nama kecamatan unik — "Sidoharjo" ada di dua
// kabupaten (Wonogiri dan Sragen). Karena itu daftar kelurahan dikunci oleh
// pasangan (kabupaten, kecamatan) lewat wilayahKey, dan pilihan kecamatan di
// form memakai nilai gabungan itu; peta districts hanya fallback untuk nama
// kecamatan yang tidak kembar.
export type WilayahData = {
  kabupatenKota: string[];
  kecamatanByKabupaten: Record<string, string[]>;
  districts: Record<string, string>;
  kelurahanByKecamatan: Record<string, string[]>;
};

export const emptyWilayah: WilayahData = {
  kabupatenKota: [],
  kecamatanByKabupaten: {},
  districts: {},
  kelurahanByKecamatan: {},
};

// Kunci daftar kelurahan untuk satu pasangan (kabupaten, kecamatan).
export const wilayahKey = (kabupaten: string, kecamatan: string) =>
  kabupaten && kecamatan ? `${kabupaten}::${kecamatan}` : "";

export async function loadWilayah(client: SupabaseClient | null): Promise<WilayahData> {
  if (!client) throw new Error("Data wilayah belum bisa dimuat. Coba lagi.");
  // PostgREST membatasi 1000 baris bila tanpa limit; data wilayah 1568 baris.
  const { data, error } = await client.from("wilayah")
    .select("kabupaten, kecamatan, kelurahan")
    .order("kabupaten").order("kecamatan").order("kelurahan")
    .limit(2000);
  if (error) throw new Error("Data wilayah belum bisa dimuat. Coba lagi.");
  const out: WilayahData = { kabupatenKota: [], kecamatanByKabupaten: {}, districts: {}, kelurahanByKecamatan: {} };
  for (const row of data ?? []) {
    const kabupaten = String(row.kabupaten ?? "");
    const kecamatan = String(row.kecamatan ?? "");
    const kelurahan = String(row.kelurahan ?? "");
    if (!kabupaten || !kecamatan || !kelurahan) continue;
    if (!Object.hasOwn(out.kecamatanByKabupaten, kabupaten)) {
      out.kabupatenKota.push(kabupaten);
      out.kecamatanByKabupaten[kabupaten] = [];
    }
    if (!Object.hasOwn(out.districts, kecamatan)) {
      out.districts[kecamatan] = kabupaten;
      out.kecamatanByKabupaten[kabupaten].push(kecamatan);
    }
    const key = wilayahKey(kabupaten, kecamatan);
    if (!Object.hasOwn(out.kelurahanByKecamatan, key)) out.kelurahanByKecamatan[key] = [];
    out.kelurahanByKecamatan[key].push(kelurahan);
  }
  return out;
}
