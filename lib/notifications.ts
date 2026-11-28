import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "./supabase";

// Fase 4: picu edge function pengiriman email (Resend) untuk notifikasi yang
// baru dibuat. Fire-and-forget: kegagalan tidak boleh menggagalkan aksi utama
// (daftar pekerja, tinjauan admin, klaim garansi). Edge function yang
// memutuskan notifikasi mana yang dikirim dan menandainya agar tidak
// terkirim dua kali. Dipanggil tanpa notification_id: edge function memproses
// antrean notifikasi yang belum terkirim.
export function triggerNotificationEmail(client?: SupabaseClient | null) {
  const target = client ?? supabase;
  if (!target) return;
  void target.functions.invoke("send-notification-email", { body: {} }).catch(() => {});
}
