import { useEffect, useState } from "react";
import { ArrowLeft } from "lucide-react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "./lib/supabase";
import { DashboardAuth } from "./components/DashboardShell";
import { WorkerWizard } from "./AdminWorkerInput";
import "./admin-worker.css";

// Jalur pendaftaran mandiri (publik): calon pekerja masuk dulu (magic link / Google),
// lalu mengisi wizard yang sama dengan form admin. Bedanya: pendaftaran masuk antrean
// verifikasi dan profil baru tampil di direktori setelah admin menyetujui.
export default function WorkerRegistration() {
  const [user, setUser] = useState<User | null | undefined>(undefined);
  useEffect(() => {
    document.title = "Daftar jadi pekerja | RewangOS";
    if (!supabase) return;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => setUser(session?.user ?? null));
    return () => subscription.unsubscribe();
  }, []);

  if (!supabase) return <div className="intake-page"><main className="intake-shell intake-main">
    <p className="intake-message intake-error" role="alert">Koneksi Supabase belum dikonfigurasi.</p>
  </main></div>;
  if (user === undefined) return <div className="intake-page"><main className="intake-shell intake-main">
    <p role="status">Memeriksa sesi…</p>
  </main></div>;
  if (!user) return <DashboardAuth
    title="Daftar jadi pekerja"
    description="Masuk dulu dengan email atau Google, lalu isi formulir pendaftaran. Profil Anda tampil di direktori setelah disetujui admin."
    shouldCreateUser
  />;
  return <div className="intake-page">
    <header className="intake-header"><div className="intake-shell">
      <a className="font-display" href="/">RewangOS</a><span>Pendaftaran pekerja</span>
      <button type="button" onClick={() => void supabase?.auth.signOut()}>Keluar</button>
    </div></header>
    <main className="intake-shell intake-main">
      <a className="intake-back" href="/"><ArrowLeft size={16} aria-hidden="true" /> Direktori</a>
      <h1 className="font-display">Daftar jadi pekerja</h1>
      <p className="intake-intro">Isi tiga langkah di bawah ini. Admin akan memeriksa data dan dokumen Anda; profil tampil di direktori setelah disetujui.</p>
      <WorkerWizard key={user.id} ownerId={user.id} mode="self" />
    </main>
  </div>;
}
