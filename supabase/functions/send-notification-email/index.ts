import { createClient } from "npm:@supabase/supabase-js@2.119.0";

// Fase 4: kirim email untuk baris notifications yang belum terkirim, via Resend.
// Dipanggil frontend secara fire-and-forget setelah aksi yang menghasilkan
// notifikasi (pendaftaran pekerja, tinjauan admin, klaim garansi). Body POST:
//   {}                               -> proses antrean (maks 10, 60 menit terakhir)
//   { "notification_id": "<uuid>" }  -> kirim satu notifikasi itu saja
// Idempotent: klaim atomik lewat sent_at (hanya pemanggil pertama yang
// berhasil menandai), jadi pemanggilan ganda tidak mengirim dobel.
// Deploy: Supabase Dashboard -> Edge Functions -> New Function
// "send-notification-email" -> tempel file ini -> Deploy.
// Secret yang dibutuhkan: RESEND_API_KEY (sudah tersimpan di Edge Function
// Secrets). Pengirim bisa diubah lewat RESEND_FROM (default
// noreply@cosmiclabs.web.id).

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function respond(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
}

function escapeHtml(value: string) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

type NotificationRow = {
  id: string;
  recipient_user_id: string | null;
  recipient_role: string | null;
  event: string;
  title: string;
  body: string;
  link: string | null;
  sent_at: string | null;
  send_error: string | null;
  created_at: string;
};

type SendResult = { id: string; sent: boolean; error?: string; reason?: string; to?: string[] };

const TEMPLATES: Record<string, { subject: string; intro: string }> = {
  registration_submitted: {
    subject: "Pendaftaran pekerja baru menunggu verifikasi",
    intro: "Ada pendaftaran pekerja baru yang menunggu verifikasi admin.",
  },
  registration_approved: {
    subject: "Pendaftaran Anda disetujui",
    intro: "Kabar baik — pendaftaran Anda sebagai pekerja RewangOS disetujui admin.",
  },
  registration_rejected: {
    subject: "Pendaftaran Anda belum disetujui",
    intro: "Pendaftaran Anda sebagai pekerja RewangOS belum disetujui admin.",
  },
  claim_submitted: {
    subject: "Klaim garansi kontak baru",
    intro: "Ada klaim garansi kontak baru yang menunggu ditinjau admin.",
  },
  claim_resolved_approved: {
    subject: "Klaim garansi Anda disetujui",
    intro: "Klaim garansi kontak Anda disetujui admin.",
  },
  claim_resolved_rejected: {
    subject: "Klaim garansi Anda ditolak",
    intro: "Klaim garansi kontak Anda ditolak admin.",
  },
};

const SITE_URL = "https://rewang-dev.vercel.app";

async function resolveRecipients(admin: any, notification: NotificationRow): Promise<string[]> {
  if (notification.recipient_user_id) {
    const { data, error } = await admin.auth.admin.getUserById(notification.recipient_user_id);
    if (error || !data?.user?.email) return [];
    return [data.user.email];
  }
  if (notification.recipient_role === "admin") {
    const { data, error } = await admin.auth.admin.listUsers({ page: 1, perPage: 100 });
    if (error || !data) return [];
    return data.users
      .filter((u: any) => u.app_metadata?.role === "admin" && u.email)
      .map((u: any) => u.email as string);
  }
  return [];
}

async function sendOne(admin: any, resendKey: string, from: string, notification: NotificationRow): Promise<SendResult> {
  // Klaim atomik: hanya satu pemanggilan yang berhasil menandai sent_at.
  const { data: claimed, error: claimError } = await admin
    .from("notifications")
    .update({ sent_at: new Date().toISOString() })
    .eq("id", notification.id)
    .is("sent_at", null)
    .select("id");
  if (claimError) return { id: notification.id, sent: false, error: claimError.message };
  if (!claimed || claimed.length === 0) return { id: notification.id, sent: false, reason: "already_sent" };

  const fail = async (message: string): Promise<SendResult> => {
    await admin.from("notifications").update({ sent_at: null, send_error: message.slice(0, 500) }).eq("id", notification.id);
    return { id: notification.id, sent: false, error: message };
  };

  const recipients = await resolveRecipients(admin, notification);
  if (!recipients.length) return await fail("no_recipient");

  const template = TEMPLATES[notification.event] ?? { subject: notification.title, intro: "" };
  const link = notification.link
    ? (notification.link.startsWith("http") ? notification.link : `${SITE_URL}${notification.link}`)
    : SITE_URL;
  const text = `Halo,\n\n${template.intro ? template.intro + "\n\n" : ""}${notification.body}\n\nBuka RewangOS: ${link}\n\n— RewangOS`;
  const html = `<p>Halo,</p>${template.intro ? `<p>${escapeHtml(template.intro)}</p>` : ""}<p>${escapeHtml(notification.body)}</p><p><a href="${escapeHtml(link)}">Buka RewangOS</a></p><p>— RewangOS</p>`;

  let apiResponse: Response;
  try {
    apiResponse = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${resendKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: recipients, subject: `${template.subject} — RewangOS`, html, text }),
    });
  } catch (error) {
    return await fail(error instanceof Error ? error.message : "Resend request failed");
  }
  if (!apiResponse.ok) {
    const detail = (await apiResponse.text()).slice(0, 500);
    return await fail(`Resend ${apiResponse.status}: ${detail}`);
  }
  return { id: notification.id, sent: true, to: recipients };
}

Deno.serve(async (request: Request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "POST") return respond({ error: "Method not allowed" }, 405);
  const token = (request.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const publishableKey = Deno.env.get("SUPABASE_ANON_KEY") ?? Deno.env.get("SUPABASE_PUBLISHABLE_KEY");
  const secretKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? Deno.env.get("SUPABASE_SECRET_KEY");
  const resendKey = Deno.env.get("RESEND_API_KEY");
  const from = Deno.env.get("RESEND_FROM") ?? "noreply@cosmiclabs.web.id";
  if (!token || !supabaseUrl || !publishableKey || !secretKey) return respond({ error: "Authentication or server configuration missing." }, 401);
  if (!resendKey) return respond({ error: "RESEND_API_KEY belum dikonfigurasi di Edge Function Secrets." }, 500);

  try {
    const admin = createClient(supabaseUrl, secretKey, { auth: { persistSession: false } });
    const { data: { user }, error: authError } = await admin.auth.getUser(token);
    if (authError || !user) return respond({ error: "Sign in again to continue." }, 401);

    let body: Record<string, unknown> = {};
    try { body = await request.json(); } catch { body = {}; }
    const notificationId = typeof body.notification_id === "string" ? body.notification_id : "";

    if (notificationId) {
      const { data: notification, error: fetchError } = await admin
        .from("notifications").select("*").eq("id", notificationId).single();
      if (fetchError || !notification) return respond({ error: "Notification not found." }, 404);
      const result = await sendOne(admin, resendKey, from, notification as NotificationRow);
      if (result.error) return respond({ error: result.error, notification_id: notificationId }, 502);
      return respond({ sent: result.sent, reason: result.reason ?? null, notification_id: notificationId });
    }

    const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    const { data: queue, error: queueError } = await admin
      .from("notifications")
      .select("*")
      .is("sent_at", null)
      .gt("created_at", since)
      .order("created_at", { ascending: true })
      .limit(10);
    if (queueError) throw queueError;
    const results: SendResult[] = [];
    for (const notification of (queue ?? []) as NotificationRow[]) {
      results.push(await sendOne(admin, resendKey, from, notification));
    }
    const sent = results.filter((r) => r.sent).length;
    const failed = results.filter((r) => r.error);
    return respond({ processed: results.length, sent, failed: failed.length, failures: failed });
  } catch (error) {
    console.error("send-notification-email failed", error);
    return respond({ error: error instanceof Error ? error.message : "Could not send notification email." }, 400);
  }
});
