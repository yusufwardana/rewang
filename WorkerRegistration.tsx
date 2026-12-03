import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft } from "lucide-react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "./lib/supabase";
import { WorkerWizard } from "./AdminWorkerInput";
import { claimRole, clearStoredRoleChoice, getStoredRoleChoice, type UserRole, useUserRole } from "./lib/roles";
import { RoleDenied, RolePicker } from "./components/RolePicker";
import "./admin-worker.css";

// Jalur pendaftaran mandiri (publik): calon pekerja masuk dulu (magic link / Google),
// lalu mengisi wizard yang sama dengan form admin. Bedanya: pendaftaran masuk antrean
// verifikasi dan profil baru tampil di direktori setelah admin menyetujui.
// Peran permanen: hanya akun pekerja yang bisa membuka formulir ini.
export default function WorkerRegistration() {
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const { role, loading: roleLoading, refresh: refreshRole, error: roleError } = useUserRole(user ?? null);
  const [workerId, setWorkerId] = useState<string | null | undefined>(undefined);
  const [eligibilityError, setEligibilityError] = useState("");
  const [eligibilityBusy, setEligibilityBusy] = useState(false);
  const previousUserId = useRef<string | undefined>(undefined);
  const previousRole = useRef<UserRole | null>(null);
  const checkId = useRef(0);

  const checkEligibility = useCallback(async () => {
    if (!supabase || !user || role !== "worker") return;
    const uid = user.id;
    if (previousUserId.current === uid && previousRole.current === role) return;
    previousUserId.current = uid;
    previousRole.current = role;
    const myCheckId = ++checkId.current;
    setWorkerId(undefined);
    setEligibilityError("");
    setEligibilityBusy(true);
    try {
      const { data, error } = await supabase.rpc("link_worker_account");
      if (checkId.current !== myCheckId) return;
      if (error) throw error;
      const linked = data == null ? null : String(data);
      if (linked != null) {
        setWorkerId(linked);
        return;
      }
      setWorkerId(null);
    } catch {
      if (checkId.current !== myCheckId) return;
      setWorkerId(undefined);
      setEligibilityError("Pemeriksaan profil belum terselesaikan. Coba lagi.");
    } finally {
      if (checkId.current === myCheckId) setEligibilityBusy(false);
    }
  }, [supabase, user, role]);

  useEffect(() => {
    void checkEligibility();
  }, [checkEligibility]);

  useEffect(() => {
    if (workerId != null) window.location.replace("/pekerja");
  }, [workerId]);
  useEffect(() => {
    document.title = "Daftar jadi pekerja | RewangOS";
    if (!supabase) return;
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (session?.user) {
        const stored = getStoredRoleChoice();
        if (stored) { clearStoredRoleChoice(); await claimRole(stored); }
      }
      setUser(session?.user ?? null);
    });
    return () => subscription.unsubscribe();
  }, []);
  useEffect(() => {
    if (user === null) window.location.replace("/masuk?next=" + encodeURIComponent("/daftar-pekerja"));
  }, [user]);

  // Keluar lalu kembali ke beranda.
  async function signOutToHome() {
    try { await supabase?.auth.signOut(); } finally { window.location.replace("/"); }
  }

  async function retryEligibility() {
    setEligibilityError("");
    previousUserId.current = undefined;
    previousRole.current = null;
    void checkEligibility();
  }

  if (!supabase) return <div className="intake-page"><main className="intake-shell intake-main">
    <p className="intake-message intake-error" role="alert">Koneksi Supabase belum dikonfigurasi.</p>
  </main></div>;
  if (user === undefined || (user && roleLoading)) return <div className="intake-page"><main className="intake-shell intake-main">
    <p role="status">Memeriksa sesi…</p>
  </main></div>;
  if (!user) return <div className="intake-page"><main className="intake-shell intake-main">
    <p role="status">Mengalihkan ke halaman masuk…</p>
  </main></div>;
  if (roleError) return <div className="intake-page"><main className="intake-shell intake-main">
    <p className="intake-message intake-error" role="alert">Peran akun belum bisa dimuat. Coba lagi sebelum memilih peran.</p>
    <button type="button" className="intake-primary" onClick={() => { setEligibilityError(""); void refreshRole(); }}>Coba muat peran lagi</button>
  </main></div>;
  if (!role) return <RolePicker userEmail={user.email} onClaimed={() => void refreshRole()} />;
  if (role === "buyer") return <div className="intake-page"><main className="intake-shell intake-main">
    <RoleDenied wanted="worker" backHref="/akun" backLabel="Buka Dashboard buyer" />
  </main></div>;
  if (role === "admin") return <div className="intake-page"><main className="intake-shell intake-main">
    <div className="intake-gate"><h2>Pendaftaran lewat admin</h2><p>Akun admin mendaftarkan pekerja lewat <a href="/admin/input-pekerja">Input pekerja</a>.</p></div>
  </main></div>;
  if (eligibilityError) return <div className="intake-page"><main className="intake-shell intake-main">
    <p className="intake-message intake-error" role="alert">{eligibilityError}</p>
    <button type="button" className="intake-primary" onClick={retryEligibility}>Coba lagi</button>
  </main></div>;
  if (eligibilityBusy || workerId === undefined) return <div className="intake-page"><main className="intake-shell intake-main">
    <p role="status">Memeriksa profil pekerja…</p>
  </main></div>;
  return <div className="intake-page">
    <header className="intake-header"><div className="intake-shell">
      <a className="font-display" href="/">RewangOS</a><span>Pendaftaran pekerja</span>
      <button type="button" onClick={() => void signOutToHome()}>Keluar</button>
    </div></header>
    <main className="intake-shell intake-main">
      <a className="intake-back" href="/"><ArrowLeft size={16} aria-hidden="true" /> Direktori</a>
      <h1 className="font-display">Daftar jadi pekerja</h1>
      <p className="intake-intro">Isi tiga langkah di bawah ini. Admin akan memeriksa data dan dokumen Anda; profil tampil di direktori setelah disetujui.</p>
      <WorkerWizard key={user.id} ownerId={user.id} mode="self" />
    </main>
  </div>;
}