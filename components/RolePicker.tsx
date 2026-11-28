// Pemilih peran (sekali, permanen) + penolakan akses berbasis peran.
import { useState } from "react";
import { claimRole, type UserRole } from "../lib/roles";

export function RoleChoicePicker({ value, onChange }: { value: UserRole | null; onChange: (role: UserRole) => void }) {
  const options: { id: UserRole; title: string; desc: string }[] = [
    { id: "worker", title: "Pekerja", desc: "Menawarkan jasa dan mengisi profil di direktori." },
    { id: "buyer", title: "Pencari kerja", desc: "Mencari pekerja dan membuka kontak dengan kredit." },
  ];
  return <fieldset>
    <legend className="text-sm font-semibold">Daftar sebagai</legend>
    <div className="mt-2 grid gap-2">
      {options.map(opt => (
        <label key={opt.id} className={`flex cursor-pointer items-start gap-2 rounded-xl border p-3 text-left ${value === opt.id ? "border-[var(--primary)] bg-[var(--surface-2)]" : "border-[var(--line)]"}`}>
          <input type="radio" name="rewang-role-choice" value={opt.id} checked={value === opt.id} onChange={() => onChange(opt.id)} className="mt-1" />
          <span><strong className="block text-sm">{opt.title}</strong><small className="mt-0.5 block text-xs text-[var(--muted)]">{opt.desc}</small></span>
        </label>
      ))}
    </div>
    <p className="mt-2 text-xs text-[var(--muted)]">Peran dipilih sekali saat daftar dan tidak bisa diubah.</p>
  </fieldset>;
}

export function RolePicker({ userEmail, onClaimed }: { userEmail?: string | null; onClaimed: () => void }) {
  const [choice, setChoice] = useState<UserRole | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit() {
    if (!choice || busy) return;
    setBusy(true); setError("");
    const result = await claimRole(choice);
    setBusy(false);
    if (result.ok) onClaimed();
    else setError(result.error ?? "Peran belum bisa disimpan. Coba lagi.");
  }
  return <div className="mx-auto flex min-h-[70vh] w-full max-w-lg flex-col justify-center px-4 py-10">
    <p className="text-xs font-bold tracking-widest text-[var(--primary-2)]">PILIH PERAN</p>
    <h1 className="mt-2 font-display text-2xl font-bold">Pilih peran akun Anda</h1>
    <p className="mt-2 text-sm text-[var(--muted)]">{userEmail ? `Akun ${userEmail} belum memiliki peran. ` : ""}Pilih sekali — peran bersifat permanen dan tidak bisa diubah dari aplikasi.</p>
    <div className="mt-5"><RoleChoicePicker value={choice} onChange={setChoice} /></div>
    {error && <p className="mt-3 text-sm font-semibold text-[var(--bad-text)]" role="alert">{error}</p>}
    <button type="button" className="mt-5 min-h-11 w-full rounded-lg bg-[var(--primary)] px-4 py-3 font-bold text-white disabled:opacity-60" disabled={!choice || busy} onClick={() => void submit()}>{busy ? "Menyimpan…" : "Simpan peran"}</button>
  </div>;
}

export function RoleDenied({ wanted, backHref, backLabel }: { wanted: "worker" | "buyer"; backHref: string; backLabel: string }) {
  const title = wanted === "worker" ? "Halaman ini khusus akun pekerja." : "Halaman ini khusus akun pencari kerja.";
  const detail = wanted === "worker"
    ? "Akun ini terdaftar sebagai pencari kerja dan tidak bisa menjadi pekerja. Peran dipilih sekali saat daftar dan tidak bisa diubah."
    : "Akun pekerja tidak memiliki akses ke halaman pencari kerja.";
  return <div className="mx-auto flex min-h-[70vh] w-full max-w-lg flex-col justify-center px-4 py-10 text-center">
    <p className="text-xs font-bold tracking-widest text-[var(--primary-2)]">AKSES TERBATAS</p>
    <h1 className="mt-2 font-display text-2xl font-bold">{title}</h1>
    <p className="mt-2 text-sm text-[var(--muted)]">{detail}</p>
    <div className="mt-5 flex flex-wrap justify-center gap-2">
      <a href={backHref} className="rounded-lg border border-[var(--line)] px-4 py-2.5 text-sm font-bold">{backLabel}</a>
      <a href="/" className="rounded-lg bg-[var(--primary)] px-4 py-2.5 text-sm font-bold text-white">Direktori</a>
    </div>
  </div>;
}
