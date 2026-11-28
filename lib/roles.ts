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

export async function hasPendingWorkerInvite(): Promise<boolean> {
  if (!supabase) return false;
  const { data, error } = await supabase.rpc("has_pending_worker_invite");
  if (error) return false;
  return data === true;
}

export function useUserRole(user: User | null | undefined) {
  const [role, setRole] = useState<UserRole | null>(null);
  const [loading, setLoading] = useState(true);
  const refresh = useCallback(async () => {
    if (!user) { setRole(null); setLoading(false); return; }
    if (user.app_metadata?.role === "admin") { setRole("admin"); setLoading(false); return; }
    if (!supabase) { setRole(null); setLoading(false); return; }
    setLoading(true);
    const { data, error } = await supabase.rpc("get_my_role");
    if (!error && (data === "worker" || data === "buyer" || data === "admin")) {
      setRole(data as UserRole);
      setLoading(false);
      return;
    }
    // Fallback pra-migrasi: RPC peran belum ada — akun yang sudah tertaut ke
    // profil worker tetap dianggap worker supaya tidak terkunci.
    const { data: linked } = await supabase.rpc("worker_dashboard");
    setRole(Array.isArray(linked) && linked.length > 0 ? "worker" : null);
    setLoading(false);
  }, [user]);
  useEffect(() => { void refresh(); }, [refresh]);
  return { role, loading, refresh };
}