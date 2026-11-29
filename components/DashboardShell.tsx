import { useState, type ComponentType, type FormEvent, type ReactNode } from "react";
import { ArrowLeft, LogOut } from "lucide-react";
import { supabase } from "../lib/supabase";
import { getStoredRoleChoice, setStoredRoleChoice, type UserRole } from "../lib/roles";
import { RoleChoicePicker } from "./RolePicker";
import "../dashboard.css";
import "../google-auth.css";

export type DashboardLink = { href: string; label: string };
export type DashboardNavItem = { id: string; label: string; icon: ComponentType<{ size?: number }>; badge?: number };

export function GoogleMark() {
  return <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
    <path fill="#FFC107" d="M43.611 20.083H42V20H24v8h11.303C33.654 32.657 29.223 36 24 36c-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 12.955 4 4 12.955 4 24s8.955 20 20 20 20-8.955 20-20c0-1.341-.138-2.65-.389-3.917z" />
    <path fill="#FF3D00" d="M6.306 14.691l6.571 4.819C14.655 15.108 18.961 12 24 12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 16.318 4 9.656 8.337 6.306 14.691z" />
    <path fill="#4CAF50" d="M24 44c5.166 0 9.86-1.977 13.409-5.192l-6.19-5.238C29.211 35.091 26.715 36 24 36c-5.202 0-9.619-3.317-11.283-7.946l-6.522 5.025C9.505 39.556 16.227 44 24 44z" />
    <path fill="#1976D2" d="M43.611 20.083H42V20H24v8h11.303c-.792 2.237-2.231 4.166-4.087 5.571.001-.001.002-.001.003-.002l6.19 5.238C36.971 39.205 44 34 44 24c0-1.341-.138-2.65-.389-3.917z" />
  </svg>;
}

export function DashboardShell({
  title, subtitle, email, active, items, onNavigate, roleLinks, onSignOut, children,
}: {
  title: string; subtitle: string; email: string; active: string; items: DashboardNavItem[];
  onNavigate: (id: string) => void; roleLinks: DashboardLink[]; onSignOut: () => void; children: ReactNode;
}) {
  return <div className="dashboard-root">
    <header className="dashboard-topbar">
      <a className="dashboard-brand" href="/" aria-label="RewangOS beranda">
        <span className="dashboard-brand-mark dashboard-brand-logo"><img src="/icon.svg" alt="" /></span>
        <span className="dashboard-brand-word">RewangOS</span>
      </a>
      <div className="dashboard-topbar-right">
        <span className="dashboard-user-email" title={email}>{email}</span>
        {roleLinks.length > 0 && <details className="dashboard-mobile-role-switch"><summary>Ganti</summary><div>{roleLinks.map(link => <a key={link.href} href={link.href}>{link.label}</a>)}</div></details>}
        <button className="dashboard-logout" onClick={onSignOut}><LogOut size={16} /> Keluar</button>
      </div>
    </header>
    <div className="dashboard-frame">
      <aside className="dashboard-sidebar" aria-label="Navigasi dashboard">
        <div className="dashboard-side-intro"><span>RUANG KERJA</span><h1>{title}</h1><p>{subtitle}</p></div>
        <nav className="dashboard-nav">
          {items.map(item => {
            const Icon = item.icon;
            return <button key={item.id} className={`dashboard-nav-item${active === item.id ? " is-active" : ""}`}
              aria-current={active === item.id ? "page" : undefined} onClick={() => onNavigate(item.id)}>
              <Icon size={18} /><span>{item.label}</span>{typeof item.badge === "number" && item.badge > 0 && <span className="dashboard-nav-badge">{item.badge}</span>}
            </button>;
          })}
        </nav>
        <div className="dashboard-role-switch">
          <span>BERALIH TAMPILAN</span>
          <a href="/" className="dashboard-switch-link"><ArrowLeft size={15} /> Direktori</a>
          {roleLinks.map(link => <a key={link.href} href={link.href} className="dashboard-switch-link">{link.label}</a>)}
        </div>
      </aside>
      <main className="dashboard-main">
        <div className="dashboard-page-content">{children}</div>
      </main>
    </div>
    <nav className="dashboard-mobile-nav" aria-label="Navigasi dashboard">
      {items.map(item => {
        const Icon = item.icon;
        return <button key={item.id} className={active === item.id ? "is-active" : ""}
          aria-current={active === item.id ? "page" : undefined} onClick={() => onNavigate(item.id)}>
          <Icon size={19} /><span>{item.label}</span>{typeof item.badge === "number" && item.badge > 0 && <span className="dashboard-nav-badge">{item.badge}</span>}
        </button>;
      })}
    </nav>
  </div>;
}

export function DashboardAuth({ title, description, shouldCreateUser = true, requireRoleChoice = true }: {
  title: string; description: string; shouldCreateUser?: boolean; requireRoleChoice?: boolean;
}) {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [roleChoice, setRoleChoice] = useState<UserRole | null>(() => getStoredRoleChoice());
  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) { setError("Koneksi akun belum dikonfigurasi."); return; }
    if (requireRoleChoice && !roleChoice) { setError("Pilih peran dulu: Pekerja atau User."); return; }
    if (roleChoice) setStoredRoleChoice(roleChoice);
    setBusy(true); setError(""); setMessage("");
    const result = await supabase.auth.signInWithOtp({
      email: email.trim(), options: { shouldCreateUser, emailRedirectTo: `${location.origin}${location.pathname}` },
    });
    setBusy(false);
    if (result.error) setError("Tautan masuk belum terkirim. Periksa email lalu coba lagi.");
    else setMessage("Tautan masuk sudah dikirim. Buka email ini untuk melanjutkan.");
  }
  async function signInWithGoogle() {
    if (!supabase) { setError("Koneksi akun belum dikonfigurasi."); return; }
    if (requireRoleChoice && !roleChoice) { setError("Pilih peran dulu: Pekerja atau User."); return; }
    if (roleChoice) setStoredRoleChoice(roleChoice);
    setBusy(true); setError(""); setMessage("");
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google", options: { redirectTo: `${location.origin}${location.pathname}` },
    });
    setBusy(false);
    if (error) setError("Login Google belum bisa dimulai. Provider Google belum diaktifkan di Supabase — periksa konfigurasi lalu coba lagi.");
  }
  return <main className="dashboard-auth-page">
    <a className="dashboard-brand" href="/"><span className="dashboard-brand-mark dashboard-brand-logo"><img src="/icon.svg" alt="" /></span><span className="dashboard-brand-word">RewangOS</span></a>
    <form className="dashboard-auth-card" onSubmit={send}>
      <span className="dashboard-kicker">AKUN REWANGOS</span><h1>{title}</h1><p>{description}</p>
      {requireRoleChoice && <div className="mt-5"><RoleChoicePicker value={roleChoice} onChange={setRoleChoice} /></div>}
      <label>Email<input type="email" autoComplete="email" required value={email} onChange={event => setEmail(event.target.value)} placeholder="nama@email.com" /></label>
      <button className="dashboard-primary" disabled={busy}>{busy ? "Mengirim tautan…" : "Kirim tautan masuk"}</button>
      <div className="auth-divider" aria-hidden="true"><span>atau</span></div>
      <button type="button" className="google-signin" disabled={busy} onClick={() => void signInWithGoogle()}><GoogleMark /> Masuk dengan Google</button>
      {message && <p className="dashboard-success" role="status">{message}</p>}
      {error && <p className="dashboard-error" role="alert">{error}</p>}
    </form>
  </main>;
}
