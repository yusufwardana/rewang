import { createClient } from "npm:@supabase/supabase-js@2.119.0";

// Login OTP WhatsApp — langkah 2: verifikasi kode + masuk.
// POST { "phone": "0812...", "code": "123456", "redirect_to": "https://..." } ->
//   { "email": "62812...@wa.rewang.id", "action_link": "https://.../auth/v1/verify?..." }
// Client lalu membuka action_link (tautan magiclink Supabase): server Auth
// memverifikasi token lalu mengembalikan pengguna ke redirect_to dengan sesi
// di URL, yang dideteksi client Supabase (detectSessionInUrl) sehingga sesi
// terbentuk. Pola ini dipakai karena verifyOtp programatik dengan token_hash
// dari generateLink tidak membentuk sesi (gagal diam-diam di client).
// Akun diidentifikasi dari nomor WA: nomor yang sudah tertaut (user_phones)
// atau nomor pekerja (workers.no_wa lewat worker_accounts) masuk ke akun
// yang sudah ada; sisanya dibuatkan akun baru (email turunan nomor) lalu
// pemilih peran berlaku seperti biasa.
// Mode tautkan: POST { "phone", "code", "action": "link" } dengan header
// Authorization Bearer <access token pengguna yang sudah masuk via Google>
// -> nomor ditautkan ke akun itu (tanpa sesi baru), dipakai dashboard
// "Tautkan nomor WhatsApp" untuk user lama.
// Kode berlaku 5 menit, maks 5 percobaan. Pesan error sengaja generik
// (tidak membocorkan apakah kode ada/kedaluwarsa).
// Deploy: Supabase Dashboard -> Edge Functions -> New Function
// "verify-otp" -> tempel file ini -> Deploy.
// Secret yang dibutuhkan: tidak ada tambahan (pakai service_role).

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function respond(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
}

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

Deno.serve(async (request: Request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "POST") return respond({ error: "Method tidak diizinkan." }, 405);
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const secretKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? Deno.env.get("SUPABASE_SECRET_KEY");
  if (!supabaseUrl || !secretKey) return respond({ error: "Konfigurasi server belum lengkap." }, 500);
  let body: { phone?: unknown; code?: unknown; action?: unknown; redirect_to?: unknown };
  try {
    body = await request.json();
  } catch {
    return respond({ error: "Body harus JSON." }, 400);
  }
  const phone = normalizePhone(body.phone);
  const code = typeof body.code === "string" ? body.code.trim() : "";
  if (!phone || !/^[0-9]{6}$/.test(code)) {
    return respond({ error: "Kode salah atau sudah kedaluwarsa." }, 400);
  }

  const admin = createClient(supabaseUrl, secretKey, { auth: { persistSession: false } });
  const { data: rows, error: rowsError } = await admin
    .from("otp_codes")
    .select("id, code_hash, expires_at, attempts, used_at")
    .eq("phone", phone)
    .is("used_at", null)
    .order("created_at", { ascending: false })
    .limit(1);
  if (rowsError) return respond({ error: "Tidak bisa memeriksa kode OTP." }, 500);
  const row = (rows ?? [])[0];
  const bad = { error: "Kode salah atau sudah kedaluwarsa." };
  if (!row) return respond(bad, 400);
  if (new Date(row.expires_at).getTime() <= Date.now() || row.attempts >= 5) {
    return respond(bad, 400);
  }
  const codeHash = await sha256Hex(code);
  if (codeHash !== row.code_hash) {
    await admin.from("otp_codes").update({ attempts: row.attempts + 1 }).eq("id", row.id);
    return respond(bad, 400);
  }
  await admin.from("otp_codes").update({ used_at: new Date().toISOString(), attempts: row.attempts + 1 }).eq("id", row.id);

  // Mode tautkan: pemanggil sudah masuk (mis. via Google), nomor ditautkan
  // ke akunnya. Tanpa sesi baru.
  if (body.action === "link") {
    const authHeader = request.headers.get("authorization") ?? "";
    const jwt = authHeader.replace(/^Bearer\s+/i, "");
    if (!jwt) return respond({ error: "Masuk dulu sebelum menautkan nomor." }, 401);
    const { data: caller, error: callerError } = await admin.auth.getUser(jwt);
    if (callerError || !caller.user) return respond({ error: "Sesi tidak valid. Masuk lagi." }, 401);
    const { error: linkError } = await admin.from("user_phones").upsert(
      { user_id: caller.user.id, phone },
      { onConflict: "phone" },
    );
    if (linkError) return respond({ error: "Nomor sudah tertaut ke akun lain." }, 409);
    return respond({ ok: true, linked: true });
  }

  // Mode masuk/daftar: cari akun dari nomor, atau buat akun baru.
  const { data: linkedUserId, error: resolveError } = await admin.rpc(
    "resolve_user_by_phone",
    { p_phone: phone },
  );
  if (resolveError) return respond({ error: "Tidak bisa memeriksa akun." }, 500);
  const phoneEmail = `${phone}@wa.rewang.id`;
  let userId: string;
  let email = phoneEmail;
  if (linkedUserId) {
    userId = linkedUserId as string;
    const { data: existing } = await admin.auth.admin.getUserById(userId);
    if (!existing.user?.email) return respond({ error: "Akun tidak ditemukan." }, 500);
    email = existing.user.email;
    await admin.from("user_phones").upsert(
      { user_id: userId, phone },
      { onConflict: "phone" },
    );
  } else {
    const { data: created, error: createError } = await admin.auth.admin.createUser({
      email: phoneEmail,
      phone,
      email_confirm: true,
      user_metadata: { phone },
    });
    if (createError || !created.user) {
      console.error("verify-otp createUser failed", createError);
      return respond({ error: "Tidak bisa membuat akun." }, 500);
    }
    userId = created.user.id;
    await admin.from("user_phones").insert({ user_id: userId, phone });
  }

  const redirectTo = typeof body.redirect_to === "string" && body.redirect_to.startsWith("https://rewang-dev.vercel.app/")
    ? body.redirect_to
    : undefined;
  const { data: link, error: linkError } = await admin.auth.admin.generateLink({
    type: "magiclink",
    email,
    options: redirectTo ? { redirectTo } : undefined,
  });
  if (linkError || !link.properties?.action_link) {
    console.error("verify-otp generateLink failed", linkError);
    return respond({ error: "Tidak bisa membuat sesi masuk." }, 500);
  }
  return respond({ email, action_link: link.properties.action_link });
});
