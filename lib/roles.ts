// Peran permanen RewangOS (dikunci founder 28 Nov 2026): 'admin' | 'worker' | 'buyer'.
// Peran dipilih sekali saat daftar dan tidak bisa diubah dari UI. Pilihan peran
// disimpan di sessionStorage sebelum redirect OAuth/magic link, lalu diklaim sekali
// setelah sesi terbentuk (SIGNED_IN).
import { useCallback, useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "./supabase";

export type UserRole = "admin" | "worker" | "buyer";

const ROLE_CHOICE_KEY = "rewang-role-choice";

export function getStoredRoleChoice(): UserRole | null {
  try {
    const value = sessionStorage.getItem(ROLE_CHOICE_KEY);
    return value === "worker" || value === "buyer" ? value : null;
  } catch { return null; }
}

export function setStoredRoleChoice(role: UserRole) {
  try { sessionStorage.setItem(ROLE_CHOICE_KEY, role); } catch { /* penyimpanan tidak tersedia */ }
}

export function clearStoredRoleChoice() {
  try { sessionStorage.removeItem(ROLE_CHOICE_KEY); } catch { /* penyimpanan tidak tersedia */ }
}

export async function claimRole(role: UserRole): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) return { ok: false, error: "Koneksi akun belum dikonfigurasi." };
  const { error } = await supabase.rpc("claim_user_role", { p_role: role });
  if (error) {
    if (error.message.includes("Role already set")) return { ok: false, error: "Peran akun ini sudah ditetapkan dan tidak bisa diubah." };
    return { ok: false, error: "Peran belum bisa disimpan. Coba lagi beberapa saat lagi." };
  }
  return { ok: true };
}

export function useUserRole(user: User | null | undefined) {
  const [role, setRole] = useState<UserRole | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const refresh = useCallback(async () => {
    if (!user) { setRole(null); setError(""); setLoading(false); return; }
    if (user.app_metadata?.role === "admin") { setRole("admin"); setError(""); setLoading(false); return; }
    if (!supabase) { setRole(null); setError("Koneksi akun belum tersedia."); setLoading(false); return; }
    setLoading(true);
    setError("");
    try {
      const { data, error: roleError } = await supabase.rpc("get_my_role");
      if (!roleError) {
        setRole(data === "worker" || data === "buyer" || data === "admin" ? data as UserRole : null);
        return;
      }
      if (roleError.code !== "PGRST202" && roleError.code !== "42883") throw roleError;

      // Fallback pra-migrasi hanya ketika RPC peran memang belum tersedia.
      const { data: linked, error: linkError } = await supabase.rpc("worker_dashboard");
      if (linkError) throw linkError;
      setRole(Array.isArray(linked) && linked.length > 0 ? "worker" : null);
    } catch {
      setRole(null);
      setError("Peran akun belum bisa dimuat. Coba lagi sebelum memilih peran.");
    } finally {
      setLoading(false);
    }
  }, [user]);
  useEffect(() => { void refresh(); }, [refresh]);
  return { role, loading, refresh, error };
}
