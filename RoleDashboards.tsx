import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import type { User } from "@supabase/supabase-js";
import { Activity, BadgeCheck, Bell, BriefcaseBusiness, CircleHelp, CreditCard, LayoutDashboard, MessageCircle, Tags, Users, Wallet, X } from "lucide-react";
import { DashboardShell, type DashboardLink, type DashboardNavItem } from "./components/DashboardShell";
import { supabase } from "./lib/supabase";
import { imageAccept, imageError, imageExtensions } from "./lib/worker-intake";
import { triggerNotificationEmail } from "./lib/notifications";
import { WorkerListingConsent } from "./AdminWorkerInput";
import { claimRole, clearStoredRoleChoice, getStoredRoleChoice, useUserRole, type UserRole } from "./lib/roles";
import { RoleDenied, RolePicker } from "./components/RolePicker";
import { loadWilayah, emptyWilayah, wilayahKey, type WilayahData } from "./lib/wilayah";
import { loadJobCategories } from "./lib/job-categories";
import { describeServiceSchedule, emptyServiceSchedule, normalizeServiceSchedule, SERVICE_DAY_NAMES, serviceScheduleLines, type ServiceSchedule } from "./lib/service-schedule";

type PageKey = "overview" | "orders" | "contacts" | "claims" | "profile" | "workers" | "payments" | "categories";
type Purchase = { id?: string; order_id: string; buyer_email?: string; jumlah_kredit_dibeli: number; harga_total: number; status: string; payment_type?: string | null; paid_at?: string | null; created_at: string; snap_token?: string | null };
type BuyerSummary = { paid_revenue: number; paid_orders: number; contact_opens: number; pending_reports: number };
type Contact = { id: string; worker_id: number; no_wa_terbuka: string; unlocked_at: string; garansi_sampai: string; status: string; sudah_chat: boolean; worker_name?: string };
type Claim = { id: string; unlocked_id: string; alasan: string; bukti_chat?: string | null; status: string; created_at: string; resolved_at?: string | null; kredit_dikembalikan?: boolean; buyer_nama?: string | null; buyer_email?: string | null; buyer_no_wa?: string | null; worker_id?: number | null; worker_nama?: string | null; worker_kategori?: string | null; worker_kecamatan?: string | null; no_wa_terbuka?: string | null; unlocked_at?: string | null; garansi_sampai?: string | null };
type WorkerSummary = {
  worker_id: number; nama: string; kategori: string; kecamatan: string; kelurahan: string | null; tarif_harian: number;
  kabupaten_kota?: string | null;
  foto_profil_url: string | null; deskripsi: string | null; pengalaman_tahun: number | null; keahlian: string[] | null; portofolio: string | null;
  is_verified: boolean; is_available: boolean; listing_active: boolean;
  consent_recorded_at: string | null; consent_withdrawn_at: string | null;
  contact_opens: number; opens_last_30_days: number;
  jadwal_layanan?: ServiceSchedule | null;
};
type ProfileChangeValue = string | number | null | ServiceSchedule;
type PortfolioPhoto = { id: number; photo_url: string };
const PORTFOLIO_MAX = 5;
type AdminWorker = {
  worker_id: number; nama: string; kategori: string; is_available: boolean; listing_active: boolean;
  consent_recorded_at: string | null; consent_withdrawn_at: string | null;
  account_email: string | null; login_email: string | null; contact_opens: number;
};
type AdminSummary = { paid_revenue: number; paid_orders: number; pending_orders: number; pending_reports: number; active_workers: number; contact_opens_30d: number };
type PendingRegistration = {
  worker_id: number; nama: string; kategori: string; kecamatan: string; tarif_harian: number;
  no_wa: string; foto_profil_url: string | null; registered_email: string | null;
  registered_at: string; consent_recorded_at: string | null;
};
type ProfileChangeRequest = {
  request_id: string; worker_id: number; changes: Record<string, ProfileChangeValue>;
  status: string; review_note: string | null; created_at: string; reviewed_at: string | null;
};
type AdminChangeRequest = {
  request_id: string; worker_id: number; nama: string; kategori: string; kecamatan: string;
  kelurahan: string | null; kabupaten_kota?: string | null; tarif_harian: number; deskripsi: string | null;
  jadwal_layanan?: ServiceSchedule | null;
  requested_by_email: string | null; changes: Record<string, ProfileChangeValue>;
  created_at: string;
};
type AdminPurchaseCursor = { created_at: string; order_id: string } | null;
const ADMIN_PURCHASE_PAGE_SIZE = 25;

type AppNotification = { id: string; event: string; title: string; body: string; link: string | null; is_read: boolean; created_at: string };

function useNotifications(isAdmin = false) {
  const [items, setItems] = useState<AppNotification[]>([]);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const load = useCallback(async () => {
    if (!supabase) { setLoadError("Koneksi akun belum tersedia."); return; }
    try {
      const { data, error: loadIssue } = await supabase.rpc("list_notifications");
      if (loadIssue) throw loadIssue;
      setItems((data ?? []) as AppNotification[]);
      setLoadError("");
    } catch (loadIssue) {
      console.error("Gagal memuat notifikasi:", loadIssue);
      setLoadError(isAdmin ? "Notifikasi belum bisa dimuat. Terapkan migrasi notifikasi lalu coba lagi." : "Notifikasi belum bisa dimuat. Coba lagi atau hubungi admin.");
    }
  }, [isAdmin]);
  const markRead = useCallback(async (id: string) => {
    if (!supabase || !id) return;
    setBusyId(id);
    setActionError("");
    try {
      const { error: updateError } = await supabase.rpc("mark_notification_read", { p_notification_id: id });
      if (updateError) throw updateError;
      setItems(current => current.map(item => item.id === id ? { ...item, is_read: true } : item));
    } catch {
      setActionError("Notifikasi belum bisa ditandai dibaca. Coba lagi.");
    } finally { setBusyId(null); }
  }, []);
  return { items, error: loadError || actionError, loadError, actionError, busyId, load, markRead };
}

function NotificationList({ items, busyId, onMarkRead, error }: {
  items: AppNotification[]; busyId: number | string | null;
  onMarkRead: (id: string) => void; error: string;
}) {
  if (!items.length) return error ? <p className="dashboard-error" role="alert">{error}</p> : <Empty>Belum ada notifikasi.</Empty>;
  return <>
    {error && <p className="dashboard-error" role="alert">{error}</p>}
    <div className="dashboard-record-list">{items.map(item => <article className="dashboard-record" key={item.id}>
    <span className="dashboard-record-icon"><Bell size={18} aria-hidden="true" /></span>
    <div className="dashboard-record-main"><strong>{item.title}</strong><small>{item.body}</small><small>{date(item.created_at)}</small></div>
    <div className="dashboard-record-side"><span className={`dashboard-status ${item.is_read ? "status-active" : "status-pending"}`}>{item.is_read ? "Dibaca" : "Baru"}</span>{item.link && <a className="dashboard-mini-button" href={item.link}>Buka</a>}{!item.is_read && <button className="dashboard-mini-button" disabled={busyId === item.id} onClick={() => onMarkRead(item.id)}>Tandai dibaca</button>}</div>
    </article>)}</div>
  </>;
}

const buyerNav: DashboardNavItem[] = [
  { id: "overview", label: "Ringkasan", icon: LayoutDashboard },
  { id: "orders", label: "Order kredit", icon: CreditCard },
  { id: "contacts", label: "Kontak dibuka", icon: MessageCircle },
  { id: "claims", label: "Klaim garansi", icon: CircleHelp },
];
const BUYER_HISTORY_PAGE_SIZE = 25;
const workerNav: DashboardNavItem[] = [
  { id: "overview", label: "Ringkasan", icon: LayoutDashboard },
  { id: "profile", label: "Profil saya", icon: BriefcaseBusiness },
];
const adminNav: DashboardNavItem[] = [
  { id: "overview", label: "Ringkasan", icon: LayoutDashboard },
  { id: "payments", label: "Transaksi", icon: CreditCard },
  { id: "claims", label: "Klaim garansi", icon: CircleHelp },
  { id: "workers", label: "Pekerja", icon: Users },
  { id: "categories", label: "Kategori", icon: Tags },
];

function useSession() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (!supabase) { setLoading(false); return; }
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      const nextUser = session?.user ?? null;
      if (nextUser) {
        const stored = getStoredRoleChoice();
        if (stored) {
          clearStoredRoleChoice();
          void claimRole(stored).then(() => setUser(nextUser));
          setLoading(false);
          return;
        }
      }
      setUser(nextUser);
      setLoading(false);
    });
    return () => subscription.unsubscribe();
  }, []);
  return { user, loading };
}

function money(value: number) { return `Rp ${Number(value || 0).toLocaleString("id-ID")}`; }
function date(value?: string | null) { return value ? new Date(value).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" }) : "—"; }
function statusLabel(status: string) {
  const labels: Record<string, string> = { paid: "Lunas", pending: "Menunggu", failed: "Gagal", expired: "Kedaluwarsa", approved: "Disetujui", rejected: "Ditolak", active: "Aktif", reported: "Ditinjau", refunded: "Dikembalikan" };
  return labels[status] ?? status;
}
// Keluar lalu kembali ke beranda.
async function signOut() {
  if (!supabase) return;
  try { await supabase.auth.signOut(); } finally { window.location.replace("/"); }
}
function LoadingPanel() { return <div className="dashboard-state" role="status">Memuat data akun…</div>; }
function ErrorPanel({ children }: { children: string }) { return <p className="dashboard-error" role="alert">{children}</p>; }
function RoleLoadFailure({ error, onRetry }: { error: string; onRetry: () => void }) {
  return <div className="dashboard-rolepicker"><div><ErrorPanel>{error}</ErrorPanel><button type="button" className="dashboard-mini-button" onClick={onRetry}>Coba muat peran lagi</button></div></div>;
}
function Empty({ children }: { children: string }) { return <p className="dashboard-empty">{children}</p>; }
function Kpi({ label, value, note, icon: Icon }: { label: string; value: string | number; note: string; icon: DashboardNavItem["icon"] }) {
  return <article className="dashboard-kpi"><span className="dashboard-kpi-icon"><Icon size={18} /></span><p>{label}</p><strong>{value}</strong><small>{note}</small></article>;
}
function Panel({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return <section className="dashboard-panel"><div className="dashboard-panel-heading"><h2>{title}</h2>{action}</div>{children}</section>;
}
function ProfileHeaderCard({ email, roleLabel, balance, balanceLabel }: { email: string; roleLabel: string; balance?: string; balanceLabel?: string }) {
  const initials = email.split("@")[0].replace(/[^a-zA-Z0-9]/g, "").slice(0, 2).toUpperCase() || "R";
  return <section className="dashboard-profile-card" aria-label="Profil akun">
    <span className="dashboard-profile-avatar" aria-hidden="true">{initials}</span>
    <div className="dashboard-profile-copy"><strong title={email}>{email}</strong><small>{roleLabel}</small></div>
    {balance && <div className="dashboard-profile-balance"><strong>{balance}</strong><small>{balanceLabel ?? "Saldo"}</small></div>}
  </section>;
}
function SwitcherLinks({ user, role, current }: { user: User; role: UserRole | null; current: "buyer" | "worker" | "admin" }): DashboardLink[] {
  const links: DashboardLink[] = [];
  if (current !== "buyer" && role !== "worker") links.push({ href: "/akun", label: "Dashboard buyer" });
  if (current !== "worker" && (role === "worker" || role === "admin")) links.push({ href: "/pekerja", label: "Dashboard worker" });
  if (current !== "admin" && user.app_metadata?.role === "admin") links.push({ href: "/admin", label: "Dashboard admin" });
  return links;
}
function dashboardLayoutProps(user: User, current: "buyer" | "worker" | "admin", role: UserRole | null) {
  return { email: user.email ?? "", roleLinks: SwitcherLinks({ user, role, current }), onSignOut: signOut };
}

export function BuyerDashboard() {
  const { user, loading: sessionLoading } = useSession();
  const { role, loading: roleLoading, refresh: refreshRole, error: roleError } = useUserRole(user);
  useEffect(() => {
    if (!sessionLoading && !roleLoading && !user) window.location.replace("/masuk?next=" + encodeURIComponent("/akun"));
  }, [sessionLoading, roleLoading, user]);
  if (sessionLoading || roleLoading) return <LoadingPanel />;
  if (!user) return <LoadingPanel />;
  if (roleError) return <RoleLoadFailure error={roleError} onRetry={() => void refreshRole()} />;
  if (role === null) return <div className="dashboard-rolepicker"><RolePicker userEmail={user.email} onClaimed={() => void refreshRole()} /></div>;
  if (role !== "buyer" && role !== "admin") return <RoleDenied wanted="buyer" backHref="/pekerja" backLabel="Buka Ruang worker" />;
  return <BuyerAccount key={user.id} user={user} role={role} />;
}

function BuyerAccount({ user, role }: { user: User; role: UserRole }) {
  const [active, setActive] = useState<PageKey>("overview");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [dataLoaded, setDataLoaded] = useState(false);
  const [credits, setCredits] = useState(0);
  const [summary, setSummary] = useState<BuyerSummary | null>(null);
  const [orders, setOrders] = useState<Purchase[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [claims, setClaims] = useState<Claim[]>([]);
  const [historyPages, setHistoryPages] = useState({ orders: 1, contacts: 1, claims: 1 });
  const [historyHasMore, setHistoryHasMore] = useState({ orders: false, contacts: false, claims: false });
  const [historyBusy, setHistoryBusy] = useState(false);
  const [historyError, setHistoryError] = useState("");
  const [historyErrorKind, setHistoryErrorKind] = useState<"orders" | "contacts" | "claims" | null>(null);
  const [claimBusy, setClaimBusy] = useState(false);
  const notif = useNotifications(user.app_metadata?.role === "admin");
  const refresh = useCallback(async (showLoading = true) => {
    if (!supabase || !user) return false;
    if (showLoading) setLoading(true);
    setError("");
    try {
    const [balance, summaryResult, purchaseRows, contactRows, claimRows] = await Promise.all([
      supabase.rpc("get_buyer_balance"),
      supabase.rpc("buyer_dashboard_summary"),
      supabase.from("purchases").select("id,order_id,jumlah_kredit_dibeli,harga_total,status,payment_type,paid_at,created_at,snap_token").eq("buyer_id", user.id).order("created_at", { ascending: false }).order("order_id", { ascending: false }).range(0, BUYER_HISTORY_PAGE_SIZE - 1),
      supabase.from("unlocked_contacts").select("id,worker_id,no_wa_terbuka,unlocked_at,garansi_sampai,status,sudah_chat").eq("buyer_id", user.id).order("unlocked_at", { ascending: false }).order("id", { ascending: false }).range(0, BUYER_HISTORY_PAGE_SIZE - 1),
      supabase.from("buyer_reports").select("id,unlocked_id,alasan,bukti_chat,status,created_at,resolved_at,kredit_dikembalikan").eq("buyer_id", user.id).order("created_at", { ascending: false }).order("id", { ascending: false }).range(0, BUYER_HISTORY_PAGE_SIZE - 1),
    ]);
    const failed = balance.error ?? summaryResult.error ?? purchaseRows.error ?? contactRows.error ?? claimRows.error;
    if (failed) throw failed;
    {
      setCredits(Number(balance.data ?? 0));
      setSummary(((summaryResult.data ?? []) as BuyerSummary[])[0] ?? { paid_revenue: 0, paid_orders: 0, contact_opens: 0, pending_reports: 0 });
      setOrders((purchaseRows.data ?? []) as Purchase[]);
      setClaims((claimRows.data ?? []) as Claim[]);
      const rows = (contactRows.data ?? []) as Contact[];
      if (rows.length) {
        const { data: workerNames } = await supabase.from("workers_directory").select("id,nama").in("id", rows.map(row => row.worker_id));
        const names = new Map((workerNames ?? []).map(row => [Number(row.id), row.nama]));
        setContacts(rows.map(row => ({ ...row, worker_name: names.get(row.worker_id) ?? "Profil pekerja" })));
      } else setContacts([]);
      setHistoryPages({ orders: 1, contacts: 1, claims: 1 });
      setHistoryHasMore({ orders: (purchaseRows.data ?? []).length === BUYER_HISTORY_PAGE_SIZE, contacts: (contactRows.data ?? []).length === BUYER_HISTORY_PAGE_SIZE, claims: (claimRows.data ?? []).length === BUYER_HISTORY_PAGE_SIZE });
      setHistoryError(""); setHistoryErrorKind(null);
    }
    setDataLoaded(true);
    void notif.load();
    return true;
    } catch {
      setError("Data akun belum bisa dimuat. Muat ulang halaman atau hubungi admin.");
      return false;
    } finally { if (showLoading) setLoading(false); }
  }, [user]);
  useEffect(() => { void refresh(); }, [refresh]);
  useEffect(() => {
    const clientKey = import.meta.env.VITE_MIDTRANS_CLIENT_KEY?.trim();
    if (!clientKey || document.querySelector('script[data-rewang-snap="true"]')) return;
    const script = document.createElement("script");
    script.src = "https://app.sandbox.midtrans.com/snap/snap.js"; script.dataset.clientKey = clientKey; script.dataset.rewangSnap = "true"; script.async = true;
    document.body.appendChild(script);
  }, []);

  const openClaims = Number(summary?.pending_reports ?? 0);
  const paidTotal = Number(summary?.paid_revenue ?? 0);
  async function loadMoreHistory(kind: "orders" | "contacts" | "claims") {
    if (!supabase || historyBusy || !historyHasMore[kind]) return;
    setHistoryBusy(true); setHistoryError(""); setHistoryErrorKind(null);
    const nextPage = historyPages[kind] + 1;
    const from = (nextPage - 1) * BUYER_HISTORY_PAGE_SIZE;
    try {
      if (kind === "orders") {
        const { data, error: queryError } = await supabase.from("purchases").select("id,order_id,jumlah_kredit_dibeli,harga_total,status,payment_type,paid_at,created_at,snap_token").eq("buyer_id", user.id).order("created_at", { ascending: false }).order("order_id", { ascending: false }).range(from, from + BUYER_HISTORY_PAGE_SIZE - 1);
        if (queryError) throw queryError;
        const rows = (data ?? []) as Purchase[]; setOrders(current => [...current, ...rows]);
        setHistoryHasMore(current => ({ ...current, orders: rows.length === BUYER_HISTORY_PAGE_SIZE }));
      } else if (kind === "contacts") {
        const { data, error: queryError } = await supabase.from("unlocked_contacts").select("id,worker_id,no_wa_terbuka,unlocked_at,garansi_sampai,status,sudah_chat").eq("buyer_id", user.id).order("unlocked_at", { ascending: false }).order("id", { ascending: false }).range(from, from + BUYER_HISTORY_PAGE_SIZE - 1);
        if (queryError) throw queryError;
        const rows = (data ?? []) as Contact[];
        const { data: workerNames, error: namesError } = rows.length ? await supabase.from("workers_directory").select("id,nama").in("id", rows.map(row => row.worker_id)) : { data: [], error: null };
        if (namesError) throw namesError;
        const names = new Map((workerNames ?? []).map(row => [Number(row.id), row.nama]));
        setContacts(current => [...current, ...rows.map(row => ({ ...row, worker_name: names.get(row.worker_id) ?? "Profil pekerja" }))]);
        setHistoryHasMore(current => ({ ...current, contacts: rows.length === BUYER_HISTORY_PAGE_SIZE }));
      } else {
        const { data, error: queryError } = await supabase.from("buyer_reports").select("id,unlocked_id,alasan,bukti_chat,status,created_at,resolved_at,kredit_dikembalikan").eq("buyer_id", user.id).order("created_at", { ascending: false }).order("id", { ascending: false }).range(from, from + BUYER_HISTORY_PAGE_SIZE - 1);
        if (queryError) throw queryError;
        const rows = (data ?? []) as Claim[]; setClaims(current => [...current, ...rows]);
        setHistoryHasMore(current => ({ ...current, claims: rows.length === BUYER_HISTORY_PAGE_SIZE }));
      }
      setHistoryPages(current => ({ ...current, [kind]: nextPage }));
    } catch { setHistoryError("Riwayat belum bisa dimuat. Data yang sudah tampil tetap tersedia; coba lagi."); setHistoryErrorKind(kind); }
    finally { setHistoryBusy(false); }
  }
  const resume = (order: Purchase) => {
    if (!order.snap_token || !window.snap) { setError("Checkout belum tersedia. Muat ulang halaman beberapa saat lagi."); return; }
    window.snap.pay(order.snap_token, { onSuccess: () => void refresh(), onPending: () => void refresh(), onError: () => setError("Pembayaran gagal diproses."), onClose: () => void refresh() });
  };
  async function submitClaim(unlockedId: string, reason: string, evidence: string): Promise<ClaimSubmitResult> {
    if (!supabase) return { ok: false, message: "Klaim belum bisa dikirim. Coba lagi sebentar." };
    if (claimBusy) return { ok: false, message: "Tunggu hingga pengiriman klaim selesai." };
    setClaimBusy(true);
    try {
      const { error: submitError } = await supabase.rpc("submit_buyer_report", {
        p_unlocked_id: unlockedId, p_alasan: reason, p_bukti_chat: evidence.trim() || null,
      });
      if (submitError) return { ok: false, message: "Klaim belum dapat dikirim. Pastikan masa garansi masih berlaku dan belum ada klaim aktif." };
      setContacts(current => current.map(contact => contact.id === unlockedId ? { ...contact, status: "reported" } : contact));
      triggerNotificationEmail();
      const reloaded = await refresh(false);
      if (!reloaded) setError("Klaim sudah terkirim, tetapi riwayat belum bisa dimuat ulang. Periksa kembali sebelum mengirim klaim lain.");
      return { ok: true };
    } catch {
      return { ok: false, message: "Status pengiriman belum bisa dipastikan. Catatan Anda tetap tersedia. Muat ulang riwayat sebelum mencoba lagi." };
    } finally { setClaimBusy(false); }
  }
  return <DashboardShell {...dashboardLayoutProps(user, "buyer", role)} title="Akun buyer" subtitle="Saldo, pembelian kredit, dan kontak yang sudah Anda buka." active={active} items={buyerNav} onNavigate={id => setActive(id as PageKey)}>
    <div className="dashboard-page-heading"><div><span className="dashboard-kicker">AKUN USER</span><h2 tabIndex={-1}>{active === "overview" ? "Ringkasan akun" : buyerNav.find(item => item.id === active)?.label}</h2><p>Data akun Anda tersimpan bersama riwayat transaksi di RewangOS.</p></div><div className="dashboard-heading-actions"><a className="dashboard-outline" href="/">Cari pekerja</a><a className="dashboard-primary dashboard-primary--auto" href="/beli-kredit">Beli kredit</a></div></div>
    {error && <ErrorPanel>{error}</ErrorPanel>}{loading && <LoadingPanel />}
    {error && !dataLoaded && <button type="button" className="dashboard-mini-button is-muted" onClick={() => void refresh()}>Coba muat data akun lagi</button>}
    {active === "overview" && !loading && dataLoaded && <>
      <ProfileHeaderCard email={user.email ?? ""} roleLabel={role === "admin" ? "Admin" : "User"} balance={`${credits} kredit`} balanceLabel="Saldo kredit" />
      <div className="dashboard-kpi-grid">
        <Kpi label="Saldo kredit" value={`${credits} kredit`} note="Satu kredit membuka satu kontak" icon={Wallet} />
        <Kpi label="Order lunas" value={Number(summary?.paid_orders ?? 0)} note={`Total pembelian ${money(paidTotal)}`} icon={CreditCard} />
        <Kpi label="Kontak dibuka" value={Number(summary?.contact_opens ?? 0)} note="Total riwayat milik akun ini" icon={MessageCircle} />
        <Kpi label="Klaim menunggu" value={openClaims} note="Garansi kontak 24 jam" icon={CircleHelp} />
      </div>
      <Panel title="Order terbaru" action={<button className="dashboard-text-button" onClick={() => setActive("orders")}>Semua order</button>}>
        <PurchaseList orders={orders.slice(0, 5)} onResume={resume} />
      </Panel>
      <Panel title="Kontak terakhir" action={<button className="dashboard-text-button" onClick={() => setActive("contacts")}>Semua kontak</button>}>
        <ContactList contacts={contacts.slice(0, 4)} />
      </Panel>
      <Panel title="Notifikasi"><NotificationList items={notif.items} busyId={notif.busyId} onMarkRead={id => void notif.markRead(id)} error={notif.error} /></Panel>
    </>}
    {active === "orders" && !loading && dataLoaded && <Panel title="Riwayat order kredit"><PurchaseList orders={orders} onResume={resume} /><HistoryMore hasMore={historyHasMore.orders} busy={historyBusy} error={historyErrorKind === "orders" ? historyError : ""} onMore={() => void loadMoreHistory("orders")} /></Panel>}
    {active === "contacts" && !loading && dataLoaded && <Panel title="Kontak yang pernah dibuka"><ContactList contacts={contacts} /><HistoryMore hasMore={historyHasMore.contacts} busy={historyBusy} error={historyErrorKind === "contacts" ? historyError : ""} onMore={() => void loadMoreHistory("contacts")} /></Panel>}
    <div hidden={active !== "claims" || loading || !dataLoaded}><Panel title="Klaim garansi"><BuyerClaims claims={claims} contacts={contacts} busy={claimBusy} onSubmit={submitClaim} /><HistoryMore hasMore={historyHasMore.claims} busy={historyBusy} error={historyErrorKind === "claims" ? historyError : ""} onMore={() => void loadMoreHistory("claims")} /></Panel></div>
  </DashboardShell>;
}
function PurchaseList({ orders, onResume }: { orders: Purchase[]; onResume: (order: Purchase) => void }) {
  if (!orders.length) return <Empty>Belum ada order kredit di akun ini.</Empty>;
  return <div className="dashboard-record-list">{orders.map(order => <article className="dashboard-record" key={order.order_id}>
    <span className="dashboard-record-icon"><CreditCard size={18} aria-hidden="true" /></span>
    <div className="dashboard-record-main"><strong>{order.jumlah_kredit_dibeli} kredit <span>· {money(order.harga_total)}</span></strong><small title={order.order_id}>{order.order_id.length > 8 ? `…${order.order_id.slice(-8)}` : order.order_id} · {date(order.created_at)}</small></div>
    <div className="dashboard-record-side"><span className={`dashboard-status status-${order.status}`}>{statusLabel(order.status)}</span>{order.payment_type && <small>{order.payment_type}</small>}{order.status === "pending" && order.snap_token && <button className="dashboard-mini-button" onClick={() => onResume(order)}>Lanjut bayar</button>}</div>
  </article>)}</div>;
}
function ContactList({ contacts }: { contacts: Contact[] }) {
  if (!contacts.length) return <Empty>Kontak yang Anda buka akan tampil di sini.</Empty>;
  return <div className="dashboard-record-list">{contacts.map(contact => <article className="dashboard-record" key={contact.id}>
    <span className="dashboard-record-icon"><MessageCircle size={18} aria-hidden="true" /></span>
    <div className="dashboard-record-main"><strong>{contact.worker_name}</strong><small>Dibuka {date(contact.unlocked_at)} · Garansi sampai {date(contact.garansi_sampai)}</small></div>
    <div className="dashboard-record-side"><span className={`dashboard-status status-${contact.status}`}>{statusLabel(contact.status)}</span><a className="dashboard-mini-button" href={`https://wa.me/${contact.no_wa_terbuka.replace(/\D/g, "").replace(/^0/, "62")}`} target="_blank" rel="noopener noreferrer">Buka WhatsApp</a></div>
  </article>)}</div>;
}
function HistoryMore({ hasMore, busy, error, onMore }: { hasMore: boolean; busy: boolean; error: string; onMore: () => void }) {
  if (!hasMore && !error) return null;
  return <div className="dashboard-history-more">
    {error && <p className="dashboard-error" role="alert">{error}</p>}
    <button type="button" className="dashboard-mini-button is-muted" disabled={busy} onClick={onMore}>{busy ? "Memuat riwayat…" : error ? "Coba lagi" : "Muat riwayat berikutnya"}</button>
  </div>;
}
function ClaimTimeline({ claim }: { claim: Claim }) {
  const decided = claim.status === "approved" || claim.status === "rejected" || claim.status === "refunded";
  const steps = [
    { label: "Dikirim", note: date(claim.created_at), state: "done" },
    { label: "Ditinjau admin", note: claim.status === "pending" ? "Menunggu tinjauan" : "Selesai ditinjau", state: claim.status === "pending" ? "current" : "done" },
    { label: claim.status === "approved" ? "Disetujui" : claim.status === "rejected" ? "Ditolak" : claim.status === "refunded" ? "Dikembalikan" : "Keputusan", note: claim.resolved_at ? date(claim.resolved_at) : decided ? (claim.kredit_dikembalikan ? "1 kredit dikembalikan" : "Selesai") : "Menunggu keputusan", state: decided ? "done" : claim.status === "reported" ? "current" : "todo" },
  ];
  return <ol className="dashboard-claim-timeline" aria-label="Status klaim">
    {steps.map(step => <li key={step.label} className={`dashboard-claim-step is-${step.state}`}><span>{step.label}</span>{step.note && <small>{step.note}</small>}</li>)}
  </ol>;
}
function ClaimList({ claims }: { claims: Claim[] }) {
  if (!claims.length) return <Empty>Belum ada klaim garansi dari akun ini.</Empty>;
  return <div className="dashboard-record-list">{claims.map(claim => <article className="dashboard-record dashboard-record--with-timeline" key={claim.id}>
    <span className="dashboard-record-icon"><CircleHelp size={18} aria-hidden="true" /></span>
    <div className="dashboard-record-main"><strong>{claim.alasan.replaceAll("_", " ")}</strong><small>Dikirim {date(claim.created_at)}{claim.resolved_at ? ` · Diproses ${date(claim.resolved_at)}` : ""}</small></div>
    <div className="dashboard-record-side"><span className={`dashboard-status status-${claim.status}`}>{statusLabel(claim.status)}</span>{claim.kredit_dikembalikan && <small>1 kredit dikembalikan</small>}</div>
    <ClaimTimeline claim={claim} />
  </article>)}</div>;
}
type ClaimSubmitResult = { ok: boolean; message?: string };
function BuyerClaims({ claims, contacts, busy, onSubmit }: {
  claims: Claim[]; contacts: Contact[]; busy: boolean;
  onSubmit: (unlockedId: string, reason: string, evidence: string) => Promise<ClaimSubmitResult>;
}) {
  const [formFor, setFormFor] = useState<string | null>(null);
  const [reason, setReason] = useState("nomor_tidak_aktif");
  const [evidence, setEvidence] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const pending = useRef(false);
  const existing = new Set(claims.filter(claim => claim.status === "pending").map(claim => claim.unlocked_id));
  const eligible = contacts.filter(contact => contact.status === "active" && Date.now() <= Date.parse(contact.garansi_sampai) && !existing.has(contact.id));
  async function submit(event: FormEvent<HTMLFormElement>, unlockedId: string) {
    event.preventDefault();
    if (busy || pending.current) return;
    pending.current = true; setSubmitting(true); setSubmitError(""); setSubmitted(false);
    try {
      const result = await onSubmit(unlockedId, reason, evidence);
      if (result.ok) { setFormFor(null); setEvidence(""); setSubmitted(true); }
      else setSubmitError(result.message ?? "Klaim belum bisa dikirim. Catatan Anda tetap tersedia.");
    } catch {
      setSubmitError("Status pengiriman belum bisa dipastikan. Catatan Anda tetap tersedia. Periksa riwayat sebelum mencoba lagi.");
    } finally { pending.current = false; setSubmitting(false); }
  }
  return <>
    <ClaimList claims={claims} />
    {submitted && <p className="dashboard-success" role="status">Klaim terkirim untuk ditinjau admin.</p>}
    {eligible.length > 0 && <div className="dashboard-claim-entry"><h3>Laporkan masalah kontak</h3><p>Klaim tersedia sampai 24 jam setelah kontak dibuka. Admin meninjau laporan sebelum kredit dikembalikan.</p>{eligible.map(contact => <div className="dashboard-claim-contact" key={contact.id}><div><strong>{contact.worker_name}</strong><small>Garansi sampai {date(contact.garansi_sampai)}</small></div>{formFor === contact.id ? <form aria-busy={busy || submitting} onSubmit={event => void submit(event, contact.id)}><label>Alasan<select disabled={busy || submitting} value={reason} onChange={event => setReason(event.target.value)}><option value="nomor_tidak_aktif">Nomor tidak aktif</option><option value="pekerja_menolak">Pekerja menolak dihubungi</option><option value="nomor_salah">Nomor salah</option></select></label><label>Bukti atau catatan (opsional)<textarea disabled={busy || submitting} rows={3} maxLength={2000} value={evidence} onChange={event => setEvidence(event.target.value)} placeholder="Catatan singkat atau tautan bukti" /></label>{submitError && <p className="dashboard-error" role="alert">{submitError}</p>}<div className="dashboard-action-row"><button className="dashboard-mini-button" disabled={busy || submitting}>{busy || submitting ? "Mengirim klaim…" : "Kirim klaim"}</button><button type="button" disabled={busy || submitting} className="dashboard-mini-button is-muted" onClick={() => { setFormFor(null); setEvidence(""); setSubmitError(""); }}>Batal</button></div></form> : <button disabled={busy || submitting} className="dashboard-mini-button is-muted" onClick={() => { setFormFor(contact.id); setReason("nomor_tidak_aktif"); setEvidence(""); setSubmitError(""); setSubmitted(false); }}>Laporkan</button>}</div>)}</div>}
  </>;
}

const changeFieldLabels: Record<string, string> = { nama: "Nama", kategori: "Kategori", kecamatan: "Kecamatan", kelurahan: "Kelurahan", tarif_harian: "Tarif harian", deskripsi: "Deskripsi", kabupaten_kota: "Kabupaten/kota", jadwal_layanan: "Jadwal layanan" };
function changeValue(field: string, value: ProfileChangeValue | undefined) {
  if (value === null || value === undefined || value === "") return "—";
  if (field === "tarif_harian") return money(Number(value));
  if (field === "jadwal_layanan") return describeServiceSchedule(value);
  return String(value);
}
function ChangeDiff({ changes, current }: { changes: Record<string, ProfileChangeValue>; current: Record<string, ProfileChangeValue> }) {
  return <>{Object.entries(changes).map(([field, next]) => <small key={field}>{changeFieldLabels[field] ?? field}: {changeValue(field, current[field])} → {changeValue(field, next)}</small>)}</>;
}
function workerChangeValues(worker: WorkerSummary): Record<string, ProfileChangeValue> {
  return { nama: worker.nama, kategori: worker.kategori, kecamatan: worker.kecamatan, kelurahan: worker.kelurahan, kabupaten_kota: worker.kabupaten_kota ?? null, tarif_harian: worker.tarif_harian, deskripsi: worker.deskripsi, jadwal_layanan: worker.jadwal_layanan ?? null };
}
function ProfileChangeForm({ worker, busy, onSubmit }: {
  worker: WorkerSummary; busy: boolean;
  onSubmit: (changes: Record<string, ProfileChangeValue>) => void;
}) {
  const [nama, setNama] = useState(worker.nama);
  const [kategori, setKategori] = useState(worker.kategori);
  const [kecamatan, setKecamatan] = useState(worker.kecamatan);
  const [kelurahan, setKelurahan] = useState(worker.kelurahan ?? "");
  const [kabupaten, setKabupaten] = useState(worker.kabupaten_kota ?? "");
  const [wilayah, setWilayah] = useState<WilayahData>(emptyWilayah);
  const [wilayahLoading, setWilayahLoading] = useState(true);
  const [wilayahError, setWilayahError] = useState("");
  const [categories, setCategories] = useState<string[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  useEffect(() => {
    let active = true;
    loadWilayah(supabase).then(data => { if (active) { setWilayah(data); setWilayahLoading(false); } }).catch(() => { if (active) { setWilayahError("Data wilayah belum bisa dimuat. Muat ulang halaman."); setWilayahLoading(false); } });
    return () => { active = false; };
  }, []);
  useEffect(() => {
    let active = true;
    loadJobCategories(supabase).then(data => { if (active) { setCategories(data); setCategoriesLoading(false); } }).catch(() => { if (active) { setCategories([]); setCategoriesLoading(false); } });
    return () => { active = false; };
  }, []);
  const [tarif, setTarif] = useState(String(worker.tarif_harian));
  const [deskripsi, setDeskripsi] = useState(worker.deskripsi ?? "");
  const initialSchedule = normalizeServiceSchedule(worker.jadwal_layanan);
  const [scheduleEnabled, setScheduleEnabled] = useState(Boolean(initialSchedule));
  const [scheduleDays, setScheduleDays] = useState<ServiceSchedule>(initialSchedule ?? emptyServiceSchedule());
  const [formError, setFormError] = useState("");
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const changes: Record<string, ProfileChangeValue> = {};
    const cleanNama = nama.trim();
    if (cleanNama !== worker.nama) changes.nama = cleanNama;
    const cleanKategori = kategori.trim();
    if (cleanKategori !== worker.kategori) changes.kategori = cleanKategori;
    const cleanKecamatan = kecamatan.trim();
    if (cleanKecamatan !== worker.kecamatan) changes.kecamatan = cleanKecamatan;
    const cleanKabupaten = kabupaten.trim();
    if (cleanKabupaten !== (worker.kabupaten_kota ?? "")) changes.kabupaten_kota = cleanKabupaten;
    const cleanKelurahan = kelurahan.trim();
    if (cleanKelurahan !== (worker.kelurahan ?? "")) changes.kelurahan = cleanKelurahan;
    if ((cleanKecamatan !== worker.kecamatan || cleanKabupaten !== (worker.kabupaten_kota ?? "")) && !cleanKelurahan) { setFormError("Pilih kelurahan / desa untuk wilayah baru."); return; }
    const tarifValue = Number.parseInt(tarif, 10);
    if (!Number.isFinite(tarifValue) || tarifValue < 1) { setFormError("Tarif harian harus berupa angka minimal Rp 1."); return; }
    if (tarifValue !== worker.tarif_harian) changes.tarif_harian = tarifValue;
    const cleanDeskripsi = deskripsi.trim();
    if (cleanDeskripsi !== (worker.deskripsi ?? "")) changes.deskripsi = cleanDeskripsi || null;
    if (scheduleEnabled) {
      for (const day of scheduleDays.days) {
        if (!day.closed && (!day.start || !day.end || day.start >= day.end)) {
          setFormError(`Jam layanan ${SERVICE_DAY_NAMES[day.day - 1]} harus lengkap dan jam selesai setelah jam mulai.`);
          return;
        }
      }
    }
    const nextSchedule = scheduleEnabled ? scheduleDays : null;
    if (JSON.stringify(nextSchedule) !== JSON.stringify(initialSchedule)) changes.jadwal_layanan = nextSchedule;
    if (!Object.keys(changes).length) { setFormError("Tidak ada perubahan yang diajukan."); return; }
    setFormError("");
    onSubmit(changes);
  }
  return <form className="dashboard-change-form" onSubmit={submit}>
    {formError && <p className="dashboard-error" role="alert">{formError}</p>}
    <p>Perubahan tidak langsung tampil: admin meninjau dulu, dan profil berubah setelah disetujui. Ketersediaan (Tersedia/Sibuk) tetap bisa diubah langsung tanpa antrean.</p>
    <label>Nama tampilan<input type="text" value={nama} maxLength={120} onChange={event => setNama(event.target.value)} /></label>
    <label>Kategori<select value={kategori} disabled={categoriesLoading} onChange={event => setKategori(event.target.value)}><option value="">{categoriesLoading ? "Memuat kategori…" : "Pilih kategori"}</option>{(categories.includes(kategori) || !kategori ? categories : [kategori, ...categories]).map(value => <option key={value} value={value}>{value}</option>)}</select></label>
    <label>Kecamatan<select value={kabupaten && kecamatan ? wilayahKey(kabupaten, kecamatan) : ""} disabled={wilayahLoading} onChange={event => { const [kab, kec] = event.target.value.split("::"); const nextKecamatan = kec ?? ""; const nextKabupaten = kab ?? ""; if (nextKecamatan !== kecamatan || nextKabupaten !== kabupaten) { setKecamatan(nextKecamatan); setKabupaten(nextKabupaten); setKelurahan(""); } }}><option value="">{wilayahLoading ? "Memuat wilayah…" : "Pilih kecamatan"}</option>{Object.entries(wilayah.kecamatanByKabupaten).map(([kabupaten, kecamatanList]) => <optgroup key={kabupaten} label={kabupaten}>{kecamatanList.map(value => <option key={wilayahKey(kabupaten, value)} value={wilayahKey(kabupaten, value)}>{value}</option>)}</optgroup>)}</select></label>
    <label>Kelurahan<select value={kelurahan} disabled={wilayahLoading || !kecamatan} onChange={event => setKelurahan(event.target.value)}><option value="">{wilayahLoading ? "Memuat wilayah…" : "Pilih kelurahan / desa"}</option>{(wilayah.kelurahanByKecamatan[wilayahKey(kabupaten, kecamatan)] ?? []).map(value => <option key={value} value={value}>{value}</option>)}</select></label>
    {wilayahError && <p className="dashboard-error" role="alert">{wilayahError}</p>}
    <label>Tarif harian (Rp)<input type="number" min={1} step={1} value={tarif} onChange={event => setTarif(event.target.value)} /></label>
    <label className="dashboard-change-form-wide">Deskripsi (opsional)<textarea rows={3} maxLength={200} value={deskripsi} onChange={event => setDeskripsi(event.target.value)} placeholder="Deskripsi singkat profil" /></label>
    <fieldset className="dashboard-change-form-wide min-w-0">
      <legend className="mb-2 text-sm font-semibold">Jadwal layanan (WIB)</legend>
      <label className="mb-3 flex items-center gap-2 text-sm"><input type="checkbox" checked={scheduleEnabled} onChange={event => setScheduleEnabled(event.target.checked)} /> Atur jadwal mingguan</label>
      {scheduleEnabled ? <div className="space-y-2">{scheduleDays.days.map((day, index) => <div key={day.day} className="grid grid-cols-2 items-center gap-2 rounded-lg border border-[var(--line)] p-2">
        <strong className="text-sm">{SERVICE_DAY_NAMES[index]}</strong>
        <label className="flex items-center gap-1 text-xs"><input type="checkbox" checked={day.closed} onChange={event => setScheduleDays(current => ({ ...current, days: current.days.map(item => item.day === day.day ? { day: item.day, closed: event.target.checked, start: event.target.checked ? null : item.start ?? "08:00", end: event.target.checked ? null : item.end ?? "17:00" } : item) }))} /> Tutup</label>
        <label className="min-w-0 text-xs">Mulai<input aria-label={`${SERVICE_DAY_NAMES[index]} jam mulai`} className="mt-1 w-full rounded border border-[var(--line)] bg-[var(--surface)] px-2 py-1.5 text-sm" type="time" value={day.start ?? ""} disabled={day.closed} onChange={event => setScheduleDays(current => ({ ...current, days: current.days.map(item => item.day === day.day ? { ...item, start: event.target.value || null } : item) }))} /></label>
        <label className="min-w-0 text-xs">Selesai<input aria-label={`${SERVICE_DAY_NAMES[index]} jam selesai`} className="mt-1 w-full rounded border border-[var(--line)] bg-[var(--surface)] px-2 py-1.5 text-sm" type="time" value={day.end ?? ""} disabled={day.closed} onChange={event => setScheduleDays(current => ({ ...current, days: current.days.map(item => item.day === day.day ? { ...item, end: event.target.value || null } : item) }))} /></label>
      </div>)}</div> : <p className="text-xs text-[var(--muted)]">Jadwal yang sudah tersimpan akan dihapus setelah admin menyetujui perubahan.</p>}
      <p className="mt-2 text-xs text-[var(--muted)]">Jadwal ini merupakan informasi dari Anda dan bukan konfirmasi booking.</p>
    </fieldset>
    <div className="dashboard-action-row"><button className="dashboard-mini-button" disabled={busy}>Ajukan perubahan</button></div>
  </form>;
}

export function WorkerDashboard() {
  const { user, loading: sessionLoading } = useSession();
  const { role, loading: roleLoading, refresh: refreshRole, error: roleError } = useUserRole(user);
  useEffect(() => {
    if (!sessionLoading && !roleLoading && !user) window.location.replace("/masuk?next=" + encodeURIComponent("/pekerja"));
  }, [sessionLoading, roleLoading, user]);
  if (sessionLoading || roleLoading) return <LoadingPanel />;
  if (!user) return <LoadingPanel />;
  if (roleError) return <RoleLoadFailure error={roleError} onRetry={() => void refreshRole()} />;
  if (role === null) return <div className="dashboard-rolepicker"><RolePicker userEmail={user.email} onClaimed={() => void refreshRole()} /></div>;
  if (role !== "worker" && role !== "admin") return <RoleDenied wanted="worker" backHref="/akun" backLabel="Buka Dashboard buyer" />;
  return <WorkerAccount key={user.id} user={user} role={role} />;
}

function WorkerAccount({ user, role }: { user: User; role: UserRole }) {
  const [active, setActive] = useState<PageKey>("overview");
  const [worker, setWorker] = useState<WorkerSummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [changeRequests, setChangeRequests] = useState<ProfileChangeRequest[]>([]);
  const [changeError, setChangeError] = useState("");
  const [changeBusy, setChangeBusy] = useState(false);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState("");
  const [photoBusy, setPhotoBusy] = useState(false);
  const [portfolio, setPortfolio] = useState<PortfolioPhoto[]>([]);
  const [portfolioFile, setPortfolioFile] = useState<File | null>(null);
  const [portfolioPreview, setPortfolioPreview] = useState("");
  const [portfolioBusy, setPortfolioBusy] = useState(false);
  const [portfolioDeleteId, setPortfolioDeleteId] = useState<number | null>(null);
  const notif = useNotifications(user.app_metadata?.role === "admin");
  const refresh = useCallback(async () => {
    if (!supabase || !user) return;
    setLoading(true); setError("");
    try {
      // Penautan otomatis: akun ditautkan ke profil worker yang didaftarkan
      // akun ini sendiri, atau yang dicatat admin dengan email login ini.
      const { error: linkError } = await supabase.rpc("link_worker_account");
      if (linkError) throw linkError;
      const { data, error: loadError } = await supabase.rpc("worker_dashboard");
      if (loadError) throw loadError;
      const loadedWorker = ((data ?? []) as WorkerSummary[])[0] ?? null;
      setWorker(loadedWorker);
      if (loadedWorker) void loadPortfolio(loadedWorker.worker_id);
      try {
        const { data: changeRows, error: changeLoadError } = await supabase.rpc("worker_my_change_requests");
        if (changeLoadError) throw changeLoadError;
        setChangeRequests((changeRows ?? []) as ProfileChangeRequest[]); setChangeError("");
      } catch (changeLoadError) {
        console.error("Gagal memuat pengajuan perubahan profil:", changeLoadError);
        setChangeError("Pengajuan perubahan profil belum bisa dimuat. Coba lagi atau hubungi admin.");
      }
      void notif.load();
      return true;
    } catch {
      setError("Profil worker belum dapat dimuat. Periksa koneksi, lalu coba lagi.");
      return false;
    } finally { setLoading(false); }
  }, [user]);
  useEffect(() => { void refresh(); }, [refresh]);
  async function toggleAvailability() {
    if (!supabase || !worker || busy) return;
    setBusy(true); setMessage(""); setError("");
    try {
      const { error: updateError } = await supabase.rpc("worker_set_availability", { p_is_available: !worker.is_available });
      if (updateError) throw updateError;
      setWorker(current => current ? { ...current, is_available: !current.is_available } : current);
      setMessage("Ketersediaan berhasil diperbarui.");
    } catch (updateError) {
      const detail = updateError && typeof updateError === "object" && "message" in updateError ? String(updateError.message) : "";
      setError(detail.includes("consent") ? "Ketersediaan aktif setelah listing dan izin tampil disetujui admin." : "Status ketersediaan belum bisa diubah. Coba lagi.");
    } finally { setBusy(false); }
  }
  async function submitChangeRequest(changes: Record<string, ProfileChangeValue>) {
    if (!supabase || !worker || changeBusy) return;
    setChangeBusy(true); setMessage(""); setError("");
    try {
      const { error: submitError } = await supabase.rpc("worker_request_profile_change", { p_worker_id: worker.worker_id, p_changes: changes });
      if (submitError) throw submitError;
      triggerNotificationEmail(); setMessage("Pengajuan perubahan terkirim. Profil berubah setelah admin menyetujui.");
      await refresh();
    } catch (submitError) {
      const detail = submitError && typeof submitError === "object" && "message" in submitError ? String(submitError.message) : "";
      setError(detail.includes("already pending") ? "Masih ada pengajuan yang menunggu persetujuan admin." : detail.includes("No changes") ? "Tidak ada perubahan yang diajukan." : "Pengajuan perubahan belum dapat dikirim. Coba lagi.");
    } finally { setChangeBusy(false); }
  }
  // Foto profil: ganti langsung dari dashboard, tampil seketika tanpa
  // persetujuan admin (keputusan founder 4 Des 2026). Foto baru diunggah ke
  // bucket worker-public-media, lalu RPC worker_update_photo memvalidasi
  // URL-nya (folder milik akun sendiri, file profil) dan menerapkannya.
  async function updatePhoto() {
    if (!supabase || !worker || !photoFile || photoBusy) return;
    const issue = imageError(photoFile);
    if (issue) { setError(issue); return; }
    setPhotoBusy(true); setMessage(""); setError("");
    const path = `${user.id}/${crypto.randomUUID()}/profil.${imageExtensions[photoFile.type]}`;
    try {
      const { error: uploadError } = await supabase.storage.from("worker-public-media").upload(path, photoFile, { contentType: photoFile.type });
      if (uploadError) throw new Error("Foto belum bisa diunggah. Coba lagi.");
      const photoUrl = supabase.storage.from("worker-public-media").getPublicUrl(path).data.publicUrl;
      const { error: saveError } = await supabase.rpc("worker_update_photo", { p_worker_id: worker.worker_id, p_photo_url: photoUrl });
      if (saveError) {
        await supabase.storage.from("worker-public-media").remove([path]);
        throw new Error("Foto belum bisa disimpan. Coba lagi.");
      }
      setWorker(current => current ? { ...current, foto_profil_url: photoUrl } : current);
      if (photoPreview) URL.revokeObjectURL(photoPreview);
      setPhotoFile(null); setPhotoPreview("");
      setMessage("Foto profil berhasil diperbarui dan sudah tampil di direktori.");
    } catch (photoError) {
      setError(photoError instanceof Error ? photoError.message : "Foto belum bisa diperbarui. Coba lagi.");
    } finally { setPhotoBusy(false); }
  }
  // Foto hasil pekerjaan: maksimal 5 foto, tampil di profil publik langsung
  // tanpa persetujuan admin (mengikuti keputusan foto profil 4 Des 2026).
  // Alur sama seperti foto profil: unggah ke bucket worker-public-media,
  // lalu RPC memvalidasi URL-nya dan mencatat/menghapus barisnya.
  async function loadPortfolio(workerId: number) {
    if (!supabase) return;
    try {
      const { data, error } = await supabase.from("worker_portfolio_photos").select("id, photo_url").eq("worker_id", workerId).order("created_at", { ascending: true });
      if (error) throw error;
      setPortfolio((data ?? []) as PortfolioPhoto[]);
    } catch {
      setPortfolio([]);
    }
  }
  async function addPortfolioPhoto() {
    if (!supabase || !worker || !portfolioFile || portfolioBusy) return;
    if (portfolio.length >= PORTFOLIO_MAX) { setError(`Maksimal ${PORTFOLIO_MAX} foto hasil pekerjaan.`); return; }
    const issue = imageError(portfolioFile);
    if (issue) { setError(issue); return; }
    setPortfolioBusy(true); setMessage(""); setError("");
    const path = `${user.id}/${crypto.randomUUID()}/portofolio.${imageExtensions[portfolioFile.type]}`;
    try {
      const { error: uploadError } = await supabase.storage.from("worker-public-media").upload(path, portfolioFile, { contentType: portfolioFile.type });
      if (uploadError) throw new Error("Foto belum bisa diunggah. Coba lagi.");
      const photoUrl = supabase.storage.from("worker-public-media").getPublicUrl(path).data.publicUrl;
      const { data: newId, error: saveError } = await supabase.rpc("worker_add_portfolio_photo", { p_worker_id: worker.worker_id, p_photo_url: photoUrl });
      if (saveError) {
        await supabase.storage.from("worker-public-media").remove([path]);
        const detail = saveError.message ?? "";
        throw new Error(detail.includes("Maksimal") ? `Maksimal ${PORTFOLIO_MAX} foto hasil pekerjaan.` : "Foto belum bisa disimpan. Coba lagi.");
      }
      setPortfolio(current => [...current, { id: Number(newId), photo_url: photoUrl }]);
      if (portfolioPreview) URL.revokeObjectURL(portfolioPreview);
      setPortfolioFile(null); setPortfolioPreview("");
      setMessage("Foto hasil pekerjaan berhasil ditambahkan dan sudah tampil di profil.");
    } catch (photoError) {
      setError(photoError instanceof Error ? photoError.message : "Foto belum bisa ditambahkan. Coba lagi.");
    } finally { setPortfolioBusy(false); }
  }
  async function deletePortfolioPhoto(photo: PortfolioPhoto) {
    if (!supabase || !worker || portfolioDeleteId !== null) return;
    setPortfolioDeleteId(photo.id); setMessage(""); setError("");
    try {
      const { error } = await supabase.rpc("worker_delete_portfolio_photo", { p_photo_id: photo.id });
      if (error) throw new Error("Foto belum bisa dihapus. Coba lagi.");
      const path = photo.photo_url.split("/worker-public-media/")[1];
      if (path) await supabase.storage.from("worker-public-media").remove([path]);
      setPortfolio(current => current.filter(p => p.id !== photo.id));
      setMessage("Foto hasil pekerjaan dihapus.");
    } catch (photoError) {
      setError(photoError instanceof Error ? photoError.message : "Foto belum bisa dihapus. Coba lagi.");
    } finally { setPortfolioDeleteId(null); }
  }
  const pendingChange = changeRequests.find(request => request.status === "pending") ?? null;
  return <DashboardShell {...dashboardLayoutProps(user, "worker", role)} title="Ruang worker" subtitle="Status listing dan ketersediaan profil Anda." active={active} items={workerNav} onNavigate={id => setActive(id as PageKey)}>
    <div className="dashboard-page-heading"><div><span className="dashboard-kicker">RUANG WORKER</span><h2 tabIndex={-1}>{active === "overview" ? "Ringkasan profil" : "Profil saya"}</h2><p>Kelola ketersediaan dan lihat ringkasan kontak profil Anda.</p></div><a className="dashboard-outline" href="/">Lihat direktori</a></div>
    {message && <p className="dashboard-success" role="status">{message}</p>}{error && <ErrorPanel>{error}</ErrorPanel>}{loading && <LoadingPanel />}
    {error && !worker && <button type="button" className="dashboard-mini-button is-muted" onClick={() => void refresh()}>Coba muat profil lagi</button>}
    {!loading && !error && !worker && <section className="dashboard-panel dashboard-invitation"><span className="dashboard-kicker">AKSES WORKER</span><h2>Profil belum terhubung</h2><p>Akun ini belum tertaut ke profil worker. Pastikan Anda masuk dengan email yang sama dengan yang dipakai saat mendaftar, atau yang dicatat admin saat mendaftarkan Anda.</p><p>Jika email sudah benar, hubungi admin.</p></section>}
    {!loading && worker && active === "overview" && <>
      <section className="worker-profile-banner">{worker.foto_profil_url ? <img className="worker-avatar worker-avatar--photo" src={worker.foto_profil_url} alt={`Foto ${worker.nama}`} /> : <div className="worker-avatar">{worker.nama.split(/\s+/).slice(0,2).map(part => part[0]).join("").toUpperCase()}</div>}<div className="worker-banner-copy"><span className="dashboard-kicker">PROFIL DIREKTORI</span><h2>{worker.nama}</h2><p>{worker.kategori} · {worker.kecamatan} · {money(worker.tarif_harian)} / hari</p><small>{user.email}</small></div><span className={`dashboard-status ${worker.listing_active ? "status-active" : "status-pending"}`}>{worker.listing_active ? "Tampil di direktori" : "Belum tampil"}</span></section>
      <div className="dashboard-kpi-grid dashboard-kpi-grid--worker">
        <Kpi label="Kontak dibuka" value={worker.contact_opens} note="Total profil Anda dibuka" icon={MessageCircle} />
        <Kpi label="30 hari terakhir" value={worker.opens_last_30_days} note="Kontak dibuka dalam periode ini" icon={Activity} />
      <Kpi label="Verifikasi" value={worker.is_verified ? "Diverifikasi admin" : "Belum diverifikasi"} note="Status persetujuan profil" icon={BadgeCheck} />
      </div>
      <Panel title="Ketersediaan"><div className="availability-control"><div><strong>{worker.is_available ? "Tersedia" : "Sibuk"}</strong><p>{worker.is_available ? "Profil Anda siap menerima pertanyaan lewat WhatsApp." : "Profil tetap tampil, tetapi status memberi tahu bahwa Anda sedang tidak tersedia."}</p></div><button className={worker.is_available ? "dashboard-toggle is-on" : "dashboard-toggle"} role="switch" aria-checked={worker.is_available} aria-label="Ketersediaan kerja" disabled={busy || !worker.listing_active || !worker.consent_recorded_at || Boolean(worker.consent_withdrawn_at)} onClick={() => void toggleAvailability()}><span /></button></div></Panel>
      <Panel title="Izin dan listing"><div className="dashboard-record-list"><div className="dashboard-record"><span className="dashboard-record-icon"><BadgeCheck size={18} aria-hidden="true" /></span><div className="dashboard-record-main"><strong>Formulir persetujuan</strong><small>{worker.consent_withdrawn_at ? `Izin ditarik · ${date(worker.consent_withdrawn_at)}` : worker.consent_recorded_at ? `Tercatat · ${date(worker.consent_recorded_at)}` : "Belum tercatat"}</small></div><span className={`dashboard-status ${worker.consent_withdrawn_at || !worker.consent_recorded_at ? "status-pending" : "status-active"}`}>{worker.consent_withdrawn_at ? "Izin ditarik" : worker.consent_recorded_at ? "Aktif" : "Perlu ditinjau"}</span></div></div></Panel>
    </>}
    {!loading && worker && active === "overview" && <Panel title="Notifikasi"><NotificationList items={notif.items} busyId={notif.busyId} onMarkRead={id => void notif.markRead(id)} error={notif.error} /></Panel>}
    {!loading && worker && active === "profile" && <><Panel title="Pratinjau profil"><div className="worker-preview">{worker.foto_profil_url ? <img className="worker-preview-avatar" src={worker.foto_profil_url} alt={`Foto ${worker.nama}`} /> : <span className="worker-preview-avatar">{worker.nama.split(/\s+/).slice(0,2).map(part => part[0]).join("").toUpperCase()}</span>}<div><h3>{worker.nama}</h3><p>{worker.kategori} · {worker.kecamatan}{worker.kabupaten_kota ? ` · ${worker.kabupaten_kota}` : ""}</p><strong>{money(worker.tarif_harian)} / hari{worker.pengalaman_tahun ? ` · ${worker.pengalaman_tahun} tahun pengalaman` : ""}</strong>{worker.deskripsi && <p>{worker.deskripsi}</p>}{Boolean(worker.keahlian?.length) && <div className="worker-skill-list">{worker.keahlian?.map(skill => <span key={skill}>{skill}</span>)}</div>}{worker.portofolio && <p className="worker-preview-note">Portofolio: {worker.portofolio}</p>}<p className="worker-preview-note">{worker.jadwal_layanan ? serviceScheduleLines(worker.jadwal_layanan).join(" · ") : "Jadwal layanan belum diatur."}</p><p className="worker-preview-note">Foto profil dan foto hasil pekerjaan bisa diatur langsung lewat panel di bawah dan tampil seketika. Perubahan biodata dan jadwal diajukan lewat formulir di bawah dan berlaku setelah disetujui admin.</p></div></div></Panel><Panel title="Foto profil"><div className="worker-preview">{photoPreview ? <img className="worker-preview-avatar" src={photoPreview} alt="Pratinjau foto baru" /> : worker.foto_profil_url ? <img className="worker-preview-avatar" src={worker.foto_profil_url} alt={`Foto ${worker.nama}`} /> : <span className="worker-preview-avatar">{worker.nama.split(/\s+/).slice(0,2).map(part => part[0]).join("").toUpperCase()}</span>}<div><p>Foto baru langsung tampil di direktori tanpa menunggu persetujuan admin. JPG, PNG, atau WebP, maksimal 5 MB.</p><label className="dashboard-mini-button">Pilih foto baru<input type="file" accept={imageAccept} hidden onChange={event => { const file = event.target.files?.[0]; event.target.value = ""; if (!file) return; const issue = imageError(file); if (issue) { setError(issue); return; } if (photoPreview) URL.revokeObjectURL(photoPreview); setPhotoFile(file); setPhotoPreview(URL.createObjectURL(file)); setError(""); }} /></label>{photoFile && <p>{photoFile.name}</p>}<div className="dashboard-action-row"><button className="dashboard-mini-button" disabled={photoBusy || !photoFile} onClick={() => void updatePhoto()}>Simpan foto</button>{photoFile && <button className="dashboard-mini-button is-muted" disabled={photoBusy} onClick={() => { if (photoPreview) URL.revokeObjectURL(photoPreview); setPhotoFile(null); setPhotoPreview(""); }}>Batal</button>}</div></div></div></Panel><Panel title="Foto hasil pekerjaan"><div><p>Foto hasil pekerjaan Anda, tampil di profil publik. Maksimal {PORTFOLIO_MAX} foto. Foto baru langsung tampil tanpa menunggu persetujuan admin. JPG, PNG, atau WebP, maksimal 5 MB.</p><div className="portfolio-grid">{portfolio.map(photo => <figure key={photo.id} className="portfolio-item"><img src={photo.photo_url} alt="Foto hasil pekerjaan" loading="lazy" /><button type="button" className="portfolio-delete" disabled={portfolioDeleteId !== null} onClick={() => void deletePortfolioPhoto(photo)} aria-label="Hapus foto"><X size={14}/></button></figure>)}{portfolioPreview && <figure className="portfolio-item portfolio-item--preview"><img src={portfolioPreview} alt="Pratinjau foto baru" /><span>Pratinjau</span></figure>}</div>{portfolio.length < PORTFOLIO_MAX ? <><label className="dashboard-mini-button">Tambah foto<input type="file" accept={imageAccept} hidden onChange={event => { const file = event.target.files?.[0]; event.target.value = ""; if (!file) return; const issue = imageError(file); if (issue) { setError(issue); return; } if (portfolioPreview) URL.revokeObjectURL(portfolioPreview); setPortfolioFile(file); setPortfolioPreview(URL.createObjectURL(file)); setError(""); }} /></label>{portfolioFile && <p>{portfolioFile.name}</p>}<div className="dashboard-action-row"><button className="dashboard-mini-button" disabled={portfolioBusy || !portfolioFile} onClick={() => void addPortfolioPhoto()}>Simpan foto</button>{portfolioFile && <button className="dashboard-mini-button is-muted" disabled={portfolioBusy} onClick={() => { if (portfolioPreview) URL.revokeObjectURL(portfolioPreview); setPortfolioFile(null); setPortfolioPreview(""); }}>Batal</button>}</div></> : <p>Anda sudah memasang {PORTFOLIO_MAX} foto (maksimal). Hapus salah satu untuk menambah yang baru.</p>}</div></Panel><Panel title="Ajukan perubahan profil">{changeError ? <ErrorPanel>{changeError}</ErrorPanel> : pendingChange ? <div className="dashboard-record-list"><article className="dashboard-record"><span className="dashboard-record-icon"><BriefcaseBusiness size={18} aria-hidden="true" /></span><div className="dashboard-record-main"><strong>Pengajuan menunggu persetujuan</strong><ChangeDiff changes={pendingChange.changes} current={workerChangeValues(worker)} /><small>Diajukan {date(pendingChange.created_at)}</small></div><div className="dashboard-record-side"><span className="dashboard-status status-pending">Menunggu persetujuan</span></div></article></div> : <ProfileChangeForm key={`${worker.worker_id}-${worker.nama}-${worker.kategori}-${worker.kecamatan}-${worker.kelurahan ?? ""}-${worker.kabupaten_kota ?? ""}-${worker.tarif_harian}-${worker.deskripsi ?? ""}-${JSON.stringify(worker.jadwal_layanan)}`} worker={worker} busy={changeBusy} onSubmit={changes => void submitChangeRequest(changes)} />}</Panel></>}
  </DashboardShell>;
}


type JobCategoryRow = { id: number; nama: string; is_active: boolean; worker_count: number };

function CategoriesPanel() {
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
    setLoading(true);
    setError("");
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

  return <>
    <Panel title="Kategori pekerjaan">
      <p>Nama kategori dipakai di formulir input pekerja, form ubah profil, dan filter direktori. Mengubah nama ikut mengubah pekerja di kategori itu. Kategori yang masih dipakai pekerja tidak bisa dinonaktifkan.</p>
      {loading ? <p role="status">Memuat kategori…</p> : error ? <ErrorPanel>{error}</ErrorPanel> : items.length === 0 ? <p>Belum ada kategori.</p> : (
        <div className="dashboard-record-list">
          {items.map(item => (
            <article key={item.id} className="dashboard-record">
              <span className="dashboard-record-icon"><Tags size={18} aria-hidden="true" /></span>
              <div className="dashboard-record-main">
                {editingId === item.id ? (
                  <input type="text" value={editingName} maxLength={100} disabled={busyId === item.id} onChange={event => setEditingName(event.target.value)} aria-label="Nama kategori baru" />
                ) : (
                  <><strong>{item.nama}</strong><small>{item.worker_count} pekerja · {item.is_active ? "Aktif" : "Nonaktif"}</small></>
                )}
              </div>
              <div className="dashboard-record-side">
                <span className={`dashboard-status ${item.is_active ? "status-active" : "status-pending"}`}>{item.is_active ? "Aktif" : "Nonaktif"}</span>
                {editingId === item.id ? (
                  <div className="dashboard-action-row">
                    <button className="dashboard-mini-button" disabled={busyId === item.id || !editingName.trim() || editingName.trim() === item.nama} onClick={() => void rename(item)}>{busyId === item.id ? "Menyimpan…" : "Simpan"}</button>
                    <button className="dashboard-mini-button is-muted" disabled={busyId === item.id} onClick={() => { setEditingId(null); setEditingName(""); }}>Batal</button>
                  </div>
                ) : (
                  <div className="dashboard-action-row">
                    <button className="dashboard-mini-button is-muted" disabled={busyId === item.id} onClick={() => { setEditingId(item.id); setEditingName(item.nama); setActionError(""); }}>Ubah</button>
                    <button className="dashboard-mini-button is-muted" disabled={busyId === item.id} onClick={() => void toggle(item)}>{busyId === item.id ? "Memproses…" : item.is_active ? "Nonaktifkan" : "Aktifkan"}</button>
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
      {actionError && <p className="dashboard-error" role="alert">{actionError}</p>}
    </Panel>
    <Panel title="Tambah kategori">
      <form onSubmit={add}>
        <label>Nama kategori<input type="text" value={newName} maxLength={100} disabled={adding} onChange={event => setNewName(event.target.value)} placeholder="cth. Tukang Las" /></label>
        <div className="dashboard-action-row"><button className="dashboard-mini-button" disabled={adding || !newName.trim()}>{adding ? "Menambah…" : "Tambah kategori"}</button></div>
      </form>
    </Panel>
  </>;
}

export function AdminDashboard() {
  const { user, loading: sessionLoading } = useSession();
  const { role } = useUserRole(user);
  useEffect(() => {
    if (!sessionLoading && !user) window.location.replace("/masuk?next=" + encodeURIComponent("/admin") + "&admin=1");
  }, [sessionLoading, user]);
  if (sessionLoading) return <LoadingPanel />;
  if (!user) return <LoadingPanel />;
  if (user.app_metadata?.role !== "admin") return <div className="dashboard-auth-page"><a className="dashboard-brand" href="/"><span className="dashboard-brand-mark"><LayoutDashboard size={19}/></span><span className="dashboard-brand-word">RewangOS</span></a><section className="dashboard-auth-card"><span className="dashboard-kicker">AKSES TERBATAS</span><h1>Akses admin diperlukan</h1><p>Akun {user.email} tidak memiliki peran admin. Gunakan akun admin RewangOS untuk membuka halaman ini.</p><div className="dashboard-heading-actions"><a className="dashboard-outline" href={role === "worker" ? "/pekerja" : "/akun"}>{role === "worker" ? "Ruang worker" : "Dashboard buyer"}</a><button className="dashboard-primary dashboard-primary--auto" onClick={signOut}>Keluar</button></div></section></div>;
  return <AdminAccount key={user.id} user={user} role={role} />;
}

function AdminAccount({ user, role }: { user: User; role: UserRole | null }) {
  const [active, setActive] = useState<PageKey>("overview");
  const [summary, setSummary] = useState<AdminSummary | null>(null);
  const [workers, setWorkers] = useState<AdminWorker[]>([]);
  const [workersError, setWorkersError] = useState("");
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [purchaseError, setPurchaseError] = useState("");
  const [purchaseCursors, setPurchaseCursors] = useState<AdminPurchaseCursor[]>([null]);
  const [purchaseBusy, setPurchaseBusy] = useState(false);
  const [reports, setReports] = useState<Claim[]>([]);
  const [reportError, setReportError] = useState("");
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState<number | string | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState<PendingRegistration[]>([]);
  const [pendingError, setPendingError] = useState("");
  const [changeRequests, setChangeRequests] = useState<AdminChangeRequest[]>([]);
  const [changeRequestError, setChangeRequestError] = useState("");
  const [consentRefreshKey, setConsentRefreshKey] = useState(0);
  const notif = useNotifications(true);
  const refresh = useCallback(async () => {
    if (!supabase || !user || user.app_metadata?.role !== "admin") return false;
    setLoading(true); setError("");
    try {
    const [summaryResult, workerResult, purchaseResult, reportResult] = await Promise.all([
      supabase.rpc("admin_dashboard_summary"), supabase.rpc("admin_list_dashboard_workers"),
      supabase.rpc("admin_list_dashboard_purchases_page", { p_after_created_at: null, p_after_order_id: null, p_limit: ADMIN_PURCHASE_PAGE_SIZE + 1 }),
      supabase.rpc("admin_list_buyer_reports_page", { p_view: "pending", p_after_created_at: null, p_after_id: null, p_limit: 4 }),
    ]);
    const failed = summaryResult.error ?? workerResult.error;
    if (failed) setError("Data admin belum bisa dimuat. Pastikan migrasi dashboard sudah diterapkan.");
    else {
      setSummary(((summaryResult.data ?? []) as AdminSummary[])[0] ?? null);
    }
    if (workerResult.error) setWorkersError("Daftar pekerja belum bisa dimuat. Coba muat ulang dashboard.");
    else { setWorkers((workerResult.data ?? []) as AdminWorker[]); setWorkersError(""); }
    if (purchaseResult.error) setPurchaseError("Riwayat transaksi belum bisa dimuat. Terapkan migrasi riwayat dashboard lalu coba lagi.");
    else { setPurchases((purchaseResult.data ?? []) as Purchase[]); setPurchaseCursors([null]); setPurchaseError(""); }
    if (reportResult.error) {
      setReports([]);
      setReportError("Antrean klaim belum bisa dimuat. Coba muat ulang klaim atau hubungi pengelola.");
    } else {
      setReports((reportResult.data ?? []) as Claim[]);
      setReportError("");
    }
    const pendingResult = await supabase.rpc("admin_list_pending_registrations");
    if (pendingResult.error) {
      setPending([]);
      setPendingError("Antrean pendaftaran belum bisa dimuat. Terapkan migrasi supabase/migrations/20261127150000_worker_self_registration.sql di Supabase SQL Editor, lalu muat ulang halaman ini.");
    } else {
      setPending((pendingResult.data ?? []) as PendingRegistration[]);
      setPendingError("");
    }
    const changeResult = await supabase.rpc("admin_list_pending_change_requests");
    if (changeResult.error) {
      setChangeRequests([]);
      setChangeRequestError("Permintaan perubahan profil belum bisa dimuat. Terapkan migrasi supabase/migrations/20261128113000_phase3_profile_change_requests.sql di Supabase SQL Editor, lalu muat ulang halaman ini.");
    } else {
      setChangeRequests((changeResult.data ?? []) as AdminChangeRequest[]);
      setChangeRequestError("");
    }
    void notif.load();
    setConsentRefreshKey(key => key + 1);
    return !failed && !reportResult.error && !purchaseResult.error;
    } catch {
      setError("Data admin belum bisa dimuat. Coba lagi atau hubungi pengelola.");
      setWorkersError("Daftar pekerja belum bisa dimuat. Coba muat ulang dashboard.");
      setPurchaseError("Riwayat transaksi belum bisa dimuat. Coba muat ulang dashboard.");
      setReportError("Antrean klaim belum bisa dimuat. Coba muat ulang dashboard.");
      setPendingError("Antrean pendaftaran belum bisa dimuat. Coba muat ulang dashboard.");
      setChangeRequestError("Permintaan perubahan profil belum bisa dimuat. Coba muat ulang dashboard.");
      return false;
    } finally { setLoading(false); }
  }, [user]);
  useEffect(() => { void refresh(); }, [refresh]);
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
    } catch { setPurchaseError("Riwayat transaksi belum bisa dimuat. Data halaman sebelumnya tetap tersedia; coba lagi."); }
    finally { setPurchaseBusy(false); }
  }
  // Ganti tab: gulir konten ke atas agar judul tab tidak terpotong setengah.
  useEffect(() => { window.scrollTo(0, 0); }, [active]);
  async function setAvailability(worker: AdminWorker) {
    if (!supabase) return;
    setBusyId(worker.worker_id); setError(""); setMessage("");
    try {
      const { error: updateError } = await supabase.rpc("admin_set_worker_availability", { p_worker_id: worker.worker_id, p_is_available: !worker.is_available });
      if (updateError) throw updateError;
      setMessage(`Status ${worker.nama} diperbarui.`); await refresh();
    } catch { setError("Ketersediaan Worker belum dapat diperbarui. Coba lagi."); }
    finally { setBusyId(null); }
  }
  async function resolve(claim: Claim, approved: boolean): Promise<boolean> {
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
      triggerNotificationEmail(); setMessage(approved ? `Pendaftaran ${item.nama} disetujui dan sudah tampil di direktori.` : `Pendaftaran ${item.nama} ditolak.`); await refresh();
    } catch { setError("Pendaftaran belum dapat ditinjau. Muat ulang antrean sebelum mencoba lagi."); }
    finally { setBusyId(null); }
  }
  async function reviewChangeRequest(item: AdminChangeRequest, approved: boolean, note: string) {
    if (!supabase) return;
    setBusyId(item.request_id); setError(""); setMessage("");
    try {
      const { error: reviewError } = await supabase.rpc("admin_review_change_request", { p_request_id: item.request_id, p_approved: approved, p_note: note });
      if (reviewError) throw reviewError;
      triggerNotificationEmail(); setMessage(approved ? `Perubahan profil ${item.nama} disetujui.` : `Perubahan profil ${item.nama} ditolak.`); await refresh();
    } catch { setError("Permintaan perubahan belum dapat ditinjau. Muat ulang antrean sebelum mencoba lagi."); }
    finally { setBusyId(null); }
  }
  const latestOrders = useMemo(() => purchases.slice(0, 6), [purchases]);
  const visiblePurchases = purchases.slice(0, ADMIN_PURCHASE_PAGE_SIZE);
  const hasMorePurchases = purchases.length > ADMIN_PURCHASE_PAGE_SIZE;
  return <DashboardShell {...dashboardLayoutProps(user, "admin", role)} title="Operasional" subtitle="Pembayaran, klaim, dan pengelolaan Worker RewangOS." active={active} items={adminNav.map(item => item.id === "workers" && pending.length > 0 ? { ...item, badge: pending.length } : item)} onNavigate={id => setActive(id as PageKey)}>
    <div className="dashboard-page-heading"><div><span className="dashboard-kicker">ADMIN REWANGOS</span><h2 tabIndex={-1}>{active === "overview" ? "Ringkasan operasional" : adminNav.find(item => item.id === active)?.label}</h2><p>Angka transaksi berasal dari order dan ledger yang tercatat di Supabase.</p></div><a className="dashboard-outline" href="/admin/input-pekerja">Input pekerja</a></div>
    {message && <p className="dashboard-success" role="status">{message}</p>}{error && <ErrorPanel>{error}</ErrorPanel>}{loading && <LoadingPanel />}
    {!loading && active === "overview" && summary && <>
      <ProfileHeaderCard email={user.email ?? ""} roleLabel="Admin RewangOS" />
      <div className="dashboard-kpi-grid"><Kpi label="Penjualan lunas" value={money(summary.paid_revenue)} note={`${summary.paid_orders} order lunas`} icon={Wallet} /><Kpi label="Order menunggu" value={summary.pending_orders} note="Status mengikuti verifikasi gateway" icon={CreditCard} /><Kpi label="Klaim menunggu" value={summary.pending_reports} note="Perlu ditinjau admin" icon={CircleHelp} /><Kpi label="Listing aktif" value={summary.active_workers} note={`${summary.contact_opens_30d} kontak dibuka 30 hari`} icon={Users} /></div>
      <Panel title="Order terbaru" action={<button className="dashboard-text-button" onClick={() => setActive("payments")}>Buka transaksi</button>}>{purchaseError ? <ErrorPanel>{purchaseError}</ErrorPanel> : <AdminPurchaseList purchases={latestOrders} />}</Panel>
      <Panel title="Klaim yang menunggu" action={<button className="dashboard-text-button" onClick={() => setActive("claims")}>Buka antrean</button>}>{reportError ? <ErrorPanel>{reportError}</ErrorPanel> : <AdminClaimList reports={reports} busyId={busyId} onResolve={(claim, approved) => void resolve(claim, approved)} />}</Panel>
      <Panel title="Notifikasi"><NotificationList items={notif.items} busyId={notif.busyId} onMarkRead={id => void notif.markRead(id)} error={notif.error} /></Panel>
    </>}
    {!loading && active === "payments" && <Panel title="Transaksi QRIS dan kredit">{purchaseError ? <><ErrorPanel>{purchaseError}</ErrorPanel><button type="button" className="dashboard-mini-button is-muted" disabled={purchaseBusy} onClick={() => void loadPurchasePage(purchaseCursors[purchaseCursors.length - 1], purchaseCursors)}>{purchaseBusy ? "Memuat transaksi…" : "Coba muat transaksi"}</button></> : <><AdminPurchaseList purchases={visiblePurchases} /><nav className="dashboard-action-row mt-4" aria-label="Halaman transaksi"><button type="button" className="dashboard-mini-button is-muted" disabled={purchaseCursors.length === 1 || purchaseBusy} onClick={() => { const cursors = purchaseCursors.slice(0, -1); void loadPurchasePage(cursors[cursors.length - 1], cursors); }}>Sebelumnya</button><span role="status" className="inline-flex min-h-11 items-center px-2 text-sm">Halaman {purchaseCursors.length}</span><button type="button" className="dashboard-mini-button is-muted" disabled={!hasMorePurchases || purchaseBusy} onClick={() => { const last = visiblePurchases[visiblePurchases.length - 1]; if (last) { const cursor = { created_at: last.created_at, order_id: last.order_id }; void loadPurchasePage(cursor, [...purchaseCursors, cursor]); } }}>{purchaseBusy ? "Memuat…" : "Berikutnya"}</button></nav></>}</Panel>}
    {active === "claims" && <AdminClaimsPanel busyId={busyId} onResolve={resolve} />}
    {active === "workers" && <div hidden={loading}>
      <Panel title="Antrean verifikasi pendaftaran">{pendingError ? <ErrorPanel>{pendingError}</ErrorPanel> : pending.length ? <PendingRegistrationList items={pending} busyId={busyId} onReview={reviewRegistration} migrationError="" /> : <Empty>Belum ada pendaftaran mandiri yang menunggu verifikasi.</Empty>}</Panel>
      <Panel title="Permintaan perubahan profil">{changeRequestError ? <ErrorPanel>{changeRequestError}</ErrorPanel> : changeRequests.length ? <PendingChangeRequestList items={changeRequests} busyId={busyId} onReview={reviewChangeRequest} migrationError="" /> : <Empty>Belum ada permintaan perubahan profil yang menunggu persetujuan.</Empty>}</Panel>
      <Panel title="Listing dan akses Worker" action={<a className="dashboard-text-button" href="/admin/input-pekerja">Tambah pekerja</a>}>{workersError ? <ErrorPanel>{workersError}</ErrorPanel> : <AdminWorkerList workers={workers} busyId={busyId} onAvailability={setAvailability} />}</Panel>
    </div>}
    {active === "workers" && <div className="dashboard-consent"><WorkerListingConsent adminId={user.id} onChange={() => void refresh()} refreshKey={consentRefreshKey} /></div>}
    {active === "categories" && <CategoriesPanel />}
  </DashboardShell>;
}

function AdminPurchaseList({ purchases }: { purchases: Purchase[] }) {
  if (!purchases.length) return <Empty>Tidak ada order yang tercatat.</Empty>;
  return <div className="dashboard-table-wrap"><table className="dashboard-table"><thead><tr><th>Order</th><th>Pembeli</th><th>Paket</th><th>Jumlah</th><th>Status</th><th>Waktu</th></tr></thead><tbody>{purchases.map(purchase => <tr key={purchase.order_id}><td data-label="Order"><strong title={purchase.order_id}>{purchase.order_id.length > 8 ? `…${purchase.order_id.slice(-8)}` : purchase.order_id}</strong>{purchase.payment_type && <small>{purchase.payment_type}</small>}</td><td data-label="Pembeli">{purchase.buyer_email ?? "—"}</td><td data-label="Paket">{purchase.jumlah_kredit_dibeli} kredit</td><td data-label="Jumlah">{money(purchase.harga_total)}</td><td data-label="Status"><span className={`dashboard-status status-${purchase.status}`}>{statusLabel(purchase.status)}</span></td><td data-label="Waktu">{date(purchase.paid_at ?? purchase.created_at)}</td></tr>)}</tbody></table></div>;
}
type AdminClaimView = "pending" | "history";
type ClaimCursor = { created_at: string; id: string } | null;
const ADMIN_CLAIM_PAGE_SIZE = 25;

async function loadAdminClaimPage(view: AdminClaimView, cursor: ClaimCursor, limit = ADMIN_CLAIM_PAGE_SIZE + 1) {
  if (!supabase) throw new Error("Account connection unavailable");
  const { data, error } = await supabase.rpc("admin_list_buyer_reports_page", {
    p_view: view, p_after_created_at: cursor?.created_at ?? null, p_after_id: cursor?.id ?? null, p_limit: limit,
  });
  if (error) throw error;
  return (data ?? []) as Claim[];
}

function AdminClaimsPanel({ busyId, onResolve }: {
  busyId: number | string | null; onResolve: (claim: Claim, approved: boolean) => Promise<boolean>;
}) {
  const [navigation, setNavigation] = useState<{ view: AdminClaimView; cursors: ClaimCursor[]; revision: number }>({ view: "pending", cursors: [null], revision: 0 });
  const [rows, setRows] = useState<Claim[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const requestId = useRef(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const focusOnLoad = useRef(false);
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
        if (active && id === requestId.current) {
          setLoading(false);
          if (focusOnLoad.current) { heading.current?.focus(); focusOnLoad.current = false; }
        }
      }
    })();
    return () => { active = false; };
  }, [navigation, cursor]);
  const visibleRows = rows.slice(0, ADMIN_CLAIM_PAGE_SIZE);
  const hasMore = rows.length > ADMIN_CLAIM_PAGE_SIZE;
  const navigate = (next: typeof navigation) => {
    focusOnLoad.current = true; setLoading(true); setError(""); setNavigation(next);
  };
  const reload = () => navigate({ ...navigation, cursors: [null], revision: navigation.revision + 1 });
  async function resolve(claim: Claim, approved: boolean) {
    if (await onResolve(claim, approved)) reload();
  }
  return <section className="dashboard-panel" aria-labelledby="admin-claims-heading">
    <div className="dashboard-panel-heading"><h2 id="admin-claims-heading" ref={heading} tabIndex={-1}>Antrean klaim garansi</h2><button type="button" className="dashboard-text-button" disabled={loading || busyId !== null} onClick={reload}>Muat ulang klaim</button></div>
    <div className="dashboard-action-row" role="group" aria-label="Tampilkan klaim">
      <button type="button" className={navigation.view === "pending" ? "dashboard-mini-button" : "dashboard-mini-button is-muted"} aria-pressed={navigation.view === "pending"} disabled={busyId !== null} onClick={() => navigate({ view: "pending", cursors: [null], revision: navigation.revision + 1 })}>Menunggu</button>
      <button type="button" className={navigation.view === "history" ? "dashboard-mini-button" : "dashboard-mini-button is-muted"} aria-pressed={navigation.view === "history"} disabled={busyId !== null} onClick={() => navigate({ view: "history", cursors: [null], revision: navigation.revision + 1 })}>Riwayat keputusan</button>
    </div>
    <p className="mt-3 text-sm text-[var(--muted)]">{navigation.view === "pending" ? "Klaim yang paling lama menunggu ditampilkan lebih dulu." : "Klaim yang sudah diputuskan, dari laporan terbaru."}</p>
    <div aria-busy={loading}>
      {loading ? <LoadingPanel /> : error ? <><ErrorPanel>{error}</ErrorPanel><button type="button" className="dashboard-mini-button is-muted" onClick={() => navigate({ ...navigation, revision: navigation.revision + 1 })}>Coba muat klaim</button></> : <>
        <AdminClaimList reports={visibleRows} busyId={busyId} onResolve={(claim, approved) => void resolve(claim, approved)} emptyMessage={navigation.view === "pending" ? "Tidak ada klaim yang menunggu pada halaman ini." : "Belum ada riwayat keputusan pada halaman ini."} />
        <nav className="dashboard-action-row mt-4" aria-label="Halaman klaim">
          <button type="button" className="dashboard-mini-button is-muted" disabled={navigation.cursors.length === 1 || busyId !== null} onClick={() => navigate({ ...navigation, cursors: navigation.cursors.slice(0, -1) })}>Sebelumnya</button>
          <span role="status" className="inline-flex min-h-11 items-center px-2 text-sm">Halaman {navigation.cursors.length}</span>
          <button type="button" className="dashboard-mini-button is-muted" disabled={!hasMore || busyId !== null} onClick={() => {
            const last = visibleRows[visibleRows.length - 1];
            if (last) navigate({ ...navigation, cursors: [...navigation.cursors, { created_at: last.created_at, id: last.id }] });
          }}>Berikutnya</button>
        </nav>
      </>}
    </div>
  </section>;
}

function AdminClaimList({ reports, busyId, onResolve, emptyMessage = "Tidak ada klaim yang menunggu ditinjau." }: { reports: Claim[]; busyId: number | string | null; onResolve: (claim: Claim, approved: boolean) => void; emptyMessage?: string }) {
  if (!reports.length) return <Empty>{emptyMessage}</Empty>;
  return <div className="dashboard-record-list">{reports.map(report => <article key={report.id} className="dashboard-record dashboard-record--claim"><span className="dashboard-record-icon"><CircleHelp size={18} aria-hidden="true" /></span><div className="dashboard-record-main"><strong>{report.worker_nama ?? "Worker tidak diketahui"}</strong><small>{[report.worker_kategori, report.worker_kecamatan].filter(Boolean).join(" · ") || "—"}</small><small>{report.alasan.replaceAll("_", " ")} · {report.status === "pending" ? "Diterima" : "Diperbarui"} {date(report.resolved_at ?? report.created_at)}</small><small>Pelapor: {report.buyer_nama ?? report.buyer_email ?? "—"}{report.buyer_email && report.buyer_nama ? ` · ${report.buyer_email}` : ""}{report.buyer_no_wa ? ` · WA ${report.buyer_no_wa}` : ""}</small>{report.no_wa_terbuka && <small>Nomor diklaim: {report.no_wa_terbuka}{report.unlocked_at ? ` · dibuka ${date(report.unlocked_at)}` : ""}</small>}{report.bukti_chat && <p className="dashboard-claim-evidence">Bukti/catatan: {report.bukti_chat}</p>}</div><div className="dashboard-record-side"><span className={`dashboard-status status-${report.status}`}>{statusLabel(report.status)}</span>{report.status === "pending" && <div className="dashboard-action-row"><button disabled={busyId !== null} className="dashboard-mini-button" onClick={() => onResolve(report, true)}>Setujui + kredit</button><button disabled={busyId !== null} className="dashboard-mini-button is-muted" onClick={() => onResolve(report, false)}>Tolak</button></div>}</div></article>)}</div>;
}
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
  return <div className="dashboard-registration-evidence" aria-busy={busy}>
    <button type="button" className="dashboard-text-button" disabled={busy} onClick={() => void prepare()}>{busy ? "Menyiapkan dokumen…" : "Siapkan dokumen untuk ditinjau"}</button>
    {error && <p className="dashboard-error" role="alert">{error}</p>}
    {(links.consent || links.identity) && <div className="dashboard-action-row" aria-label="Dokumen pendaftaran">
      {links.consent && <a className="dashboard-mini-button is-muted" href={links.consent} target="_blank" rel="noopener noreferrer">Buka formulir izin</a>}
      {links.identity && <a className="dashboard-mini-button is-muted" href={links.identity} target="_blank" rel="noopener noreferrer">Buka foto identitas</a>}
      <small role="status">Tautan privat berlaku 5 menit.</small>
    </div>}
  </div>;
}
function PendingRegistrationList({ items, busyId, onReview, migrationError }: {
  items: PendingRegistration[]; busyId: number | string | null;
  onReview: (item: PendingRegistration, approved: boolean, note: string) => void;
  migrationError: string;
}) {
  const [notes, setNotes] = useState<Record<number, string>>({});
  if (migrationError) return <p className="dashboard-error" role="alert">{migrationError}</p>;
  if (!items.length) return <Empty>Belum ada pendaftaran mandiri yang menunggu verifikasi.</Empty>;
  return <div className="dashboard-record-list">{items.map(item => <article key={item.worker_id} className="dashboard-record"><span className="dashboard-record-icon"><Users size={18} aria-hidden="true" /></span><div className="dashboard-record-main"><strong>{item.nama}</strong><small>{item.kategori} · {item.kecamatan} · {money(item.tarif_harian)}/hari</small><small>Pendaftar: {item.registered_email ?? "—"} · Daftar {date(item.registered_at)}</small>{item.consent_recorded_at ? <small>Persetujuan tercatat {date(item.consent_recorded_at)}</small> : <small>Persetujuan belum tercatat</small>}<small>WhatsApp: <a href={`https://wa.me/${item.no_wa.replace(/\D/g, "").replace(/^0/, "62")}`} target="_blank" rel="noopener noreferrer">{item.no_wa}</a></small>{item.foto_profil_url && <img className="dashboard-registration-photo" src={item.foto_profil_url} alt={`Foto profil ${item.nama}`} loading="lazy" />}<RegistrationEvidence workerId={item.worker_id} /></div><div className="dashboard-record-side"><span className="dashboard-status status-pending">Menunggu verifikasi</span><label className="dashboard-review-note-label" htmlFor={`registration-note-${item.worker_id}`}>Catatan (opsional)</label><input id={`registration-note-${item.worker_id}`} type="text" value={notes[item.worker_id] ?? ""} maxLength={200} onChange={event => setNotes({ ...notes, [item.worker_id]: event.target.value })} /><div className="dashboard-action-row"><button disabled={busyId === item.worker_id} className="dashboard-mini-button" onClick={() => onReview(item, true, notes[item.worker_id] ?? "")}>Setujui</button><button disabled={busyId === item.worker_id} className="dashboard-mini-button is-muted" onClick={() => onReview(item, false, notes[item.worker_id] ?? "")}>Tolak</button></div></div></article>)}</div>;
}
function PendingChangeRequestList({ items, busyId, onReview, migrationError }: {
  items: AdminChangeRequest[]; busyId: number | string | null;
  onReview: (item: AdminChangeRequest, approved: boolean, note: string) => void;
  migrationError: string;
}) {
  const [notes, setNotes] = useState<Record<string, string>>({});
  if (migrationError) return <p className="dashboard-error" role="alert">{migrationError}</p>;
  if (!items.length) return <Empty>Belum ada permintaan perubahan profil yang menunggu persetujuan.</Empty>;
  return <div className="dashboard-record-list">{items.map(item => {
    const current: Record<string, ProfileChangeValue> = { nama: item.nama, kategori: item.kategori, kecamatan: item.kecamatan, kelurahan: item.kelurahan, kabupaten_kota: item.kabupaten_kota ?? null, tarif_harian: item.tarif_harian, deskripsi: item.deskripsi, jadwal_layanan: item.jadwal_layanan ?? null };
    return <article key={item.request_id} className="dashboard-record"><span className="dashboard-record-icon"><BriefcaseBusiness size={18} aria-hidden="true" /></span><div className="dashboard-record-main"><strong>{item.nama}</strong><ChangeDiff changes={item.changes} current={current} /><small>Pengaju: {item.requested_by_email ?? "—"} · Diajukan {date(item.created_at)}</small></div><div className="dashboard-record-side"><span className="dashboard-status status-pending">Menunggu persetujuan</span><label className="dashboard-review-note-label" htmlFor={`change-note-${item.request_id}`}>Catatan (opsional)</label><input id={`change-note-${item.request_id}`} type="text" value={notes[item.request_id] ?? ""} maxLength={200} onChange={event => setNotes({ ...notes, [item.request_id]: event.target.value })} /><div className="dashboard-action-row"><button disabled={busyId === item.request_id} className="dashboard-mini-button" onClick={() => onReview(item, true, notes[item.request_id] ?? "")}>Setujui</button><button disabled={busyId === item.request_id} className="dashboard-mini-button is-muted" onClick={() => onReview(item, false, notes[item.request_id] ?? "")}>Tolak</button></div></div></article>;
  })}</div>;
}
function AdminWorkerList({ workers, busyId, onAvailability }: {
  workers: AdminWorker[];
  busyId: number | string | null; onAvailability: (worker: AdminWorker) => void;
}) {
  if (!workers.length) return <Empty>Belum ada profil Worker. Gunakan Input pekerja untuk menambahkan profil.</Empty>;
  return <div className="admin-worker-list">{workers.map(worker => {
    return <article key={worker.worker_id} className="admin-worker-row"><div className="admin-worker-identity"><span className="worker-avatar worker-avatar--small">{worker.nama.split(/\s+/).slice(0,2).map(part => part[0]).join("").toUpperCase()}</span><div><strong>{worker.nama}</strong><small>{worker.kategori} · {worker.contact_opens} kontak dibuka</small>{worker.login_email && <small>Email login · {worker.login_email}</small>}</div></div><div className="admin-worker-status"><span className={`dashboard-status ${worker.listing_active ? "status-active" : "status-pending"}`}>{worker.listing_active ? "Listing aktif" : "Disembunyikan"}</span></div><div className="admin-worker-actions">{worker.account_email ? <span className="admin-linked-email">Akun · {worker.account_email}</span> : <small className="dashboard-invite-hint">Belum ada akun tertaut</small>}{worker.listing_active && <button className="dashboard-mini-button is-muted" disabled={busyId === worker.worker_id} onClick={() => onAvailability(worker)}>{worker.is_available ? "Set Sibuk" : "Set Tersedia"}</button>}</div></article>;
  })}</div>;
}
