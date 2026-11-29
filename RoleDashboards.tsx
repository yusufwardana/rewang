import { useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import type { User } from "@supabase/supabase-js";
import { Activity, BadgeCheck, Bell, BriefcaseBusiness, CircleHelp, CreditCard, LayoutDashboard, MessageCircle, Users, Wallet } from "lucide-react";
import { DashboardShell, type DashboardLink, type DashboardNavItem } from "./components/DashboardShell";
import { supabase } from "./lib/supabase";
import { triggerNotificationEmail } from "./lib/notifications";
import { WorkerListingConsent } from "./AdminWorkerInput";
import { claimRole, clearStoredRoleChoice, getStoredRoleChoice, useUserRole, type UserRole } from "./lib/roles";
import { RoleDenied, RolePicker } from "./components/RolePicker";
import { loadWilayah, emptyWilayah, wilayahKey, type WilayahData } from "./lib/wilayah";

type PageKey = "overview" | "orders" | "contacts" | "claims" | "profile" | "workers" | "payments";
type Purchase = { id?: string; order_id: string; buyer_email?: string; jumlah_kredit_dibeli: number; harga_total: number; status: string; payment_type?: string | null; paid_at?: string | null; created_at: string; snap_token?: string | null };
type Contact = { id: string; worker_id: number; no_wa_terbuka: string; unlocked_at: string; garansi_sampai: string; status: string; sudah_chat: boolean; worker_name?: string };
type Claim = { id: string; unlocked_id: string; alasan: string; bukti_chat?: string | null; status: string; created_at: string; resolved_at?: string | null; kredit_dikembalikan?: boolean; buyer_nama?: string | null; buyer_email?: string | null; buyer_no_wa?: string | null; worker_id?: number | null; worker_nama?: string | null; worker_kategori?: string | null; worker_kecamatan?: string | null; no_wa_terbuka?: string | null; unlocked_at?: string | null; garansi_sampai?: string | null };
type WorkerSummary = {
  worker_id: number; nama: string; kategori: string; kecamatan: string; kelurahan: string | null; tarif_harian: number;
  foto_profil_url: string | null; deskripsi: string | null; pengalaman_tahun: number | null; keahlian: string[] | null; portofolio: string | null;
  is_verified: boolean; is_available: boolean; listing_active: boolean;
  consent_recorded_at: string | null; consent_withdrawn_at: string | null;
  contact_opens: number; opens_last_30_days: number;
};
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
  request_id: string; worker_id: number; changes: Record<string, string | number | null>;
  status: string; review_note: string | null; created_at: string; reviewed_at: string | null;
};
type AdminChangeRequest = {
  request_id: string; worker_id: number; nama: string; kategori: string; kecamatan: string;
  kelurahan: string | null; tarif_harian: number; deskripsi: string | null;
  requested_by_email: string | null; changes: Record<string, string | number | null>;
  created_at: string;
};

type AppNotification = { id: string; event: string; title: string; body: string; link: string | null; is_read: boolean; created_at: string };

function useNotifications(isAdmin = false) {
  const [items, setItems] = useState<AppNotification[]>([]);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const load = useCallback(async () => {
    if (!supabase) return;
    const { data, error: loadError } = await supabase.rpc("list_notifications");
    if (loadError) {
      setItems([]);
      console.error("Gagal memuat notifikasi:", loadError);
      setError(isAdmin ? "Notifikasi belum bisa dimuat. Terapkan migrasi supabase/migrations/20261128110000_phase4_email_notifications.sql di Supabase SQL Editor, lalu muat ulang halaman ini." : "Notifikasi belum bisa dimuat. Coba lagi atau hubungi admin.");
    } else { setItems((data ?? []) as AppNotification[]); setError(""); }
  }, [isAdmin]);
  const markRead = useCallback(async (id: string) => {
    if (!supabase || !id) return;
    setBusyId(id);
    const { error: updateError } = await supabase.rpc("mark_notification_read", { p_notification_id: id });
    if (updateError) setError("Notifikasi belum bisa ditandai dibaca.");
    else setItems(current => current.map(item => item.id === id ? { ...item, is_read: true } : item));
    setBusyId(null);
  }, []);
  return { items, error, busyId, load, markRead };
}

function NotificationList({ items, busyId, onMarkRead, error }: {
  items: AppNotification[]; busyId: number | string | null;
  onMarkRead: (id: string) => void; error: string;
}) {
  if (error) return <p className="dashboard-error" role="alert">{error}</p>;
  if (!items.length) return <Empty>Belum ada notifikasi.</Empty>;
  return <div className="dashboard-record-list">{items.map(item => <article className="dashboard-record" key={item.id}>
    <span className="dashboard-record-icon"><Bell size={18} aria-hidden="true" /></span>
    <div className="dashboard-record-main"><strong>{item.title}</strong><small>{item.body}</small><small>{date(item.created_at)}</small></div>
    <div className="dashboard-record-side"><span className={`dashboard-status ${item.is_read ? "status-active" : "status-pending"}`}>{item.is_read ? "Dibaca" : "Baru"}</span>{item.link && <a className="dashboard-mini-button" href={item.link}>Buka</a>}{!item.is_read && <button className="dashboard-mini-button" disabled={busyId === item.id} onClick={() => onMarkRead(item.id)}>Tandai dibaca</button>}</div>
  </article>)}</div>;
}

const buyerNav: DashboardNavItem[] = [
  { id: "overview", label: "Ringkasan", icon: LayoutDashboard },
  { id: "orders", label: "Order kredit", icon: CreditCard },
  { id: "contacts", label: "Kontak dibuka", icon: MessageCircle },
  { id: "claims", label: "Klaim garansi", icon: CircleHelp },
];
const workerNav: DashboardNavItem[] = [
  { id: "overview", label: "Ringkasan", icon: LayoutDashboard },
  { id: "profile", label: "Profil saya", icon: BriefcaseBusiness },
];
const adminNav: DashboardNavItem[] = [
  { id: "overview", label: "Ringkasan", icon: LayoutDashboard },
  { id: "payments", label: "Transaksi", icon: CreditCard },
  { id: "claims", label: "Klaim garansi", icon: CircleHelp },
  { id: "workers", label: "Pekerja", icon: Users },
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
function signOut() { if (supabase) void supabase.auth.signOut(); }
function LoadingPanel() { return <div className="dashboard-state" role="status">Memuat data akun…</div>; }
function ErrorPanel({ children }: { children: string }) { return <p className="dashboard-error" role="alert">{children}</p>; }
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
    <div className="dashboard-profile-copy"><strong>{email}</strong><small>{roleLabel}</small></div>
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
  const { role, loading: roleLoading, refresh: refreshRole } = useUserRole(user);
  useEffect(() => {
    if (!sessionLoading && !roleLoading && !user) window.location.replace("/masuk?next=" + encodeURIComponent("/akun"));
  }, [sessionLoading, roleLoading, user]);
  if (sessionLoading || roleLoading) return <LoadingPanel />;
  if (!user) return <LoadingPanel />;
  if (role === null) return <div className="dashboard-rolepicker"><RolePicker userEmail={user.email} onClaimed={() => void refreshRole()} /></div>;
  if (role !== "buyer" && role !== "admin") return <RoleDenied wanted="buyer" backHref="/pekerja" backLabel="Buka Ruang worker" />;
  return <BuyerAccount key={user.id} user={user} role={role} />;
}

function BuyerAccount({ user, role }: { user: User; role: UserRole }) {
  const [active, setActive] = useState<PageKey>("overview");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [credits, setCredits] = useState(0);
  const [orders, setOrders] = useState<Purchase[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [claims, setClaims] = useState<Claim[]>([]);
  const [claimBusy, setClaimBusy] = useState(false);
  const notif = useNotifications(user.app_metadata?.role === "admin");
  const refresh = useCallback(async () => {
    if (!supabase || !user) return;
    setLoading(true); setError("");
    const [balance, purchaseRows, contactRows, claimRows] = await Promise.all([
      supabase.rpc("get_buyer_balance"),
      supabase.from("purchases").select("id,order_id,jumlah_kredit_dibeli,harga_total,status,payment_type,paid_at,created_at,snap_token").eq("buyer_id", user.id).order("created_at", { ascending: false }).limit(50),
      supabase.from("unlocked_contacts").select("id,worker_id,no_wa_terbuka,unlocked_at,garansi_sampai,status,sudah_chat").eq("buyer_id", user.id).order("unlocked_at", { ascending: false }).limit(50),
      supabase.from("buyer_reports").select("id,unlocked_id,alasan,bukti_chat,status,created_at,resolved_at,kredit_dikembalikan").eq("buyer_id", user.id).order("created_at", { ascending: false }).limit(50),
    ]);
    const failed = balance.error ?? purchaseRows.error ?? contactRows.error ?? claimRows.error;
    if (failed) setError("Data akun belum bisa dimuat. Muat ulang halaman atau hubungi admin.");
    else {
      setCredits(Number(balance.data ?? 0));
      setOrders((purchaseRows.data ?? []) as Purchase[]);
      setClaims((claimRows.data ?? []) as Claim[]);
      const rows = (contactRows.data ?? []) as Contact[];
      if (rows.length) {
        const { data: workerNames } = await supabase.from("workers_directory").select("id,nama").in("id", rows.map(row => row.worker_id));
        const names = new Map((workerNames ?? []).map(row => [Number(row.id), row.nama]));
        setContacts(rows.map(row => ({ ...row, worker_name: names.get(row.worker_id) ?? "Profil pekerja" })));
      } else setContacts([]);
    }
    void notif.load();
    setLoading(false);
  }, [user]);
  useEffect(() => { void refresh(); }, [refresh]);
  useEffect(() => {
    const clientKey = import.meta.env.VITE_MIDTRANS_CLIENT_KEY?.trim();
    if (!clientKey || document.querySelector('script[data-rewang-snap="true"]')) return;
    const script = document.createElement("script");
    script.src = "https://app.sandbox.midtrans.com/snap/snap.js"; script.dataset.clientKey = clientKey; script.dataset.rewangSnap = "true"; script.async = true;
    document.body.appendChild(script);
  }, []);

  const openClaims = claims.filter(claim => claim.status === "pending").length;
  const paidTotal = orders.filter(order => order.status === "paid").reduce((total, order) => total + Number(order.harga_total), 0);
  const resume = (order: Purchase) => {
    if (!order.snap_token || !window.snap) { setError("Checkout belum tersedia. Muat ulang halaman beberapa saat lagi."); return; }
    window.snap.pay(order.snap_token, { onSuccess: () => void refresh(), onPending: () => void refresh(), onError: () => setError("Pembayaran gagal diproses."), onClose: () => void refresh() });
  };
  async function submitClaim(unlockedId: string, reason: string, evidence: string) {
    if (!supabase || claimBusy) return;
    setClaimBusy(true); setError("");
    const { error: submitError } = await supabase.rpc("submit_buyer_report", {
      p_unlocked_id: unlockedId, p_alasan: reason, p_bukti_chat: evidence.trim() || null,
    });
    if (submitError) setError("Klaim belum dapat dikirim. Pastikan masa garansi masih berlaku dan belum ada klaim aktif.");
    else { triggerNotificationEmail(); await refresh(); }
    setClaimBusy(false);
  }
  return <DashboardShell {...dashboardLayoutProps(user, "buyer", role)} title="Akun buyer" subtitle="Saldo, pembelian kredit, dan kontak yang sudah Anda buka." active={active} items={buyerNav} onNavigate={id => setActive(id as PageKey)}>
    <div className="dashboard-page-heading"><div><span className="dashboard-kicker">AKUN USER</span><h2>{active === "overview" ? "Ringkasan akun" : buyerNav.find(item => item.id === active)?.label}</h2><p>Data akun Anda tersimpan bersama riwayat transaksi di RewangOS.</p></div><div className="dashboard-heading-actions"><a className="dashboard-outline" href="/">Cari pekerja</a><a className="dashboard-primary dashboard-primary--auto" href="/?beli-kredit=1">Beli kredit</a></div></div>
    {error && <ErrorPanel>{error}</ErrorPanel>}{loading && <LoadingPanel />}
    {active === "overview" && !loading && <>
      <ProfileHeaderCard email={user.email ?? ""} roleLabel={role === "admin" ? "Admin" : "User"} balance={`${credits} kredit`} balanceLabel="Saldo kredit" />
      <div className="dashboard-kpi-grid">
        <Kpi label="Saldo kredit" value={`${credits} kredit`} note="Satu kredit membuka satu kontak" icon={Wallet} />
        <Kpi label="Order lunas" value={orders.filter(order => order.status === "paid").length} note={`Total pembelian ${money(paidTotal)}`} icon={CreditCard} />
        <Kpi label="Kontak dibuka" value={contacts.length} note="Riwayat milik akun ini" icon={MessageCircle} />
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
    {active === "orders" && !loading && <Panel title="Riwayat order kredit"><PurchaseList orders={orders} onResume={resume} /></Panel>}
    {active === "contacts" && !loading && <Panel title="Kontak yang pernah dibuka"><ContactList contacts={contacts} /></Panel>}
    {active === "claims" && !loading && <Panel title="Klaim garansi"><BuyerClaims claims={claims} contacts={contacts} busy={claimBusy} onSubmit={submitClaim} /></Panel>}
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
function BuyerClaims({ claims, contacts, busy, onSubmit }: {
  claims: Claim[]; contacts: Contact[]; busy: boolean; onSubmit: (unlockedId: string, reason: string, evidence: string) => void;
}) {
  const [formFor, setFormFor] = useState<string | null>(null);
  const [reason, setReason] = useState("nomor_tidak_aktif");
  const [evidence, setEvidence] = useState("");
  const existing = new Set(claims.filter(claim => claim.status === "pending").map(claim => claim.unlocked_id));
  const eligible = contacts.filter(contact => contact.status === "active" && Date.now() <= Date.parse(contact.garansi_sampai) && !existing.has(contact.id));
  function submit(event: FormEvent<HTMLFormElement>, unlockedId: string) {
    event.preventDefault(); onSubmit(unlockedId, reason, evidence);
    setFormFor(null); setEvidence("");
  }
  return <>
    <ClaimList claims={claims} />
    {eligible.length > 0 && <div className="dashboard-claim-entry"><h3>Laporkan masalah kontak</h3><p>Klaim tersedia sampai 24 jam setelah kontak dibuka. Admin meninjau laporan sebelum kredit dikembalikan.</p>{eligible.map(contact => <div className="dashboard-claim-contact" key={contact.id}><div><strong>{contact.worker_name}</strong><small>Garansi sampai {date(contact.garansi_sampai)}</small></div>{formFor === contact.id ? <form onSubmit={event => submit(event, contact.id)}><label>Alasan<select value={reason} onChange={event => setReason(event.target.value)}><option value="nomor_tidak_aktif">Nomor tidak aktif</option><option value="pekerja_menolak">Worker menolak dihubungi</option><option value="nomor_salah">Nomor salah</option></select></label><label>Bukti atau catatan (opsional)<textarea rows={3} maxLength={2000} value={evidence} onChange={event => setEvidence(event.target.value)} placeholder="Catatan singkat atau tautan bukti" /></label><div className="dashboard-action-row"><button className="dashboard-mini-button" disabled={busy}>Kirim klaim</button><button type="button" className="dashboard-mini-button is-muted" onClick={() => { setFormFor(null); setEvidence(""); }}>Batal</button></div></form> : <button className="dashboard-mini-button is-muted" onClick={() => { setFormFor(contact.id); setReason("nomor_tidak_aktif"); }}>Laporkan</button>}</div>)}</div>}
  </>;
}

const changeFieldLabels: Record<string, string> = { nama: "Nama", kategori: "Kategori", kecamatan: "Kecamatan", kelurahan: "Kelurahan", tarif_harian: "Tarif harian", deskripsi: "Deskripsi", kabupaten_kota: "Kabupaten/kota" };
function changeValue(field: string, value: string | number | null | undefined) {
  if (value === null || value === undefined || value === "") return "—";
  if (field === "tarif_harian") return money(Number(value));
  return String(value);
}
function ChangeDiff({ changes, current }: { changes: Record<string, string | number | null>; current: Record<string, string | number | null> }) {
  return <>{Object.entries(changes).map(([field, next]) => <small key={field}>{changeFieldLabels[field] ?? field}: {changeValue(field, current[field])} → {changeValue(field, next)}</small>)}</>;
}
function workerChangeValues(worker: WorkerSummary): Record<string, string | number | null> {
  return { nama: worker.nama, kategori: worker.kategori, kecamatan: worker.kecamatan, kelurahan: worker.kelurahan, tarif_harian: worker.tarif_harian, deskripsi: worker.deskripsi };
}
function ProfileChangeForm({ worker, busy, onSubmit }: {
  worker: WorkerSummary; busy: boolean;
  onSubmit: (changes: Record<string, string | number | null>) => void;
}) {
  const [nama, setNama] = useState(worker.nama);
  const [kategori, setKategori] = useState(worker.kategori);
  const [kecamatan, setKecamatan] = useState(worker.kecamatan);
  const [kelurahan, setKelurahan] = useState(worker.kelurahan ?? "");
  const [kabupaten, setKabupaten] = useState("");
  const [wilayah, setWilayah] = useState<WilayahData>(emptyWilayah);
  const [wilayahLoading, setWilayahLoading] = useState(true);
  const [wilayahError, setWilayahError] = useState("");
  useEffect(() => {
    let active = true;
    loadWilayah(supabase).then(data => { if (active) { setWilayah(data); setWilayahLoading(false); } }).catch(() => { if (active) { setWilayahError("Data wilayah belum bisa dimuat. Muat ulang halaman."); setWilayahLoading(false); } });
    return () => { active = false; };
  }, []);
  useEffect(() => {
    if (!wilayahLoading && !kabupaten && kecamatan) setKabupaten(wilayah.districts[kecamatan] ?? "");
  }, [wilayahLoading, kecamatan, kabupaten, wilayah]);
  const [tarif, setTarif] = useState(String(worker.tarif_harian));
  const [deskripsi, setDeskripsi] = useState(worker.deskripsi ?? "");
  const [formError, setFormError] = useState("");
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const changes: Record<string, string | number | null> = {};
    const cleanNama = nama.trim();
    if (cleanNama !== worker.nama) changes.nama = cleanNama;
    const cleanKategori = kategori.trim();
    if (cleanKategori !== worker.kategori) changes.kategori = cleanKategori;
    const cleanKecamatan = kecamatan.trim();
    if (cleanKecamatan !== worker.kecamatan) changes.kecamatan = cleanKecamatan;
    const cleanKabupaten = kabupaten.trim();
    if (cleanKecamatan !== worker.kecamatan && cleanKabupaten) changes.kabupaten_kota = cleanKabupaten;
    const cleanKelurahan = kelurahan.trim();
    if (cleanKelurahan !== (worker.kelurahan ?? "")) changes.kelurahan = cleanKelurahan;
    if (cleanKecamatan !== worker.kecamatan && !cleanKelurahan) { setFormError("Pilih kelurahan / desa untuk kecamatan baru."); return; }
    const tarifValue = Number.parseInt(tarif, 10);
    if (!Number.isFinite(tarifValue) || tarifValue < 1) { setFormError("Tarif harian harus berupa angka minimal Rp 1."); return; }
    if (tarifValue !== worker.tarif_harian) changes.tarif_harian = tarifValue;
    const cleanDeskripsi = deskripsi.trim();
    if (cleanDeskripsi !== (worker.deskripsi ?? "")) changes.deskripsi = cleanDeskripsi || null;
    if (!Object.keys(changes).length) { setFormError("Tidak ada perubahan yang diajukan."); return; }
    setFormError("");
    onSubmit(changes);
  }
  return <form className="dashboard-change-form" onSubmit={submit}>
    {formError && <p className="dashboard-error" role="alert">{formError}</p>}
    <p>Perubahan tidak langsung tampil: admin meninjau dulu, dan profil berubah setelah disetujui. Ketersediaan (Tersedia/Sibuk) tetap bisa diubah langsung tanpa antrean.</p>
    <label>Nama tampilan<input type="text" value={nama} maxLength={120} onChange={event => setNama(event.target.value)} /></label>
    <label>Kategori<input type="text" value={kategori} maxLength={100} onChange={event => setKategori(event.target.value)} /></label>
    <label>Kecamatan<select value={kabupaten && kecamatan ? wilayahKey(kabupaten, kecamatan) : ""} disabled={wilayahLoading} onChange={event => { const [kab, kec] = event.target.value.split("::"); const nextKecamatan = kec ?? ""; if (nextKecamatan !== kecamatan) { setKecamatan(nextKecamatan); setKabupaten(kab ?? ""); setKelurahan(""); } }}><option value="">{wilayahLoading ? "Memuat wilayah…" : "Pilih kecamatan"}</option>{Object.entries(wilayah.kecamatanByKabupaten).map(([kabupaten, kecamatanList]) => <optgroup key={kabupaten} label={kabupaten}>{kecamatanList.map(value => <option key={wilayahKey(kabupaten, value)} value={wilayahKey(kabupaten, value)}>{value}</option>)}</optgroup>)}</select></label>
    <label>Kelurahan<select value={kelurahan} disabled={wilayahLoading || !kecamatan} onChange={event => setKelurahan(event.target.value)}><option value="">{wilayahLoading ? "Memuat wilayah…" : "Pilih kelurahan / desa"}</option>{(wilayah.kelurahanByKecamatan[wilayahKey(kabupaten, kecamatan)] ?? []).map(value => <option key={value} value={value}>{value}</option>)}</select></label>
    {wilayahError && <p className="dashboard-error" role="alert">{wilayahError}</p>}
    <label>Tarif harian (Rp)<input type="number" min={1} step={1} value={tarif} onChange={event => setTarif(event.target.value)} /></label>
    <label className="dashboard-change-form-wide">Deskripsi (opsional)<textarea rows={3} maxLength={200} value={deskripsi} onChange={event => setDeskripsi(event.target.value)} placeholder="Deskripsi singkat profil" /></label>
    <div className="dashboard-action-row"><button className="dashboard-mini-button" disabled={busy}>Ajukan perubahan</button></div>
  </form>;
}

export function WorkerDashboard() {
  const { user, loading: sessionLoading } = useSession();
  const { role, loading: roleLoading, refresh: refreshRole } = useUserRole(user);
  useEffect(() => {
    if (!sessionLoading && !roleLoading && !user) window.location.replace("/masuk?next=" + encodeURIComponent("/pekerja"));
  }, [sessionLoading, roleLoading, user]);
  if (sessionLoading || roleLoading) return <LoadingPanel />;
  if (!user) return <LoadingPanel />;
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
  const notif = useNotifications(user.app_metadata?.role === "admin");
  const refresh = useCallback(async () => {
    if (!supabase || !user) return;
    setLoading(true); setError("");
    // Penautan otomatis: akun ditautkan ke profil worker yang didaftarkan
    // akun ini sendiri, atau yang dicatat admin dengan email login ini.
    await supabase.rpc("link_worker_account");
    const { data, error: loadError } = await supabase.rpc("worker_dashboard");
    if (loadError) setError("Profil worker belum dapat dimuat. Periksa email login Anda atau hubungi admin.");
    else setWorker(((data ?? []) as WorkerSummary[])[0] ?? null);
    const { data: changeRows, error: changeLoadError } = await supabase.rpc("worker_my_change_requests");
    if (changeLoadError) {
      setChangeRequests([]);
      console.error("Gagal memuat pengajuan perubahan profil:", changeLoadError);
      setChangeError("Pengajuan perubahan profil belum bisa dimuat. Coba lagi atau hubungi admin.");
    } else { setChangeRequests((changeRows ?? []) as ProfileChangeRequest[]); setChangeError(""); }
    void notif.load();
    setLoading(false);
  }, [user]);
  useEffect(() => { void refresh(); }, [refresh]);
  async function toggleAvailability() {
    if (!supabase || !worker || busy) return;
    setBusy(true); setMessage(""); setError("");
    const { error: updateError } = await supabase.rpc("worker_set_availability", { p_is_available: !worker.is_available });
    if (updateError) setError(updateError.message.includes("consent") ? "Ketersediaan aktif setelah listing dan izin tampil disetujui admin." : "Status ketersediaan belum bisa diubah.");
    else { setWorker(current => current ? { ...current, is_available: !current.is_available } : current); setMessage("Ketersediaan berhasil diperbarui."); }
    setBusy(false);
  }
  async function submitChangeRequest(changes: Record<string, string | number | null>) {
    if (!supabase || !worker || changeBusy) return;
    setChangeBusy(true); setMessage(""); setError("");
    const { error: submitError } = await supabase.rpc("worker_request_profile_change", { p_worker_id: worker.worker_id, p_changes: changes });
    if (submitError) setError(submitError.message.includes("already pending") ? "Masih ada pengajuan yang menunggu persetujuan admin." : submitError.message.includes("No changes") ? "Tidak ada perubahan yang diajukan." : "Pengajuan perubahan belum dapat dikirim.");
    else { triggerNotificationEmail(); setMessage("Pengajuan perubahan terkirim. Profil berubah setelah admin menyetujui."); await refresh(); }
    setChangeBusy(false);
  }
  const pendingChange = changeRequests.find(request => request.status === "pending") ?? null;
  return <DashboardShell {...dashboardLayoutProps(user, "worker", role)} title="Ruang worker" subtitle="Status listing dan ketersediaan profil Anda." active={active} items={workerNav} onNavigate={id => setActive(id as PageKey)}>
    <div className="dashboard-page-heading"><div><span className="dashboard-kicker">RUANG WORKER</span><h2>{active === "overview" ? "Ringkasan profil" : "Profil saya"}</h2><p>Kelola ketersediaan dan lihat ringkasan kontak profil Anda.</p></div><a className="dashboard-outline" href="/">Lihat direktori</a></div>
    {message && <p className="dashboard-success" role="status">{message}</p>}{error && <ErrorPanel>{error}</ErrorPanel>}{loading && <LoadingPanel />}
    {!loading && !worker && <section className="dashboard-panel dashboard-invitation"><span className="dashboard-kicker">AKSES WORKER</span><h2>Profil belum terhubung</h2><p>Akun ini belum tertaut ke profil worker. Pastikan Anda masuk dengan email yang sama dengan yang dipakai saat mendaftar, atau yang dicatat admin saat mendaftarkan Anda.</p><p>Jika email sudah benar, hubungi admin.</p></section>}
    {!loading && worker && active === "overview" && <>
      <section className="worker-profile-banner">{worker.foto_profil_url ? <img className="worker-avatar worker-avatar--photo" src={worker.foto_profil_url} alt={`Foto ${worker.nama}`} /> : <div className="worker-avatar">{worker.nama.split(/\s+/).slice(0,2).map(part => part[0]).join("").toUpperCase()}</div>}<div className="worker-banner-copy"><span className="dashboard-kicker">PROFIL DIREKTORI</span><h2>{worker.nama}</h2><p>{worker.kategori} · {worker.kecamatan} · {money(worker.tarif_harian)} / hari</p><small>{user.email}</small></div><span className={`dashboard-status ${worker.listing_active ? "status-active" : "status-pending"}`}>{worker.listing_active ? "Tampil di direktori" : "Belum tampil"}</span></section>
      <div className="dashboard-kpi-grid dashboard-kpi-grid--worker">
        <Kpi label="Kontak dibuka" value={worker.contact_opens} note="Total profil Anda dibuka" icon={MessageCircle} />
        <Kpi label="30 hari terakhir" value={worker.opens_last_30_days} note="Kontak dibuka dalam periode ini" icon={Activity} />
        <Kpi label="Verifikasi" value={worker.is_verified ? "Test call tercatat" : "Belum diverifikasi"} note="Dicatat oleh admin" icon={BadgeCheck} />
      </div>
      <Panel title="Ketersediaan"><div className="availability-control"><div><strong>{worker.is_available ? "Tersedia" : "Sibuk"}</strong><p>{worker.is_available ? "Profil Anda siap menerima pertanyaan lewat WhatsApp." : "Profil tetap tampil, tetapi status memberi tahu bahwa Anda sedang tidak tersedia."}</p></div><button className={worker.is_available ? "dashboard-toggle is-on" : "dashboard-toggle"} role="switch" aria-checked={worker.is_available} aria-label="Ketersediaan kerja" disabled={busy || !worker.listing_active || !worker.consent_recorded_at || Boolean(worker.consent_withdrawn_at)} onClick={() => void toggleAvailability()}><span /></button></div></Panel>
      <Panel title="Izin dan listing"><div className="dashboard-record-list"><div className="dashboard-record"><span className="dashboard-record-icon"><BadgeCheck size={18} aria-hidden="true" /></span><div className="dashboard-record-main"><strong>Formulir persetujuan</strong><small>{worker.consent_withdrawn_at ? `Izin ditarik · ${date(worker.consent_withdrawn_at)}` : worker.consent_recorded_at ? `Tercatat · ${date(worker.consent_recorded_at)}` : "Belum tercatat"}</small></div><span className={`dashboard-status ${worker.consent_withdrawn_at || !worker.consent_recorded_at ? "status-pending" : "status-active"}`}>{worker.consent_withdrawn_at ? "Izin ditarik" : worker.consent_recorded_at ? "Aktif" : "Perlu ditinjau"}</span></div></div></Panel>
    </>}
    {!loading && worker && active === "overview" && <Panel title="Notifikasi"><NotificationList items={notif.items} busyId={notif.busyId} onMarkRead={id => void notif.markRead(id)} error={notif.error} /></Panel>}
    {!loading && worker && active === "profile" && <><Panel title="Pratinjau profil"><div className="worker-preview">{worker.foto_profil_url ? <img className="worker-preview-avatar" src={worker.foto_profil_url} alt={`Foto ${worker.nama}`} /> : <span className="worker-preview-avatar">{worker.nama.split(/\s+/).slice(0,2).map(part => part[0]).join("").toUpperCase()}</span>}<div><h3>{worker.nama}</h3><p>{worker.kategori} · {worker.kecamatan}</p><strong>{money(worker.tarif_harian)} / hari{worker.pengalaman_tahun ? ` · ${worker.pengalaman_tahun} tahun pengalaman` : ""}</strong>{worker.deskripsi && <p>{worker.deskripsi}</p>}{Boolean(worker.keahlian?.length) && <div className="worker-skill-list">{worker.keahlian?.map(skill => <span key={skill}>{skill}</span>)}</div>}{worker.portofolio && <p className="worker-preview-note">Portofolio: {worker.portofolio}</p>}<p className="worker-preview-note">Untuk mengubah foto, hubungi admin. Perubahan biodata diajukan lewat formulir di bawah dan berlaku setelah disetujui admin.</p></div></div></Panel><Panel title="Ajukan perubahan profil">{changeError ? <ErrorPanel>{changeError}</ErrorPanel> : pendingChange ? <div className="dashboard-record-list"><article className="dashboard-record"><span className="dashboard-record-icon"><BriefcaseBusiness size={18} aria-hidden="true" /></span><div className="dashboard-record-main"><strong>Pengajuan menunggu persetujuan</strong><ChangeDiff changes={pendingChange.changes} current={workerChangeValues(worker)} /><small>Diajukan {date(pendingChange.created_at)}</small></div><div className="dashboard-record-side"><span className="dashboard-status status-pending">Menunggu persetujuan</span></div></article></div> : <ProfileChangeForm key={`${worker.worker_id}-${worker.nama}-${worker.kategori}-${worker.kecamatan}-${worker.kelurahan ?? ""}-${worker.tarif_harian}-${worker.deskripsi ?? ""}`} worker={worker} busy={changeBusy} onSubmit={changes => void submitChangeRequest(changes)} />}</Panel></>}
  </DashboardShell>;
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
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [reports, setReports] = useState<Claim[]>([]);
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
    if (!supabase || !user || user.app_metadata?.role !== "admin") return;
    setLoading(true); setError("");
    const [summaryResult, workerResult, purchaseResult, reportResult] = await Promise.all([
      supabase.rpc("admin_dashboard_summary"), supabase.rpc("admin_list_dashboard_workers"),
      supabase.rpc("admin_list_dashboard_purchases"),
      supabase.rpc("admin_list_buyer_reports"),
    ]);
    const failed = summaryResult.error ?? workerResult.error ?? purchaseResult.error;
    if (failed) setError("Data admin belum bisa dimuat. Pastikan migrasi dashboard sudah diterapkan.");
    else {
      setSummary(((summaryResult.data ?? []) as AdminSummary[])[0] ?? null);
      setWorkers((workerResult.data ?? []) as AdminWorker[]);
      setPurchases((purchaseResult.data ?? []) as Purchase[]);
    }
    if (reportResult.error) {
      setReports([]);
      setError("Antrean klaim belum bisa dimuat. Terapkan migrasi supabase/migrations/20261129073000_admin_claim_list_user_worker.sql di Supabase SQL Editor, lalu muat ulang halaman ini.");
    } else {
      setReports((reportResult.data ?? []) as Claim[]);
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
    setLoading(false);
  }, [user]);
  useEffect(() => { void refresh(); }, [refresh]);
  // Ganti tab: gulir konten ke atas agar judul tab tidak terpotong setengah.
  useEffect(() => { window.scrollTo(0, 0); }, [active]);
  async function setAvailability(worker: AdminWorker) {
    if (!supabase) return;
    setBusyId(worker.worker_id); setError(""); setMessage("");
    const { error: updateError } = await supabase.rpc("admin_set_worker_availability", { p_worker_id: worker.worker_id, p_is_available: !worker.is_available });
    if (updateError) setError("Ketersediaan Worker belum dapat diperbarui.");
    else { setMessage(`Status ${worker.nama} diperbarui.`); await refresh(); }
    setBusyId(null);
  }
  async function resolve(claim: Claim, approved: boolean) {
    if (!supabase) return;
    setBusyId(claim.id); setError(""); setMessage("");
    const { error: resolveError } = await supabase.rpc("resolve_buyer_report", { p_report_id: claim.id, p_approved: approved });
    if (resolveError) setError("Klaim belum dapat diproses.");
    else { triggerNotificationEmail(); setMessage(approved ? "Klaim disetujui dan kredit dikembalikan satu kali." : "Klaim ditolak."); await refresh(); }
    setBusyId(null);
  }
  async function reviewRegistration(item: PendingRegistration, approved: boolean, note: string) {
    if (!supabase) return;
    setBusyId(item.worker_id); setError(""); setMessage("");
    const { error: reviewError } = await supabase.rpc("admin_review_worker_registration", { p_worker_id: item.worker_id, p_approved: approved, p_note: note });
    if (reviewError) setError("Pendaftaran belum dapat ditinjau.");
    else { triggerNotificationEmail(); setMessage(approved ? `Pendaftaran ${item.nama} disetujui dan sudah tampil di direktori.` : `Pendaftaran ${item.nama} ditolak.`); await refresh(); }
    setBusyId(null);
  }
  async function reviewChangeRequest(item: AdminChangeRequest, approved: boolean, note: string) {
    if (!supabase) return;
    setBusyId(item.request_id); setError(""); setMessage("");
    const { error: reviewError } = await supabase.rpc("admin_review_change_request", { p_request_id: item.request_id, p_approved: approved, p_note: note });
    if (reviewError) setError("Permintaan perubahan belum dapat ditinjau.");
    else { triggerNotificationEmail(); setMessage(approved ? `Perubahan profil ${item.nama} disetujui.` : `Perubahan profil ${item.nama} ditolak.`); await refresh(); }
    setBusyId(null);
  }
  const latestOrders = useMemo(() => purchases.slice(0, 6), [purchases]);
  return <DashboardShell {...dashboardLayoutProps(user, "admin", role)} title="Operasional" subtitle="Pembayaran, klaim, dan pengelolaan Worker RewangOS." active={active} items={adminNav.map(item => item.id === "workers" && pending.length > 0 ? { ...item, badge: pending.length } : item)} onNavigate={id => setActive(id as PageKey)}>
    <div className="dashboard-page-heading"><div><span className="dashboard-kicker">ADMIN REWANGOS</span><h2>{active === "overview" ? "Ringkasan operasional" : adminNav.find(item => item.id === active)?.label}</h2><p>Angka transaksi berasal dari order dan ledger yang tercatat di Supabase.</p></div><a className="dashboard-outline" href="/admin/input-pekerja">Input pekerja</a></div>
    {message && <p className="dashboard-success" role="status">{message}</p>}{error && <ErrorPanel>{error}</ErrorPanel>}{loading && <LoadingPanel />}
    {!loading && active === "overview" && summary && <>
      <ProfileHeaderCard email={user.email ?? ""} roleLabel="Admin RewangOS" />
      <div className="dashboard-kpi-grid"><Kpi label="Penjualan lunas" value={money(summary.paid_revenue)} note={`${summary.paid_orders} order lunas`} icon={Wallet} /><Kpi label="Order menunggu" value={summary.pending_orders} note="Status mengikuti verifikasi gateway" icon={CreditCard} /><Kpi label="Klaim menunggu" value={summary.pending_reports} note="Perlu ditinjau admin" icon={CircleHelp} /><Kpi label="Listing aktif" value={summary.active_workers} note={`${summary.contact_opens_30d} kontak dibuka 30 hari`} icon={Users} /></div>
      <Panel title="Order terbaru" action={<button className="dashboard-text-button" onClick={() => setActive("payments")}>Buka transaksi</button>}><AdminPurchaseList purchases={latestOrders} /></Panel>
      <Panel title="Klaim yang menunggu" action={<button className="dashboard-text-button" onClick={() => setActive("claims")}>Buka antrean</button>}><AdminClaimList reports={reports.filter(report => report.status === "pending").slice(0, 4)} busyId={busyId} onResolve={resolve} /></Panel>
      <Panel title="Notifikasi"><NotificationList items={notif.items} busyId={notif.busyId} onMarkRead={id => void notif.markRead(id)} error={notif.error} /></Panel>
    </>}
    {!loading && active === "payments" && <Panel title="Transaksi QRIS dan kredit"><AdminPurchaseList purchases={purchases} /></Panel>}
    {!loading && active === "claims" && <Panel title="Antrean klaim garansi"><AdminClaimList reports={reports} busyId={busyId} onResolve={resolve} /></Panel>}
    {!loading && active === "workers" && <Panel title="Antrean verifikasi pendaftaran"><PendingRegistrationList items={pending} busyId={busyId} onReview={reviewRegistration} migrationError={pendingError} /></Panel>}
    {!loading && active === "workers" && <Panel title="Permintaan perubahan profil"><PendingChangeRequestList items={changeRequests} busyId={busyId} onReview={reviewChangeRequest} migrationError={changeRequestError} /></Panel>}
    {!loading && active === "workers" && <Panel title="Listing dan akses Worker" action={<a className="dashboard-text-button" href="/admin/input-pekerja">Tambah pekerja</a>}><AdminWorkerList workers={workers} busyId={busyId} onAvailability={setAvailability} /></Panel>}
    {active === "workers" && <div className="dashboard-consent"><WorkerListingConsent adminId={user.id} onChange={() => void refresh()} refreshKey={consentRefreshKey} /></div>}
  </DashboardShell>;
}

function AdminPurchaseList({ purchases }: { purchases: Purchase[] }) {
  if (!purchases.length) return <Empty>Tidak ada order yang tercatat.</Empty>;
  return <div className="dashboard-table-wrap"><table className="dashboard-table"><thead><tr><th>Order</th><th>Pembeli</th><th>Paket</th><th>Jumlah</th><th>Status</th><th>Waktu</th></tr></thead><tbody>{purchases.map(purchase => <tr key={purchase.order_id}><td data-label="Order"><strong title={purchase.order_id}>{purchase.order_id.length > 8 ? `…${purchase.order_id.slice(-8)}` : purchase.order_id}</strong>{purchase.payment_type && <small>{purchase.payment_type}</small>}</td><td data-label="Pembeli">{purchase.buyer_email ?? "—"}</td><td data-label="Paket">{purchase.jumlah_kredit_dibeli} kredit</td><td data-label="Jumlah">{money(purchase.harga_total)}</td><td data-label="Status"><span className={`dashboard-status status-${purchase.status}`}>{statusLabel(purchase.status)}</span></td><td data-label="Waktu">{date(purchase.paid_at ?? purchase.created_at)}</td></tr>)}</tbody></table></div>;
}
function AdminClaimList({ reports, busyId, onResolve }: { reports: Claim[]; busyId: number | string | null; onResolve: (claim: Claim, approved: boolean) => void }) {
  if (!reports.length) return <Empty>Tidak ada klaim yang menunggu ditinjau.</Empty>;
  return <div className="dashboard-record-list">{reports.map(report => <article key={report.id} className="dashboard-record dashboard-record--claim"><span className="dashboard-record-icon"><CircleHelp size={18} aria-hidden="true" /></span><div className="dashboard-record-main"><strong>{report.worker_nama ?? "Worker tidak diketahui"}</strong><small>{[report.worker_kategori, report.worker_kecamatan].filter(Boolean).join(" · ") || "—"}</small><small>{report.alasan.replaceAll("_", " ")} · {report.status === "pending" ? "Diterima" : "Diperbarui"} {date(report.resolved_at ?? report.created_at)}</small><small>Pelapor: {report.buyer_nama ?? report.buyer_email ?? "—"}{report.buyer_email && report.buyer_nama ? ` · ${report.buyer_email}` : ""}{report.buyer_no_wa ? ` · WA ${report.buyer_no_wa}` : ""}</small>{report.no_wa_terbuka && <small>Nomor diklaim: {report.no_wa_terbuka}{report.unlocked_at ? ` · dibuka ${date(report.unlocked_at)}` : ""}</small>}{report.bukti_chat && <p className="dashboard-claim-evidence">Bukti/catatan: {report.bukti_chat}</p>}</div><div className="dashboard-record-side"><span className={`dashboard-status status-${report.status}`}>{statusLabel(report.status)}</span>{report.status === "pending" && <div className="dashboard-action-row"><button disabled={busyId === report.id} className="dashboard-mini-button" onClick={() => onResolve(report, true)}>Setujui + kredit</button><button disabled={busyId === report.id} className="dashboard-mini-button is-muted" onClick={() => onResolve(report, false)}>Tolak</button></div>}</div></article>)}</div>;
}
function PendingRegistrationList({ items, busyId, onReview, migrationError }: {
  items: PendingRegistration[]; busyId: number | string | null;
  onReview: (item: PendingRegistration, approved: boolean, note: string) => void;
  migrationError: string;
}) {
  const [notes, setNotes] = useState<Record<number, string>>({});
  if (migrationError) return <p className="dashboard-error" role="alert">{migrationError}</p>;
  if (!items.length) return <Empty>Belum ada pendaftaran mandiri yang menunggu verifikasi.</Empty>;
  return <div className="dashboard-record-list">{items.map(item => <article key={item.worker_id} className="dashboard-record"><span className="dashboard-record-icon"><Users size={18} aria-hidden="true" /></span><div className="dashboard-record-main"><strong>{item.nama}</strong><small>{item.kategori} · {item.kecamatan} · {money(item.tarif_harian)}/hari</small><small>Pendaftar: {item.registered_email ?? "—"} · Daftar {date(item.registered_at)}</small>{item.consent_recorded_at ? <small>Persetujuan tercatat {date(item.consent_recorded_at)}</small> : <small>Persetujuan belum tercatat</small>}</div><div className="dashboard-record-side"><span className="dashboard-status status-pending">Menunggu verifikasi</span><label className="visually-hidden" htmlFor={`registration-note-${item.worker_id}`}>Catatan untuk {item.nama}</label><input id={`registration-note-${item.worker_id}`} type="text" value={notes[item.worker_id] ?? ""} maxLength={200} onChange={event => setNotes({ ...notes, [item.worker_id]: event.target.value })} placeholder="Catatan (opsional)" /><div className="dashboard-action-row"><button disabled={busyId === item.worker_id} className="dashboard-mini-button" onClick={() => onReview(item, true, notes[item.worker_id] ?? "")}>Setujui</button><button disabled={busyId === item.worker_id} className="dashboard-mini-button is-muted" onClick={() => onReview(item, false, notes[item.worker_id] ?? "")}>Tolak</button></div></div></article>)}</div>;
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
    const current: Record<string, string | number | null> = { nama: item.nama, kategori: item.kategori, kecamatan: item.kecamatan, kelurahan: item.kelurahan, tarif_harian: item.tarif_harian, deskripsi: item.deskripsi };
    return <article key={item.request_id} className="dashboard-record"><span className="dashboard-record-icon"><BriefcaseBusiness size={18} aria-hidden="true" /></span><div className="dashboard-record-main"><strong>{item.nama}</strong><ChangeDiff changes={item.changes} current={current} /><small>Pengaju: {item.requested_by_email ?? "—"} · Diajukan {date(item.created_at)}</small></div><div className="dashboard-record-side"><span className="dashboard-status status-pending">Menunggu persetujuan</span><label className="visually-hidden" htmlFor={`change-note-${item.request_id}`}>Catatan untuk {item.nama}</label><input id={`change-note-${item.request_id}`} type="text" value={notes[item.request_id] ?? ""} maxLength={200} onChange={event => setNotes({ ...notes, [item.request_id]: event.target.value })} placeholder="Catatan (opsional)" /><div className="dashboard-action-row"><button disabled={busyId === item.request_id} className="dashboard-mini-button" onClick={() => onReview(item, true, notes[item.request_id] ?? "")}>Setujui</button><button disabled={busyId === item.request_id} className="dashboard-mini-button is-muted" onClick={() => onReview(item, false, notes[item.request_id] ?? "")}>Tolak</button></div></div></article>;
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
