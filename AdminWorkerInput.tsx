import { useEffect, useRef, useState, type FormEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, BadgeCheck, Check, Lock, MapPin, UserRound, X } from "lucide-react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "./lib/supabase";
import { categories, consentAccept, consentError, consentExtensions, DuplicateWhatsApp, emptyWorker, imageAccept, imageError, saveWorker, saveWorkerRegistration, slugFromName, whatsappPattern, type PortfolioDraft, type WorkerDraft } from "./lib/worker-intake";
import { loadWilayah, emptyWilayah, wilayahKey, type WilayahData } from "./lib/wilayah";
import { loadJobCategories } from "./lib/job-categories";
import { LEGAL_VERSION } from "./lib/legal";
import { isConsentCleanupConfirmed, isDefinitiveConsentPublishError, shouldRemoveUnattachedBulkConsent, type ConsentPublishOutcome } from "./lib/consent-bulk";
import { ConsentFormContent, PrivacyContent, WorkerTermsContent } from "./LegalPage";
import "./legal.css";
import "./admin-worker.css";
import "./google-auth.css";

const steps = ["Data Diri", "Pekerjaan", "Verifikasi"];

// Draf pendaftaran tersimpan di perangkat (localStorage) supaya isian tidak hilang
// saat halaman dimuat ulang, aplikasi berpindah, atau navigasi kembali.
// File (foto, KTP, portofolio, tanda tangan) tidak ikut tersimpan dan harus dipilih ulang.
const DRAFT_VERSION = 1;
// Draf dari landing page ads (public/landing-ads-worker.html): diisi anonim
// sebelum login, jadi tidak memakai key per-user di atas. Sekali impor ke
// draf wizard mode self, key ini dihapus supaya tidak menimpa pendaftaran
// berikutnya (mis. perangkat dipakai bergantian).
const ADS_DRAFT_KEY = "rewang-ads-draft:v1";
function draftStorageKey(ownerId: string, mode: "admin" | "self") {
  return `rewang-wizard-draft:v${DRAFT_VERSION}:${mode}:${ownerId}`;
}
function loadStoredDraft(ownerId: string, mode: "admin" | "self"): { draft: WorkerDraft; step: number } {
  const fallback = { draft: emptyWorker(), step: 0 };
  try {
    const ownKey = draftStorageKey(ownerId, mode);
    let raw = window.localStorage.getItem(ownKey);
    // Tidak ada draf wizard sendiri dan ini pendaftaran mandiri: impor
    // sekali dari draf landing ads (bila ada), lalu hapus key ads-nya.
    // Mode admin tidak mengimpor: admin mendaftarkan orang lain.
    const fromAds = !raw && mode === "self";
    if (fromAds) raw = window.localStorage.getItem(ADS_DRAFT_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as { draft?: Partial<WorkerDraft>; step?: unknown };
    if (!parsed || typeof parsed !== "object" || !parsed.draft || typeof parsed.draft !== "object") return fallback;
    const step = typeof parsed.step === "number" && parsed.step >= 0 && parsed.step <= 2 ? Math.floor(parsed.step) : 0;
    if (fromAds) {
      try { window.localStorage.removeItem(ADS_DRAFT_KEY); } catch { /* abaikan */ }
    }
    const draft = { ...emptyWorker(), ...parsed.draft };
    // Draf ads lama menyimpan "Kab. Sukoharjo" (singkat); tabel wilayah
    // memakai "Kabupaten Sukoharjo" — samakan supaya pilihan kecamatan dan
    // kelurahan di wizard langsung cocok dengan data wilayah.
    if (draft.kabupaten_kota.startsWith("Kab. ")) draft.kabupaten_kota = `Kabupaten ${draft.kabupaten_kota.slice(5)}`;
    return { draft, step };
  } catch {
    return fallback;
  }
}
function clearStoredDraft(ownerId: string, mode: "admin" | "self") {
  try { window.localStorage.removeItem(draftStorageKey(ownerId, mode)); } catch { /* abaikan */ }
}
const money = new Intl.NumberFormat("id-ID");
const maximumInteger = 2147483647;
const localToday = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());

function Field({ label, children }: { label: ReactNode; children: ReactNode }) {
  return <label className="intake-field"><span>{label}</span>{children}</label>;
}

function FilePicker({ label, accept, multiple, disabled, ariaLabel, onFiles }: {
  label: string; accept: string; multiple?: boolean; disabled?: boolean; ariaLabel?: string;
  onFiles: (files: File[]) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  return <>
    <input ref={inputRef} className="intake-file-input" type="file" accept={accept} multiple={multiple} disabled={disabled} tabIndex={-1} aria-hidden="true" onChange={event => { onFiles(Array.from(event.target.files ?? [])); event.target.value = ""; }} />
    <button type="button" className="intake-file-picker" disabled={disabled} aria-label={ariaLabel} onClick={() => inputRef.current?.click()}>{label}</button>
  </>;
}

const SIGNATURE_WIDTH = 600;
const SIGNATURE_HEIGHT = 220;

function SignaturePad({ defaultName, onSave, onCancel }: {
  defaultName: string;
  onSave: (file: File) => void;
  onCancel: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const hasDrawn = useRef(false);
  const [name, setName] = useState(defaultName);
  const [notice, setNotice] = useState("");
  const [legalDoc, setLegalDoc] = useState<LegalDoc | null>(null);

  const point = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
  };
  const start = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    event.preventDefault();
    canvas.setPointerCapture(event.pointerId);
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    drawing.current = true;
    const { x, y } = point(event);
    ctx.strokeStyle = "#111827";
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(x, y);
  };
  const move = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current) return;
    event.preventDefault();
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const { x, y } = point(event);
    ctx.lineTo(x, y);
    ctx.stroke();
    hasDrawn.current = true;
  };
  const end = () => { drawing.current = false; };
  const clear = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    hasDrawn.current = false;
  };
  const save = () => {
    const signer = name.trim();
    if (!signer) { setNotice("Isi nama penandatangan."); return; }
    if (!hasDrawn.current) { setNotice("Gambar tanda tangan Anda di kanvas."); return; }
    const source = canvasRef.current;
    if (!source) return;
    const composed = document.createElement("canvas");
    composed.width = SIGNATURE_WIDTH;
    composed.height = 320;
    const ctx = composed.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, composed.width, composed.height);
    ctx.drawImage(source, 0, 0);
    ctx.fillStyle = "#111827";
    ctx.font = "700 17px sans-serif";
    ctx.fillText(`Nama: ${signer}`, 16, 256);
    ctx.font = "16px sans-serif";
    ctx.fillText(`Tanggal: ${new Date().toLocaleDateString("id-ID", { timeZone: "Asia/Jakarta", day: "numeric", month: "long", year: "numeric" })}`, 16, 282);
    ctx.fillText(`Formulir Persetujuan Worker v${LEGAL_VERSION} — ditandatangani online`, 16, 308);
    composed.toBlob(blob => {
      if (!blob) { setNotice("Tanda tangan belum bisa disimpan. Coba lagi."); return; }
      onSave(new File([blob], "tanda-tangan-online.png", { type: "image/png" }));
    }, "image/png");
  };
  return <div className="intake-signature">
    <h3>Formulir Persetujuan Worker — versi {LEGAL_VERSION}</h3>
    <p className="intake-signature-statement">Saya telah membaca atau menerima penjelasan tentang <LegalLink doc="worker" onOpen={setLegalDoc}>Ketentuan Worker</LegalLink> dan <LegalLink doc="privacy" onOpen={setLegalDoc}>Kebijakan Privasi</LegalLink> versi {LEGAL_VERSION}. Saya mengizinkan profil, foto, dan portofolio yang saya berikan ditampilkan pada direktori RewangOS, serta nomor WhatsApp saya diberikan kepada Pencari Pekerja yang membuka kontak menggunakan kredit. Saya memahami bahwa foto KTP, jika saya berikan, disimpan privat untuk pemeriksaan internal. Saya dapat meminta koreksi atau penarikan listing melalui kontak resmi RewangOS.</p>
    {legalDoc && <LegalDocPanel doc={legalDoc} onClose={() => setLegalDoc(null)} onOpen={setLegalDoc} />}
    <Field label="Nama penandatangan"><input value={name} onChange={event => setName(event.target.value)} maxLength={120} placeholder="Nama lengkap Anda" /></Field>
    <p className="intake-signature-hint">Gambar tanda tangan di bawah ini dengan jari atau mouse.</p>
    <canvas ref={canvasRef} className="intake-signature-canvas" width={SIGNATURE_WIDTH} height={SIGNATURE_HEIGHT} aria-label="Kanvas tanda tangan" onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerLeave={end} onPointerCancel={end} />
    {notice && <p role="alert" className="intake-message intake-error">{notice}</p>}
    <div className="intake-signature-actions">
      <button type="button" className="intake-secondary" onClick={clear}>Hapus</button>
      <button type="button" className="intake-secondary" onClick={onCancel}>Batal</button>
      <button type="button" className="intake-primary" onClick={save}>Simpan tanda tangan</button>
    </div>
  </div>;
}

type LegalDoc = "worker" | "privacy" | "consent";

function LegalLink({ doc, onOpen, children }: { doc: LegalDoc; onOpen: (doc: LegalDoc) => void; children: ReactNode }) {
  return <button type="button" className="intake-legal-link" onClick={() => onOpen(doc)}>{children}</button>;
}

function LegalDocPanel({ doc, onClose, onOpen }: { doc: LegalDoc; onClose: () => void; onOpen: (doc: LegalDoc) => void }) {
  const panelRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const title = doc === "worker" ? "Ketentuan Worker" : doc === "privacy" ? "Kebijakan Privasi" : "Formulir Persetujuan Worker";
  useEffect(() => { panelRef.current?.focus(); bodyRef.current?.scrollTo(0, 0); }, [doc]);
  return <section ref={panelRef} tabIndex={-1} className="intake-legal-panel" aria-label={title}>
    <div className="intake-legal-panel-head">
      <h3>{title}</h3>
      <p>Versi {LEGAL_VERSION}</p>
      <button type="button" className="intake-secondary" onClick={onClose}>Tutup</button>
    </div>
    <div ref={bodyRef} className="intake-legal-panel-body">
      {doc === "worker" && <WorkerTermsContent />}
      {doc === "privacy" && <PrivacyContent />}
      {doc === "consent" && <ConsentFormContent onOpenDoc={onOpen} />}
    </div>
  </section>;
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return <label className="intake-choice intake-toggle"><span>{label}</span>
    <input type="checkbox" role="switch" checked={checked} onChange={event => onChange(event.target.checked)} />
  </label>;
}

function WorkerPreview({ draft, photo }: { draft: WorkerDraft; photo: File | null }) {
  const [image, setImage] = useState("");
  useEffect(() => {
    const url = photo ? URL.createObjectURL(photo) : "";
    setImage(url);
    return () => { if (url) URL.revokeObjectURL(url); };
  }, [photo]);
  const name = draft.nama_lengkap.trim();
  return <aside className="intake-preview" aria-labelledby="intake-preview-title">
    <h2 id="intake-preview-title">Pratinjau kartu</h2>
    <article className="intake-card">
      <div className="intake-card-body">
        <div className="intake-identity">
          <div className="intake-avatar">
            {image ? <img alt="" src={image} /> : name ? name.split(/\s+/).slice(0, 2).map(part => part[0]).join("").toUpperCase() : <UserRound size={22} aria-hidden="true" />}
          </div>
          <div>
            <div className="intake-name-row"><h3>{name || "Nama pekerja"}</h3>{draft.is_verified && <span className="intake-verified"><BadgeCheck size={13} aria-hidden="true" /> Terverifikasi</span>}</div>
            <p className="intake-category">{draft.kategori_utama || "Kategori pekerjaan"}</p>
            <p className="intake-location"><MapPin size={13} aria-hidden="true" />{draft.kecamatan || "Kecamatan"}, Solo Raya</p>
          </div>
        </div>
        <div className="intake-badges">
          <span className={draft.is_available ? "intake-available" : "intake-unavailable"}>{draft.is_available ? "Tersedia" : "Sibuk"}</span>
        </div>
        {draft.bio.trim() && <p className="intake-bio">{draft.bio.trim()}</p>}
        {draft.keahlian.length > 0 && <ul className="intake-skill-preview">{draft.keahlian.map(skill => <li key={skill}>{skill}</li>)}</ul>}
        <p className="intake-rate">{draft.tarif_harian ? <><strong>Rp {money.format(Number(draft.tarif_harian))}</strong> /hari</> : <strong>Belum diisi</strong>}</p>
      </div>
      <p className="intake-card-footer"><Lock size={15} aria-hidden="true" /> Kontak terkunci</p>
    </article>
  </aside>;
}

export function WorkerWizard({ ownerId, mode }: { ownerId: string; mode: "admin" | "self" }) {
  const storageKey = draftStorageKey(ownerId, mode);
  const [initialDraft] = useState(() => loadStoredDraft(ownerId, mode));
  const [draft, setDraft] = useState<WorkerDraft>(initialDraft.draft);
  const [step, setStep] = useState(initialDraft.step);
  useEffect(() => {
    try { window.localStorage.setItem(storageKey, JSON.stringify({ draft, step })); } catch { /* penyimpanan penuh / tidak tersedia: abaikan */ }
  }, [draft, step, storageKey]);
  const [photo, setPhoto] = useState<File | null>(null);
  const [ktp, setKtp] = useState<File | null>(null);
  const [consent, setConsent] = useState<File | null>(null);
  const [signing, setSigning] = useState(false);
  const [legalDoc, setLegalDoc] = useState<LegalDoc | null>(null);
  const [signaturePreview, setSignaturePreview] = useState("");
  const [portfolios, setPortfolios] = useState<PortfolioDraft[]>([]);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [saving, setSaving] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const pending = useRef(false);
  const [focusStep, setFocusStep] = useState(0);
  useEffect(() => { if (focusStep) heading.current?.focus(); }, [focusStep]);
  const [wilayah, setWilayah] = useState<WilayahData>(emptyWilayah);
  const [wilayahLoading, setWilayahLoading] = useState(true);
  const [wilayahError, setWilayahError] = useState("");
  const [managedCategories, setManagedCategories] = useState<string[]>([]);
  useEffect(() => {
    let active = true;
    loadWilayah(supabase).then(data => { if (active) { setWilayah(data); setWilayahLoading(false); } }).catch(() => { if (active) { setWilayahError("Data wilayah belum bisa dimuat. Muat ulang halaman."); setWilayahLoading(false); } });
    loadJobCategories(supabase).then(data => { if (active) setManagedCategories(data); }).catch(() => { if (active) setManagedCategories([]); });
    return () => { active = false; };
  }, []);

  function go(next: number, message = "") {
    setError(message);
    setStep(next);
    setFocusStep(count => count + 1);
  }

  function change<K extends keyof WorkerDraft>(key: K, value: WorkerDraft[K]) {
    setDraft(current => ({ ...current, [key]: value }));
    if (key === "no_wa") setError("");
  }

  const text = (key: keyof Pick<WorkerDraft, "nama_lengkap" | "nama_panggilan" | "no_wa" | "tanggal_lahir" | "kelurahan" | "tarif_harian" | "tarif_per_jam" | "pengalaman_tahun">) => ({
    name: key, value: draft[key], onChange: (event: React.ChangeEvent<HTMLInputElement>) => change(key, event.target.value),
  });
  const chooseImage = (file: File | undefined, setter: (file: File) => void) => {
    if (!file) return;
    const issue = imageError(file);
    setError(issue);
    if (!issue) setter(file);
  };
  const skills = Object.hasOwn(categories, draft.kategori_utama) ? categories[draft.kategori_utama as keyof typeof categories] : [];
  // Keahlian di luar daftar kategori (mis. keahlian lain yang ditulis di
  // form landing ads): tetap tampil tercentang di ceklist supaya impor draf
  // tidak menghilangkan apa yang sudah diisi. Melepas centangnya menghapus
  // keahlian itu dari draf, sama seperti keahlian kategori.
  const extraSkills = draft.keahlian.filter(skill => !skills.includes(skill));
  const slug = slugFromName(draft.nama_lengkap);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current) return;
    if (step === 0 && !slug) { setError("Nama lengkap harus memuat huruf atau angka untuk membuat slug."); return; }
    if (step === 1 && !draft.kelurahan.trim()) { setError("Isi kelurahan atau desa."); return; }
    if (step < 2) { go(step + 1); return; }
    if (!draft.izin_sebar_nomor || !supabase) return;
    if (!consent || consentError(consent)) { setError(mode === "self" ? "Tandatangani formulir persetujuan Worker secara online." : "Unggah formulir persetujuan Worker yang sudah ditandatangani."); return; }
    if (portfolios.some(item => !item.title.trim())) { setError("Isi judul untuk setiap foto portofolio."); return; }
    setSuccess("");
    setError("");
    setSaving(true);
    pending.current = true;
    try {
      if (mode === "self") {
        await saveWorkerRegistration(supabase, ownerId, draft, photo, ktp, portfolios, consent);
        clearStoredDraft(ownerId, mode);
        // Pendaftaran mandiri selesai: langsung ke dashboard worker
        // (profil + status verifikasi terlihat di sana).
        window.location.replace("/pekerja");
        return;
      }
      await saveWorker(supabase, ownerId, draft, photo, ktp, portfolios, consent);
      setSuccess(`${draft.nama_lengkap.trim()} berhasil disimpan. Formulir siap untuk pekerja berikutnya.`);
      clearStoredDraft(ownerId, mode);
      form.current?.reset();
      setDraft(emptyWorker());
      setPhoto(null);
      setKtp(null);
      setConsent(null);
      setSigning(false);
      if (signaturePreview) URL.revokeObjectURL(signaturePreview);
      setSignaturePreview("");
      setPortfolios([]);
      go(0);
    } catch (issue) {
      if (issue instanceof DuplicateWhatsApp) go(0, "Nomor WhatsApp sudah terdaftar. Periksa nomor atau gunakan nomor lain.");
      else setError(issue instanceof Error ? issue.message : "Pekerja belum bisa disimpan. Coba lagi.");
    } finally {
      pending.current = false;
      setSaving(false);
    }
  }

  return <>
    <ol className="intake-steps" aria-label="Langkah input pekerja">{steps.map((label, index) =>
      <li key={label} aria-current={step === index ? "step" : undefined}>
        <button type="button" disabled={index > step || saving} onClick={() => { if (index < step) go(index); }}>
          <span className="intake-step-number">{index < step ? <Check size={17} aria-label="Selesai" /> : index + 1}</span>
          <span>{label}</span>
        </button>
      </li>)}</ol>
    <div className="intake-progress" aria-hidden="true"><span style={{ width: `${((step + 1) / steps.length) * 100}%` }} /></div>
    {success && <p className="intake-message intake-positive" role="status"><Check size={17} aria-hidden="true" /> {success}</p>}
    <div className="intake-layout">
      <form className="intake-form" ref={form} onSubmit={submit}>
        <div className="intake-form-heading">
          <p>Langkah {step + 1} dari 3</p>
          <h2 ref={heading} tabIndex={-1}>{steps[step]}</h2>
          <p>{["Isi identitas dan kontak WhatsApp pekerja.", "Tentukan area kerja, tarif, dan keahlian.", mode === "self" ? "Tandatangani formulir izin tampil sekali saat mendaftar." : "Unggah formulir izin tampil sekali saat mendaftarkan pekerja."][step]}</p>
        </div>
        <fieldset key={step} className="intake-fields" disabled={saving} aria-label={steps[step]}>
          {step === 0 && <>
            <Field label="Nama lengkap"><input {...text("nama_lengkap")} required maxLength={120} /></Field>
            <Field label="Nama panggilan (opsional)"><input {...text("nama_panggilan")} maxLength={60} /></Field>
            <Field label="Nomor WhatsApp"><input {...text("no_wa")} type="tel" inputMode="numeric" autoComplete="off" pattern={whatsappPattern.source} title="Mulai dengan 08 dan isi 10–13 digit." placeholder="08xxxxxxxxxx" required maxLength={13} aria-describedby="intake-wa-hint" /><small id="intake-wa-hint">10–13 digit, diawali 08, tanpa spasi.</small></Field>
            {mode === "admin" && <Field label={<>Email login pekerja <span className="intake-optional">Opsional</span></>}><input type="email" value={draft.email} onChange={event => change("email", event.target.value)} maxLength={254} autoComplete="off" placeholder="nama@email.com" aria-describedby="intake-email-hint" /><small id="intake-email-hint">Worker memakai email ini untuk masuk dengan Google ke Ruang worker.</small></Field>}
            <Field label="Jenis kelamin (opsional)"><select value={draft.jenis_kelamin} onChange={event => change("jenis_kelamin", event.target.value)}>
              <option value="">Pilih jenis kelamin</option><option value="perempuan">Perempuan</option><option value="laki-laki">Laki-laki</option>
            </select></Field>
            <Field label="Tanggal lahir (opsional)"><input {...text("tanggal_lahir")} type="date" max={localToday()} /></Field>
            <Field label="Slug profil"><input value={slug} readOnly placeholder="Dibuat dari nama lengkap" /><small>Nama yang sama mendapat akhiran otomatis.</small></Field>
            <div className="intake-wide">
              <Field label="Foto profil (opsional)"><FilePicker label="Pilih file" accept={imageAccept} onFiles={files => chooseImage(files[0], setPhoto)} /><small>JPG, PNG, atau WebP. Maks. 5 MB.</small></Field>
              {photo && <SelectedFile file={photo} onRemove={() => setPhoto(null)} />}
            </div>
          </>}
          {step === 1 && <>
            <Field label="Kategori utama"><select required value={draft.kategori_utama} onChange={event => setDraft(current => ({ ...current, kategori_utama: event.target.value, keahlian: [] }))}>
              <option value="">Pilih kategori</option>{(managedCategories.length ? managedCategories : Object.keys(categories)).map(category => <option key={category}>{category}</option>)}
            </select></Field>
            <Field label="Kecamatan"><select required value={wilayahKey(draft.kabupaten_kota, draft.kecamatan)} disabled={wilayahLoading} onChange={event => {
              const [kabupaten, kecamatan] = event.target.value.split("::");
              setDraft(current => ({ ...current, kecamatan: kecamatan ?? "", kelurahan: "", kabupaten_kota: kabupaten ?? "" }));
            }}><option value="">{wilayahLoading ? "Memuat wilayah…" : "Pilih kecamatan"}</option>{Object.entries(wilayah.kecamatanByKabupaten).map(([kabupaten, kecamatanList]) => <optgroup key={kabupaten} label={kabupaten}>{kecamatanList.map(value => <option key={wilayahKey(kabupaten, value)} value={wilayahKey(kabupaten, value)}>{value}</option>)}</optgroup>)}</select></Field>
            <Field label="Kelurahan / desa"><select required value={draft.kelurahan} disabled={wilayahLoading || !draft.kecamatan} onChange={event => change("kelurahan", event.target.value)}><option value="">{wilayahLoading ? "Memuat wilayah…" : "Pilih kelurahan / desa"}</option>{(wilayah.kelurahanByKecamatan[wilayahKey(draft.kabupaten_kota, draft.kecamatan)] ?? []).map(value => <option key={value} value={value}>{value}</option>)}</select></Field>
            {wilayahError && <p role="alert" className="intake-message intake-error">{wilayahError}</p>}
            <Field label="Kabupaten / kota"><input value={draft.kabupaten_kota} readOnly placeholder="Mengikuti kecamatan" /></Field>
            <Field label="Tarif harian"><span className="intake-currency"><b aria-hidden="true">Rp</b><input {...text("tarif_harian")} type="number" min={1} max={maximumInteger} required /></span></Field>
            <Field label="Tarif per jam (opsional)"><span className="intake-currency"><b aria-hidden="true">Rp</b><input {...text("tarif_per_jam")} type="number" min={1} max={maximumInteger} /></span></Field>
            <Field label="Pengalaman, dalam tahun (opsional)"><input {...text("pengalaman_tahun")} type="number" min={0} max={100} /></Field>
            <fieldset className="intake-wide intake-skills"><legend>Keahlian</legend>
              {skills.length ? <div>{skills.map(skill => <label className="intake-choice" key={skill}>
                <input type="checkbox" checked={draft.keahlian.includes(skill)} onChange={event => change("keahlian", event.target.checked ? [...draft.keahlian, skill] : draft.keahlian.filter(value => value !== skill))} />{skill}
              </label>)}</div> : <small>Pilih kategori untuk melihat pilihan keahlian.</small>}
              {extraSkills.length > 0 && <div>{extraSkills.map(skill => <label className="intake-choice" key={skill}>
                <input type="checkbox" checked onChange={event => change("keahlian", event.target.checked ? [...draft.keahlian, skill] : draft.keahlian.filter(value => value !== skill))} />{skill}
              </label>)}</div>}
            </fieldset>
            <div className="intake-wide"><Field label="Bio (opsional)"><textarea rows={3} maxLength={200} value={draft.bio} onChange={event => change("bio", event.target.value)} /><small>{draft.bio.length}/200 karakter</small></Field></div>
          </>}
          {step === 2 && <>
            <div className="intake-wide">
              <Field label="Foto KTP (opsional)"><FilePicker label="Pilih file" accept={imageAccept} onFiles={files => chooseImage(files[0], setKtp)} /><small>Hanya admin yang dapat mengaksesnya. Maks. 5 MB.</small></Field>
              {ktp && <SelectedFile file={ktp} onRemove={() => setKtp(null)} />}
            </div>
            <div className="intake-wide">
              <Field label={`Foto portofolio (${portfolios.length}/3)`}><FilePicker label="Pilih foto" accept={imageAccept} multiple disabled={portfolios.length === 3} onFiles={files => {
                if (!files.length) return;
                const issue = portfolios.length + files.length > 3 ? "Maksimal 3 foto portofolio." : files.map(imageError).find(Boolean);
                setError(issue || "");
                if (!issue) setPortfolios(current => [...current, ...files.map(file => ({ id: crypto.randomUUID(), file, title: "" }))]);
              }} /><small>Foto portofolio dapat dilihat publik. JPG, PNG, atau WebP, maks. 5 MB per foto.</small></Field>
              {portfolios.map((item, index) => <div className="intake-portfolio" key={item.id}>
                <SelectedFile file={item.file} onRemove={() => setPortfolios(current => current.filter(value => value.id !== item.id))} />
                <Field label={`Judul portofolio ${index + 1}`}><input required maxLength={120} value={item.title} onChange={event => {
                  const title = event.target.value;
                  setPortfolios(current => current.map(value => value.id === item.id ? { ...value, title } : value));
                }} /></Field>
              </div>)}
            </div>
            {mode === "admin" && <Toggle label="Sudah Test Call" checked={draft.is_verified} onChange={checked => change("is_verified", checked)} />}
            <Toggle label="Tersedia untuk bekerja" checked={draft.is_available} onChange={checked => change("is_available", checked)} />
            <div className="intake-wide">
              <p>Bacakan <LegalLink doc="worker" onOpen={setLegalDoc}>Ketentuan Worker</LegalLink> dan <LegalLink doc="privacy" onOpen={setLegalDoc}>Kebijakan Privasi</LegalLink>, lalu {mode === "self" ? "tandatangani" : "minta Worker menandatangani"} <LegalLink doc="consent" onOpen={setLegalDoc}>formulir persetujuan versi {LEGAL_VERSION}</LegalLink>.</p>
              {legalDoc && <LegalDocPanel doc={legalDoc} onClose={() => setLegalDoc(null)} onOpen={setLegalDoc} />}
              {mode === "self" ? <>
                {signing
                  ? <SignaturePad defaultName={draft.nama_lengkap.trim()} onCancel={() => setSigning(false)} onSave={file => {
                      if (signaturePreview) URL.revokeObjectURL(signaturePreview);
                      setSignaturePreview(URL.createObjectURL(file));
                      setConsent(file);
                      setError("");
                      setSigning(false);
                    }} />
                  : consent
                    ? <>
                      <div className="intake-signature-preview">
                        <img alt="Pratinjau tanda tangan online" src={signaturePreview} />
                        <p>Tanda tangan tersimpan. Disimpan privat dan hanya dapat diakses admin.</p>
                      </div>
                      <div className="intake-signature-actions">
                        <button type="button" className="intake-secondary" onClick={() => setSigning(true)}>Ubah tanda tangan</button>
                        <button type="button" className="intake-secondary" onClick={() => { if (signaturePreview) URL.revokeObjectURL(signaturePreview); setSignaturePreview(""); setConsent(null); }}>Hapus</button>
                      </div>
                    </>
                    : <><button type="button" className="intake-file-picker" onClick={() => setSigning(true)}>Tanda tangani secara online</button><small>Tanda tangan digambar langsung di layar. Disimpan privat dan hanya dapat diakses admin.</small></>}
              </> : <>
                <Field label="Formulir persetujuan bertanda tangan"><FilePicker label="Pilih file" accept={consentAccept} onFiles={files => { const file = files[0]; if (!file) return; const issue = consentError(file); setError(issue); if (!issue) setConsent(file); }} /><small>PDF atau foto, maksimal 5 MB. Disimpan privat dan hanya dapat diakses admin.</small></Field>
                {consent && <SelectedFile file={consent} onRemove={()=>setConsent(null)} />}
              </>}
            </div>
            <label className="intake-choice intake-consent intake-wide"><input type="checkbox" name="izin_sebar_nomor" required checked={draft.izin_sebar_nomor} onChange={event => change("izin_sebar_nomor", event.target.checked)} /> <span>{mode === "self" ? "Saya menyetujui penayangan profil serta pembagian nomor WhatsApp saya kepada Pencari Pekerja yang membuka kontak." : "Saya sudah memeriksa tanda tangan dan memastikan Worker menyetujui penayangan profil serta pembagian nomor kepada Pencari Pekerja yang membuka kontak."} <strong>(Wajib)</strong></span></label>
          </>}
        </fieldset>
        {error && <p role="alert" className="intake-message intake-error">{error}</p>}
        <div className="intake-actions">
          {step > 0 && <button type="button" className="intake-secondary" disabled={saving} onClick={() => go(step - 1)}><ArrowLeft size={16} aria-hidden="true" /> Kembali</button>}
          <button className="intake-primary" disabled={saving}>{saving ? "Menyimpan…" : step === 2 ? (mode === "self" ? "Kirim pendaftaran" : "Simpan & Tambah Lagi") : <>Lanjut ke {steps[step + 1]} <ArrowRight size={16} aria-hidden="true" /></>}</button>
        </div>
      </form>
      <WorkerPreview draft={draft} photo={photo} />
    </div>
  </>;
}

function SelectedFile({ file, onRemove }: { file: File; onRemove: () => void }) {
  return <div className="intake-file"><span>{file.name}</span><button type="button" aria-label={`Hapus ${file.name}`} onClick={onRemove}><X size={17} aria-hidden="true" /></button></div>;
}

type WorkerListing = {
  id: number;
  nama: string;
  kategori: string;
  is_available: boolean;
  listing_active: boolean;
  consent_recorded_at: string | null;
  consent_withdrawn_at: string | null;
};

export function WorkerListingConsent({ adminId, onChange, refreshKey }: { adminId: string; onChange: () => void; refreshKey?: number }) {
  const [list,setList]=useState<WorkerListing[]>([]);
  const [listStatus,setListStatus]=useState<"loading"|"loaded"|"error">("loading");
  const [listError,setListError]=useState("");
  const [file,setFile]=useState<File|null>(null);
  const [selectedId,setSelectedId]=useState<number|null>(null);
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  const [confirmWithdrawId,setConfirmWithdrawId]=useState<number|null>(null);
  const [selectedIds,setSelectedIds]=useState<number[]>([]);
  const [bulkFile,setBulkFile]=useState<File|null>(null);
  const [bulkBusy,setBulkBusy]=useState(false);
  const [bulkNeedsReview,setBulkNeedsReview]=useState(false);
  async function refresh(): Promise<WorkerListing[] | null> {
    setListStatus("loading");
    if(!supabase){
      setListError("Koneksi akun belum tersedia.");setListStatus("error");return null;
    }
    try {
      const {data,error}=await supabase.rpc("admin_list_worker_listings");
      if(error || !Array.isArray(data)){
        setListError("Daftar izin belum bisa dimuat. Pastikan migrasi legal sudah diterapkan, lalu coba lagi.");
        setListStatus("error");
        return null;
      }
      const nextList=data as WorkerListing[];
      setList(nextList);
      setListError("");
      setListStatus("loaded");
      return nextList;
    } catch {
      setListError("Daftar izin belum bisa dimuat. Periksa koneksi lalu coba lagi.");
      setListStatus("error");
      return null;
    }
  }
  async function refreshAfterBulkReview() {
    const nextList=await refresh();
    if(!nextList)return;
    const recordableIds=new Set(nextList.filter(worker=>!worker.consent_recorded_at || Boolean(worker.consent_withdrawn_at)).map(worker=>worker.id));
    setSelectedIds(current=>current.filter(id=>recordableIds.has(id)));
    setBulkNeedsReview(false);
    setMessage("Daftar diperbarui. Status izin sudah diperiksa; pilih kembali pekerja yang masih perlu diproses.");
  }
  useEffect(()=>{void refresh();},[refreshKey]);

  async function publish() {
    if(!supabase || listStatus!=="loaded" || !file || selectedId===null)return;
    const issue=consentError(file);
    if(issue){setMessage(issue);return;}
    setBusy(true);setMessage("");
    try {
    const path=`${adminId}/${crypto.randomUUID()}/persetujuan.${consentExtensions[file.type]}`;
    const {error:uploadError}=await supabase.storage.from("worker-private-consent").upload(path,file,{contentType:file.type});
    if(uploadError){setMessage("Formulir belum bisa diunggah.");return;}
    const {error}=await supabase.rpc("admin_publish_worker_with_consent",{
      p_worker_id:selectedId,p_consent_path:path,p_consent_version:LEGAL_VERSION,
    });
    if(error){
      // Keep the file if the server may have saved the consent before losing the response.
      if (error.code === "22023" || error.code === "P0002" || error.code === "42501") {
        await supabase.storage.from("worker-private-consent").remove([path]);
      }
      setMessage("Listing belum bisa diterbitkan. Periksa formulir dan migrasi.");
    } else {
      setMessage("Izin tampil pekerja tercatat.");
      setSelectedId(null);setFile(null);
      setSelectedIds(current => current.filter(id => id !== selectedId));
      await refresh();onChange();
    }
    } catch {
      setMessage("Listing belum bisa diterbitkan. Periksa koneksi lalu coba lagi.");
    } finally {
      setBusy(false);
    }
  }

  async function publishBulk() {
    if(!supabase || listStatus!=="loaded" || !bulkFile || selectedIds.length===0 || bulkNeedsReview)return;
    const issue=consentError(bulkFile);
    if(issue){setMessage(issue);return;}
    const targets=list.filter(worker => selectedIds.includes(worker.id) && (!worker.consent_recorded_at || Boolean(worker.consent_withdrawn_at)));
    if(!targets.length){setMessage("Tidak ada pekerja yang bisa dicatat izinnya.");return;}
    setBulkBusy(true);setMessage("");
    const successNames:string[]=[];
    const rejectedNames:string[]=[];
    const uncertainNames:string[]=[];
    const unprocessedNames:string[]=[];
    const retryIds:number[]=[];
    const outcomes: ConsentPublishOutcome[]=[];
    let rpcAttempted=false;
    try {
      const path=adminId+"/"+crypto.randomUUID()+"/persetujuan."+consentExtensions[bulkFile.type];
      const {error:uploadError}=await supabase.storage.from("worker-private-consent").upload(path,bulkFile,{contentType:bulkFile.type});
      if(uploadError){setMessage("Formulir belum bisa diunggah. Pilihan dan formulir tetap tersedia untuk dicoba lagi.");return;}
      let uncertainAt=-1;
      for (let index=0; index<targets.length; index++) {
        const worker=targets[index];
        try {
          rpcAttempted=true;
          const {error}=await supabase.rpc("admin_publish_worker_with_consent",{
            p_worker_id:worker.id,p_consent_path:path,p_consent_version:LEGAL_VERSION,
          });
          if(!error){
            outcomes.push("saved");
            successNames.push(worker.nama);
          } else if(isDefinitiveConsentPublishError(error)){
            outcomes.push("definitive-failure");
            rejectedNames.push(worker.nama);
            retryIds.push(worker.id);
          } else {
            outcomes.push("uncertain-failure");
            uncertainNames.push(worker.nama);
            retryIds.push(worker.id);
            uncertainAt=index;
            break;
          }
        } catch {
          outcomes.push("uncertain-failure");
          uncertainNames.push(worker.nama);
          retryIds.push(worker.id);
          uncertainAt=index;
          break;
        }
      }
      if(uncertainAt>=0){
        const notAttempted=targets.slice(uncertainAt+1);
        unprocessedNames.push(...notAttempted.map(worker=>worker.nama));
        retryIds.push(...notAttempted.map(worker=>worker.id));
        setBulkNeedsReview(true);
      }
      let cleanupConfirmed = false;
      if (shouldRemoveUnattachedBulkConsent(outcomes)) {
        const { error: cleanupError } = await supabase.storage.from("worker-private-consent").remove([path]);
        cleanupConfirmed = isConsentCleanupConfirmed(cleanupError);
      }
      setSelectedIds(retryIds);
      if(successNames.length===targets.length){
        setBulkFile(null);
        setMessage("Izin tampil tercatat untuk "+successNames.length+" pekerja: "+successNames.join(", ")+".");
      } else {
        const parts:string[]=[];
        if(successNames.length)parts.push("Tercatat ("+successNames.length+"): "+successNames.join(", ")+".");
        if(rejectedNames.length)parts.push("Ditolak ("+rejectedNames.length+"): "+rejectedNames.join(", ")+".");
        if(uncertainNames.length)parts.push("Belum terkonfirmasi ("+uncertainNames.length+"): "+uncertainNames.join(", ")+".");
        if(unprocessedNames.length)parts.push("Belum diproses ("+unprocessedNames.length+"): "+unprocessedNames.join(", ")+".");
        parts.push(cleanupConfirmed ? "Unggahan yang tidak terpakai dibersihkan." : "Formulir tetap disimpan.");
        if(uncertainNames.length)parts.push("Muat ulang daftar dan periksa status izin sebelum mencoba lagi.");
        setMessage(parts.join(" "));
      }
      const refreshed=await refresh();
      if(refreshed){
        const recordableIds=new Set(refreshed.filter(worker=>!worker.consent_recorded_at || Boolean(worker.consent_withdrawn_at)).map(worker=>worker.id));
        setSelectedIds(current=>current.filter(id=>recordableIds.has(id)));
      }
      if(successNames.length)onChange();
    } catch {
      setMessage(rpcAttempted ? "Izin belum bisa dipastikan tersimpan. Formulir dan pilihan tetap tersedia; muat ulang daftar sebelum mencoba lagi." : "Formulir belum bisa diproses. Pilihan dan formulir tetap tersedia untuk dicoba lagi.");
      if(rpcAttempted)setBulkNeedsReview(true);
    } finally {
      setBulkBusy(false);
    }
  }
  async function withdraw(id:number) {
    if(!supabase || listStatus!=="loaded")return;
    setConfirmWithdrawId(null);
    setBusy(true);setMessage("");
    try {
      const {error}=await supabase.rpc("admin_withdraw_worker_listing",{p_worker_id:id});
      if(error){ setMessage("Listing belum bisa dinonaktifkan."); }
      else {
        setMessage("Listing dinonaktifkan. Kontak baru tidak dapat dibuka.");
        await refresh();onChange();
      }
    } catch {
      setMessage("Listing belum bisa dinonaktifkan. Periksa koneksi lalu coba lagi.");
    } finally {
      setBusy(false);
    }
  }
  const recordable=list.filter(worker => !worker.consent_recorded_at || Boolean(worker.consent_withdrawn_at));
  const allSelected=recordable.length>0 && recordable.every(worker => selectedIds.includes(worker.id));
  return <section className="mt-10 rounded-[1.25rem] bg-white p-5 shadow-[var(--shadow)]" aria-labelledby="listing-title">
    <h2 id="listing-title" className="font-display text-xl font-bold">Izin tampil pekerja</h2>
    <p className="mt-2 text-sm">Catat persetujuan penayangan profil atau penarikan izin pekerja.</p>
    <button type="button" className="intake-secondary mt-3" disabled={busy || bulkBusy || listStatus === "loading"} onClick={()=>void (bulkNeedsReview ? refreshAfterBulkReview() : refresh())}>{listStatus === "loading" ? "Memuat daftar…" : bulkNeedsReview ? "Periksa status izin" : "Muat ulang daftar"}</button>
    {message && <p role="status" className="intake-message">{message}</p>}
    {listStatus === "loading" && <p role="status" className="mt-3 text-sm">Memuat status izin pekerja…</p>}
    {listStatus === "error" && <div className="mt-3"><p className="intake-message" role="alert">{listError}</p><button type="button" className="intake-secondary mt-2" disabled={busy || bulkBusy} onClick={()=>void refresh()}>Coba muat ulang daftar</button></div>}
    {listStatus === "loaded" && list.length === 0 && <p className="mt-3 text-sm" role="status">Belum ada pekerja yang perlu diperiksa izinnya.</p>}
    {recordable.length > 0 && <div className="mt-4 rounded-lg border border-[var(--line)] bg-[var(--surface-2)] p-3">
      <p className="text-sm font-bold">Catat izin massal</p>
      <p className="mt-1 text-sm">Centang pekerja yang belum tercatat, unggah satu formulir, lalu simpan sekali untuk semuanya.</p>
      <label className="mt-3 flex cursor-pointer items-center gap-2 text-sm">
        <input type="checkbox" checked={allSelected} disabled={listStatus !== "loaded" || bulkBusy || bulkNeedsReview} onChange={event => setSelectedIds(event.target.checked ? recordable.map(worker => worker.id) : [])} />
        Pilih semua yang belum tercatat ({recordable.length})
      </label>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <FilePicker label="Pilih formulir" accept={consentAccept} disabled={listStatus !== "loaded" || bulkBusy || bulkNeedsReview} ariaLabel="Pilih file formulir persetujuan untuk pencatatan massal" onFiles={files => {
          const chosen = files[0]; const issue = chosen ? consentError(chosen) : "";
          setBulkFile(issue ? null : chosen ?? null);
          setMessage(issue);
        }} />
        {bulkFile && <SelectedFile file={bulkFile} onRemove={() => setBulkFile(null)} />}
        <button type="button" className="intake-primary" disabled={listStatus !== "loaded" || bulkBusy || bulkNeedsReview || selectedIds.length === 0 || !bulkFile} onClick={() => void publishBulk()}>
          {bulkBusy ? "Menyimpan…" : `Simpan izin untuk ${selectedIds.length} pekerja`}
        </button>
      </div>
      {bulkNeedsReview && <p className="mt-2 text-sm" role="status">Pekerja dengan hasil belum pasti tidak dapat dicoba ulang sampai daftar dimuat ulang dan status izinnya diperiksa.</p>}{selectedIds.length > 0 && <p className="mt-2 text-sm">{selectedIds.length} pekerja dipilih.</p>}
    </div>}
    <div className="mt-4 max-h-96 space-y-3 overflow-y-auto">
      {list.map(worker => {
        const canRecordConsent = !worker.consent_recorded_at || Boolean(worker.consent_withdrawn_at);
        const consentLabel = worker.consent_withdrawn_at
          ? "Izin ditarik"
          : worker.consent_recorded_at
            ? "Izin tercatat"
            : "Belum tercatat";
        const consentOk = Boolean(worker.consent_recorded_at) && !worker.consent_withdrawn_at;
        const listingLabel = worker.listing_active ? "Listing aktif" : "Listing disembunyikan";
        return <article key={worker.id} className="rounded-lg border border-[var(--line)] p-3">
          <div className="flex flex-wrap items-start gap-3">
            {canRecordConsent && <input type="checkbox" className="mt-1 h-4 w-4 shrink-0" checked={selectedIds.includes(worker.id)} disabled={listStatus !== "loaded" || busy || bulkBusy || bulkNeedsReview} aria-label={`Pilih ${worker.nama} untuk pencatatan massal`} onChange={event => setSelectedIds(current => event.target.checked ? [...current, worker.id] : current.filter(id => id !== worker.id))} />}
            <div className="min-w-0 flex-1">
              <strong>{worker.nama}</strong>
              <p className="text-sm">{worker.kategori}</p>
              <p className="mt-1"><span className={consentOk ? "intake-positive" : "intake-unavailable"}>{consentLabel}</span></p>
              <p className="mt-1 text-sm">{listingLabel}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {canRecordConsent && <FilePicker label={worker.consent_withdrawn_at ? "Catat izin baru" : "Catat izin"} accept={consentAccept} disabled={listStatus !== "loaded" || busy || bulkBusy} ariaLabel={`Pilih file formulir persetujuan ${worker.nama}`} onFiles={files => {
                const chosen = files[0]; const issue = chosen ? consentError(chosen) : "";
                setFile(issue ? null : chosen ?? null);
                if (chosen && !issue) setSelectedId(worker.id);
                setMessage(issue);
              }} />}
              {worker.listing_active && (confirmWithdrawId === worker.id ? <>
                <button type="button" className="intake-secondary" disabled={listStatus !== "loaded" || busy || bulkBusy} onClick={() => void withdraw(worker.id)}>
                  Ya, tarik izin
                </button>
                <button type="button" className="intake-secondary" disabled={busy || bulkBusy} onClick={() => setConfirmWithdrawId(null)}>
                  Batal
                </button>
              </> : <button type="button" className="intake-secondary" disabled={listStatus !== "loaded" || busy || bulkBusy} onClick={() => setConfirmWithdrawId(worker.id)}>
                Catat penarikan izin
              </button>)}
            </div>
          </div>
          {canRecordConsent && selectedId === worker.id && file && <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[var(--line)] pt-3">
            <SelectedFile file={file} onRemove={() => { setFile(null); setSelectedId(null); }} />
            <button type="button" className="intake-primary" disabled={busy || bulkBusy} onClick={() => void publish()}>Simpan izin tampil</button>
            <button type="button" className="intake-secondary" disabled={busy || bulkBusy} onClick={() => { setFile(null); setSelectedId(null); }}>Batal</button>
          </div>}
        </article>;
      })}
    </div>
  </section>;
}

export default function AdminWorkerInput() {
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const [authError, setAuthError] = useState("");
  useEffect(() => {
    document.title = "Input Pekerja | RewangOS";
    if (!supabase) return;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => setUser(session?.user ?? null));
    return () => subscription.unsubscribe();
  }, []);
  const isAdmin = user?.app_metadata.role === "admin";
  useEffect(() => {
    if (user === null) window.location.replace("/masuk?next=" + encodeURIComponent("/admin/input-pekerja") + "&admin=1");
  }, [user]);
  return <div className="intake-page">
    <header className="intake-header"><div className="intake-shell">
      <a className="font-display" href="/">RewangOS</a><span>Admin</span>
      {user && <button type="button" onClick={async () => {
        const result = await supabase?.auth.signOut();
        if (result?.error) setAuthError("Belum bisa keluar. Coba lagi.");
      }}>Keluar</button>}
    </div></header>
    <main className="intake-shell intake-main">
      <a className="intake-back" href="/admin/"><ArrowLeft size={16} aria-hidden="true" /> Dashboard admin</a>
      <h1 className="font-display">Input pekerja</h1>
      <p className="intake-intro">Tambahkan profil pekerja ke direktori RewangOS.</p>
      {authError && <p className="intake-message intake-error" role="alert">{authError}</p>}
      {!supabase ? <p className="intake-message intake-error" role="alert">Koneksi Supabase belum dikonfigurasi.</p>
      : user === undefined ? <p role="status">Memeriksa sesi admin…</p>
      : isAdmin ? <WorkerWizard key={user.id} ownerId={user.id} mode="admin" />
      : user ? <div className="intake-gate"><h2>Akses khusus admin</h2><p>Keluar lalu masuk dengan akun admin RewangOS.</p></div>
      : <p role="status">Mengalihkan ke halaman masuk…</p>}
    </main>
  </div>;
}
