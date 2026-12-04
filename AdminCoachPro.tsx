// Page admin baru (CoachPro-style) di /admin/dashboard — shell tab:
// Dashboard (overview) + Pekerja + Klaim garansi + Transaksi + Kategori.
// Desain diukur dari referensi CoachPro via antislop-pixel (Screenshot mode,
// preflight PASS, viewport CSS 960x720): sidebar + grid 2 kolom, kartu putih
// radius besar, teal #0f8491, chip warna pastel. Isi = data admin RewangOS
// asli; semua aksi manajemen (approve, klaim, kategori, transaksi) memakai
// RPC admin yang sama dengan /admin lama.
import React, { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import {
  LayoutDashboard, Users, CircleHelp, CreditCard, Tags, Wallet, Bell,
  ArrowRight, CheckCircle2, UserRound, Search, LogOut, BriefcaseBusiness,
  ChevronLeft, ChevronRight, Settings,
} from "lucide-react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "./lib/supabase";
import { useUserRole } from "./lib/roles";
import { triggerNotificationEmail } from "./lib/notifications";
import { describeServiceSchedule, type ServiceSchedule } from "./lib/service-schedule";
import "./admin-coachpro.css";

type AdminView = "dashboard" | "pekerja" | "klaim" | "transaksi" | "kategori" | "pengaturan";

type AdminSummary = {
  paid_revenue: number; paid_orders: number; pending_orders: number;
  pending_reports: number; active_workers: number; contact_opens_30d: number;
};
type AdminWorker = {
  worker_id: number; nama: string; kategori: string; is_available: boolean;
  listing_active: boolean; account_email: string | null; login_email: string | null;
  contact_opens: number;
};
type Purchase = {
  order_id: string; buyer_email?: string; jumlah_kredit_dibeli: number;
  harga_total: number; status: string; payment_type?: string | null;
  paid_at?: string | null; created_at: string;
};
type Claim = {
  id: string; unlocked_id: string; alasan: string; bukti_chat?: string | null;
  status: string; created_at: string; resolved_at?: string | null;
  kredit_dikembalikan?: boolean; buyer_nama?: string | null; buyer_email?: string | null;
  buyer_no_wa?: string | null; worker_id?: number | null; worker_nama?: string | null;
  worker_kategori?: string | null; worker_kecamatan?: string | null;
  no_wa_terbuka?: string | null; unlocked_at?: string | null; garansi_sampai?: string | null;
};
type PendingRegistration = {
  worker_id: number; nama: string; kategori: string; kecamatan: string;
  tarif_harian: number; no_wa: string; foto_profil_url: string | null;
  registered_email: string | null; registered_at: string;
  consent_recorded_at: string | null;
};
type ProfileChangeValue = string | number | null | ServiceSchedule;
type AdminChangeRequest = {
  request_id: string; worker_id: number; nama: string; kategori: string;
  kecamatan: string; kelurahan: string | null; kabupaten_kota?: string | null;
  tarif_harian: number; deskripsi: string | null; jadwal_layanan?: ServiceSchedule | null;
  requested_by_email: string | null; changes: Record<string, ProfileChangeValue>;
  status: string; created_at: string;
};
type JobCategoryRow = { id: number; nama: string; is_active: boolean; worker_count: number };
type AdminPurchaseCursor = { created_at: string; order_id: string } | null;
type ClaimCursor = { created_at: string; id: string } | null;

const ADMIN_PURCHASE_PAGE_SIZE = 25;
const ADMIN_CLAIM_PAGE_SIZE = 25;

function money(value: number) {
  return `Rp ${Number(value || 0).toLocaleString("id-ID")}`;
}
function dateShort(value?: string | null) {
  return value
    ? new Date(value).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })
    : "—";
}
function dateTime(value?: string | null) {
  return value
    ? new Date(value).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" })
    : "—";
}
function initials(name: string) {
  return name.split(/\s+/).slice(0, 2).map(part => part[0] ?? "").join("").toUpperCase();
}
function statusLabel(status: string) {
  const labels: Record<string, string> = {
    paid: "Lunas", pending: "Menunggu", failed: "Gagal", expired: "Kedaluwarsa",
    approved: "Disetujui", rejected: "Ditolak", active: "Aktif",
    reported: "Ditinjau", refunded: "Dikembalikan",
  };
  return labels[status] ?? status;
}
function waLink(noWa: string) {
  const digits = noWa.replace(/\D/g, "").replace(/^0/, "62");
  return `https://wa.me/${digits}`;
}
async function signOut() {
  try { await supabase?.auth.signOut(); } catch { /* abaikan */ }
  window.location.replace("/");
}

const changeFieldLabels: Record<string, string> = {
  nama: "Nama", kategori: "Kategori", kecamatan: "Kecamatan", kelurahan: "Kelurahan",
  tarif_harian: "Tarif harian", deskripsi: "Deskripsi", kabupaten_kota: "Kabupaten/kota",
  jadwal_layanan: "Jadwal layanan",
};
function changeValue(field: string, value: ProfileChangeValue | undefined) {
  if (value === null || value === undefined || value === "") return "—";
  if (field === "tarif_harian") return money(Number(value));
  if (field === "jadwal_layanan") return describeServiceSchedule(value);
  return String(value);
}
function ChangeDiff({ changes, current }: {
  changes: Record<string, ProfileChangeValue>;
  current: Record<string, ProfileChangeValue>;
}) {
  return <>{Object.entries(changes).map(([field, next]) => (
    <small key={field}>{changeFieldLabels[field] ?? field}: {changeValue(field, current[field])} → {changeValue(field, next)}</small>
  ))}</>;
}

// Dokumen pendaftaran (formulir izin + foto KTP) via tautan privat 5 menit.
function RegistrationEvidence({ workerId }: { workerId: number }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [links, setLinks] = useState<{ consent?: string; identity?: string }>({});
  async function prepare() {
    if (!supabase || busy) return;
    setBusy(true); setError(""); setLinks({});
    try {
      const { data, error: pathError } = await supabase.rpc("admin_registration_document_paths", { p_worker_id: workerId });
      if (pathError) throw pathError;
      const row = Array.isArray(data) ? data[0] : data;
      if (!row || (!row.consent_path && !row.foto_ktp_path)) {
        setError("Dokumen pendaftaran tidak tersedia.");
        return;
      }
      const [consent, identity] = await Promise.all([
        row.consent_path ? supabase.storage.from("worker-private-consent").createSignedUrl(row.consent_path, 300) : Promise.resolve({ data: null, error: null }),
        row.foto_ktp_path ? supabase.storage.from("worker-private-ktp").createSignedUrl(row.foto_ktp_path, 300) : Promise.resolve({ data: null, error: null }),
      ]);
      if (consent.error || identity.error) throw consent.error ?? identity.error;
      const nextLinks = { consent: consent.data?.signedUrl ?? undefined, identity: identity.data?.signedUrl ?? undefined };
      if (!nextLinks.consent && !nextLinks.identity) setError("Tautan dokumen belum bisa dibuat.");
      else setLinks(nextLinks);
    } catch {
      setError("Dokumen belum bisa dibuka. Periksa akses admin dan coba lagi.");
    } finally { setBusy(false); }
  }
  return (
    <div className="coachpro-evidence" aria-busy={busy}>
      <button type="button" className="coachpro-link" disabled={busy} onClick={() => void prepare()}>
        {busy ? "Menyiapkan dokumen…" : "Siapkan dokumen untuk ditinjau"}
      </button>
      {error && <p className="coachpro-error" role="alert">{error}</p>}
      {(links.consent || links.identity) && (
        <div className="coachpro-action-row" aria-label="Dokumen pendaftaran">
          {links.consent && <a className="coachpro-btn coachpro-btn--muted" href={links.consent} target="_blank" rel="noopener noreferrer">Buka formulir izin</a>}
          {links.identity && <a className="coachpro-btn coachpro-btn--muted" href={links.identity} target="_blank" rel="noopener noreferrer">Buka foto identitas</a>}
          <small role="status">Tautan privat berlaku 5 menit.</small>
        </div>
      )}
    </div>
  );
}

// ---- Seksi Klaim garansi (panel mandiri: Menunggu / Riwayat + pagination) ----
type AdminClaimView = "pending" | "history";

async function loadAdminClaimPage(view: AdminClaimView, cursor: ClaimCursor, limit = ADMIN_CLAIM_PAGE_SIZE + 1) {
  if (!supabase) throw new Error("Koneksi akun belum tersedia.");
  const { data, error } = await supabase.rpc("admin_list_buyer_reports_page", {
    p_view: view, p_after_created_at: cursor?.created_at ?? null, p_after_id: cursor?.id ?? null, p_limit: limit,
  });
  if (error) throw error;
  return (data ?? []) as Claim[];
}

function ClaimList({ reports, busyId, onResolve, emptyMessage }: {
  reports: Claim[]; busyId: number | string | null;
  onResolve: (claim: Claim, approved: boolean) => void; emptyMessage: string;
}) {
  if (!reports.length) return <p className="coachpro-empty">{emptyMessage}</p>;
  return (
    <div className="coachpro-record-list">
      {reports.map(report => (
        <article key={report.id} className="coachpro-record">
          <span className="coachpro-record-icon"><CircleHelp size={18} aria-hidden="true" /></span>
          <div className="coachpro-record-main">
            <strong>{report.worker_nama ?? "Worker tidak diketahui"}</strong>
            <small>{[report.worker_kategori, report.worker_kecamatan].filter(Boolean).join(" · ") || "—"}</small>
            <small>{report.alasan.replaceAll("_", " ")} · {report.status === "pending" ? "Diterima" : "Diperbarui"} {dateTime(report.resolved_at ?? report.created_at)}</small>
            <small>Pelapor: {report.buyer_nama ?? report.buyer_email ?? "—"}{report.buyer_email && report.buyer_nama ? ` · ${report.buyer_email}` : ""}{report.buyer_no_wa ? ` · WA ${report.buyer_no_wa}` : ""}</small>
            {report.no_wa_terbuka && <small>Nomor diklaim: {report.no_wa_terbuka}{report.unlocked_at ? ` · dibuka ${dateTime(report.unlocked_at)}` : ""}</small>}
            {report.bukti_chat && <p className="coachpro-claim-evidence">Bukti/catatan: {report.bukti_chat}</p>}
          </div>
          <div className="coachpro-record-side">
            <span className={`coachpro-status coachpro-status--${report.status}`}>{statusLabel(report.status)}</span>
            {report.status === "pending" && (
              <div className="coachpro-action-row">
                <button disabled={busyId !== null} className="coachpro-btn coachpro-btn--primary" onClick={() => onResolve(report, true)}>Setujui + kredit</button>
                <button disabled={busyId !== null} className="coachpro-btn coachpro-btn--muted" onClick={() => onResolve(report, false)}>Tolak</button>
              </div>
            )}
          </div>
        </article>
      ))}
    </div>
  );
}

function CoachProClaims({ busyId, onResolve }: {
  busyId: number | string | null;
  onResolve: (claim: Claim, approved: boolean) => Promise<boolean>;
}) {
  const [navigation, setNavigation] = useState<{ view: AdminClaimView; cursors: ClaimCursor[]; revision: number }>(
    { view: "pending", cursors: [null], revision: 0 },
  );
  const [rows, setRows] = useState<Claim[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const requestId = useRef(0);
  const cursor = navigation.cursors[navigation.cursors.length - 1];
  useEffect(() => {
    const id = ++requestId.current;
    let active = true;
    setLoading(true); setError("");
    void (async () => {
      try {
        const page = await loadAdminClaimPage(navigation.view, cursor);
        if (active && id === requestId.current) setRows(page);
      } catch {
        if (active && id === requestId.current) setError("Daftar klaim belum bisa dimuat. Coba lagi atau hubungi pengelola.");
      } finally {
        if (active && id === requestId.current) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [navigation, cursor]);
  const visibleRows = rows.slice(0, ADMIN_CLAIM_PAGE_SIZE);
  const hasMore = rows.length > ADMIN_CLAIM_PAGE_SIZE;
  const navigate = (next: typeof navigation) => { setLoading(true); setError(""); setNavigation(next); };
  const reload = () => navigate({ ...navigation, cursors: [null], revision: navigation.revision + 1 });
  async function resolve(claim: Claim, approved: boolean) {
    if (await onResolve(claim, approved)) reload();
  }
  return (
    <section className="coachpro-card" aria-labelledby="coachpro-claims-title">
      <div className="coachpro-card-head">
        <h2 id="coachpro-claims-title">Antrean klaim garansi</h2>
        <button type="button" className="coachpro-link" disabled={loading || busyId !== null} onClick={reload}>Muat ulang klaim</button>
      </div>
      <div className="coachpro-action-row" role="group" aria-label="Tampilkan klaim">
        <button type="button" className={`coachpro-btn ${navigation.view === "pending" ? "coachpro-btn--primary" : "coachpro-btn--muted"}`} aria-pressed={navigation.view === "pending"} disabled={busyId !== null} onClick={() => navigate({ view: "pending", cursors: [null], revision: navigation.revision + 1 })}>Menunggu</button>
        <button type="button" className={`coachpro-btn ${navigation.view === "history" ? "coachpro-btn--primary" : "coachpro-btn--muted"}`} aria-pressed={navigation.view === "history"} disabled={busyId !== null} onClick={() => navigate({ view: "history", cursors: [null], revision: navigation.revision + 1 })}>Riwayat keputusan</button>
      </div>
      <p className="coachpro-note">{navigation.view === "pending" ? "Klaim yang paling lama menunggu ditampilkan lebih dulu." : "Klaim yang sudah diputuskan, dari laporan terbaru."}</p>
      <div aria-busy={loading}>
        {loading ? <p className="coachpro-loading" role="status">Memuat klaim…</p> : error ? (
          <><p className="coachpro-error" role="alert">{error}</p><button type="button" className="coachpro-btn coachpro-btn--muted" onClick={() => navigate({ ...navigation, revision: navigation.revision + 1 })}>Coba muat klaim</button></>
        ) : (
          <>
            <ClaimList reports={visibleRows} busyId={busyId} onResolve={(claim, approved) => void resolve(claim, approved)} emptyMessage={navigation.view === "pending" ? "Tidak ada klaim yang menunggu pada halaman ini." : "Belum ada riwayat keputusan pada halaman ini."} />
            <nav className="coachpro-pager" aria-label="Halaman klaim">
              <button type="button" className="coachpro-btn coachpro-btn--muted" disabled={navigation.cursors.length === 1 || busyId !== null} onClick={() => navigate({ ...navigation, cursors: navigation.cursors.slice(0, -1) })}><ChevronLeft size={16} /> Sebelumnya</button>
              <span role="status">Halaman {navigation.cursors.length}</span>
              <button type="button" className="coachpro-btn coachpro-btn--muted" disabled={!hasMore || busyId !== null} onClick={() => {
                const last = visibleRows[visibleRows.length - 1];
                if (last) navigate({ ...navigation, cursors: [...navigation.cursors, { created_at: last.created_at, id: last.id }] });
              }}>Berikutnya <ChevronRight size={16} /></button>
            </nav>
          </>
        )}
      </div>
    </section>
  );
}

// ---- Seksi Kategori (CRUD kategori pekerjaan) ----
function CoachProCategories() {
  const [items, setItems] = useState<JobCategoryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [newName, setNewName] = useState("");
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingName, setEditingName] = useState("");
  const [busyId, setBusyId] = useState<number | null>(null);
  const [actionError, setActionError] = useState("");

  async function load() {
    setLoading(true); setError("");
    if (!supabase) { setError("Koneksi Supabase belum siap."); setLoading(false); return; }
    const { data, error: rpcError } = await supabase.rpc("admin_list_job_categories");
    if (rpcError) { setError("Daftar kategori belum bisa dimuat. Coba lagi."); setLoading(false); return; }
    setItems((data ?? []) as JobCategoryRow[]);
    setLoading(false);
  }
  useEffect(() => { void load(); }, []);

  async function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = newName.trim();
    if (!name || !supabase) return;
    setAdding(true); setActionError("");
    const { error: rpcError } = await supabase.rpc("admin_create_job_category", { p_nama: name });
    setAdding(false);
    if (rpcError) { setActionError(rpcError.message || "Kategori belum bisa ditambah."); return; }
    setNewName("");
    void load();
  }
  async function rename(item: JobCategoryRow) {
    const name = editingName.trim();
    if (!name || !supabase) return;
    setBusyId(item.id); setActionError("");
    const { error: rpcError } = await supabase.rpc("admin_rename_job_category", { p_id: item.id, p_nama: name });
    setBusyId(null);
    if (rpcError) { setActionError(rpcError.message || "Nama kategori belum bisa diubah."); return; }
    setEditingId(null);
    void load();
  }
  async function toggle(item: JobCategoryRow) {
    if (!supabase) return;
    setBusyId(item.id); setActionError("");
    const { error: rpcError } = await supabase.rpc("admin_set_job_category_active", { p_id: item.id, p_active: !item.is_active });
    setBusyId(null);
    if (rpcError) { setActionError(rpcError.message || "Status kategori belum bisa diubah."); return; }
    void load();
  }

  return (
    <>
      <section className="coachpro-card" aria-labelledby="coachpro-categories-title">
        <div className="coachpro-card-head"><h2 id="coachpro-categories-title">Kategori pekerjaan</h2></div>
        <p className="coachpro-note">Nama kategori dipakai di formulir input pekerja, form ubah profil, dan filter direktori. Mengubah nama ikut mengubah pekerja di kategori itu. Kategori yang masih dipakai pekerja tidak bisa dinonaktifkan.</p>
        {loading ? <p className="coachpro-loading" role="status">Memuat kategori…</p> : error ? <p className="coachpro-error" role="alert">{error}</p> : items.length === 0 ? <p className="coachpro-empty">Belum ada kategori.</p> : (
          <div className="coachpro-record-list">
            {items.map(item => (
              <article key={item.id} className="coachpro-record">
                <span className="coachpro-record-icon"><Tags size={18} aria-hidden="true" /></span>
                <div className="coachpro-record-main">
                  {editingId === item.id ? (
                    <input className="coachpro-input" type="text" value={editingName} maxLength={100} disabled={busyId === item.id} onChange={event => setEditingName(event.target.value)} aria-label="Nama kategori baru" />
                  ) : (
                    <><strong>{item.nama}</strong><small>{item.worker_count} pekerja · {item.is_active ? "Aktif" : "Nonaktif"}</small></>
                  )}
                </div>
                <div className="coachpro-record-side">
                  <span className={`coachpro-status ${item.is_active ? "coachpro-status--active" : "coachpro-status--pending"}`}>{item.is_active ? "Aktif" : "Nonaktif"}</span>
                  {editingId === item.id ? (
                    <div className="coachpro-action-row">
                      <button className="coachpro-btn coachpro-btn--primary" disabled={busyId === item.id || !editingName.trim() || editingName.trim() === item.nama} onClick={() => void rename(item)}>{busyId === item.id ? "Menyimpan…" : "Simpan"}</button>
                      <button className="coachpro-btn coachpro-btn--muted" disabled={busyId === item.id} onClick={() => { setEditingId(null); setEditingName(""); }}>Batal</button>
                    </div>
                  ) : (
                    <div className="coachpro-action-row">
                      <button className="coachpro-btn coachpro-btn--muted" disabled={busyId === item.id} onClick={() => { setEditingId(item.id); setEditingName(item.nama); setActionError(""); }}>Ubah</button>
                      <button className="coachpro-btn coachpro-btn--muted" disabled={busyId === item.id} onClick={() => void toggle(item)}>{busyId === item.id ? "Memproses…" : item.is_active ? "Nonaktifkan" : "Aktifkan"}</button>
                    </div>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
        {actionError && <p className="coachpro-error" role="alert">{actionError}</p>}
      </section>
      <section className="coachpro-card" aria-labelledby="coachpro-add-category-title">
        <div className="coachpro-card-head"><h2 id="coachpro-add-category-title">Tambah kategori</h2></div>
        <form onSubmit={add} className="coachpro-form">
          <label>Nama kategori
            <input className="coachpro-input" type="text" value={newName} maxLength={100} disabled={adding} onChange={event => setNewName(event.target.value)} placeholder="cth. Tukang Las" />
          </label>
          <div className="coachpro-action-row">
            <button className="coachpro-btn coachpro-btn--primary" disabled={adding || !newName.trim()}>{adding ? "Menambah…" : "Tambah kategori"}</button>
          </div>
        </form>
      </section>
    </>
  );
}

// ---- Shell utama: sidebar tab + header + 5 tampilan ----
const VIEW_TITLES: Record<AdminView, string> = {
  dashboard: "Dashboard",
  pekerja: "Pekerja",
  klaim: "Klaim garansi",
  transaksi: "Transaksi",
  kategori: "Kategori",
  pengaturan: "Pengaturan",
};

export default function AdminCoachPro() {
  const [user, setUser] = useState<User | null>(null);
  const [sessionLoading, setSessionLoading] = useState(true);
  const { role } = useUserRole(user);
  const [view, setView] = useState<AdminView>("dashboard");
  const [summary, setSummary] = useState<AdminSummary | null>(null);
  const [workers, setWorkers] = useState<AdminWorker[]>([]);
  const [workersError, setWorkersError] = useState("");
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [purchaseError, setPurchaseError] = useState("");
  const [purchaseCursors, setPurchaseCursors] = useState<AdminPurchaseCursor[]>([null]);
  const [purchaseBusy, setPurchaseBusy] = useState(false);
  const [reports, setReports] = useState<Claim[]>([]);
  const [reportError, setReportError] = useState("");
  const [pending, setPending] = useState<PendingRegistration[]>([]);
  const [pendingError, setPendingError] = useState("");
  const [changeRequests, setChangeRequests] = useState<AdminChangeRequest[]>([]);
  const [changeRequestError, setChangeRequestError] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busyId, setBusyId] = useState<number | string | null>(null);
  const [workerQuery, setWorkerQuery] = useState("");

  useEffect(() => {
    let alive = true;
    let subscription: { unsubscribe: () => void } | null = null;
    (async () => {
      if (!supabase) { setSessionLoading(false); return; }
      const { data: { session } } = await supabase.auth.getSession();
      if (alive) { setUser(session?.user ?? null); setSessionLoading(false); }
      const { data } = supabase.auth.onAuthStateChange((_event, next) => {
        if (alive) setUser(next?.user ?? null);
      });
      subscription = data.subscription;
    })();
    return () => {
      alive = false;
      subscription?.unsubscribe();
    };
  }, []);

  const refresh = useCallback(async () => {
    if (!supabase || !user || user.app_metadata?.role !== "admin") return false;
    setLoading(true); setError("");
    try {
      const [summaryResult, workerResult, purchaseResult, reportResult] = await Promise.all([
        supabase.rpc("admin_dashboard_summary"),
        supabase.rpc("admin_list_dashboard_workers"),
        supabase.rpc("admin_list_dashboard_purchases_page", { p_after_created_at: null, p_after_order_id: null, p_limit: ADMIN_PURCHASE_PAGE_SIZE + 1 }),
        supabase.rpc("admin_list_buyer_reports_page", { p_view: "pending", p_after_created_at: null, p_after_id: null, p_limit: 4 }),
      ]);
      const failed = summaryResult.error ?? workerResult.error;
      if (failed) setError("Data admin belum bisa dimuat. Pastikan migrasi dashboard sudah diterapkan.");
      else setSummary(((summaryResult.data ?? []) as AdminSummary[])[0] ?? null);
      if (workerResult.error) { setWorkers([]); setWorkersError("Daftar pekerja belum bisa dimuat. Coba muat ulang dashboard."); }
      else { setWorkers((workerResult.data ?? []) as AdminWorker[]); setWorkersError(""); }
      if (purchaseResult.error) { setPurchaseError("Riwayat transaksi belum bisa dimuat. Coba muat ulang dashboard."); }
      else { setPurchases((purchaseResult.data ?? []) as Purchase[]); setPurchaseCursors([null]); setPurchaseError(""); }
      if (reportResult.error) { setReports([]); setReportError("Antrean klaim belum bisa dimuat. Coba muat ulang klaim atau hubungi pengelola."); }
      else { setReports((reportResult.data ?? []) as Claim[]); setReportError(""); }
      const pendingResult = await supabase.rpc("admin_list_pending_registrations");
      if (pendingResult.error) { setPending([]); setPendingError("Antrean pendaftaran belum bisa dimuat. Coba muat ulang halaman ini."); }
      else { setPending((pendingResult.data ?? []) as PendingRegistration[]); setPendingError(""); }
      const changeResult = await supabase.rpc("admin_list_pending_change_requests");
      if (changeResult.error) { setChangeRequests([]); setChangeRequestError("Permintaan perubahan profil belum bisa dimuat. Coba muat ulang halaman ini."); }
      else { setChangeRequests((changeResult.data ?? []) as AdminChangeRequest[]); setChangeRequestError(""); }
      return !failed && !reportResult.error && !purchaseResult.error;
    } catch {
      setError("Data admin belum bisa dimuat. Coba lagi atau hubungi pengelola.");
      return false;
    } finally { setLoading(false); }
  }, [user]);

  useEffect(() => {
    if (sessionLoading || !user) return;
    if (user.app_metadata?.role !== "admin") return;
    void refresh();
  }, [sessionLoading, user, refresh]);

  // Ganti tab: gulir konten ke atas.
  useEffect(() => { window.scrollTo(0, 0); }, [view]);

  async function loadPurchasePage(cursor: AdminPurchaseCursor, cursors: AdminPurchaseCursor[]) {
    if (!supabase || purchaseBusy) return;
    setPurchaseBusy(true); setPurchaseError("");
    try {
      const { data, error: pageError } = await supabase.rpc("admin_list_dashboard_purchases_page", {
        p_after_created_at: cursor?.created_at ?? null,
        p_after_order_id: cursor?.order_id ?? null,
        p_limit: ADMIN_PURCHASE_PAGE_SIZE + 1,
      });
      if (pageError) throw pageError;
      setPurchases((data ?? []) as Purchase[]);
      setPurchaseCursors(cursors);
    } catch {
      setPurchaseError("Riwayat transaksi belum bisa dimuat. Data halaman sebelumnya tetap tersedia; coba lagi.");
    } finally { setPurchaseBusy(false); }
  }

  async function setAvailability(worker: AdminWorker) {
    if (!supabase) return;
    setBusyId(worker.worker_id); setError(""); setMessage("");
    try {
      const { error: updateError } = await supabase.rpc("admin_set_worker_availability", { p_worker_id: worker.worker_id, p_is_available: !worker.is_available });
      if (updateError) throw updateError;
      setMessage(`Status ${worker.nama} diperbarui.`);
      await refresh();
    } catch { setError("Ketersediaan Worker belum dapat diperbarui. Coba lagi."); }
    finally { setBusyId(null); }
  }

  async function resolveClaim(claim: Claim, approved: boolean): Promise<boolean> {
    if (!supabase || busyId !== null) return false;
    setBusyId(claim.id); setError(""); setMessage("");
    try {
      const { data, error: resolveError } = await supabase.rpc("resolve_buyer_report", { p_report_id: claim.id, p_approved: approved });
      if (resolveError) throw resolveError;
      const decided = (Array.isArray(data) ? data[0] : data) as Claim | null;
      if (!decided || !["approved", "rejected"].includes(decided.status)) {
        setError("Status keputusan belum bisa dipastikan. Muat ulang klaim sebelum mencoba lagi.");
        return false;
      }
      setMessage(decided.status === "approved"
        ? decided.kredit_dikembalikan ? "Klaim disetujui. Satu kredit tercatat dikembalikan." : "Klaim disetujui. Periksa riwayat kredit pembeli."
        : "Klaim berstatus ditolak. Tidak ada kredit yang dikembalikan.");
      triggerNotificationEmail();
      const reloaded = await refresh();
      if (!reloaded) setError("Keputusan tersimpan, tetapi data admin belum bisa dimuat ulang. Muat ulang klaim untuk memeriksa status terbaru.");
      return true;
    } catch {
      setError("Keputusan belum bisa dipastikan. Muat ulang klaim untuk memeriksa status sebelum mencoba lagi.");
      return false;
    } finally { setBusyId(null); }
  }

  async function reviewRegistration(item: PendingRegistration, approved: boolean, note: string) {
    if (!supabase) return;
    setBusyId(item.worker_id); setError(""); setMessage("");
    try {
      const { error: reviewError } = await supabase.rpc("admin_review_worker_registration", { p_worker_id: item.worker_id, p_approved: approved, p_note: note });
      if (reviewError) throw reviewError;
      triggerNotificationEmail();
      setMessage(approved ? `Pendaftaran ${item.nama} disetujui dan sudah tampil di direktori.` : `Pendaftaran ${item.nama} ditolak.`);
      await refresh();
    } catch { setError("Pendaftaran belum dapat ditinjau. Muat ulang antrean sebelum mencoba lagi."); }
    finally { setBusyId(null); }
  }

  async function reviewChangeRequest(item: AdminChangeRequest, approved: boolean, note: string) {
    if (!supabase) return;
    setBusyId(item.request_id); setError(""); setMessage("");
    try {
      const { error: reviewError } = await supabase.rpc("admin_review_change_request", { p_request_id: item.request_id, p_approved: approved, p_note: note });
      if (reviewError) throw reviewError;
      triggerNotificationEmail();
      setMessage(approved ? `Perubahan profil ${item.nama} disetujui.` : `Perubahan profil ${item.nama} ditolak.`);
      await refresh();
    } catch { setError("Permintaan perubahan belum dapat ditinjau. Muat ulang antrean sebelum mencoba lagi."); }
    finally { setBusyId(null); }
  }

  // ---- Turunan data untuk overview ----
  const popular = useMemo(
    () => [...workers].sort((a, b) => b.contact_opens - a.contact_opens).slice(0, 6),
    [workers],
  );
  const orderStats = useMemo(() => {
    const total = purchases.length;
    const paid = purchases.filter(p => p.status === "paid").length;
    const pendingCount = purchases.filter(p => p.status === "pending").length;
    const failed = total - paid - pendingCount;
    return { total, paid, pending: pendingCount, failed };
  }, [purchases]);
  const nextReg = useMemo(
    () => [...pending].sort((a, b) => new Date(a.registered_at).getTime() - new Date(b.registered_at).getTime())[0] ?? null,
    [pending],
  );
  const nextClaim = useMemo(
    () => [...reports].sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())[0] ?? null,
    [reports],
  );
  const filteredWorkers = useMemo(() => {
    const q = workerQuery.trim().toLowerCase();
    if (!q) return workers;
    return workers.filter(w => w.nama.toLowerCase().includes(q) || w.kategori.toLowerCase().includes(q) || (w.account_email ?? "").toLowerCase().includes(q));
  }, [workers, workerQuery]);
  const visiblePurchases = purchases.slice(0, ADMIN_PURCHASE_PAGE_SIZE);
  const hasMorePurchases = purchases.length > ADMIN_PURCHASE_PAGE_SIZE;

  if (sessionLoading) {
    return <main className="coachpro coachpro--loading"><p>Memuat dashboard…</p></main>;
  }
  if (!user) {
    window.location.replace("/masuk?next=" + encodeURIComponent("/admin/dashboard") + "&admin=1");
    return <main className="coachpro coachpro--loading"><p>Memuat dashboard…</p></main>;
  }
  if (user.app_metadata?.role !== "admin") {
    return (
      <main className="coachpro coachpro--denied">
        <section className="coachpro-denied-card">
          <span className="coachpro-kicker">AKSES TERBATAS</span>
          <h1>Akses admin diperlukan</h1>
          <p>Akun {user.email} tidak memiliki peran admin. Gunakan akun admin RewangOS untuk membuka halaman ini.</p>
          <div className="coachpro-denied-actions">
            <a className="coachpro-btn coachpro-btn--outline" href={role === "worker" ? "/pekerja" : "/akun"}>{role === "worker" ? "Ruang worker" : "Dashboard buyer"}</a>
            <button className="coachpro-btn coachpro-btn--primary" onClick={() => void signOut()}>Keluar</button>
          </div>
        </section>
      </main>
    );
  }

  const paidPct = orderStats.total ? Math.round((orderStats.paid / orderStats.total) * 100) : 0;
  const pendingPct = orderStats.total ? Math.round((orderStats.pending / orderStats.total) * 100) : 0;
  const failedPct = orderStats.total ? Math.max(0, 100 - paidPct - pendingPct) : 0;
  const pendingCount = pending.length + (summary?.pending_reports ?? 0);
  const navItems: { id: AdminView; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: "dashboard", label: "Dashboard", icon: <LayoutDashboard size={18} /> },
    { id: "pekerja", label: "Pekerja", icon: <Users size={18} />, badge: pending.length > 0 ? pending.length : undefined },
    { id: "klaim", label: "Klaim garansi", icon: <CircleHelp size={18} />, badge: (summary?.pending_reports ?? 0) > 0 ? summary?.pending_reports : undefined },
    { id: "transaksi", label: "Transaksi", icon: <CreditCard size={18} /> },
    { id: "kategori", label: "Kategori", icon: <Tags size={18} /> },
    { id: "pengaturan", label: "Pengaturan", icon: <Settings size={18} /> },
  ];

  return (
    <div className="coachpro">
      <div className="coachpro-shell">
        <aside className="coachpro-sidebar" aria-label="Navigasi admin">
          <a className="coachpro-brand" href="/admin/dashboard">
            <span className="coachpro-brand-mark"><LayoutDashboard size={19} /></span>
            <span className="coachpro-brand-word">RewangOS</span>
          </a>
          <nav className="coachpro-nav">
            {navItems.map(item => (
              <button
                key={item.id}
                type="button"
                className={`coachpro-nav-item ${view === item.id ? "is-active" : ""}`}
                aria-current={view === item.id ? "page" : undefined}
                onClick={() => setView(item.id)}
              >
                {item.icon}<span>{item.label}</span>
                {item.badge !== undefined && <span className="coachpro-nav-badge">{item.badge}</span>}
              </button>
            ))}
          </nav>
          <div className="coachpro-sidebar-foot">
            <p>Dashboard admin baru · <a href="/admin">/admin lama</a></p>
            <button className="coachpro-signout" onClick={() => void signOut()}><LogOut size={16} /><span>Keluar</span></button>
          </div>
        </aside>

        <main className="coachpro-main">
          <header className="coachpro-header">
            <div>
              <p className="coachpro-greeting">Selamat datang kembali, Admin 👋</p>
              <h1>{VIEW_TITLES[view]}</h1>
            </div>
            <div className="coachpro-header-actions">
              <span className="coachpro-icon-btn" aria-label="Pencarian (segera hadir)"><Search size={18} /></span>
              <button type="button" className="coachpro-icon-btn" aria-label="Notifikasi admin" onClick={() => setView("klaim")}>
                <Bell size={18} />
                {pendingCount > 0 && <span className="coachpro-bell-dot" aria-label={`${pendingCount} antrean menunggu`} />}
              </button>
              <span className="coachpro-avatar" aria-hidden="true">{initials("Admin RewangOS")}</span>
              <span className="coachpro-user-email">{user.email}</span>
            </div>
          </header>

          {message && <p className="coachpro-success" role="status">{message}</p>}
          {error && <p className="coachpro-error" role="alert">{error}</p>}
          {loading && <p className="coachpro-loading" role="status">Memuat data admin…</p>}

          {!loading && view === "dashboard" && (
            <div className="coachpro-grid">
              <div className="coachpro-col">
                <section className="coachpro-card" aria-labelledby="coachpro-next-title">
                  <div className="coachpro-card-head">
                    <h2 id="coachpro-next-title">Perlu ditindaklanjuti</h2>
                    <button type="button" className="coachpro-link" onClick={() => setView("pekerja")}>Lihat antrean</button>
                  </div>
                  {nextReg ? (
                    <div className="coachpro-next">
                      <span className="coachpro-next-avatar">{initials(nextReg.nama)}</span>
                      <div className="coachpro-next-main">
                        <strong>{nextReg.nama}</strong>
                        <small>{nextReg.kategori} · {nextReg.kecamatan}</small>
                        <small>{money(nextReg.tarif_harian)} / hari · daftar {dateShort(nextReg.registered_at)}</small>
                      </div>
                      <span className="coachpro-vs">Pendaftaran</span>
                    </div>
                  ) : nextClaim ? (
                    <div className="coachpro-next">
                      <span className="coachpro-next-avatar"><CircleHelp size={22} /></span>
                      <div className="coachpro-next-main">
                        <strong>{nextClaim.worker_nama ?? "Klaim garansi"}</strong>
                        <small>{(nextClaim.alasan ?? "").replaceAll("_", " ")} · {dateShort(nextClaim.created_at)}</small>
                        <small>Pelapor: {nextClaim.buyer_nama ?? nextClaim.buyer_email ?? "—"}</small>
                      </div>
                      <span className="coachpro-vs">Klaim</span>
                    </div>
                  ) : (
                    <div className="coachpro-next coachpro-next--clean">
                      <span className="coachpro-next-avatar"><CheckCircle2 size={22} /></span>
                      <div className="coachpro-next-main">
                        <strong>Semua antrean bersih</strong>
                        <small>Tidak ada pendaftaran atau klaim yang menunggu.</small>
                      </div>
                    </div>
                  )}
                </section>

                <section className="coachpro-card" aria-labelledby="coachpro-popular-title">
                  <div className="coachpro-card-head">
                    <h2 id="coachpro-popular-title">Pekerja terpopuler</h2>
                    <button type="button" className="coachpro-link" onClick={() => setView("pekerja")}>Lihat semua</button>
                  </div>
                  {popular.length ? (
                    <table className="coachpro-table">
                      <thead>
                        <tr><th>#</th><th>Pekerja</th><th>Kategori</th><th>Kontak</th><th>Status</th></tr>
                      </thead>
                      <tbody>
                        {popular.map((w, i) => (
                          <tr key={w.worker_id}>
                            <td>{i + 1}</td>
                            <td><span className="coachpro-table-worker"><span className="coachpro-table-avatar">{initials(w.nama)}</span><strong>{w.nama}</strong></span></td>
                            <td>{w.kategori}</td>
                            <td>{w.contact_opens}</td>
                            <td>{w.listing_active ? (w.is_available ? "Tersedia" : "Sibuk") : "Disembunyikan"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  ) : (
                    <p className="coachpro-empty">Belum ada pekerja di direktori.</p>
                  )}
                </section>
              </div>

              <div className="coachpro-col">
                <section className="coachpro-card" aria-labelledby="coachpro-orders-title">
                  <div className="coachpro-card-head">
                    <h2 id="coachpro-orders-title">Statistik order</h2>
                    <button type="button" className="coachpro-link" onClick={() => setView("transaksi")}>Lihat semua statistik</button>
                  </div>
                  {orderStats.total ? (
                    <>
                      <div className="coachpro-bar" role="img" aria-label={`${orderStats.paid} lunas, ${orderStats.pending} menunggu, ${orderStats.failed} gagal dari ${orderStats.total} order`}>
                        <span className="coachpro-bar-paid" style={{ width: `${paidPct}%` }} />
                        <span className="coachpro-bar-pending" style={{ width: `${pendingPct}%` }} />
                        <span className="coachpro-bar-failed" style={{ width: `${failedPct}%` }} />
                      </div>
                      <div className="coachpro-order-nums">
                        <div><small>Total</small><strong>{orderStats.total}</strong></div>
                        <div><small>Lunas</small><strong>{orderStats.paid}</strong></div>
                        <div><small>Menunggu</small><strong>{orderStats.pending}</strong></div>
                        <div><small>Gagal</small><strong>{orderStats.failed}</strong></div>
                      </div>
                    </>
                  ) : (
                    <p className="coachpro-empty">Belum ada order yang tercatat.</p>
                  )}
                </section>

                <div className="coachpro-stats">
                  <div className="coachpro-stat">
                    <span className="coachpro-stat-chip coachpro-stat-chip--purple"><Wallet size={18} /></span>
                    <small>Penjualan lunas</small>
                    <strong>{money(summary?.paid_revenue ?? 0)}</strong>
                    <span>{summary?.paid_orders ?? 0} order lunas</span>
                  </div>
                  <div className="coachpro-stat">
                    <span className="coachpro-stat-chip coachpro-stat-chip--pink"><CreditCard size={18} /></span>
                    <small>Order menunggu</small>
                    <strong>{summary?.pending_orders ?? 0}</strong>
                    <span>Status mengikuti verifikasi gateway</span>
                  </div>
                  <div className="coachpro-stat">
                    <span className="coachpro-stat-chip coachpro-stat-chip--orange"><CircleHelp size={18} /></span>
                    <small>Klaim menunggu</small>
                    <strong>{summary?.pending_reports ?? 0}</strong>
                    <span>Perlu ditinjau admin</span>
                  </div>
                  <div className="coachpro-stat">
                    <span className="coachpro-stat-chip coachpro-stat-chip--teal"><Users size={18} /></span>
                    <small>Listing aktif</small>
                    <strong>{summary?.active_workers ?? 0}</strong>
                    <span>{summary?.contact_opens_30d ?? 0} kontak dibuka 30 hari</span>
                  </div>
                </div>

                <section className="coachpro-banner" aria-label="Pengingat admin">
                  <div>
                    <small>Jangan lupa</small>
                    {pending.length > 0 ? (
                      <h2>{pending.length} pendaftaran menunggu verifikasi</h2>
                    ) : (summary?.pending_reports ?? 0) > 0 ? (
                      <h2>{summary?.pending_reports} klaim menunggu ditinjau</h2>
                    ) : (
                      <h2>Semua antrean bersih — siap tambah pekerja baru</h2>
                    )}
                    {pending.length > 0 || (summary?.pending_reports ?? 0) > 0 ? (
                      <button type="button" className="coachpro-banner-btn" onClick={() => setView(pending.length > 0 ? "pekerja" : "klaim")}>
                        Buka antrean <ArrowRight size={16} />
                      </button>
                    ) : (
                      <a className="coachpro-banner-btn" href="/admin/input-pekerja">
                        Input pekerja <ArrowRight size={16} />
                      </a>
                    )}
                  </div>
                  <span className="coachpro-banner-mark" aria-hidden="true"><UserRound size={44} /></span>
                </section>
              </div>
            </div>
          )}

          {!loading && view === "pekerja" && (
            <div className="coachpro-col coachpro-col--wide">
              <section className="coachpro-card" aria-labelledby="coachpro-pending-title">
                <div className="coachpro-card-head">
                  <h2 id="coachpro-pending-title">Antrean verifikasi pendaftaran</h2>
                  <a className="coachpro-link" href="/admin/input-pekerja">Input pekerja</a>
                </div>
                {pendingError ? <p className="coachpro-error" role="alert">{pendingError}</p> : (
                  <CoachProPendingRegs items={pending} busyId={busyId} onReview={reviewRegistration} />
                )}
              </section>

              <section className="coachpro-card" aria-labelledby="coachpro-changes-title">
                <div className="coachpro-card-head"><h2 id="coachpro-changes-title">Permintaan perubahan profil</h2></div>
                {changeRequestError ? <p className="coachpro-error" role="alert">{changeRequestError}</p> : (
                  <CoachProChangeRequests items={changeRequests} busyId={busyId} onReview={reviewChangeRequest} />
                )}
              </section>

              <section className="coachpro-card" aria-labelledby="coachpro-workers-title">
                <div className="coachpro-card-head">
                  <h2 id="coachpro-workers-title">Listing dan akses Worker</h2>
                  <a className="coachpro-link" href="/admin/input-pekerja">Tambah pekerja</a>
                </div>
                <div className="coachpro-search">
                  <Search size={16} aria-hidden="true" />
                  <input
                    type="search"
                    value={workerQuery}
                    onChange={event => setWorkerQuery(event.target.value)}
                    placeholder="Cari nama, kategori, atau email akun…"
                    aria-label="Cari pekerja"
                  />
                </div>
                {workersError ? <p className="coachpro-error" role="alert">{workersError}</p> : (
                  <CoachProWorkerList workers={filteredWorkers} busyId={busyId} onAvailability={setAvailability} />
                )}
              </section>
            </div>
          )}

          {!loading && view === "klaim" && (
            <div className="coachpro-col coachpro-col--wide">
              {reportError && <p className="coachpro-error" role="alert">{reportError}</p>}
              <CoachProClaims busyId={busyId} onResolve={resolveClaim} />
            </div>
          )}

          {!loading && view === "transaksi" && (
            <div className="coachpro-col coachpro-col--wide">
              <section className="coachpro-card" aria-labelledby="coachpro-payments-title">
                <div className="coachpro-card-head"><h2 id="coachpro-payments-title">Transaksi QRIS dan kredit</h2></div>
                {purchaseError ? (
                  <><p className="coachpro-error" role="alert">{purchaseError}</p><button type="button" className="coachpro-btn coachpro-btn--muted" disabled={purchaseBusy} onClick={() => void loadPurchasePage(purchaseCursors[purchaseCursors.length - 1], purchaseCursors)}>{purchaseBusy ? "Memuat transaksi…" : "Coba muat transaksi"}</button></>
                ) : (
                  <>
                    {visiblePurchases.length ? (
                      <table className="coachpro-table">
                        <thead>
                          <tr><th>Order</th><th>Pembeli</th><th>Paket</th><th>Jumlah</th><th>Status</th><th>Waktu</th></tr>
                        </thead>
                        <tbody>
                          {visiblePurchases.map(purchase => (
                            <tr key={purchase.order_id}>
                              <td><strong title={purchase.order_id}>{purchase.order_id.length > 8 ? `…${purchase.order_id.slice(-8)}` : purchase.order_id}</strong>{purchase.payment_type && <small className="coachpro-table-sub">{purchase.payment_type}</small>}</td>
                              <td>{purchase.buyer_email ?? "—"}</td>
                              <td>{purchase.jumlah_kredit_dibeli} kredit</td>
                              <td>{money(purchase.harga_total)}</td>
                              <td><span className={`coachpro-status coachpro-status--${purchase.status}`}>{statusLabel(purchase.status)}</span></td>
                              <td>{dateTime(purchase.paid_at ?? purchase.created_at)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    ) : (
                      <p className="coachpro-empty">Tidak ada order yang tercatat.</p>
                    )}
                    <nav className="coachpro-pager" aria-label="Halaman transaksi">
                      <button type="button" className="coachpro-btn coachpro-btn--muted" disabled={purchaseCursors.length === 1 || purchaseBusy} onClick={() => { const cursors = purchaseCursors.slice(0, -1); void loadPurchasePage(cursors[cursors.length - 1], cursors); }}><ChevronLeft size={16} /> Sebelumnya</button>
                      <span role="status">Halaman {purchaseCursors.length}</span>
                      <button type="button" className="coachpro-btn coachpro-btn--muted" disabled={!hasMorePurchases || purchaseBusy} onClick={() => { const last = visiblePurchases[visiblePurchases.length - 1]; if (last) { const cursor = { created_at: last.created_at, order_id: last.order_id }; void loadPurchasePage(cursor, [...purchaseCursors, cursor]); } }}>{purchaseBusy ? "Memuat…" : "Berikutnya"} <ChevronRight size={16} /></button>
                    </nav>
                  </>
                )}
              </section>
            </div>
          )}

          {!loading && view === "kategori" && (
            <div className="coachpro-col coachpro-col--wide">
              <CoachProCategories />
            </div>
          )}

          {!loading && view === "pengaturan" && (
            <div className="coachpro-col coachpro-col--wide">
              <CoachProPackageSettings />
              <section className="coachpro-card" aria-labelledby="coachpro-domain-title">
                <div className="coachpro-card-head"><h2 id="coachpro-domain-title">Domain &amp; hosting</h2></div>
                <p className="coachpro-note">Aplikasi berjalan di <strong>rewang-dev.vercel.app</strong> (Vercel, gratis). Domain tidak bisa diganti dari dashboard ini — tambah domain baru di pengaturan project Vercel, lalu arahkan DNS di Domainesia ke Vercel. Setelah domain baru diputuskan, penyesuaian redirect login (Supabase), validasi redirect OTP, dan callback Midtrans dilakukan dari kode.</p>
                <p className="coachpro-note">Subdomain gratis dari domain yang sudah dimiliki (mis. rewang.cosmiclabs.web.id) cukup tambah DNS record, tanpa beli domain baru.</p>
              </section>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

// ---- Daftar antrean pendaftaran (catatan + Setujui/Tolak + dokumen) ----
function CoachProPendingRegs({ items, busyId, onReview }: {
  items: PendingRegistration[]; busyId: number | string | null;
  onReview: (item: PendingRegistration, approved: boolean, note: string) => void;
}) {
  const [notes, setNotes] = useState<Record<number, string>>({});
  if (!items.length) return <p className="coachpro-empty">Belum ada pendaftaran mandiri yang menunggu verifikasi.</p>;
  return (
    <div className="coachpro-record-list">
      {items.map(item => (
        <article key={item.worker_id} className="coachpro-record">
          <span className="coachpro-record-icon"><Users size={18} aria-hidden="true" /></span>
          <div className="coachpro-record-main">
            <strong>{item.nama}</strong>
            <small>{item.kategori} · {item.kecamatan} · {money(item.tarif_harian)}/hari</small>
            <small>Pendaftar: {item.registered_email ?? "—"} · Daftar {dateTime(item.registered_at)}</small>
            {item.consent_recorded_at ? <small>Persetujuan tercatat {dateTime(item.consent_recorded_at)}</small> : <small>Persetujuan belum tercatat</small>}
            <small>WhatsApp: <a href={waLink(item.no_wa)} target="_blank" rel="noopener noreferrer">{item.no_wa}</a></small>
            {item.foto_profil_url && <img className="coachpro-reg-photo" src={item.foto_profil_url} alt={`Foto profil ${item.nama}`} loading="lazy" />}
            <RegistrationEvidence workerId={item.worker_id} />
          </div>
          <div className="coachpro-record-side">
            <span className="coachpro-status coachpro-status--pending">Menunggu verifikasi</span>
            <label className="coachpro-note-label" htmlFor={`registration-note-${item.worker_id}`}>Catatan (opsional)</label>
            <input id={`registration-note-${item.worker_id}`} className="coachpro-input" type="text" value={notes[item.worker_id] ?? ""} maxLength={200} onChange={event => setNotes({ ...notes, [item.worker_id]: event.target.value })} />
            <div className="coachpro-action-row">
              <button disabled={busyId === item.worker_id} className="coachpro-btn coachpro-btn--primary" onClick={() => onReview(item, true, notes[item.worker_id] ?? "")}>Setujui</button>
              <button disabled={busyId === item.worker_id} className="coachpro-btn coachpro-btn--muted" onClick={() => onReview(item, false, notes[item.worker_id] ?? "")}>Tolak</button>
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}

// ---- Daftar permintaan perubahan profil (diff + catatan + Setujui/Tolak) ----
function CoachProChangeRequests({ items, busyId, onReview }: {
  items: AdminChangeRequest[]; busyId: number | string | null;
  onReview: (item: AdminChangeRequest, approved: boolean, note: string) => void;
}) {
  const [notes, setNotes] = useState<Record<string, string>>({});
  if (!items.length) return <p className="coachpro-empty">Belum ada permintaan perubahan profil yang menunggu persetujuan.</p>;
  return (
    <div className="coachpro-record-list">
      {items.map(item => {
        const current: Record<string, ProfileChangeValue> = {
          nama: item.nama, kategori: item.kategori, kecamatan: item.kecamatan,
          kelurahan: item.kelurahan, kabupaten_kota: item.kabupaten_kota ?? null,
          tarif_harian: item.tarif_harian, deskripsi: item.deskripsi,
          jadwal_layanan: item.jadwal_layanan ?? null,
        };
        return (
          <article key={item.request_id} className="coachpro-record">
            <span className="coachpro-record-icon"><BriefcaseBusiness size={18} aria-hidden="true" /></span>
            <div className="coachpro-record-main">
              <strong>{item.nama}</strong>
              <ChangeDiff changes={item.changes} current={current} />
              <small>Pengaju: {item.requested_by_email ?? "—"} · Diajukan {dateTime(item.created_at)}</small>
            </div>
            <div className="coachpro-record-side">
              <span className="coachpro-status coachpro-status--pending">Menunggu persetujuan</span>
              <label className="coachpro-note-label" htmlFor={`change-note-${item.request_id}`}>Catatan (opsional)</label>
              <input id={`change-note-${item.request_id}`} className="coachpro-input" type="text" value={notes[item.request_id] ?? ""} maxLength={200} onChange={event => setNotes({ ...notes, [item.request_id]: event.target.value })} />
              <div className="coachpro-action-row">
                <button disabled={busyId === item.request_id} className="coachpro-btn coachpro-btn--primary" onClick={() => onReview(item, true, notes[item.request_id] ?? "")}>Setujui</button>
                <button disabled={busyId === item.request_id} className="coachpro-btn coachpro-btn--muted" onClick={() => onReview(item, false, notes[item.request_id] ?? "")}>Tolak</button>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}

// ---- Daftar listing pekerja (toggle Tersedia/Sibuk) ----
function CoachProWorkerList({ workers, busyId, onAvailability }: {
  workers: AdminWorker[]; busyId: number | string | null;
  onAvailability: (worker: AdminWorker) => void;
}) {
  if (!workers.length) return <p className="coachpro-empty">Belum ada profil Worker. Gunakan Input pekerja untuk menambahkan profil.</p>;
  return (
    <div className="coachpro-record-list">
      {workers.map(worker => (
        <article key={worker.worker_id} className="coachpro-record">
          <span className="coachpro-record-icon coachpro-record-avatar">{initials(worker.nama)}</span>
          <div className="coachpro-record-main">
            <strong>{worker.nama}</strong>
            <small>{worker.kategori} · {worker.contact_opens} kontak dibuka</small>
            {worker.login_email && <small>Email login · {worker.login_email}</small>}
          </div>
          <div className="coachpro-record-side">
            <span className={`coachpro-status ${worker.listing_active ? "coachpro-status--active" : "coachpro-status--pending"}`}>{worker.listing_active ? "Listing aktif" : "Disembunyikan"}</span>
            <div className="coachpro-action-row">
              {worker.account_email ? <span className="coachpro-linked">Akun · {worker.account_email}</span> : <small className="coachpro-muted">Belum ada akun tertaut</small>}
              {worker.listing_active && (
                <button className="coachpro-btn coachpro-btn--muted" disabled={busyId === worker.worker_id} onClick={() => onAvailability(worker)}>
                  {worker.is_available ? "Set Sibuk" : "Set Tersedia"}
                </button>
              )}
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}

// ---- Seksi Pengaturan: harga paket kredit ----
type CreditPackageRow = {
  id: string; nama_paket: string; jumlah_kredit: number; harga: number;
  harga_per_kontak: number; label: string | null; is_active: boolean;
};
type PackageDraft = { nama_paket: string; label: string; jumlah_kredit: string; harga: string };

function CoachProPackageSettings() {
  const [items, setItems] = useState<CreditPackageRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [drafts, setDrafts] = useState<Record<string, PackageDraft>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState("");
  const [saved, setSaved] = useState("");

  async function load() {
    setLoading(true); setError("");
    if (!supabase) { setError("Koneksi Supabase belum siap."); setLoading(false); return; }
    const { data, error: loadError } = await supabase
      .from("credit_packages")
      .select("id,nama_paket,jumlah_kredit,harga,harga_per_kontak,label,is_active")
      .order("harga");
    if (loadError) { setError("Daftar paket belum bisa dimuat. Coba lagi."); setLoading(false); return; }
    const rows = (data ?? []) as CreditPackageRow[];
    setItems(rows);
    setDrafts(Object.fromEntries(rows.map(row => [row.id, {
      nama_paket: row.nama_paket,
      label: row.label ?? "",
      jumlah_kredit: String(row.jumlah_kredit),
      harga: String(row.harga),
    }])));
    setLoading(false);
  }
  useEffect(() => { void load(); }, []);

  function setDraft(id: string, patch: Partial<PackageDraft>) {
    setDrafts(prev => ({ ...prev, [id]: { ...prev[id], ...patch } }));
    setSaved("");
  }
  function perKontak(draft: PackageDraft) {
    const harga = Number(draft.harga);
    const kredit = Number(draft.jumlah_kredit);
    if (!Number.isFinite(harga) || !Number.isFinite(kredit) || kredit <= 0 || harga <= 0) return "—";
    return money(Math.max(1, Math.round(harga / kredit)));
  }
  function isChanged(row: CreditPackageRow) {
    const d = drafts[row.id];
    if (!d) return false;
    return d.nama_paket.trim() !== row.nama_paket
      || d.label.trim() !== (row.label ?? "")
      || Number(d.jumlah_kredit) !== row.jumlah_kredit
      || Number(d.harga) !== row.harga;
  }

  async function save(row: CreditPackageRow) {
    const d = drafts[row.id];
    if (!d || !supabase) return;
    const harga = Number(d.harga);
    const kredit = Number(d.jumlah_kredit);
    if (!Number.isInteger(harga) || harga <= 0) { setActionError("Harga harus bilangan bulat lebih dari 0."); return; }
    if (!Number.isInteger(kredit) || kredit <= 0) { setActionError("Jumlah kredit harus bilangan bulat lebih dari 0."); return; }
    if (!d.nama_paket.trim()) { setActionError("Nama paket wajib diisi."); return; }
    setBusyId(row.id); setActionError(""); setSaved("");
    const { error: rpcError } = await supabase.rpc("admin_update_credit_package", {
      p_id: row.id, p_harga: harga, p_jumlah_kredit: kredit,
      p_nama_paket: d.nama_paket.trim(), p_label: d.label.trim() || null,
    });
    setBusyId(null);
    if (rpcError) { setActionError(rpcError.message || "Harga paket belum bisa disimpan."); return; }
    setSaved(`Paket ${d.nama_paket.trim()} disimpan. Berlaku untuk pembelian baru.`);
    void load();
  }

  return (
    <section className="coachpro-card" aria-labelledby="coachpro-packages-title">
      <div className="coachpro-card-head"><h2 id="coachpro-packages-title">Harga paket kredit</h2></div>
      <p className="coachpro-note">Harga dan jumlah kredit dipakai langsung oleh halaman beli kredit dan checkout (Midtrans). Perubahan berlaku untuk pembelian baru; order yang sudah dibuat tidak berubah.</p>
      {loading ? <p className="coachpro-loading" role="status">Memuat paket…</p> : error ? <p className="coachpro-error" role="alert">{error}</p> : items.length === 0 ? <p className="coachpro-empty">Belum ada paket kredit.</p> : (
        <div className="coachpro-record-list">
          {items.map(row => {
            const d = drafts[row.id] ?? { nama_paket: row.nama_paket, label: row.label ?? "", jumlah_kredit: String(row.jumlah_kredit), harga: String(row.harga) };
            return (
              <article key={row.id} className="coachpro-record">
                <span className="coachpro-record-icon"><CreditCard size={18} aria-hidden="true" /></span>
                <div className="coachpro-record-main">
                  <strong>{row.nama_paket}</strong>
                  <small>{row.jumlah_kredit} kredit · {money(row.harga)} · {money(row.harga_per_kontak)}/kontak</small>
                  <div className="coachpro-form" style={{ marginTop: 12 }}>
                    <label>Nama paket
                      <input className="coachpro-input" type="text" value={d.nama_paket} maxLength={100} disabled={busyId === row.id} onChange={event => setDraft(row.id, { nama_paket: event.target.value })} />
                    </label>
                    <label>Label
                      <input className="coachpro-input" type="text" value={d.label} maxLength={100} disabled={busyId === row.id} onChange={event => setDraft(row.id, { label: event.target.value })} placeholder="cth. Paling Hemat" />
                    </label>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                      <label>Jumlah kredit
                        <input className="coachpro-input" type="number" min={1} step={1} value={d.jumlah_kredit} disabled={busyId === row.id} onChange={event => setDraft(row.id, { jumlah_kredit: event.target.value })} />
                      </label>
                      <label>Harga (Rp)
                        <input className="coachpro-input" type="number" min={1} step={1} value={d.harga} disabled={busyId === row.id} onChange={event => setDraft(row.id, { harga: event.target.value })} />
                      </label>
                    </div>
                    <small>Harga per kontak (dihitung otomatis): <strong>{perKontak(d)}</strong></small>
                  </div>
                </div>
                <div className="coachpro-record-side">
                  <span className={`coachpro-status ${row.is_active ? "coachpro-status--active" : "coachpro-status--pending"}`}>{row.is_active ? "Aktif" : "Nonaktif"}</span>
                  <div className="coachpro-action-row">
                    <button className="coachpro-btn coachpro-btn--primary" disabled={busyId === row.id || !isChanged(row)} onClick={() => void save(row)}>
                      {busyId === row.id ? "Menyimpan…" : "Simpan"}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
      {actionError && <p className="coachpro-error" role="alert">{actionError}</p>}
      {saved && <p className="coachpro-success" role="status">{saved}</p>}
    </section>
  );
}
