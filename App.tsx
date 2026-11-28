import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  AlertCircle, BadgeCheck, CalendarClock, Check, ChevronLeft, ChevronRight, Copy, CreditCard, Download, Lock,
  MapPin, MessageCircle, Package, RefreshCw, Search, ShieldCheck, Sparkles, Star, StarHalf, Users, Wallet, X,
} from "lucide-react";
import { supabase } from "./lib/supabase";
import { DashboardAuth, GoogleMark } from "./components/DashboardShell";
import "./index.css";

const money = new Intl.NumberFormat("id-ID");
const categoryLabels: Record<string, string> = { hajatan: "Rewang Hajatan", bengkel: "Bengkel", kebun: "Tukang Kebun", angkat: "Angkat Barang", bersih: "Bersih-Bersih", masak: "Masak", lainnya: "Lainnya" };
const categoryGroups: Record<string, string[]> = {
  "Rewang Hajatan": ["hajatan"],
  "Angkat Barang": ["angkat"],
  "Bersih-Bersih": ["bersih"],
  Masak: ["masak"],
  "Tukang Kebun": ["kebun"],
  Bengkel: ["bengkel"],
  Lainnya: ["lainnya"],
};
const categoryIcons: Record<string, string> = {
  "Rewang Hajatan": "🎉", "Angkat Barang": "📦", "Bersih-Bersih": "🧹", Masak: "🍳",
  "Tukang Kebun": "🌿", Bengkel: "🔧", Lainnya: "🛠️",
};
const categoryTiles: { label: string; gradient: string }[] = [
  { label: "Rewang Hajatan", gradient: "linear-gradient(135deg,#DCEAFF,#F3E9FF)" },
  { label: "Angkat Barang", gradient: "linear-gradient(135deg,#FCEFD2,#FFF4E4)" },
  { label: "Bersih-Bersih", gradient: "linear-gradient(135deg,#D3F2E6,#E6F7EE)" },
  { label: "Masak", gradient: "linear-gradient(135deg,#FFE1D2,#FFEFE5)" },
  { label: "Tukang Kebun", gradient: "linear-gradient(135deg,#D8EFD4,#EFF8E9)" },
  { label: "Lainnya", gradient: "linear-gradient(135deg,#DDE8F7,#EEF2F8)" },
];
const categoryOptions = ["hajatan", "bengkel", "kebun", "angkat", "bersih", "masak", "lainnya"];
type Worker = {
  id: number;
  nama: string;
  kategori: string;
  kecamatan: string;
  kelurahan: string | null;
  tarif_harian: number;
  tarif_per_jam: number | null;
  rating: number | null;
  total_job: number | null;
  deskripsi: string | null;
  is_available: boolean;
  is_verified: boolean;
  foto_profil_url: string | null;
  pengalaman_tahun: number | null;
  keahlian: string[] | null;
  portofolio: string | null;
  jenis_kelamin: string | null;
  review?: { id: number; reviewer_name: string; rating: number; ulasan: string; tanggal_review: string }[];
};
type Package = { id: number; nama_paket: string; jumlah_kredit: number; harga: number; deskripsi: string | null; harga_per_kredit: number };
type BuyerProfile = { nama: string; no_wa: string; wilayah: string | null };
const defaultProfile: BuyerProfile = { nama: "", no_wa: "", wilayah: "" };
const districts = ["Semua", "Jebres", "Banjarsari", "Serengan", "Pasar Kliwon", "Laweyan", "Colomadu", "Kartasura", "Sukoharjo", "Klaten"];
type AuthUser = { id: string; email: string; user_metadata?: Record<string, unknown> };
const isAuthUser = (value: unknown): value is AuthUser => typeof value === "object" && value !== null && "id" in value && "email" in value;
const isBuyerProfile = (value: unknown): value is BuyerProfile => typeof value === "object" && value !== null && "nama" in value && "no_wa" in value;
const toProfile = (value: unknown): BuyerProfile => (isBuyerProfile(value) ? { nama: String(value.nama ?? ""), no_wa: String(value.no_wa ?? ""), wilayah: typeof value.wilayah === "string" ? value.wilayah : null } : defaultProfile);

function Stars({ value }: { value: number }) {
  const star = Math.max(0, Math.min(5, value || 0));
  const half = star % 1 >= 0.5;
  const active = Math.floor(star);
  return <span className="stars" aria-label={`Rating ${star.toFixed(1)} dari 5`}>
    {[0, 1, 2, 3, 4].map(index => {
      if (index < active) return <Star key={index} size={16} className="star-filled" fill="currentColor" />;
      if (index === active && half) return <StarHalf key={index} size={16} className="star-filled" fill="currentColor" />;
      return <Star key={index} size={16} className="star-empty" />;
    })}
  </span>;
}

function useAuth() {
  const [user, setUser] = useState<AuthUser | null>(null);
  useEffect(() => {
    if (!supabase) return;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      const next = session?.user;
      setUser(isAuthUser(next) ? { id: next.id, email: next.email, user_metadata: next.user_metadata } : null);
    });
    return () => subscription.unsubscribe();
  }, []);
  return user;
}
function useToast() {
  const [message, setMessage] = useState("");
  const timer = useRef<number | undefined>(undefined);
  const showToast = (value: string) => {
    setMessage(value);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setMessage(""), 4200);
  };
  return { message, showToast };
}
function openWhatsApp(number: string, greeting: string, context: string) {
  const wa = String(number).replace(/\D/g, "").replace(/^0/, "62");
  const text = encodeURIComponent(`${greeting} Saya ${context}.`);
  window.open(`https://wa.me/${wa}?text=${text}`, "_blank", "noopener,noreferrer");
}
function greetingFor(row: Worker) {
  if (row.jenis_kelamin === "perempuan") return "Bu";
  if (row.jenis_kelamin === "laki-laki") return "Pak";
  return "Kak";
}
function waGreeting(name: string, row: Worker) {
  return `Halo ${greetingFor(row)} ${name},`;
}
function ModalDialog({ title, onClose, children, dialogClassName }: { title: string; onClose: () => void; children: ReactNode; dialogClassName?: string }) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onClose]);
  return <div className="modal-overlay" onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}><div className={`modal-dialog${dialogClassName ? ` ${dialogClassName}` : ""}`} role="dialog" aria-modal="true" aria-label={title}><div className="modal-heading"><span>{title}</span><button className="modal-close" aria-label="Tutup" onClick={onClose}><X size={20} /></button></div>{children}</div></div>;
}
function DetailModal({ row, onClose, contact, contactError, onUnlock, unlockBusy, balance, onBuy, contactLabel }: {
  row: Worker; onClose: () => void; contact: string | null; contactError: string; onUnlock: () => void; unlockBusy: boolean;
  balance: number; onBuy: () => void; contactLabel: string;
}) {
  const [activeTab, setActiveTab] = useState<"about" | "reviews">("about");
  const reviews = row.review ?? [];
  return <ModalDialog title="Detail Pekerja" onClose={onClose} dialogClassName="detail-modal">
    <header className="detail-hero">
      <div className="detail-avatar">{row.foto_profil_url ? <img src={row.foto_profil_url} alt={row.nama} /> : row.nama.split(/\s+/).slice(0,2).map(part => part[0]).join("")}</div>
      <div className="detail-identity"><h2>{row.nama}</h2><p>{categoryLabels[row.kategori] ?? row.kategori} • {row.kecamatan}</p></div>
      {row.is_verified && <span className="verified-badge"><BadgeCheck size={15} /> Terverifikasi</span>}
    </header>
    <div className="detail-body">
      <div className="detail-stats">
        <div><strong>{row.rating === null || row.rating === undefined ? "Baru" : row.rating.toFixed(1)}</strong><span>Rating</span></div>
        <div><strong>{row.total_job ?? 0}</strong><span>Pekerjaan</span></div>
        <div><strong>{row.pengalaman_tahun ?? "—"}</strong><span>Tahun pengalaman</span></div>
        <div><strong>{row.is_available ? "Tersedia" : "Sibuk"}</strong><span>Status</span></div>
      </div>
      <div className="detail-facts"><div><span>LAYANAN</span><strong>{categoryLabels[row.kategori] ?? row.kategori}</strong></div><div><span>TARIF</span><strong>Rp {money.format(row.tarif_harian)}/hari</strong>{row.tarif_per_jam ? <small>Rp {money.format(row.tarif_per_jam)}/jam</small> : null}</div><div><span>WILAYAH</span><strong>{row.kecamatan}</strong>{row.kelurahan && <small>{row.kelurahan}</small>}</div></div>
      <div className="detail-tabs"><button className={activeTab === "about" ? "is-active" : ""} onClick={() => setActiveTab("about")}>Tentang</button><button className={activeTab === "reviews" ? "is-active" : ""} onClick={() => setActiveTab("reviews")}>Review ({reviews.length})</button></div>
      {activeTab === "about" ? <>
        {row.deskripsi && <div><h3>Tentang</h3><p>{row.deskripsi}</p></div>}
        {row.portofolio && row.portofolio !== row.deskripsi && <div><h3>Portofolio Singkat</h3><p>{row.portofolio}</p></div>}
        {row.keahlian && row.keahlian.length > 0 && <div><h3>Keahlian</h3><div className="skill-chips">{row.keahlian.map(skill => <span key={skill}>{skill}</span>)}</div></div>}
      </> : <div>
        <h3>Ulasan pelanggan</h3>
        {reviews.length ? <div className="detail-review-list">{reviews.map(review => <article className="detail-review" key={review.id}><div className="detail-review-heading"><strong>{review.reviewer_name}</strong><Stars value={review.rating} /></div><p>{review.ulasan}</p><small>{new Date(review.tanggal_review).toLocaleDateString("id-ID", { dateStyle: "long" })}</small></article>)}</div> : <p className="detail-empty">Belum ada review untuk pekerja ini.</p>}
      </div>}
    </div>
    <footer className="detail-footer">
      <div><span className="detail-credit-note">{contactLabel}</span><strong>{contact ? contact : "Kontak terkunci"}</strong></div>
      {contact ? <button className="whatsapp-button" onClick={() => openWhatsApp(contact, waGreeting(row.nama, row), `menemukan profil ${row.nama} di RewangOS`)}><MessageCircle size={18} /> Hubungi WhatsApp</button> : <button className="unlock-button" disabled={unlockBusy} onClick={onUnlock}>{unlockBusy ? "Membuka…" : `Beli kredit untuk membuka • ${balance} kredit`}</button>}
      {!contact && <button className="buy-credit-inline" onClick={onBuy}>Butuh kredit? Lihat paket</button>}
    </footer>
  </ModalDialog>;
}

function profileDismissedThisSession() {
  try { return sessionStorage.getItem("rewang-profile-dismissed") === "1"; } catch { return false; }
}
function dismissProfileThisSession() {
  try { sessionStorage.setItem("rewang-profile-dismissed", "1"); } catch { /* penyimpanan tidak tersedia */ }
}

export default function App() {
  const location = useLocation();
  const navigate = useNavigate();
  const user = useAuth();
  const { message: toast, showToast } = useToast();
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [packages, setPackages] = useState<Package[]>([]);
  const [directoryError, setDirectoryError] = useState("");
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [district, setDistrict] = useState("Semua");
  const [category, setCategory] = useState<string | null>(null);
  const [filter, setFilter] = useState<"all" | "available" | "unlocked">("all");
  const [selected, setSelected] = useState<Worker | null>(null);
  const [selectedContact, setSelectedContact] = useState<string | null>(null);
  const [selectedContactError, setSelectedContactError] = useState("");
  const [unlockBusy, setUnlockBusy] = useState(false);
  const [buyModal, setBuyModal] = useState(false);
  const [authModal, setAuthModal] = useState(false);
  const [profile, setProfile] = useState<BuyerProfile>(defaultProfile);
  const [showProfile, setShowProfile] = useState(false);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileError, setProfileError] = useState("");
  const [balance, setBalance] = useState(0);
  const [selectedPackage, setSelectedPackage] = useState<Package | null>(null);
  const [snapReady, setSnapReady] = useState(false);
  const [checkoutBusy, setCheckoutBusy] = useState(false);
  const [showLegal, setShowLegal] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);

  const load = async () => {
    setLoading(true);
    setDirectoryError("");
    try {
      if (!supabase) throw new Error("Supabase belum dikonfigurasi.");
      const [directory, packageList] = await Promise.all([
        supabase.from("workers_directory").select("*"),
        supabase.from("credit_packages").select("id,nama_paket,jumlah_kredit,harga,deskripsi,harga_per_kredit").eq("is_active", true).order("harga"),
      ]);
      if (directory.error) throw new Error(directory.error.message);
      if (packageList.error) throw new Error(packageList.error.message);
      setWorkers((directory.data ?? []) as Worker[]);
      setPackages((packageList.data ?? []) as Package[]);
    } catch {
      setDirectoryError("Data pekerja gagal dimuat. Periksa konfigurasi Supabase, eksposur Data API, dan izin SELECT publik.");
      setWorkers([]);
      setPackages([]);
    } finally { setLoading(false); }
  };
  useEffect(() => { void load(); }, []);
  const focusSearch = () => {
    searchRef.current?.focus();
    searchRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  };
  const unlockMap = useMemo(() => new Map(workers.map(worker => [worker.id, worker.nama])), [workers]);

  const closeProfile = () => {
    dismissProfileThisSession();
    setShowProfile(false);
  };

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get("beli-kredit")) {
      setBuyModal(true);
      navigate("/", { replace: true });
    }
  }, [location.search, navigate]);

  useEffect(() => {
    if (!supabase || !user) return;
    const loadSession = async () => {
      const { data, error } = await supabase.rpc("get_buyer_profile");
      if (error) { setProfile(defaultProfile); return; }
      const next = toProfile(data);
      setProfile(next);
      if (!profileDismissedThisSession() && (!next.nama || !next.no_wa)) setShowProfile(true);
      const balanceResult = await supabase.rpc("get_buyer_balance");
      if (!balanceResult.error) setBalance(Number(balanceResult.data ?? 0));
    };
    void loadSession();
  }, [user]);
  useEffect(() => {
    if (!supabase) return;
    const checkSnap = () => { if (window.snap) setSnapReady(true); };
    checkSnap();
    const clientKey = import.meta.env.VITE_MIDTRANS_CLIENT_KEY?.trim();
    if (!clientKey || document.querySelector('script[data-rewang-snap="true"]')) return;
    const script = document.createElement("script");
    script.src = "https://app.sandbox.midtrans.com/snap/snap.js"; script.dataset.clientKey = clientKey; script.dataset.rewangSnap = "true"; script.async = true;
    script.onload = () => setSnapReady(true);
    document.body.appendChild(script);
  }, []);
  const available = workers.filter(worker => worker.is_available).length;
  const availableCounts = useMemo(() => new Map(Object.entries(categoryGroups).map(([label, values]) => [label, workers.filter(worker => values.includes(worker.kategori) && worker.is_available).length])), [workers]);
  const featured = useMemo(() => workers.filter(worker => worker.is_available).slice(0, 5), [workers]);
  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return workers.filter(worker => {
      if (district !== "Semua" && worker.kecamatan !== district) return false;
      if (category && !(categoryGroups[category] ?? []).includes(worker.kategori)) return false;
      if (filter === "available" && !worker.is_available) return false;
      if (filter === "unlocked") return false;
      if (!term) return true;
      const text = [worker.nama, worker.kategori, worker.kecamatan, worker.kelurahan ?? "", worker.deskripsi ?? ""].join(" ").toLowerCase();
      return text.includes(term);
    });
  }, [workers, district, category, filter, search]);
  const contacts = useMemo(() => new Set<number>([]), []);
  const userDisplay = user?.user_metadata?.full_name ? String(user.user_metadata.full_name) : user?.email ?? "";
  const userInitial = (userDisplay || "R").slice(0, 1).toUpperCase();

  function openCredit() {
    if (!user) { setAuthModal(true); return; }
    if (!profile.nama || !profile.no_wa) { setShowProfile(true); return; }
    setBuyModal(true);
  }

  const handleBuy = (pkg: Package) => {
    setSelectedPackage(pkg);
    if (!user) { setAuthModal(true); return; }
    if (!profile.nama || !profile.no_wa) { setShowProfile(true); return; }
    void startCheckout(pkg);
  };
  const saveProfile = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!supabase || !user) return;
    setProfileSaving(true);
    setProfileError("");
    const { error } = await supabase.rpc("save_buyer_profile", { p_nama: profile.nama.trim(), p_no_wa: profile.no_wa.trim(), p_wilayah: profile.wilayah ?? null });
    if (error) setProfileError("Profil belum bisa disimpan. Periksa kembali isian Anda.");
    else { dismissProfileThisSession(); setShowProfile(false); showToast("Profil pembeli tersimpan."); }
    setProfileSaving(false);
  };
  async function startCheckout(pkg: Package) {
    if (!supabase || !user || checkoutBusy) return;
    if (!snapReady || !window.snap) { setBuyModal(false); showToast("Checkout masih dimuat. Coba lagi sesaat lagi."); return; }
    setCheckoutBusy(true);
    try {
      const { data: session } = await supabase.auth.getSession();
      const token = session?.session?.access_token;
      if (!token) { setAuthModal(true); return; }
      const orderId = `RW-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
      const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/create-transaction`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ order_id: orderId, package_id: pkg.id }),
      });
      const payload = await response.json() as { token?: string; error?: string };
      if (!response.ok || !payload.token) throw new Error(payload.error ?? "Checkout gagal dibuat.");
      setBuyModal(false);
      window.snap.pay(payload.token, {
        onSuccess: async () => { showToast("Pembayaran berhasil. Kredit Anda diperbarui."); await load(); },
        onPending: () => showToast("Pembayaran menunggu. Saldo akan diperbarui setelah pembayaran diverifikasi."),
        onError: () => showToast("Pembayaran gagal atau dibatalkan."),
        onClose: () => { showToast("Pembayaran ditutup sebelum selesai."); },
      });
    } catch {
      showToast("Checkout belum bisa dibuka. Coba lagi.");
    } finally { setCheckoutBusy(false); }
  }
  async function openDetail(row: Worker) {
    setSelected(row);
    setSelectedContact(null);
    setSelectedContactError("");
    if (!supabase || !user) return;
    const { data, error } = await supabase.rpc("get_unlocked_contact", { p_worker_id: row.id });
    if (error) { setSelectedContactError("Kontak belum bisa dibuka."); return; }
    const contact = typeof data === "string" ? data : data?.no_wa_terbuka;
    if (contact) setSelectedContact(String(contact));
  }
  async function unlockSelected() {
    if (!supabase || !user || !selected || unlockBusy) return;
    setUnlockBusy(true);
    setSelectedContactError("");
    const { data, error } = await supabase.rpc("unlock_worker_contact", { p_worker_id: selected.id });
    if (error) {
      setSelectedContactError(error.message.includes("Insufficient credit") ? "Saldo kredit Anda tidak cukup. Silakan beli paket kredit." : "Kontak belum bisa dibuka. Coba lagi.");
    } else {
      const contact = typeof data === "string" ? data : data?.no_wa_terbuka;
      if (contact) setSelectedContact(String(contact));
      const balanceResult = await supabase.rpc("get_buyer_balance");
      if (!balanceResult.error) setBalance(Number(balanceResult.data ?? 0));
    }
    setUnlockBusy(false);
  }

  return <div className="app-shell">
    <header className="site-header">
      <div className="header-row">
        <a className="brand" href="/">
          <span className="brand-mark" aria-hidden="true">R</span>
          <span className="brand-copy"><strong>RewangOS</strong><small>Rewang Cepat • Jasa &amp; Tukang</small></span>
        </a>
        <div className="header-location">
          <MapPin size={18} aria-hidden="true" />
          <span className="header-location-label">Lokasi saya</span>
          <select className="header-location-select" aria-label="Pilih kecamatan" value={district} onChange={event => setDistrict(event.target.value)}>
            {districts.map(value => <option key={value} value={value}>{value === "Semua" ? "Semua kecamatan" : value}</option>)}
          </select>
        </div>
        <nav className="header-nav">
          <a href="/" className="is-active">Beranda</a>
          <a href="/daftar-pekerja">Daftar jadi pekerja</a>
          {user ? <a href="/akun">Akun saya</a> : <a href="/akun">Masuk</a>}
        </nav>
        <div className="header-actions">
          {user && <button type="button" className="header-credit" onClick={openCredit} title={balance === 0 ? "Beli kredit" : `Saldo ${balance} kredit · Beli kredit`} aria-label={balance === 0 ? "Beli kredit" : `Saldo ${balance} kredit · Beli kredit`}><Wallet size={16} aria-hidden="true" /> {balance} kredit</button>}
          {user ? <button type="button" className="header-avatar" title={userDisplay} onClick={() => navigate("/akun")}>{userInitial}</button> : <button type="button" className="header-login" onClick={() => setAuthModal(true)}>Masuk</button>}
        </div>
      </div>
    </header>
    <main className="app-main">
      <section className="hero">
        <div><span className="hero-kicker">SOLO RAYA • 10 KECAMATAN</span><h1>Temukan Rewangmu.</h1><p>Cari pekerja terverifikasi untuk hajatan, bersih-bersih, masak, angkat barang, kebun, dan bengkel. Pesan cepat, bayar aman, kontak langsung.</p></div>
        <div className="hero-card"><span className="hero-card-label">Pekerja tersedia hari ini</span><strong>{available}</strong><span className="hero-card-note">Terverifikasi &amp; siap kerja</span></div>
      </section>
      <div className="search-row">
        <div className="search-pill"><Search size={18} aria-hidden="true" /><input ref={searchRef} type="search" value={search} onChange={event => setSearch(event.target.value)} placeholder="Cari pekerja, layanan, atau kecamatan" aria-label="Cari pekerja, layanan, atau kecamatan" /></div>
        <select className="search-select" aria-label="Filter kecamatan" value={district} onChange={event => setDistrict(event.target.value)}>{districts.map(value => <option key={value} value={value}>{value === "Semua" ? "Semua kecamatan" : value}</option>)}</select>
        <select className="search-select" aria-label="Filter kategori" value={category ?? ""} onChange={event => setCategory(event.target.value || null)}><option value="">Semua kategori</option>{categoryOptions.map(option => <option key={option} value={option}>{categoryLabels[option]}</option>)}</select>
        <button className="search-button" onClick={() => document.querySelector<HTMLElement>(".directory")?.scrollIntoView({ behavior: "smooth" })}>Cari Pekerja</button>
      </div>
      <section className="category-section">
        <div className="section-heading"><h2>Kategori layanan</h2><span>{workers.length} pekerja terdaftar</span></div>
        <div className="category-grid">
          {categoryTiles.map(tile => <button type="button" key={tile.label} className={`category-tile${category === tile.label ? " is-active" : ""}`} style={{ background: tile.gradient }} onClick={() => setCategory(category === tile.label ? null : tile.label)}>
            <span className="category-icon" aria-hidden="true">{categoryIcons[tile.label]}</span><span className="category-label">{tile.label}</span><span className="category-count">{availableCounts.get(tile.label) ?? 0} tersedia</span>
          </button>)}
        </div>
      </section>
      <section className="directory" aria-label="Direktori pekerja">
        <div className="section-heading"><h2>Direkomendasikan</h2><span>{available} pekerja tersedia hari ini</span></div>
        {directoryError ? <div className="directory-error"><span className="directory-error-title">Daftar pekerja belum bisa dimuat</span><p>{directoryError}</p><button onClick={() => void load()}><RefreshCw size={16} aria-hidden="true" /> Muat Ulang</button></div> : featured.length ? <div className="featured-row">{featured.map(worker => <article key={worker.id} className="featured-card"><div className="featured-avatar">{worker.foto_profil_url ? <img src={worker.foto_profil_url} alt={worker.nama} /> : worker.nama.split(/\s+/).slice(0,2).map(part => part[0]).join("")}</div><div className="featured-copy"><div className="featured-meta"><strong>{worker.nama}</strong><span className="featured-rating"><Star size={14} fill="currentColor" aria-hidden="true" />{worker.rating === null || worker.rating === undefined ? "Baru" : worker.rating.toFixed(1)}</span></div><p>{categoryLabels[worker.kategori] ?? worker.kategori} • {worker.kecamatan}</p><p>Rp {money.format(worker.tarif_harian)} / hari</p><div className="featured-tags">{worker.is_verified && <span className="verified-pill"><BadgeCheck size={13} aria-hidden="true" /> Terverifikasi</span>}{worker.is_available && <span className="available-pill">Tersedia hari ini</span>}</div></div><button className="featured-cta" onClick={() => void openDetail(worker)}>Lihat profil</button></article>)}</div> : <p className="directory-empty">Belum ada pekerja tersedia hari ini.</p>}
        <div className="directory-heading">
          <h2>Daftar pekerja</h2>
          <div className="segmented-tabs" role="tablist" aria-label="Filter daftar pekerja">
            <button role="tab" aria-selected={filter === "all"} className={filter === "all" ? "is-active" : ""} onClick={() => setFilter("all")}>Semua</button>
            <button role="tab" aria-selected={filter === "available"} className={filter === "available" ? "is-active" : ""} onClick={() => setFilter("available")}>Tersedia</button>
            <button role="tab" aria-selected={filter === "unlocked"} className={filter === "unlocked" ? "is-active" : ""} onClick={() => setFilter("unlocked")}>Kontak terbuka</button>
          </div>
          <span className="directory-count">{filtered.length} pekerja ditemukan • {contacts.size} kontak terbuka</span>
        </div>
        {loading && <p className="directory-empty" role="status">Memuat daftar pekerja…</p>}
        {!loading && filtered.length > 0 ? <div className="worker-grid">{filtered.map(worker => <article key={worker.id} className="worker-card"><div className="worker-card-top">
          <div className="worker-card-identity">
            <div className="worker-avatar worker-avatar--photo">{worker.foto_profil_url ? <img src={worker.foto_profil_url} alt={worker.nama} /> : worker.nama.split(/\s+/).slice(0,2).map(part => part[0]).join("")}</div>
            <div className="worker-card-title"><strong>{worker.nama}</strong><p>{categoryLabels[worker.kategori] ?? worker.kategori} • {worker.kecamatan}</p></div>
          </div>
          <span className="worker-rate">Rp {money.format(worker.tarif_harian)} / hari</span>
        </div>
          <div className="worker-card-meta"><span><Star size={15} fill="currentColor" aria-hidden="true" />{worker.rating === null || worker.rating === undefined ? "Baru" : worker.rating.toFixed(1)}</span><span><Check size={15} aria-hidden="true" />{worker.total_job ?? 0} pekerjaan</span>{worker.is_verified && <span className="verified-inline"><BadgeCheck size={15} aria-hidden="true" /> Terverifikasi</span>}</div>
          {worker.deskripsi && <p className="worker-card-desc">{worker.deskripsi}</p>}
          {worker.keahlian && worker.keahlian.length > 0 && <div className="skill-chips">{worker.keahlian.slice(0, 3).map(skill => <span key={skill}>{skill}</span>)}</div>}
          <div className="worker-card-actions"><button className="worker-detail-button" onClick={() => void openDetail(worker)}>Lihat detail</button><button className="worker-unlock-button" disabled={unlockBusy} onClick={async () => { await openDetail(worker); setSelected(prev => prev); }}><Lock size={15} aria-hidden="true" /> Buka kontak</button></div>
        </article>)}</div> : !loading && <p className="directory-empty">{search || category || district !== "Semua" || filter !== "all" ? "Tidak ada pekerja yang cocok dengan filter Anda." : "Belum ada pekerja yang tampil di direktori."}</p>}
        <div className="how-it-works">
          <h2>Cara kerja</h2>
          <ol>
            <li><span className="how-number">1</span><div><strong>Cari pekerja</strong><p>Pilih layanan dan kecamatan, lalu bandingkan profil terverifikasi.</p></div></li>
            <li><span className="how-number">2</span><div><strong>Beli paket kredit dengan pembayaran aman via QRIS &amp; transfer bank, lalu buka kontak dengan satu kredit.</strong><p>Satu kredit membuka satu nomor WhatsApp pekerja.</p></div></li>
            <li><span className="how-number">3</span><div><strong>Hubungi &amp; kerja sama</strong><p>Chat pekerja langsung dan atur jadwal kerja Anda.</p></div></li>
          </ol>
        </div>
      </section>
      <section className="credit-section" aria-labelledby="paket-heading">
        <div className="section-heading"><h2 id="paket-heading">Paket kredit</h2><span>Satu kredit membuka satu nomor WhatsApp pekerja</span></div>
        <div className="package-row">
          {packages.length ? packages.map(pkg => <article key={pkg.id} className="package-card">
            <span className="package-name">{pkg.nama_paket}</span>
            <strong className="package-price">Rp {money.format(pkg.harga)}</strong>
            <p>{pkg.jumlah_kredit} kredit • Rp {money.format(pkg.harga_per_kredit)} / kontak</p>
            {pkg.deskripsi && <p className="package-desc">{pkg.deskripsi}</p>}
            <button disabled={checkoutBusy} onClick={() => handleBuy(pkg)}>Beli paket</button>
          </article>) : <p className="directory-empty">Paket belum tersedia.</p>}
        </div>
      </section>
      <section className="trust-strip" aria-label="Keunggulan RewangOS">
        <div><strong>{workers.filter(worker => worker.is_verified).length}</strong><span>Pekerja terverifikasi</span></div>
        <div><strong>{new Set(workers.map(worker => worker.kecamatan)).size}</strong><span>Kecamatan dilayani</span></div>
        <div><strong>24 jam</strong><span>Garansi kontak</span></div>
      </section>
      <footer className="site-footer">
        <div className="footer-brand"><strong>RewangOS</strong><p>Rewang Cepat • Jasa &amp; Tukang</p></div>
        <nav className="footer-links" aria-label="Halaman legal">
          <a href="/legal/syarat-ketentuan">Syarat &amp; Ketentuan</a>
          <a href="/legal/kebijakan-privasi">Kebijakan Privasi</a>
          <a href="/legal/ketentuan-worker">Ketentuan Worker</a>
          <a href="/legal/formulir-persetujuan">Formulir Persetujuan</a>
          <a href="/legal/ketentuan-pembeli">Ketentuan Pembeli</a>
        </nav>
        <p className="text-xs">© 2026 RewangOS. Dibuat untuk Solo Raya.</p>
        <p className="footer-note">Nomor WhatsApp pekerja dibagikan hanya setelah Anda membuka kontak dengan satu kredit. Garansi berlaku 24 jam.</p>
      </footer>
    </main>
    <nav className="bottom-nav" aria-label="Navigasi utama">
      <a href="/" className="is-active"><Sparkles size={20} aria-hidden="true" /><span>Beranda</span></a>
      <a href="/daftar-pekerja"><Users size={20} aria-hidden="true" /><span>Daftar</span></a>
      <button type="button" className="bottom-nav-fab" aria-label="Cari pekerja" onClick={focusSearch}><Search size={22} aria-hidden="true" /></button>
      <button type="button" onClick={() => openCredit()}><Wallet size={20} aria-hidden="true" /><span>Kredit</span></button>
      <a href="/akun"><CreditCard size={20} aria-hidden="true" /><span>{user ? "Akun" : "Masuk"}</span></a>
    </nav>
    {selected && <DetailModal row={selected} onClose={() => { setSelected(null); setSelectedContact(null); setSelectedContactError(""); }} contact={selectedContact} contactError={selectedContactError} onUnlock={() => void unlockSelected()} unlockBusy={unlockBusy} balance={balance} onBuy={() => { setSelected(null); setBuyModal(true); }} contactLabel={selectedContact ? `Nomor WhatsApp ${selected.nama}` : "Saldo kredit Anda"} />}
    {buyModal && <ModalDialog title="Beli paket kredit" onClose={() => { setBuyModal(false); setSelectedPackage(null); }}>
      <div className="buy-modal">
        {packages.length ? packages.map(pkg => <article className="package-row-card" key={pkg.id}>
          <div><strong>{pkg.nama_paket}</strong><p>{pkg.jumlah_kredit} kredit • Rp {money.format(pkg.harga_per_kredit)} / kontak</p></div>
          <span>Rp {money.format(pkg.harga)}</span>
          <button className="package-buy-button" disabled={checkoutBusy} onClick={() => handleBuy(pkg)}>Pilih paket</button>
        </article>) : <p className="directory-empty">Paket belum tersedia.</p>}
        <p className="buy-modal-note">Pembayaran diproses aman melalui Midtrans. Saldo kredit tidak memiliki masa kedaluwarsa.</p>
      </div>
    </ModalDialog>}
    {authModal && <ModalDialog title="Masuk ke RewangOS" onClose={() => setAuthModal(false)}>
      <DashboardAuth title="Masuk ke RewangOS" description="Masuk dengan email atau Google untuk melanjutkan pembelian kredit." onSuccess={() => { setAuthModal(false); }} />
    </ModalDialog>}
    {showProfile && <ModalDialog title="Lengkapi profil pembeli" onClose={closeProfile}>
      <form className="profile-form" onSubmit={saveProfile}>
        <p>Profil ini dipakai untuk transaksi dan kontak Anda.</p>
        <label>Nama lengkap<input required value={profile.nama} onChange={event => setProfile({ ...profile, nama: event.target.value })} /></label>
        <label>Nomor WhatsApp<input required type="tel" inputMode="numeric" value={profile.no_wa} onChange={event => setProfile({ ...profile, no_wa: event.target.value })} placeholder="08xxxxxxxxxx" /></label>
        <label>Wilayah (opsional)<input value={profile.wilayah ?? ""} onChange={event => setProfile({ ...profile, wilayah: event.target.value })} /></label>
        {profileError && <p className="dashboard-error" role="alert">{profileError}</p>}
        <button disabled={profileSaving}>{profileSaving ? "Menyimpan…" : "Simpan profil"}</button>
      </form>
    </ModalDialog>}
    {showLegal && <ModalDialog title="Ketentuan & privasi" onClose={() => setShowLegal(false)}><p className="legal-modal-copy">Ketentuan layanan dan kebijakan privasi RewangOS tersedia di halaman legal.</p><div className="legal-modal-links"><a href="/legal/syarat-ketentuan">Syarat &amp; Ketentuan</a><a href="/legal/kebijakan-privasi">Kebijakan Privasi</a><a href="/legal/ketentuan-worker">Ketentuan Worker</a><a href="/legal/formulir-persetujuan">Formulir Persetujuan</a><a href="/legal/ketentuan-pembeli">Ketentuan Pembeli</a></div></ModalDialog>}
    {toast && <div className="toast" role="status">{toast}</div>}
  </div>;
}
