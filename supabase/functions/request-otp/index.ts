import { createClient } from "npm:@supabase/supabase-js@2.119.0";

// Login OTP WhatsApp — langkah 1: kirim kode.
// POST { "phone": "0812..." } -> { "ok": true }
// Kode 6 digit di-generate di sini, disimpan sebagai hash SHA-256 di
// public.otp_codes (berlaku 5 menit), lalu dikirim via provider WhatsApp.
// Provider dipilih lewat secret OTP_PROVIDER ("flowkirim" default; "twilio"
// untuk upgrade nanti — lihat sendOtp). FlowKirim hanya mengirim pesan;
// kode + masa berlaku + verifikasi menjadi tanggung jawab aplikasi.
// Batas: maks 10 pengiriman per jam per nomor, jeda 60 detik antar kirim.
// (Batas 10/jam memberi ruang untuk pesan tertunda/kode kedaluwarsa tanpa
// mengunci pengguna saat testing; jeda 60 detik mencegah spam.)
// Deploy: Supabase Dashboard -> Edge Functions -> New Function
// "request-otp" -> tempel file ini -> Deploy.
// Secret yang dibutuhkan: FLOWKIRIM_API_TOKEN, FLOWKIRIM_SESSION_ID
// (sudah tersimpan di Edge Function Secrets).

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function respond(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
}

// Normalisasi ke format kanonis 62... (tanpa +). Kembalikan null bila bukan
// nomor seluler Indonesia yang valid.
function normalizePhone(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  let digits = raw.replace(/[^0-9]/g, "");
  if (digits.startsWith("0")) digits = "62" + digits.slice(1);
  else if (digits.startsWith("8")) digits = "62" + digits;
  if (!/^62[0-9]{9,13}$/.test(digits)) return null;
  return digits;
}

async function sha256Hex(value: string): Promise<string> {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

// Antarmuka provider OTP: kirim pesan berisi kode ke nomor tujuan.
// FlowKirim = implementasi aktif. Twilio = jalur upgrade (Verify API),
// belum dikonfigurasi — alur login tidak perlu berubah saat ganti provider.
async function sendOtp(phone: string, code: string): Promise<void> {
  const provider = (Deno.env.get("OTP_PROVIDER") ?? "flowkirim").toLowerCase();
  if (provider === "twilio") {
    throw new Error("Provider Twilio belum dikonfigurasi.");
  }
  if (provider !== "flowkirim") {
    throw new Error(`Provider OTP tidak dikenal: ${provider}.`);
  }
  const token = Deno.env.get("FLOWKIRIM_API_TOKEN");
  const sessionId = Deno.env.get("FLOWKIRIM_SESSION_ID");
  if (!token || !sessionId) throw new Error("Kredensial FlowKirim belum dikonfigurasi.");
  const message = `Kode OTP RewangOS kamu: ${code}. Berlaku 5 menit. Jangan bagikan ke siapa pun.`;
  const res = await fetch("https://scan.flowkirim.com/api/whatsapp/messages/text", {
    method: "POST",
    headers: { "Authorization": `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ session_id: sessionId, to: phone, message }),
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(`FlowKirim gagal mengirim OTP (HTTP ${res.status}). ${detail}`.slice(0, 200));
  }
}

Deno.serve(async (request: Request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "POST") return respond({ error: "Method tidak diizinkan." }, 405);
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const secretKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? Deno.env.get("SUPABASE_SECRET_KEY");
  if (!supabaseUrl || !secretKey) return respond({ error: "Konfigurasi server belum lengkap." }, 500);
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return respond({ error: "Body harus JSON." }, 400);
  }
  const phone = normalizePhone((body as { phone?: unknown })?.phone);
  if (!phone) return respond({ error: "Nomor WhatsApp tidak valid. Gunakan format 08... atau 62..." }, 400);

  const admin = createClient(supabaseUrl, secretKey, { auth: { persistSession: false } });
  const now = new Date();
  const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000).toISOString();
  const { data: recent, error: recentError } = await admin
    .from("otp_codes")
    .select("created_at")
    .eq("phone", phone)
    .gte("created_at", oneHourAgo)
    .order("created_at", { ascending: false })
    .limit(10);
  if (recentError) return respond({ error: "Tidak bisa memeriksa batas pengiriman." }, 500);
  if ((recent ?? []).length >= 10) {
    return respond({ error: "Terlalu banyak permintaan kode. Coba lagi satu jam lagi." }, 429);
  }
  const last = (recent ?? [])[0];
  if (last && now.getTime() - new Date(last.created_at).getTime() < 60 * 1000) {
    return respond({ error: "Tunggu sebentar sebelum meminta kode baru." }, 429);
  }

  const code = String(Math.floor(100000 + crypto.getRandomValues(new Uint32Array(1))[0] % 900000));
  const codeHash = await sha256Hex(code);
  const expiresAt = new Date(now.getTime() + 5 * 60 * 1000).toISOString();
  const { error: insertError } = await admin.from("otp_codes").insert({
    phone, code_hash: codeHash, expires_at: expiresAt,
  });
  if (insertError) return respond({ error: "Tidak bisa menyimpan kode OTP." }, 500);

  try {
    await sendOtp(phone, code);
  } catch (error) {
    console.error("request-otp send failed", error);
    return respond({ error: "Kode OTP belum terkirim. Coba lagi." }, 502);
  }
  return respond({ ok: true });
});
