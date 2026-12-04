// Halaman masuk sendiri (/masuk) — menggantikan modal login di beranda.
// Masuk via OTP WhatsApp (cara utama) atau Google (opsi kedua); tidak ada
// login password. Magic link email sudah dihapus untuk user biasa dan hanya
// tersisa di varian admin (?admin=1).
// Setelah sesi terbentuk, pengguna dikembalikan ke ?next= (path internal saja).
// Tanpa ?next=, kembali ke dashboard sesuai peran (buyer /akun, worker
// /pekerja, admin /admin), bukan beranda.
// ?admin=1: varian admin — tanpa pilihan peran, dan magic link tidak membuat
// akun baru (perilaku lama form login admin).
import { useEffect, useRef, useState, type FormEvent } from "react";
import { supabase } from "./lib/supabase";
import { GoogleMark } from "./components/DashboardShell";
import { RoleChoicePicker } from "./components/RolePicker";
import { claimRole, clearStoredRoleChoice, getStoredRoleChoice, setStoredRoleChoice, type UserRole } from "./lib/roles";

// Tujuan kembali setelah login: hanya path internal (diawali "/" dan bukan
// "//" atau /masuk sendiri), supaya tidak bisa dipakai redirect ke situs luar.
function readNext(): string {
  const raw = new URLSearchParams(window.location.search).get("next") ?? "";
  const clean = raw.split("#")[0];
  if (!clean.startsWith("/") || clean.startsWith("//")) return "/";
  const path = clean.split("?")[0].replace(/\/+$/, "") || "/";
  if (path === "/masuk") return "/";
  return clean;
}

function dashboardPath(role: UserRole | null): string {
  if (role === "admin") return "/admin";
  if (role === "worker") return "/pekerja";
  if (role === "buyer") return "/akun";
  return "/";
}

// Nomor WA dari draf landing ads (public/landing-ads-worker.html): pengisi
// form ads diarahkan ke /masuk dulu sebelum /daftar-pekerja, jadi nomornya
// sudah terisi di sini dan tinggal tekan "Kirim kode OTP". Key ads TIDAK
// dihapus di sini — form pendaftaran yang akan mengimpor + menghapusnya.
const ADS_DRAFT_KEY = "rewang-ads-draft:v1";
function readAdsPhone(): string {
  try {
    const raw = window.localStorage.getItem(ADS_DRAFT_KEY);
    if (!raw) return "";
    const parsed = JSON.parse(raw) as { draft?: { no_wa?: unknown } };
    const phone = parsed?.draft?.no_wa;
    return typeof phone === "string" && /^08[0-9]{8,11}$/.test(phone.trim()) ? phone.trim() : "";
  } catch {
    return "";
  }
}

// Peran yang tersirat dari tujuan kembali: pendaftar pekerja yang datang
// dari /daftar-pekerja (mis. tombol "Lanjut ke pendaftaran resmi" di landing
// ads) langsung terceklist Pekerja — tanpa itu mereka harus memilih manual
// padahal tujuannya sudah jelas pekerja, dan lupa memilih membuat kirim OTP
// gagal ("Pilih peran dulu"). Pilihan tersimpan tetap diutamakan.
function roleFromNext(next: string): UserRole | null {
  if (next === "/daftar-pekerja" || next === "/pekerja" || next.startsWith("/pekerja/")) return "worker";
  if (next === "/akun") return "buyer";
  return null;
}

export default function LoginPage() {
  const next = readNext();
  const adminMode = new URLSearchParams(window.location.search).get("admin") === "1";
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState(() => readAdsPhone());
  const [phoneFromAds] = useState(() => readAdsPhone() !== "");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"phone" | "code">("phone");
  const [resendIn, setResendIn] = useState(0);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [roleChoice, setRoleChoice] = useState<UserRole | null>(() => getStoredRoleChoice() ?? roleFromNext(next));
  const redirected = useRef(false);

  // Klaim pilihan peran yang disimpan sebelum redirect, lalu kembali ke next
  // bila ada tujuan eksplisit — bila tidak, ke dashboard sesuai peran.
  // Dijaga sekali saja: getSession dan onAuthStateChange bisa sama-sama kena.
  async function goNext() {
    if (redirected.current) return;
    redirected.current = true;
    const stored = getStoredRoleChoice();
    if (stored) {
      clearStoredRoleChoice();
      await claimRole(stored);
    }
    if (next !== "/") { window.location.replace(next); return; }
    let target = dashboardPath(stored);
    if (supabase) {
      const { data } = await supabase.auth.getUser();
      const user = data.user;
      if (user?.app_metadata?.role === "admin") target = "/admin";
      else {
        const { data: role } = await supabase.rpc("get_my_role");
        if (role === "worker" || role === "buyer" || role === "admin") target = dashboardPath(role);
      }
    }
    window.location.replace(target);
  }

  useEffect(() => {
    if (!supabase) return;
    void supabase.auth.getSession().then(({ data }) => {
      if (data.session?.user) void goNext();
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) void goNext();
    });
    return () => subscription.unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Hitung mundur kirim ulang kode (60 detik setelah kode terkirim).
  useEffect(() => {
    if (resendIn <= 0) return;
    const timer = window.setTimeout(() => setResendIn(resendIn - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [resendIn]);

  // Tautan balik dari email/Google kembali ke halaman ini dengan ?next=
  // yang sama, supaya tujuan tidak hilang melewati putaran email.
  const returnTo = `${location.origin}${location.pathname}${location.search}`;

  // Magic link email — hanya untuk admin (?admin=1). User biasa memakai OTP WA.
  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) { setError("Koneksi akun belum dikonfigurasi."); return; }
    if (!adminMode && !roleChoice) { setError("Pilih peran dulu: Pekerja atau User."); return; }
    if (roleChoice) setStoredRoleChoice(roleChoice);
    setBusy(true); setError(""); setMessage("");
    const result = await supabase.auth.signInWithOtp({
      email: email.trim(), options: { shouldCreateUser: !adminMode, emailRedirectTo: returnTo },
    });
    setBusy(false);
    if (result.error) setError("Tautan masuk belum terkirim. Periksa email lalu coba lagi.");
    else setMessage("Tautan masuk sudah dikirim. Buka email ini untuk melanjutkan.");
  }

  async function signInWithGoogle() {
    if (!supabase) { setError("Koneksi akun belum dikonfigurasi."); return; }
    if (!adminMode && !roleChoice) { setError("Pilih peran dulu: Pekerja atau User."); return; }
    if (roleChoice) setStoredRoleChoice(roleChoice);
    setBusy(true); setError(""); setMessage("");
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google", options: { redirectTo: returnTo },
    });
    setBusy(false);
    if (error) setError("Login Google belum bisa dimulai. Provider Google belum diaktifkan di Supabase — periksa konfigurasi lalu coba lagi.");
  }

  // Ambil pesan error spesifik dari Edge Function. Bila respons bukan 2xx,
  // supabase.functions.invoke mengembalikan data null dan error
  // (FunctionsHttpError) — pesan spesifik ada di body respons itu, jadi
  // dibaca dari error.context; bila gagal, pakai pesan umum.
  async function invokeErrorMessage(error: unknown, fallback: string): Promise<string> {
    const ctx = (error as { context?: unknown })?.context;
    if (ctx && typeof (ctx as Response).json === "function") {
      try {
        const parsed = await (ctx as Response).clone().json();
        if (parsed && typeof (parsed as { error?: unknown }).error === "string" && (parsed as { error: string }).error) {
          return (parsed as { error: string }).error;
        }
      } catch { /* abaikan, pakai fallback */ }
    }
    return fallback;
  }

  async function sendOtp() {
    if (!supabase) { setError("Koneksi akun belum dikonfigurasi."); return; }
    if (!roleChoice) { setError("Pilih peran dulu: Pekerja atau User."); return; }
    setStoredRoleChoice(roleChoice);
    setBusy(true); setError(""); setMessage("");
    const { data, error } = await supabase.functions.invoke("request-otp", {
      body: { phone: phone.trim() },
    });
    setBusy(false);
    if (error || (data as { error?: string } | null)?.error) {
      setError((data as { error?: string } | null)?.error ?? await invokeErrorMessage(error, "Kode OTP belum terkirim. Periksa nomor lalu coba lagi."));
      return;
    }
    setStep("code");
    setCode("");
    setResendIn(60);
    setMessage("Kode OTP dikirim ke WhatsApp. Masukkan 6 angka di bawah.");
  }

  async function verifyOtp() {
    if (!supabase) { setError("Koneksi akun belum dikonfigurasi."); return; }
    setBusy(true); setError(""); setMessage("");
    const { data, error } = await supabase.functions.invoke("verify-otp", {
      body: { phone: phone.trim(), code: code.trim(), redirect_to: returnTo },
    });
    if (error || (data as { error?: string } | null)?.error || !data || typeof data !== "object") {
      setBusy(false);
      setError((data as { error?: string } | null)?.error ?? await invokeErrorMessage(error, "Kode salah atau sudah kedaluwarsa."));
      return;
    }
    const { action_link } = data as { action_link?: string };
    if (!action_link) {
      setBusy(false);
      setError("Tidak bisa membuat sesi masuk. Minta kode baru lalu coba lagi.");
      return;
    }
    // Buka tautan magiclink Supabase: server Auth memverifikasi token lalu
    // mengembalikan ke /masuk (returnTo) dengan sesi di URL; client Supabase
    // mendeteksinya dan onAuthStateChange memanggil goNext().
    window.location.href = action_link;
  }

  if (!supabase) return <main className="dashboard-auth-page">
    <a href="/" className="profile-back">← Beranda</a>
    <p className="dashboard-error" role="alert">Koneksi akun belum dikonfigurasi.</p>
  </main>;

  return <main className="dashboard-auth-page">
    <div style={{ width: "min(100%, 420px)" }}>
      <a href="/" className="profile-back">← Beranda</a>
      <img src="/logo.svg" alt="RewangOS — Cari Pekerja, Lebih Mudah." className="mx-auto mb-6 block h-auto w-44" />
    </div>
    {adminMode ? <form className="dashboard-auth-card" onSubmit={send}>
      <span className="dashboard-kicker">AKUN REWANGOS</span>
      <h1>Masuk ke RewangOS</h1>
      <p>Masuk menggunakan email admin RewangOS.</p>
      <label>Email<input type="email" autoComplete="email" required value={email} onChange={event => setEmail(event.target.value)} placeholder="nama@email.com" /></label>
      <button className="dashboard-primary" disabled={busy}>{busy ? "Mengirim tautan…" : "Kirim tautan masuk"}</button>
      <div className="auth-divider" aria-hidden="true"><span>atau</span></div>
      <button type="button" className="google-signin" disabled={busy} onClick={() => void signInWithGoogle()}><GoogleMark /> Masuk dengan Google</button>
      {message && <p className="dashboard-success" role="status">{message}</p>}
      {error && <p className="dashboard-error" role="alert">{error}</p>}
    </form> : <form className="dashboard-auth-card" onSubmit={event => { event.preventDefault(); void (step === "phone" ? sendOtp() : verifyOtp()); }}>
      <span className="dashboard-kicker">AKUN REWANGOS</span>
      <h1>Masuk ke RewangOS</h1>
      <p>Kami kirim kode OTP ke WhatsApp Anda. Tanpa password.</p>
      <div className="mt-5"><RoleChoicePicker value={roleChoice} onChange={setRoleChoice} /></div>
      {step === "phone" ? <>
        <label>Nomor WhatsApp<input type="tel" autoComplete="tel" required value={phone} onChange={event => setPhone(event.target.value)} placeholder="0812..." /></label>
        {phoneFromAds && phone.trim() !== "" && <p className="mt-3 text-sm">Nomor sudah terisi dari form pendaftaran ads — bisa diubah.</p>}
        <button className="dashboard-primary" disabled={busy}>{busy ? "Mengirim kode…" : "Kirim kode OTP"}</button>
      </> : <>
        <label>Kode OTP (6 angka)<input type="text" inputMode="numeric" autoComplete="one-time-code" required maxLength={6} value={code} onChange={event => setCode(event.target.value.replace(/[^0-9]/g, ""))} placeholder="123456" /></label>
        <button className="dashboard-primary" disabled={busy}>{busy ? "Memeriksa kode…" : "Masuk"}</button>
        <p className="mt-3 text-sm">Kode dikirim ke {phone.trim()}. <button type="button" className="underline" disabled={busy || resendIn > 0} onClick={() => void sendOtp()}>{resendIn > 0 ? `Kirim ulang (${resendIn}d)` : "Kirim ulang"}</button> · <button type="button" className="underline" disabled={busy} onClick={() => { setStep("phone"); setCode(""); setMessage(""); setError(""); }}>Ganti nomor</button></p>
      </>}
      <div className="auth-divider" aria-hidden="true"><span>atau</span></div>
      <button type="button" className="google-signin" disabled={busy} onClick={() => void signInWithGoogle()}><GoogleMark /> Masuk dengan Google</button>
      {message && <p className="dashboard-success" role="status">{message}</p>}
      {error && <p className="dashboard-error" role="alert">{error}</p>}
    </form>}
  </main>;
}
