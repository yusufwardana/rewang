// Page admin baru (CoachPro-style) — overview admin di /admin/dashboard.
// Desain diukur dari referensi CoachPro (antislop-pixel, Screenshot mode,
// preflight PASS, viewport CSS 960x720 @ DSF 1.25): layout sidebar + grid
// 2 kolom, kartu putih radius besar, teal #0f8491, chip warna pastel.
// Isi = data admin RewangOS asli (bukan data sepak bola referensi).
// Kelola lengkap (approve, klaim, kategori) tetap di /admin.
import React, { useEffect, useMemo, useState } from "react";
import {
  LayoutDashboard, Users, CircleHelp, CreditCard, Tags, Wallet, Bell,
  ArrowRight, CheckCircle2, UserRound, Search, LogOut,
} from "lucide-react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "./lib/supabase";
import { useUserRole } from "./lib/roles";
import "./admin-coachpro.css";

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
  id: string; status: string; created_at: string; alasan: string;
  worker_nama?: string | null; worker_kategori?: string | null;
  buyer_nama?: string | null; buyer_email?: string | null;
};
type PendingRegistration = {
  worker_id: number; nama: string; kategori: string; kecamatan: string;
  tarif_harian: number; registered_at: string;
};

function money(value: number) {
  return `Rp ${Number(value || 0).toLocaleString("id-ID")}`;
}
function dateShort(value?: string | null) {
  return value
    ? new Date(value).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })
    : "—";
}
function initials(name: string) {
  return name.split(/\s+/).slice(0, 2).map(part => part[0] ?? "").join("").toUpperCase();
}
async function signOut() {
  try { await supabase?.auth.signOut(); } catch { /* abaikan */ }
  window.location.replace("/");
}

export default function AdminCoachPro() {
  const [user, setUser] = useState<User | null>(null);
  const [sessionLoading, setSessionLoading] = useState(true);
  const { role } = useUserRole(user);
  const [summary, setSummary] = useState<AdminSummary | null>(null);
  const [workers, setWorkers] = useState<AdminWorker[]>([]);
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [pendingClaims, setPendingClaims] = useState<Claim[]>([]);
  const [pendingRegs, setPendingRegs] = useState<PendingRegistration[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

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

  useEffect(() => {
    if (sessionLoading || !user) return;
    if (user.app_metadata?.role !== "admin") return;
    let alive = true;
    (async () => {
      if (!supabase) return;
      setLoading(true);
      setError("");
      try {
        const [summaryResult, workerResult, purchaseResult, reportResult, pendingResult] = await Promise.all([
          supabase.rpc("admin_dashboard_summary"),
          supabase.rpc("admin_list_dashboard_workers"),
          supabase.rpc("admin_list_dashboard_purchases_page", { p_after_created_at: null, p_after_order_id: null, p_limit: 51 }),
          supabase.rpc("admin_list_buyer_reports_page", { p_view: "pending", p_after_created_at: null, p_after_id: null, p_limit: 10 }),
          supabase.rpc("admin_list_pending_registrations"),
        ]);
        const failed = summaryResult.error ?? workerResult.error ?? purchaseResult.error ?? reportResult.error ?? pendingResult.error;
        if (failed) throw new Error(failed.message);
        if (!alive) return;
        setSummary(((summaryResult.data ?? []) as AdminSummary[])[0] ?? null);
        setWorkers((workerResult.data ?? []) as AdminWorker[]);
        setPurchases((purchaseResult.data ?? []) as Purchase[]);
        setPendingClaims((reportResult.data ?? []) as Claim[]);
        setPendingRegs((pendingResult.data ?? []) as PendingRegistration[]);
      } catch (err) {
        if (alive) setError(err instanceof Error && err.message ? err.message : "Data admin belum bisa dimuat.");
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, [sessionLoading, user]);

  // Pekerja terpopuler: kontak dibuka terbanyak, maks 6.
  const popular = useMemo(
    () => [...workers].sort((a, b) => b.contact_opens - a.contact_opens).slice(0, 6),
    [workers],
  );

  // Statistik order dari order yang dimuat (maks 50; total order saat ini
  // belasan, jadi mencakup semuanya). Segmen bar: lunas / menunggu / gagal.
  const orderStats = useMemo(() => {
    const total = purchases.length;
    const paid = purchases.filter(p => p.status === "paid").length;
    const pending = purchases.filter(p => p.status === "pending").length;
    const failed = total - paid - pending;
    return { total, paid, pending, failed };
  }, [purchases]);

  // Antrean teratas: pendaftaran tertua dulu, lalu klaim tertua.
  const nextReg = useMemo(
    () => [...pendingRegs].sort((a, b) => new Date(a.registered_at).getTime() - new Date(b.registered_at).getTime())[0] ?? null,
    [pendingRegs],
  );
  const nextClaim = useMemo(
    () => [...pendingClaims].sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())[0] ?? null,
    [pendingClaims],
  );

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

  return (
    <div className="coachpro">
      <div className="coachpro-shell">
        <aside className="coachpro-sidebar" aria-label="Navigasi admin">
          <a className="coachpro-brand" href="/admin/dashboard">
            <span className="coachpro-brand-mark"><LayoutDashboard size={19} /></span>
            <span className="coachpro-brand-word">RewangOS</span>
          </a>
          <nav className="coachpro-nav">
            <a className="coachpro-nav-item is-active" href="/admin/dashboard" aria-current="page"><LayoutDashboard size={18} /><span>Dashboard</span></a>
            <a className="coachpro-nav-item" href="/admin"><Users size={18} /><span>Pekerja</span></a>
            <a className="coachpro-nav-item" href="/admin"><CircleHelp size={18} /><span>Klaim garansi</span></a>
            <a className="coachpro-nav-item" href="/admin"><CreditCard size={18} /><span>Transaksi</span></a>
            <a className="coachpro-nav-item" href="/admin"><Tags size={18} /><span>Kategori</span></a>
          </nav>
          <div className="coachpro-sidebar-foot">
            <p>Kelola lengkap di <a href="/admin">/admin</a></p>
            <button className="coachpro-signout" onClick={() => void signOut()}><LogOut size={16} /><span>Keluar</span></button>
          </div>
        </aside>

        <main className="coachpro-main">
          <header className="coachpro-header">
            <div>
              <p className="coachpro-greeting">Selamat datang kembali, Admin 👋</p>
              <h1>Dashboard</h1>
            </div>
            <div className="coachpro-header-actions">
              <a className="coachpro-icon-btn" href="/admin" aria-label="Cari di dashboard admin"><Search size={18} /></a>
              <a className="coachpro-icon-btn" href="/admin" aria-label="Notifikasi admin">
                <Bell size={18} />
                {(summary?.pending_reports ?? 0) + pendingRegs.length > 0 && (
                  <span className="coachpro-bell-dot" aria-label={`${(summary?.pending_reports ?? 0) + pendingRegs.length} antrean menunggu`} />
                )}
              </a>
              <span className="coachpro-avatar" aria-hidden="true">{initials("Admin RewangOS")}</span>
              <span className="coachpro-user-email">{user.email}</span>
            </div>
          </header>

          {error && <p className="coachpro-error" role="alert">{error}</p>}
          {loading && <p className="coachpro-loading" role="status">Memuat data admin…</p>}

          {!loading && !error && (
            <div className="coachpro-grid">
              <div className="coachpro-col">
                <section className="coachpro-card" aria-labelledby="coachpro-next-title">
                  <div className="coachpro-card-head">
                    <h2 id="coachpro-next-title">Perlu ditindaklanjuti</h2>
                    <a href="/admin">Lihat antrean</a>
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
                    <a href="/admin">Lihat semua</a>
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
                    <a href="/admin">Lihat semua statistik</a>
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
                    {pendingRegs.length > 0 ? (
                      <h2>{pendingRegs.length} pendaftaran menunggu verifikasi</h2>
                    ) : (summary?.pending_reports ?? 0) > 0 ? (
                      <h2>{summary?.pending_reports} klaim menunggu ditinjau</h2>
                    ) : (
                      <h2>Semua antrean bersih — siap tambah pekerja baru</h2>
                    )}
                    <a className="coachpro-banner-btn" href={pendingRegs.length > 0 || (summary?.pending_reports ?? 0) > 0 ? "/admin" : "/admin/input-pekerja"}>
                      {pendingRegs.length > 0 || (summary?.pending_reports ?? 0) > 0 ? "Buka antrean" : "Input pekerja"}
                      <ArrowRight size={16} />
                    </a>
                  </div>
                  <span className="coachpro-banner-mark" aria-hidden="true"><UserRound size={44} /></span>
                </section>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
