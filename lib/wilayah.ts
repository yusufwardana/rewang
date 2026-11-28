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
  // PostgREST memotong tiap respons maksimal 1000 baris di sisi server
  // (db-max-rows) — .limit(2000) diam-diam dipotong jadi 1000, sehingga 3
  // kabupaten hilang dan Sragen terpotong. Karena data wilayah 1568 baris,
  // ambil per halaman 1000 sampai halaman terakhir mengembalikan < 1000
  // baris, lalu gabungkan. Urutan kabupaten → kecamatan → kelurahan bersifat
  // total (triple dijamin unik), jadi paginasi tidak melewatkan baris.
  const PAGE = 1000;
  const rows: { kabupaten: string; kecamatan: string; kelurahan: string }[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await client.from("wilayah")
      .select("kabupaten, kecamatan, kelurahan")
      .order("kabupaten").order("kecamatan").order("kelurahan")
      .range(from, from + PAGE - 1);
    if (error) throw new Error("Data wilayah belum bisa dimuat. Coba lagi.");
    rows.push(...(data ?? []));
    if ((data ?? []).length < PAGE) break;
  }
  const out: WilayahData = { kabupatenKota: [], kecamatanByKabupaten: {}, districts: {}, kelurahanByKecamatan: {} };
  for (const row of rows) {
    const kabupaten = String(row.kabupaten ?? "");
    const kecamatan = String(row.kecamatan ?? "");
    const kelurahan = String(row.kelurahan ?? "");
    if (!kabupaten || !kecamatan || !kelurahan) continue;
    if (!Object.hasOwn(out.kecamatanByKabupaten, kabupaten)) {
      out.kabupatenKota.push(kabupaten);
      out.kecamatanByKabupaten[kabupaten] = [];
    }
    // Daftar kecamatan dikunci per pasangan (kabupaten, kecamatan): nama
    // kecamatan yang sama boleh muncul di dua kabupaten ("Sidoharjo" ada di
    // Wonogiri dan Sragen). Peta districts hanya fallback first-seen.
    if (!out.kecamatanByKabupaten[kabupaten].includes(kecamatan)) {
      out.kecamatanByKabupaten[kabupaten].push(kecamatan);
    }
    if (!Object.hasOwn(out.districts, kecamatan)) {
      out.districts[kecamatan] = kabupaten;
    }
    const key = wilayahKey(kabupaten, kecamatan);
    if (!Object.hasOwn(out.kelurahanByKecamatan, key)) out.kelurahanByKecamatan[key] = [];
    out.kelurahanByKecamatan[key].push(kelurahan);
  }
  return out;
}
