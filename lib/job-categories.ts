import type { SupabaseClient } from "@supabase/supabase-js";

// Daftar kategori pekerjaan dibaca dari tabel public.job_categories —
// dikelola admin lewat tab Kategori di dashboard admin (migrasi
// 20261130005000_job_categories.sql). Hanya kategori aktif yang dipakai
// form dan filter; kategori nonaktif tidak muncul.
export async function loadJobCategories(client: SupabaseClient | null): Promise<string[]> {
  if (!client) throw new Error("Daftar kategori belum bisa dimuat. Coba lagi.");
  const { data, error } = await client
    .from("job_categories")
    .select("nama")
    .eq("is_active", true)
    .order("nama");
  if (error) throw error;
  return (data ?? []).map((row: { nama: string }) => row.nama).filter(Boolean);
}
