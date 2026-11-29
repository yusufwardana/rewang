import React, { useEffect, useMemo, useRef, useState } from "react";
import { Search, MapPin, BadgeCheck, Phone, Plus, Home, X, Check, Wallet, Users, MessageCircle, Filter, RotateCcw, ShieldAlert, Briefcase, ChefHat, Sparkles, Baby, Car, Hammer, Shirt, Leaf, GraduationCap, HeartHandshake, SlidersHorizontal, ArrowUpRight, LayoutGrid, CreditCard, UserRound, Bell } from "lucide-react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "./lib/supabase";
import { LEGAL_PATHS, LEGAL_VERSION } from "./lib/legal";
import { GoogleMark } from "./components/DashboardShell";
import { claimRole, clearStoredRoleChoice, getStoredRoleChoice, setStoredRoleChoice, useUserRole, type UserRole } from "./lib/roles";
import { RoleChoicePicker, RolePicker } from "./components/RolePicker";
import { CATEGORY_PHOTOS } from "./lib/categoryPhotos";
import { slugFromName } from "./lib/worker-intake";

function profileDismissedThisSession() {
  try { return sessionStorage.getItem("rewang-profile-dismissed") === "1"; } catch { return false; }
}
function dismissProfileThisSession() {
  try { sessionStorage.setItem("rewang-profile-dismissed", "1"); } catch { /* penyimpanan tidak tersedia */ }
}

type Worker = {
  id: string;
  slug?: string;
  name: string;
  category: string;
  district: string;
  rate: number;
  rating: number;
  jobs: number;
  contactOpens: number;
  verified: boolean;
  available: boolean;
  desc?: string;
  experience?: string;
  skills?: string[];
  portfolio?: string;
  photo?: string;
  phone: string;
  gender?: string;
  initials: string;
  color: string;
  reviews?: { name: string; area: string; text: string; stars: number }[];
};

type WorkerRow = {
  id: number | string;
  nama: string | null;
  kategori: string | null;
  kecamatan: string | null;
  tarif_harian: number | string | null;
  is_verified: boolean | null;
  is_available: boolean | null;
  jenis_kelamin: string | null;
  rating: number | string | null;
  total_job: number | string | null;
  contact_opens: number | string | null;
  deskripsi: string | null;
  pengalaman: string | null;
  keahlian: string[] | null;
  portofolio: string | null;
  foto_profil_url?: string | null;
  slug?: string | null;
  reviews: { name: string; area: string; text: string; stars: number }[] | null;
};

type CreditPackage = { id: string; nama_paket: string; jumlah_kredit: number; harga: number; harga_per_kontak: number; label: string | null };
type UnlockedContact = { id: string; worker_id: number; no_wa_terbuka: string; garansi_sampai: string; status: "active" | "reported" | "refunded"; sudah_chat: boolean };
type BuyerProfile = { nama: string; no_wa: string; kecamatan: string; tipe_buyer: string };
type BuyerReport = { id: string; buyer_id: string; unlocked_id: string; alasan: string; bukti_chat: string | null; status: string; created_at: string };
type RealReview = { id: string; worker_id: number; author_name: string; author_area: string | null; review_text: string; stars: number; created_at: string; buyer_id: string | null };
type ReviewSummary = { avg: number; count: number };
type PurchaseSummary = { id: string; order_id: string; jumlah_kredit_dibeli: number; harga_total: number; status: "pending" | "paid" | "failed" | "expired"; snap_token: string | null; created_at: string };

function mapWorker(row: WorkerRow): Worker {
  const name = row.nama?.trim() || "Pekerja";
  const initials = name.split(/\s+/).slice(0, 2).map(part => part[0] ?? "").join("").toUpperCase();
  return {
    id: String(row.id),
    slug: row.slug?.trim() || undefined,
    name,
    category: row.kategori?.trim() || "Lainnya",
    district: row.kecamatan?.trim() || "Solo Raya",
    rate: Number(row.tarif_harian ?? 0),
    rating: Number(row.rating ?? 0),
    jobs: Number(row.total_job ?? 0),
    contactOpens: Number(row.contact_opens ?? 0),
    verified: Boolean(row.is_verified),
    available: Boolean(row.is_available),
    desc: row.deskripsi?.trim() || undefined,
    experience: row.pengalaman?.trim() || undefined,
    skills: row.keahlian ?? [],
    portfolio: row.portofolio?.trim() || undefined,
    photo: row.foto_profil_url || undefined,
    // Data asli 28 Nov 2026: isi kolom workers.reviews adalah data seed
    // (semua bintang 5, tanpa alur pengiriman ulasan asli; tabel worker_reviews
    // ada tapi tidak pernah ditulis/dibaca aplikasi). Disembunyikan sampai ada
    // ulasan asli; tab Review memakai kondisi kosong yang sudah ada.
    reviews: [],
    phone: "",
    gender: row.jenis_kelamin ?? undefined,
    initials,
    color: "var(--primary-2)",
  };
}

// Profil publik per slug: /profil/<slug>. main.tsx me-remount App tiap navigasi
// (key = pathname+search), jadi slug dibaca dari location saat mount.
function profileSlugFromPath(pathname: string): string | null {
  const match = pathname.match(/^\/profil\/([a-z0-9]+(?:-[a-z0-9]+)*)\/?$/);
  return match ? match[1] : null;
}
function profileUrl(w: Worker): string {
  return `/profil/${w.slug ?? slugFromName(w.name)}`;
}

function formatIDR(n:number){ return "Rp " + n.toLocaleString("id-ID"); }
function formatReviewAvg(avg:number){ return avg.toLocaleString("id-ID",{minimumFractionDigits:1,maximumFractionDigits:1}); }
function maskReviewerName(name:string){
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if(parts.length===0) return "User";
  if(parts.length===1) return parts[0];
  return `${parts[0]} ${parts[1][0] ?? ""}.`;
}
function formatReviewDate(iso:string){
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString("id-ID",{day:"numeric",month:"long",year:"numeric"});
}
function isPortfolioRedundant(portfolio: string | undefined, desc: string | undefined): boolean {
  if (!portfolio) return true;
  const norm = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim();
  const p = norm(portfolio);
  if (!p) return true;
  const d = desc ? norm(desc) : "";
  return d.includes(p);
}
function maskPhone(phone:string){
  const digits = phone.replace(/\D/g, "");
  const local = digits.startsWith("62") ? `0${digits.slice(2)}` : digits;
  return local.length >= 6 ? local.slice(0,4) + "-xxx-xxx-" + local.slice(-2) : phone;
}
function waLink(w:Worker, phone: string){
  const honor = w.gender === "perempuan" ? "Bu" : w.gender === "laki-laki" ? "Pak" : "Kak";
  const msg = `Halo ${honor} ${w.name}, saya dapat kontak dari RewangOS, mau tanya soal jasa ${w.category} di ${w.district}. Apakah masih tersedia? Terima kasih.`;
  const digits = phone.replace(/\D/g, "");
  const whatsappNumber = digits.startsWith("0") ? `62${digits.slice(1)}` : digits.startsWith("8") ? `62${digits}` : digits;
  return `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(msg)}`;
}
// Ikon ubin kategori (grid pola Bidyava): dipetakan dari nama kategori data, bukan inventaris.
function categoryIcon(name: string) {
  const n = name.toLowerCase();
  if (n.includes("tukang") || n.includes("bangun") || n.includes("renov") || n.includes("las")) return Hammer;
  if (n.includes("masak") || n.includes("rewang") || n.includes("hajatan") || n.includes("catering") || n.includes("dapur")) return ChefHat;
  if (n.includes("art") || n.includes("bersih") || n.includes("cuci") || n.includes("setrika")) return Sparkles;
  if (n.includes("baby") || n.includes("anak") || n.includes("asuh") || n.includes("balita")) return Baby;
  if (n.includes("sopir") || n.includes("supir") || n.includes("antar") || n.includes("ojek")) return Car;
  if (n.includes("jahit") || n.includes("laundry") || n.includes("pakaian")) return Shirt;
  if (n.includes("taman") || n.includes("kebun") || n.includes("tanam")) return Leaf;
  if (n.includes("les") || n.includes("guru") || n.includes("ajar")) return GraduationCap;
  if (n.includes("jaga") || n.includes("perawat") || n.includes("lansia") || n.includes("sehat")) return HeartHandshake;
  return Briefcase;
}

function greetingForHour(){
  const hour = new Date().getHours();
  if(hour < 11) return "Selamat pagi";
  if(hour < 15) return "Selamat siang";
  if(hour < 19) return "Selamat sore";
  return "Selamat malam";
}

// Kunci foto yang dipakai kategori ini — IRT dan Baby Sitter beda kategori
// tapi memakai foto yang sama ("rumah"), jadi varian Populer dihitung per kunci
// foto, bukan per kategori.
function categoryPhotoKey(category: string){
  const n = category.toLowerCase();
  if(n.includes("kebun") || n.includes("taman") || n.includes("tanam")) return "kebun";
  if(n.includes("hajatan") || n.includes("rewang") || n.includes("catering") || n.includes("masak") || n.includes("dapur")) return "hajatan";
  if(n.includes("bangunan") || n.includes("tukang") || n.includes("kuli")) return "bangunan";
  if(n.includes("sopir") || n.includes("supir")) return "sopir";
  if(n.includes("baby") || n.includes("art") || n.includes("asuh") || n.includes("anak") || n.includes("balita") || n.includes("rumah")) return "rumah";
  return undefined;
}

// Foto ilustrasi per kategori (adegan pekerjaan, bukan wajah pekerja asli).
// variant: 0 = foto utama, 1 = varian kedua (kartu Populer supaya tidak kembar).
function categoryPhoto(category: string, variant = 0){
  const key = categoryPhotoKey(category);
  if(key === "kebun") return CATEGORY_PHOTOS.kebun;
  if(key === "hajatan") return variant === 0 ? CATEGORY_PHOTOS.hajatan : CATEGORY_PHOTOS.hajatan2;
  if(key === "bangunan") return CATEGORY_PHOTOS.bangunan;
  if(key === "sopir") return CATEGORY_PHOTOS.sopir;
  if(key === "rumah") return variant === 0 ? CATEGORY_PHOTOS.rumah : CATEGORY_PHOTOS.rumah2;
  return undefined;
}

// Foto pekerja: foto asli bila ada, kalau tidak foto ilustrasi kategorinya.
// variant diteruskan ke categoryPhoto (0 = utama, 1 = varian kedua).
function workerPhoto(w: Worker, variant = 0){
  return w.photo || categoryPhoto(w.category, variant);
}

type ModalDialogProps = {
  label: string;
  className?: string;
  onClose: () => void;
  children: React.ReactNode;
};

function ModalDialog({ label, className = "", onClose, children }: ModalDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    returnFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    dialog.showModal();
    return () => {
      if (dialog.open) dialog.close();
      if (returnFocusRef.current?.isConnected) returnFocusRef.current.focus();
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className={`app-dialog ${className}`}
      aria-label={label}
      onCancel={event => { event.preventDefault(); onClose(); }}
      onClick={event => { if (event.target === event.currentTarget) onClose(); }}
    >
      {children}
    </dialog>
  );
}

export default function App(){
  const profileSlug = profileSlugFromPath(window.location.pathname);
  const [workers,setWorkers]=useState<Worker[]>([]);
  const [search,setSearch]=useState("");
  const [category,setCategory]=useState("Semua");
  const [district,setDistrict]=useState("Semua");
  const [listTab,setListTab]=useState<"semua"|"tersedia"|"terbuka">("semua");
  const [detailTab,setDetailTab]=useState<"tentang"|"review">("tentang");
  const [credits,setCredits]=useState(0);
  const [packages,setPackages]=useState<CreditPackage[]>([]);
  const [unlockedContacts,setUnlockedContacts]=useState<Record<string,UnlockedContact>>({});
  const [reviewSummaries,setReviewSummaries]=useState<Record<string,ReviewSummary>>({});
  const [detailReviews,setDetailReviews]=useState<RealReview[]>([]);
  const [reviewStars,setReviewStars]=useState(0);
  const [reviewComment,setReviewComment]=useState("");
  const [reviewSaving,setReviewSaving]=useState(false);
  const [reviewError,setReviewError]=useState("");
  const [user,setUser]=useState<{id:string;email:string;isAdmin:boolean}|null>(null);
  const [sessionUser,setSessionUser]=useState<User|null>(null);
  const { role: userRole, loading: roleLoading, refresh: refreshRole } = useUserRole(sessionUser);
  const [authRoleChoice,setAuthRoleChoice]=useState<UserRole|null>(()=>getStoredRoleChoice());
  const [buyerProfile,setBuyerProfile]=useState<BuyerProfile>({nama:"",no_wa:"",kecamatan:"",tipe_buyer:"perorangan"});
  const [loading,setLoading]=useState(true);
  const [saving,setSaving]=useState(false);
  const [apiNote,setApiNote]=useState("");
  const [selected,setSelected]=useState<Worker|null>(null);
  const [profileStatus,setProfileStatus]=useState<"loading"|"ready"|"missing">("loading");
  const [showPackages,setShowPackages]=useState(false);
  const [chosenPkg,setChosenPkg]=useState<CreditPackage|null>(null);
  const [toast,setToast]=useState("");
  const [lastUnlockedName,setLastUnlockedName]=useState("");
  const [showAuth,setShowAuth]=useState(false);
  const [showAccountMenu,setShowAccountMenu]=useState(false);
  const [showProfile,setShowProfile]=useState(false);
  const [authEmail,setAuthEmail]=useState("");
  const [showReport,setShowReport]=useState(false);
  const [reportReason,setReportReason]=useState("nomor_tidak_aktif");
  const [reportEvidence,setReportEvidence]=useState("");
  const [authMessage,setAuthMessage]=useState("");
  const [showAdminReports,setShowAdminReports]=useState(false);
  const [adminReports,setAdminReports]=useState<BuyerReport[]>([]);
  const [purchases,setPurchases]=useState<PurchaseSummary[]>([]);
  const [showPurchases,setShowPurchases]=useState(false);
  const [acceptedTerms,setAcceptedTerms]=useState(false);
  const [readPrivacy,setReadPrivacy]=useState(false);
  const buyerReady = Boolean(user && buyerProfile.nama.trim() && buyerProfile.no_wa.trim());
  const displayName = buyerProfile.nama.trim() || (user?.email ? user.email.split("@")[0] : "");
  const displayInitials = displayName.split(/\s+/).slice(0, 2).map(part => part[0] ?? "").join("").toUpperCase();

  const unlocked=useMemo(()=>Object.values(unlockedContacts).map(contact=>String(contact.worker_id)),[unlockedContacts]);
  const myReview = selected && user ? detailReviews.find(r=>r.buyer_id===user.id) ?? null : null;
  const canReview = Boolean(user && userRole==="buyer" && selected && unlockedContacts[selected.id]);

  async function loadReviewSummaries(){
    if(!supabase) return;
    try{
      const {data,error}=await supabase.from("worker_reviews").select("worker_id,stars");
      if(error || !data) return;
      const next:Record<string,ReviewSummary>={};
      for(const row of data as {worker_id:number;stars:number}[]){
        const key=String(row.worker_id);
        const cur=next[key] ?? {avg:0,count:0};
        cur.avg=(cur.avg*cur.count+Number(row.stars||0))/(cur.count+1);
        cur.count+=1;
        next[key]=cur;
      }
      setReviewSummaries(next);
    }catch{ /* sebelum migrasi ulasan diterapkan, tabel belum bisa dibaca publik — agregat disembunyikan */ }
  }

  async function loadDetailReviews(workerId:string){
    if(!supabase){ setDetailReviews([]); return; }
    try{
      const {data,error}=await supabase.from("worker_reviews").select("id,worker_id,author_name,author_area,review_text,stars,created_at,buyer_id").eq("worker_id",Number(workerId)).order("created_at",{ascending:false});
      if(error || !data){ setDetailReviews([]); return; }
      const rows=data as RealReview[];
      setDetailReviews(rows);
      const mine = user ? rows.find(r=>r.buyer_id===user.id) : undefined;
      if(mine){ setReviewStars(mine.stars); setReviewComment(mine.review_text ?? ""); }
    }catch{ setDetailReviews([]); }
  }

  async function submitReview(){
    if(!supabase || !selected || !user) return;
    if(reviewStars<1 || reviewStars>5){ setReviewError("Pilih bintang 1 sampai 5."); return; }
    if(reviewComment.trim().length>500){ setReviewError("Komentar maksimal 500 karakter."); return; }
    setReviewSaving(true); setReviewError("");
    try{
      const {error}=await supabase.rpc("submit_worker_review",{p_worker_id:Number(selected.id),p_stars:reviewStars,p_comment:reviewComment.trim()});
      if(error) throw error;
      await loadDetailReviews(selected.id);
      await loadReviewSummaries();
      setToast("Ulasan tersimpan. Terima kasih.");
    }catch{
      setReviewError("Ulasan belum bisa disimpan. Coba lagi.");
    }finally{ setReviewSaving(false); }
  }

  async function refreshBuyerData(userId:string){
    if(!supabase) return;
    const [balanceResult, contactsResult, buyerResult, purchasesResult]=await Promise.all([
      supabase.rpc("get_buyer_balance"),
      supabase.from("unlocked_contacts").select("id,worker_id,no_wa_terbuka,garansi_sampai,status,sudah_chat").eq("buyer_id",userId),
      supabase.from("buyers").select("nama,no_wa,kecamatan,tipe_buyer").eq("id",userId).maybeSingle(),
      supabase.from("purchases").select("id,order_id,jumlah_kredit_dibeli,harga_total,status,snap_token,created_at").eq("buyer_id",userId).order("created_at",{ascending:false}).limit(10),
    ]);

    if(balanceResult.error) throw balanceResult.error;
    if(contactsResult.error) throw contactsResult.error;
    if(purchasesResult.error) throw purchasesResult.error;
    setCredits(Number(balanceResult.data ?? 0));
    const mapped:Record<string,UnlockedContact>={};
    for(const contact of contactsResult.data ?? []) mapped[String(contact.worker_id)]=contact as UnlockedContact;
    setUnlockedContacts(mapped);
    setPurchases((purchasesResult.data ?? []) as PurchaseSummary[]);
    if(buyerResult.data) setBuyerProfile({
      nama:buyerResult.data.nama ?? "", no_wa:buyerResult.data.no_wa ?? "",
      kecamatan:buyerResult.data.kecamatan ?? "", tipe_buyer:buyerResult.data.tipe_buyer ?? "perorangan",
    });
  }

  async function loadAdminReports(){
    if(!supabase || !user?.isAdmin) return;
    const {data,error}=await supabase.from("buyer_reports").select("id,buyer_id,unlocked_id,alasan,bukti_chat,status,created_at").order("created_at",{ascending:false});
    if(error){setToast("Daftar laporan gagal dimuat.");return;}
    setAdminReports((data ?? []) as BuyerReport[]);
  }

  useEffect(()=>{
    let alive=true;
    (async()=>{
      try{
        if(!supabase){
          if(alive) setApiNote("Isi VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY di .env untuk memuat data pekerja.");
          return;
        }
        const [{ data, error }, packageResult, sessionResult] = await Promise.all([
          supabase.from("workers_directory").select("*"),
          supabase.from("credit_packages").select("id,nama_paket,jumlah_kredit,harga,harga_per_kontak,label").eq("is_active",true).order("harga"),
          supabase.auth.getSession(),
        ]);

        if(error) throw error;
        if(packageResult.error) throw packageResult.error;
        if(alive){
          // Direktori publik: hanya pekerja TERVERIFIKASI. Pendaftar yang belum
          // disetujui admin (is_verified false/null) tidak boleh muncul di
          // daftar, Populer, pencarian, atau hitungan kategori — semuanya
          // diturunkan dari state workers di bawah. Admin tidak terpengaruh:
          // dashboard admin memakai RPC admin_list_dashboard_workers.
          setWorkers((data ?? []).filter(row => (row as WorkerRow).is_verified).map(row => mapWorker(row as WorkerRow)));
          const nextPackages=(packageResult.data ?? []) as CreditPackage[];
          setPackages(nextPackages);
          setChosenPkg(current=>current ?? nextPackages.find(item=>item.id==="hemat") ?? nextPackages[0] ?? null);
          const sessionUser=sessionResult.data.session?.user;
          setSessionUser(sessionUser ?? null);
          if(sessionUser?.email){
            setUser({id:sessionUser.id,email:sessionUser.email,isAdmin:sessionUser.app_metadata?.role==="admin"});
            await refreshBuyerData(sessionUser.id);
          }
          setApiNote("");
          void loadReviewSummaries();
        }
      }catch{
        if(alive) setApiNote("Data pekerja gagal dimuat. Periksa konfigurasi Supabase, eksposur Data API, dan izin SELECT publik.");
      }
      finally{ if(alive) setLoading(false); }
    })();
    return ()=>{ alive=false; };
  },[]);

  // Profil publik: muat worker dari DB berdasarkan slug (bukan dari state daftar).
  // Berjalan paralel dengan pemuatan direktori/sesi di atas; detail + ulasan
  // dimuat lewat openDetail seperti alur modal. Bila kolom slug di view belum
  // ada (migrasi view belum diterapkan), query gagal dan tampil "tidak ditemukan".
  useEffect(()=>{
    if(!profileSlug) return;
    let alive=true;
    (async()=>{
      if(!supabase){ if(alive) setProfileStatus("missing"); return; }
      try{
        const {data,error}=await supabase.from("workers_directory").select("*").eq("slug",profileSlug).maybeSingle();
        if(!alive) return;
        if(error || !data){ setProfileStatus("missing"); return; }
        const w=mapWorker(data as WorkerRow);
        if(!w.verified){ setProfileStatus("missing"); return; }
        openDetail(w);
        setProfileStatus("ready");
      }catch{
        if(alive) setProfileStatus("missing");
      }
    })();
    return ()=>{ alive=false; };
  },[]);

  // Prefill ulasan milik sendiri: muat profil dan sesi berjalan paralel, jadi
  // saat loadDetailReviews dipanggil user bisa belum diketahui. Sinkronkan saat
  // sesi/ulasan selesai dimuat; jangan timpa isian yang sedang diedit.
  useEffect(()=>{
    if(!selected || !user || reviewStars!==0 || reviewComment!=="") return;
    const mine = detailReviews.find(r=>r.buyer_id===user.id);
    if(mine){ setReviewStars(mine.stars); setReviewComment(mine.review_text ?? ""); }
  },[user, detailReviews, selected, reviewStars, reviewComment]);

  useEffect(()=>{
    if(!supabase) return;
    const client=supabase;
    const {data:{subscription}}=client.auth.onAuthStateChange((event,session)=>{
      const sessionUser=session?.user;
      if(sessionUser?.email){
        setSessionUser(sessionUser);
        setUser({id:sessionUser.id,email:sessionUser.email,isAdmin:sessionUser.app_metadata?.role==="admin"});
        window.setTimeout(async()=>{
          try{
            let role: UserRole | null = null;
            const stored=getStoredRoleChoice();
            if(stored){
              clearStoredRoleChoice();
              const claimed=await claimRole(stored);
              if(claimed.ok) role=stored;
            }
            if(!role){
              const {data:roleData}=await client.rpc("get_my_role");
              if(roleData==="worker" || roleData==="buyer" || roleData==="admin") role=roleData;
            }
            if(event==="SIGNED_IN" && role==="worker"){
              setShowAuth(false);
              window.location.href="/pekerja";
              return;
            }
            await refreshBuyerData(sessionUser.id);
            if(event==="SIGNED_IN"){
              const {data:profile}=await client.from("buyers").select("nama,no_wa").eq("id",sessionUser.id).maybeSingle();
              setShowAuth(false);
              if(!profileDismissedThisSession() && (!profile?.nama || !profile?.no_wa)) setShowProfile(true);
              else setShowPackages(true);
            }
          }catch{setToast("Profil pembeli belum termuat. Muat ulang halaman.");}
        },0);
      }else{
        setSessionUser(null); setUser(null); setCredits(0); setUnlockedContacts({});
      }
    });
    return ()=>subscription.unsubscribe();
  },[]);

  useEffect(()=>{
    const clientKey=import.meta.env.VITE_MIDTRANS_CLIENT_KEY?.trim();
    if(!clientKey) return;
    const script=document.createElement("script");
    script.src="https://app.sandbox.midtrans.com/snap/snap.js";
    script.dataset.clientKey=clientKey;
    script.async=true;
    document.body.appendChild(script);
    return ()=>{ script.remove(); };
  },[]);

  useEffect(()=>{ if(toast){ const t=setTimeout(()=>setToast(""), 4200); return ()=>clearTimeout(t); } },[toast]);

  useEffect(()=>{
    const params=new URLSearchParams(window.location.search);
    if(params.get("beli-kredit")!=="1") return;
    setShowPackages(true);
    window.history.replaceState({},"",window.location.pathname);
  },[]);

  const categories = useMemo(()=>["Semua", ...new Set(workers.map(w=>w.category).filter(Boolean))], [workers]);
  const districts = useMemo(()=>["Semua", ...new Set(workers.map(w=>w.district).filter(Boolean))], [workers]);

  const filtered = useMemo(()=>{
    const q = search.trim().toLowerCase();
    return workers.filter(w=>{
      if(category!=="Semua" && w.category!==category) return false;
      if(district!=="Semua" && w.district!==district) return false;
      if(listTab==="tersedia" && !w.available) return false;
      if(listTab==="terbuka" && !unlocked.includes(w.id)) return false;
      if(q){
        const hay = `${w.name} ${w.category} ${w.district} ${w.rate}`.toLowerCase();
        if(!hay.includes(q)) return false;
      }
      return true;
    });
  },[workers,search,category,district,listTab,unlocked]);

  // Pekerja populer: diurutkan dari jumlah kontak yang dibuka (sinyal asli dari
  // kolom contact_opens di workers_directory), bukan rating/total_job seed.
  // Angka contact_opens TIDAK ditampilkan ke user — hanya urutannya yang berubah.
  // Seri: tersedia dulu, lalu nama.
  const recommended = useMemo(()=>{
    const available = workers.filter(w=>w.available);
    const pool = available.length ? available : workers;
    return [...pool].sort((a,b)=> b.contactOpens - a.contactOpens || (a.available === b.available ? 0 : a.available ? -1 : 1) || a.name.localeCompare(b.name, "id")).slice(0,5);
  },[workers]);

  // Foto kartu Populer: tiap kartu beda — varian dipilih dari urutan kemunculan
  // kunci FOTO di 4 kartu populer (pemakai foto "rumah" ke-1 -> foto utama,
  // ke-2 -> varian). Pekerja dengan foto asli tidak memakai slot varian.
  const popularPhotos = useMemo(()=>{
    const seen = new Map<string, number>();
    const out = new Map<string, string | undefined>();
    recommended.slice(0,4).forEach(w=>{
      if(w.photo){ out.set(w.id, w.photo); return; }
      const key = categoryPhotoKey(w.category) ?? w.category.toLowerCase();
      const n = seen.get(key) ?? 0;
      seen.set(key, n+1);
      out.set(w.id, workerPhoto(w, n % 2));
    });
    return out;
  },[recommended]);

  // Semua kategori dari data, lengkap dengan jumlah pekerja (ikon lingkaran di beranda).
  const categoryTiles = useMemo(()=>{
    const counts = new Map<string, number>();
    for(const w of workers) counts.set(w.category,(counts.get(w.category) ?? 0)+1);
    return [...counts.entries()].sort((a,b)=>b[1]-a[1]).map(([name,count])=>({name,count}));
  },[workers]);

  // Paket unggulan di band paket kredit: "hemat" bila ada, kalau tidak yang berlabel, kalau tidak yang pertama.
  const featuredPkgId = (packages.find(p=>p.id==="hemat") ?? packages.find(p=>p.label) ?? packages[0])?.id;
  const hematPkg = packages.find(p=>p.id==="hemat") ?? packages.find(p=>p.label) ?? null;
  const satuanPkg = packages.find(p=>p.id==="satuan") ?? packages.find(p=>p.jumlah_kredit===1) ?? null;

  function closeCheckout() {
    setShowPackages(false);
    setAcceptedTerms(false);
    setReadPrivacy(false);
  }

  function closeProfile(){
    dismissProfileThisSession();
    setShowProfile(false);
  }

  function openCredit(){
    if(userRole==="worker"){ setToast("Akun pekerja tidak memakai kredit. Buka Ruang worker untuk mengelola profil."); return; }
    if(!user){ setShowAuth(true); return; }
    if(!buyerProfile.nama.trim() || !buyerProfile.no_wa.trim()){ setShowProfile(true); return; }
    setShowPackages(true);
  }


  async function handleBuy(){
    if(saving || !chosenPkg) return;
    if(!user){ setShowPackages(false); setShowAuth(true); return; }
    if(!buyerProfile.nama.trim() || !buyerProfile.no_wa.trim()){
      setShowPackages(false); setShowProfile(true); return;
    }
    if(!acceptedTerms || !readPrivacy){ setToast("Baca syarat layanan dan kebijakan privasi sebelum melanjutkan."); return; }
    if(!supabase){ setToast("Konfigurasi Supabase belum tersedia."); return; }
    setSaving(true);
    try{
      const {error:profileError}=await supabase.from("buyers").update({
        nama:buyerProfile.nama.trim(), no_wa:buyerProfile.no_wa.trim(),
        kecamatan:buyerProfile.kecamatan.trim() || null, tipe_buyer:buyerProfile.tipe_buyer,
      }).eq("id",user.id);
      if(profileError) throw profileError;
      const {error:legalError}=await supabase.rpc("accept_buyer_legal",{
        p_terms_version:LEGAL_VERSION,p_privacy_version:LEGAL_VERSION,
      });
      if(legalError) throw legalError;
      const {data,error}=await supabase.functions.invoke("create-midtrans-snap",{body:{package_id:chosenPkg.id}});
      if(error) throw error;
      if(!data?.snap_token) throw new Error("Token pembayaran belum tersedia.");
      const snap=window.snap;
      if(!snap) throw new Error("Midtrans Snap belum siap. Periksa VITE_MIDTRANS_CLIENT_KEY.");
      closeCheckout();
      snap.pay(data.snap_token,{
        onSuccess:()=>{setToast("Pembayaran diterima Midtrans. Kredit akan masuk setelah notifikasi pembayaran terverifikasi."); window.setTimeout(()=>void refreshBuyerData(user.id),2500);},
        onPending:()=>setToast("Pembayaran menunggu konfirmasi. Kredit masuk setelah pembayaran terverifikasi."),
        onError:()=>setToast("Pembayaran gagal diproses. Silakan coba kembali."),
        onClose:()=>setToast("Checkout ditutup. Status order dapat diperiksa kembali setelah pembayaran."),
      });
    }catch(e:unknown){
      console.error("Checkout gagal dibuat:", e);
      setToast("Checkout gagal dibuat. Coba lagi atau hubungi admin.");
    } finally{ setSaving(false); }
  }

  async function handleUnlock(w:Worker){
    if(unlockedContacts[w.id]) return;
    if(userRole==="worker"){ setToast("Akun pekerja tidak bisa membuka kontak. Masuk sebagai user untuk membuka kontak."); return; }
    if(!user){ setShowAuth(true); return; }
    if(credits<=0){ if(!profileSlug) setSelected(null); setShowPackages(true); return; }
    if(!supabase) return;
    setSaving(true);
    try{
      const {error}=await supabase.rpc("unlock_worker_contact",{p_worker_id:Number(w.id)});
      if(error) throw error;
      await refreshBuyerData(user.id);
      setLastUnlockedName(w.name);
      setToast(`Kontak ${w.name} terbuka. 1 kredit digunakan.`);
    }catch(e:unknown){ console.error("Kontak gagal dibuka:", e); setToast("Kontak gagal dibuka. Coba lagi atau hubungi admin."); }
    finally{ setSaving(false); }
  }

  async function handleSignIn(){
    if(!authRoleChoice){ setAuthMessage("Pilih peran dulu: Pekerja atau User."); return; }
    if(!supabase || !authEmail.trim()) return;
    setStoredRoleChoice(authRoleChoice);
    setSaving(true); setAuthMessage("");
    const {error}=await supabase.auth.signInWithOtp({email:authEmail.trim(),options:{emailRedirectTo:window.location.origin}});
    setSaving(false);
    if(error){ console.error("Gagal mengirim tautan masuk:", error); setAuthMessage("Tautan masuk belum terkirim. Periksa email lalu coba lagi."); }
    else setAuthMessage("Tautan masuk telah dikirim. Buka email ini untuk melanjutkan.");
  }

  async function handleGoogleSignIn(){
    if(!authRoleChoice){ setAuthMessage("Pilih peran dulu: Pekerja atau User."); return; }
    if(!supabase) return;
    setStoredRoleChoice(authRoleChoice);
    setSaving(true); setAuthMessage("");
    const {error}=await supabase.auth.signInWithOAuth({provider:"google",options:{redirectTo:window.location.origin}});
    setSaving(false);
    if(error){ console.error("Gagal masuk dengan Google:", error); setAuthMessage("Login Google belum bisa dimulai. Coba lagi atau hubungi admin."); }
  }

  async function handleSaveProfile(){
    if(!supabase || !user) return;
    setSaving(true);
    const {error}=await supabase.from("buyers").update({
      nama:buyerProfile.nama.trim(), no_wa:buyerProfile.no_wa.trim(),
      kecamatan:buyerProfile.kecamatan.trim() || null, tipe_buyer:buyerProfile.tipe_buyer,
    }).eq("id",user.id);
    setSaving(false);
    if(error){console.error("Gagal menyimpan profil pembeli:", error); setToast("Profil gagal disimpan. Coba lagi atau hubungi admin.");return;}
    dismissProfileThisSession(); setShowProfile(false); setShowPackages(true);
  }

  async function submitReport(){
    if(!supabase || !user || !selected) return;
    const contact=unlockedContacts[selected.id];
    if(!contact) return;
    setSaving(true);
    const {error}=await supabase.rpc("submit_buyer_report",{
      p_unlocked_id:contact.id,p_alasan:reportReason,p_bukti_chat:reportEvidence.trim() || null,
    });
    setSaving(false);
    if(error){console.error("Gagal mengirim klaim garansi:", error); setToast("Klaim gagal dikirim. Coba lagi atau hubungi admin.");return;}
    await refreshBuyerData(user.id); setShowReport(false); setReportEvidence("");
    setToast("Klaim garansi dikirim untuk ditinjau.");
  }

  async function resolveReport(reportId:string,approved:boolean){
    if(!supabase || !user?.isAdmin) return;
    setSaving(true);
    const {error}=await supabase.rpc("resolve_buyer_report",{p_report_id:reportId,p_approved:approved});
    setSaving(false);
    if(error){setToast(error.message);return;}
    await loadAdminReports();
    setToast(approved?"Klaim disetujui dan satu kredit dikembalikan.":"Klaim ditolak.");
  }

  function markChat(contact:UnlockedContact){
    if(supabase) void supabase.functions.invoke("notify-worker-chat",{body:{unlocked_id:contact.id}})
      .then(({error})=>{if(error) setToast("WhatsApp terbuka, tetapi status klik chat gagal disimpan ke server.");});
  }

  function resumePayment(purchase:PurchaseSummary){
    if(!purchase.snap_token || !window.snap) return;
    window.snap.pay(purchase.snap_token,{
      onSuccess:()=>{setToast("Pembayaran diterima Midtrans. Kredit akan masuk setelah notifikasi pembayaran terverifikasi.");if(user)window.setTimeout(()=>void refreshBuyerData(user.id),2500);},
      onPending:()=>setToast("Pembayaran menunggu konfirmasi."),
      onError:()=>setToast("Pembayaran gagal diproses."),
      onClose:()=>setToast("Checkout ditutup. Status order dapat diperiksa di sini."),
    });
  }

  function resetFilters(){ setSearch(""); setCategory("Semua"); setDistrict("Semua"); setListTab("semua"); }
  function openDetail(w:Worker){ setDetailTab("tentang"); setSelected(w); setDetailReviews([]); setReviewStars(0); setReviewComment(""); setReviewError(""); setReviewSaving(false); void loadDetailReviews(w.id); }

  // Isi detail pekerja — dipakai ulang oleh modal (beranda) dan halaman profil
  // (/profil/<slug>). Di halaman profil tombol tutup menjadi tautan ke beranda.
  function renderDetailContent(){
    if(!selected) return null;
    return (
      <>
            <div className="detail-photo">
              {workerPhoto(selected) ? <img src={workerPhoto(selected)!} alt="" className="detail-photo-img" /> : <div className="detail-photo-fallback"><span className="detail-photo-initials">{selected.initials}</span></div>}
              {profileSlug ? (
                <a autoFocus href="/" aria-label="Kembali ke beranda" className="detail-close"><X size={18}/></a>
              ) : (
                <button autoFocus onClick={()=>setSelected(null)} aria-label="Tutup detail" className="detail-close"><X size={18}/></button>
              )}
            </div>
            <div className="detail-title">
              <div className="min-w-0 flex-1"><h3 className="font-display text-2xl font-bold leading-tight">{selected.name}</h3><p className="mt-1 text-sm font-bold text-[var(--primary)]">{selected.category} • {selected.district}</p>{reviewSummaries[selected.id]?.count ? <p className="mt-1 text-sm font-bold"><span className="text-[var(--gold-strong)]">★ {formatReviewAvg(reviewSummaries[selected.id].avg)}</span> <span className="font-normal text-[var(--muted)]">({reviewSummaries[selected.id].count} ulasan)</span></p> : null}</div>
              <div className="shrink-0 text-right"><p className="font-display text-2xl font-bold leading-tight">{formatIDR(selected.rate)}</p><p className="text-xs text-[var(--muted)]">/hari</p></div>
            </div>
            <div className="detail-body space-y-5">
              <dl className="fact-grid">
                <div className="fact-box"><dt>Layanan</dt><dd>{selected.category}</dd></div>
                <div className="fact-box"><dt>Tarif / hari</dt><dd>{formatIDR(selected.rate)}</dd></div>
                <div className="fact-box"><dt>Wilayah</dt><dd>{selected.district}</dd></div>
              </dl>
              <div className="segmented-tabs" role="tablist" aria-label="Detail pekerja">
                <button type="button" role="tab" aria-selected={detailTab==="tentang"} onClick={()=>setDetailTab("tentang")} className={`segmented-tab ${detailTab==="tentang" ? "segmented-tab--active" : ""}`}>Tentang</button>
                <button type="button" role="tab" aria-selected={detailTab==="review"} onClick={()=>setDetailTab("review")} className={`segmented-tab ${detailTab==="review" ? "segmented-tab--active" : ""}`}>Review{detailReviews.length ? ` (${detailReviews.length})` : ""}</button>
              </div>
              {detailTab==="tentang" ? (<>
                {(selected.desc || selected.skills?.length) && <div><h4 className="font-bold flex items-center gap-2"><Users size={17}/> Tentang</h4>{selected.desc && <p className="text-sm text-[var(--muted)] leading-relaxed mt-1">{selected.desc}</p>}<div className="flex flex-wrap gap-2 mt-3">{selected.skills?.map(s=><span key={s} className="bg-[var(--surface-2)] border border-[var(--line)] px-3 py-1 rounded-full text-xs font-semibold">{s}</span>)}</div></div>}
                {selected.portfolio && !isPortfolioRedundant(selected.portfolio, selected.desc) && <div><h4 className="font-bold">Portofolio Singkat</h4><p className="text-sm text-[var(--muted)] leading-relaxed mt-1">{selected.portfolio}</p></div>}
                {!(selected.desc || selected.skills?.length) && !selected.portfolio && <p className="text-sm text-[var(--muted)]">Belum ada deskripsi untuk pekerja ini.</p>}
              </>) : (<>
                <div className="space-y-4">
                  {canReview ? (
                    <div className="review-form">
                      <h4 className="font-bold">{myReview ? "Ulasan Anda" : "Tulis ulasan"}</h4>
                      <div className="review-stars" role="radiogroup" aria-label="Beri bintang">
                        {[1,2,3,4,5].map(n=>(
                          <button key={n} type="button" role="radio" aria-checked={reviewStars===n} aria-label={`${n} bintang`} onClick={()=>setReviewStars(n)} className={`review-star ${reviewStars>=n ? "review-star--on" : ""}`}>★</button>
                        ))}
                      </div>
                      <label className="review-comment-label" htmlFor="review-comment">Komentar (opsional)</label>
                      <textarea id="review-comment" value={reviewComment} maxLength={500} rows={3} onChange={e=>setReviewComment(e.target.value)} placeholder="Ceritakan pengalaman Anda dengan pekerja ini" className="review-comment" />
                      <p className="review-count">{500 - reviewComment.length} karakter tersisa</p>
                      {reviewError && <p role="alert" className="review-error">{reviewError}</p>}
                      <button type="button" disabled={reviewSaving || reviewStars<1} onClick={submitReview} className="cta-gradient review-submit disabled:opacity-60">{reviewSaving ? "Menyimpan…" : myReview ? "Perbarui ulasan" : "Simpan ulasan"}</button>
                    </div>
                  ) : (
                    <p className="text-sm text-[var(--muted)]">{!user ? "Login sebagai user untuk memberi ulasan." : userRole !== "buyer" ? "Hanya user yang membuka kontak worker ini bisa memberi ulasan." : "Buka kontak worker ini untuk memberi ulasan."}</p>
                  )}
                  {detailReviews.length ? (
                    <div><h4 className="font-bold">Review Pelanggan</h4><div className="space-y-3 mt-2">{detailReviews.map(r=>(
                      <div key={r.id} className="bg-[var(--surface-2)] rounded-2xl p-3">
                        <div className="flex justify-between gap-2"><p className="font-bold text-sm">{maskReviewerName(r.author_name)}{r.author_area ? <span className="font-normal text-xs text-[var(--muted)]"> • {r.author_area}</span> : null}{r.buyer_id===user?.id ? <span className="font-normal text-xs text-[var(--primary)]"> • Ulasan Anda</span> : null}</p><span className="text-[var(--gold-strong)] text-xs shrink-0">{"★".repeat(r.stars)}{"☆".repeat(5-r.stars)}</span></div>
                        {r.created_at && <p className="text-xs text-[var(--muted)] mt-0.5">{formatReviewDate(r.created_at)}</p>}
                        {r.review_text && <p className="text-sm text-[var(--muted)] mt-1 leading-relaxed">“{r.review_text}”</p>}
                      </div>
                    ))}</div></div>
                  ) : (
                    <p className="text-sm text-[var(--muted)]">Belum ada review untuk pekerja ini.</p>
                  )}
                </div>
              </>)}
            </div>
            <div className="detail-footer">
                {unlockedContacts[selected.id] ? <><div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm"><Phone size={16}/><b>{unlockedContacts[selected.id].no_wa_terbuka}</b></div><a href={waLink(selected,unlockedContacts[selected.id].no_wa_terbuka)} target="_blank" rel="noopener noreferrer" onClick={()=>markChat(unlockedContacts[selected.id])} className="wa-button mt-3 flex items-center justify-center gap-2 w-full font-bold py-3 rounded-full"><MessageCircle size={17}/> Chat WhatsApp Sekarang</a>{unlockedContacts[selected.id].status === "active" && Date.now() <= Date.parse(unlockedContacts[selected.id].garansi_sampai) && <button onClick={()=>setShowReport(true)} className="mt-2 flex min-h-10 w-full items-center justify-center gap-2 rounded-lg border border-[var(--line)] px-3 text-sm font-bold"><ShieldAlert size={16}/> Laporkan masalah kontak</button>}</> : <><div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm"><Phone size={16}/><b>Kontak terkunci</b><span className="text-xs text-[var(--muted)]">• 1 kredit untuk membuka</span></div><button disabled={saving} onClick={()=>handleUnlock(selected)} className="cta-gradient mt-3 disabled:opacity-60">{credits>0?`Buka kontak, 1 kredit. Sisa: ${credits}`:"Beli kredit untuk membuka"}</button></>}
                <p className="text-xs text-[var(--muted)] mt-2 text-center">Kontak dan riwayat kredit tersimpan pada akun Anda.</p>
          </div>      </>
    );
  }
  return (
    <div data-safe-area-inset-root style={{paddingTop:"var(--safe-area-inset-top, 0px)", minHeight:"100vh"}} className="rewang-page overflow-x-clip">
      <main>
        {profileSlug ? (
          <section className="profile-page mx-auto w-full px-4 pt-5 sm:px-6" aria-label="Profil pekerja">
            <a href="/" className="profile-back">← Beranda</a>
            {profileStatus === "loading" && (
              <div className="profile-state"><p role="status">Memuat profil pekerja…</p></div>
            )}
            {profileStatus === "missing" && (
              <div className="profile-state">
                <h1 className="font-display text-2xl font-bold">Pekerja tidak ditemukan</h1>
                <p className="mt-2 text-sm text-[var(--muted)]">Profil ini tidak ada, sudah tidak aktif, atau belum disetujui admin.</p>
                <a href="/" className="profile-back-btn">Kembali ke beranda</a>
              </div>
            )}
            {profileStatus === "ready" && selected && <div className="detail-page">{renderDetailContent()}</div>}
          </section>
        ) : (<>
        <section className="home-top mx-auto w-full px-4 pt-5 sm:px-6" aria-label="Beranda">
          <div className="home-greeting">
            <div className="home-greeting-text">
              <p className="home-greeting-line">{`${greetingForHour()},`}</p>
              <h1 className="home-greeting-name">{user ? (displayName || "Kak") : "RewangOS"}</h1>
            </div>
            {user ? (
              <button type="button" className="home-avatar" onClick={()=>setShowAccountMenu(true)} aria-label="Buka menu akun">{displayInitials || "R"}</button>
            ) : (
              <button type="button" className="home-avatar home-avatar--login" onClick={()=>setShowAuth(true)}>Masuk</button>
            )}
            <button type="button" className="home-bell" onClick={()=>{ if(user) setShowPurchases(true); else setShowAuth(true); }} aria-label="Lihat order kredit"><Bell size={20} aria-hidden="true"/></button>
          </div>
          <form className="home-search" onSubmit={event=>{event.preventDefault(); document.getElementById("daftar")?.scrollIntoView();}}>
            <Search className="shrink-0 text-[var(--muted)]" size={20} aria-hidden="true"/>
            <input id="worker-search" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Cari pekerja atau layanan" aria-label="Cari nama atau kategori"/>
            <button type="button" aria-label="Buka filter" onClick={()=>document.getElementById("daftar")?.scrollIntoView()} className="search-filter-btn"><SlidersHorizontal size={18} aria-hidden="true"/></button>
          </form>
          <div className="promo-banner" role="group" aria-label="Promo paket kredit">
            <div className="promo-banner-copy">
              <p className="promo-banner-kicker">Paket Hemat</p>
              <p className="promo-banner-title">{hematPkg && satuanPkg ? `${formatIDR(hematPkg.harga_per_kontak)} / kontak` : "Lebih hemat per kontak"}</p>
              <p className="promo-banner-sub">{hematPkg && satuanPkg ? `vs Satuan ${formatIDR(satuanPkg.harga_per_kontak)} / kontak · ${workers.filter(w=>w.available).length} pekerja tersedia hari ini` : `${workers.filter(w=>w.available).length} pekerja tersedia hari ini`}</p>
              <button type="button" className="promo-banner-cta" onClick={()=>{ if(hematPkg) setChosenPkg(hematPkg); openCredit(); }}>Lihat Paket Hemat</button>
            </div>
            <img src={CATEGORY_PHOTOS.hajatan} alt="" className="promo-banner-photo" loading="lazy"/>
          </div>
          {categoryTiles.length > 0 && (
            <div className="cat-circles" aria-label="Kategori layanan">
              {categoryTiles.map(t=>{
                const CatIcon = categoryIcon(t.name);
                return (
                  <button key={t.name} type="button" onClick={()=>{setCategory(t.name); document.getElementById("daftar")?.scrollIntoView();}} aria-pressed={category===t.name} className={`cat-circle ${category===t.name ? "cat-circle--active" : ""}`}>
                    <span className="cat-circle-icon"><CatIcon size={22} aria-hidden="true"/></span>
                    <span className="cat-circle-name">{t.name}</span>
                    <span className="cat-circle-count">{t.count} pekerja</span>
                  </button>
                );
              })}
            </div>
          )}
          {recommended.length > 0 && (
            <div className="popular-home mt-6">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <h2 className="font-display text-2xl font-bold">Pekerja Populer</h2>
                <button onClick={()=>{setCategory("Semua"); document.getElementById("daftar")?.scrollIntoView();}} className="inline-flex items-center gap-1 text-sm font-bold text-[var(--primary-2)]">Lihat semua <ArrowUpRight size={15} aria-hidden="true"/></button>
              </div>
              <div className="popular-grid mt-3">
                {recommended.slice(0,4).map(w=>{
                  const photo = popularPhotos.get(w.id);
                  return (
                    <a key={w.id} href={profileUrl(w)} className="popular-card">
                      <div className="popular-card-photo">{photo ? <img src={photo} alt="" loading="lazy" className="h-full w-full object-cover" /> : <span className="popular-card-initials">{w.initials}</span>}</div>
                      <div className="popular-card-body">
                        <h3 className="popular-card-name">{w.name}</h3>
                        <p className="popular-card-meta">{w.category}</p>
                        {reviewSummaries[w.id]?.count ? <p className="popular-card-rating"><span className="text-[var(--gold-strong)]">★ {formatReviewAvg(reviewSummaries[w.id].avg)}</span> <span className="text-[var(--muted)]">({reviewSummaries[w.id].count} ulasan)</span></p> : null}
                        <p className="popular-card-rate">{formatIDR(w.rate)}<span>/hari</span></p>
                      </div>
                    </a>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        {/* FILTER */}
        <section id="daftar" className="mx-auto w-full scroll-mt-32 px-4 pt-10 sm:px-6 sm:pt-14">
          <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[var(--line)] pb-5">
            <div><p className="text-xs font-bold tracking-widest text-[var(--primary-2)]">DAFTAR PEKERJA</p><h2 className="mt-1 font-display text-2xl font-bold leading-tight">Pekerja terbaru</h2></div>
            <p className="text-sm text-[var(--muted)]"><b className="text-[var(--ink)]">{filtered.length}</b> pekerja ditemukan • {unlocked.length} kontak terbuka</p>
          </div>

          <div className="segmented-tabs mt-5" role="tablist" aria-label="Saring daftar pekerja">
            {(["semua","tersedia","terbuka"] as const).map(tab=>(
              <button key={tab} type="button" role="tab" aria-selected={listTab===tab} onClick={()=>setListTab(tab)} className={`segmented-tab ${listTab===tab ? "segmented-tab--active" : ""}`}>{tab==="semua" ? "Semua" : tab==="tersedia" ? "Tersedia hari ini" : "Kontak terbuka"}</button>
            ))}
          </div>

          <div className="directory-layout mt-5 sm:mt-6">
            <aside className="filter-rail min-w-0 p-4 sm:p-5" aria-label="Filter pekerja">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-bold text-[var(--primary)]"><Filter size={17}/> Filter pekerja</div>
                <button onClick={resetFilters} className="inline-flex items-center gap-2 rounded-lg px-2 text-sm font-semibold text-[var(--primary)] hover:bg-[var(--surface-2)]"><RotateCcw size={15}/> Atur Ulang</button>
              </div>
              <div className="filter-fields mt-4">
              <fieldset className="min-w-0">
                <legend className="mb-2 text-xs font-semibold text-[var(--muted)]">Kategori</legend>
                <div className="category-options flex min-w-0 flex-col gap-1">
                  {categories.map(c=>(
                    <button key={c} onClick={()=>setCategory(c)} aria-pressed={category===c} className={`w-full min-w-0 whitespace-normal break-words rounded-lg border px-3 py-2 text-left text-sm font-semibold ${category===c?"border-[var(--primary)] bg-[var(--primary)] text-white":"border-transparent bg-[var(--surface-2)] hover:border-[var(--line)]"}`}>{c}</button>
                  ))}
                </div>
                <label className="category-select mt-2 block">
                  <span className="sr-only">Kategori</span>
                  <select value={category} onChange={e=>setCategory(e.target.value)} className="w-full min-w-0 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 py-2.5 text-sm font-semibold">
                    {categories.map(c=><option key={c} value={c}>{c}</option>)}
                  </select>
                </label>
              </fieldset>
              <label className="filter-district block min-w-0">
                <span className="mb-2 block text-xs font-semibold text-[var(--muted)]">Kecamatan</span>
                <span className="flex items-center gap-2 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 py-2.5">
                  <MapPin size={16} className="shrink-0 text-[var(--primary)]"/>
                  <select value={district} onChange={e=>setDistrict(e.target.value)} className="min-w-0 flex-1 bg-transparent text-sm font-semibold">{districts.map(d=><option key={d}>{d}</option>)}</select>
                </span>
              </label>
              </div>
            </aside>

          {/* GRID */}
          {filtered.length===0 ? (
            <div className="rounded-2xl border border-dashed border-[var(--line)] bg-[var(--surface)] p-8 text-center sm:p-12">
              <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-[var(--surface-2)] text-[var(--primary)]"><Search size={24} aria-hidden="true"/></div>
              <h4 className="mt-4 font-display text-2xl font-bold">{loading ? "Memuat daftar pekerja" : apiNote ? "Daftar pekerja belum bisa dimuat" : "Belum ada pekerja di area ini"}</h4>
              {loading && <p role="status" className="mt-1 text-sm text-[var(--muted)]">Mengambil data profil pekerja.</p>}
              {!loading && apiNote && <p role="alert" className="mx-auto mt-1 max-w-md text-sm text-[var(--muted)]">{apiNote}</p>}
              {!loading && !apiNote && <p className="mx-auto mt-1 max-w-md text-sm text-[var(--muted)]">Coba ubah kata kunci, kategori, atau kecamatan.</p>}
              {!loading && apiNote && <button onClick={()=>window.location.reload()} className="mt-4 rounded-lg bg-[var(--primary)] px-5 py-2.5 text-sm font-bold text-white">Muat Ulang</button>}
              {!loading && !apiNote && <button onClick={resetFilters} className="mt-4 rounded-lg bg-[var(--primary)] px-5 py-2.5 text-sm font-bold text-white">Hapus Filter</button>}
            </div>
          ) : (
            <div className="worker-grid min-w-0">
              {filtered.map(w=>{
                const openedContact = unlockedContacts[w.id];
                const isOpen = Boolean(openedContact);
                const photo = workerPhoto(w);
                return (
                <article key={w.id} className="worker-row card-hover">
                  <div className="worker-row-photo">{photo ? <img src={photo} alt="" loading="lazy" className="h-full w-full object-cover" /> : w.initials}</div>
                  <div className="worker-row-info min-w-0">
                    <h3 className="worker-row-name">{w.name}</h3>
                    <p className="worker-row-sub"><span className="worker-row-category">{w.category}</span><span className="worker-row-dot" aria-hidden="true">•</span><span className="worker-row-place"><MapPin size={13}/> {w.district}, Solo Raya</span></p>
                  </div>
                  <p className="worker-row-rate">{formatIDR(w.rate)}<span className="worker-row-per">/hari</span></p>
                  <div className="worker-row-meta">
                    {w.verified && <span className="verified-badge"><BadgeCheck size={13}/> Terverifikasi</span>}
                    {/* Data asli 28 Nov 2026: rating & jumlah job disembunyikan — nilai
                        kolom rating/total_job adalah seed, bukan hasil order/ulasan asli.
                        Yang tampil di bawah ini HANYA agregat ulasan asli worker_reviews. */}
                    {reviewSummaries[w.id]?.count ? <span className="worker-row-rating"><span className="text-[var(--gold-strong)]">★ {formatReviewAvg(reviewSummaries[w.id].avg)}</span> <span className="text-[var(--muted)]">({reviewSummaries[w.id].count} ulasan)</span></span> : null}
                    <span className={`worker-row-avail inline-block rounded-full px-2 py-0.5 text-xs font-bold ${w.available?"bg-[var(--ok-bg)] text-[var(--ok-text)]":"bg-[var(--bad-bg)] text-[var(--bad-text)]"}`}>{w.available?"Tersedia":"Sibuk"}</span>
                    {isOpen && <span className="worker-row-open">• Kontak terbuka</span>}
                  </div>
                  <a href={profileUrl(w)} aria-label={`Lihat profil ${w.name}`} className="worker-row-add"><Plus size={20} aria-hidden="true"/></a>
                </article>
                );
              })}
            </div>
          )}
          </div>
        </section>

        {/* PAKET — disembunyikan untuk akun worker */}
        {userRole !== "worker" && <section className="packages-band mt-12 py-10 sm:py-14">
          <div className="mx-auto w-full px-4 sm:px-6">
          <div className="flex items-end justify-between gap-3 flex-wrap"><div><p className="text-xs font-bold tracking-widest text-[var(--primary-2)]">KREDIT KONTAK</p><h3 className="font-display text-2xl font-bold">Pilih jumlah kontak.</h3><p className="text-sm text-[var(--muted)] mt-1">Pembayaran diproses melalui Midtrans. Kredit masuk setelah pembayaran dikonfirmasi.</p></div></div>
          <div className="credit-balance">
            <div><p className="credit-balance-label">Kredit saya</p><p className="credit-balance-value">{user ? credits : "–"}</p><p className="credit-balance-note">{!user ? "Masuk untuk melihat kredit" : buyerReady ? "Satu kredit membuka satu kontak." : "Lengkapi profil pembeli"}</p></div>
            <button type="button" onClick={openCredit} className="credit-balance-cta">Beli kredit</button>
          </div>
          <div className="mt-5">
            <h4 className="font-bold">Cara dapat kredit</h4>
            <ul className="how-rows mt-3">
              <li className="how-row"><span className="how-icon"><Wallet size={20} aria-hidden="true"/></span><span className="how-copy"><span className="how-title">Beli paket kredit</span><span className="how-desc">Pembayaran diproses melalui Midtrans. Kredit masuk setelah pembayaran dikonfirmasi.</span></span></li>
              <li className="how-row"><span className="how-icon"><Phone size={20} aria-hidden="true"/></span><span className="how-copy"><span className="how-title">Satu kredit membuka satu kontak</span><span className="how-desc">Kredit tidak kedaluwarsa selama akun aktif. Garansi masalah kontak berlaku 24 jam sejak dibuka.</span></span></li>
            </ul>
          </div>
          <div className="package-rows mt-5">
            {packages.map(p=>{
              const featured = p.id===featuredPkgId;
              return (
              <button key={p.id} type="button" onClick={()=>{setChosenPkg(p); setShowPackages(true);}} className={`package-row ${featured ? "featured-card" : ""}`}>
                <span className="package-row-copy"><span className={`package-row-name ${featured ? "text-white" : ""}`}>{p.nama_paket}</span><span className={`package-row-desc ${featured ? "featured-muted" : "text-[var(--muted)]"}`}>{p.jumlah_kredit} nomor WhatsApp{p.label ? ` • ${p.label}` : ""}</span><span className={`package-row-per ${featured ? "text-white" : "text-[#1F7A4D]"}`}>{formatIDR(p.harga_per_kontak)} per kontak</span></span>
                <span className="package-row-price"><span className={`font-display text-xl font-bold ${featured ? "text-white" : ""}`}>{formatIDR(p.harga)}</span><span className="package-row-add"><Plus size={18} aria-hidden="true"/></span></span>
              </button>
              );
            })}
          </div>
          </div>
        </section>}

        {/* CARA KERJA */}
        <section className="mx-auto w-full px-4 sm:px-6 pt-12">
          <p className="text-xs font-bold tracking-widest text-[var(--primary-2)]">CARA KERJA</p><h3 className="font-display text-2xl font-bold mt-1">Tiga langkah, langsung beres.</h3>
          <ol className="how-rows mt-5">
            {[{n:"1",t:"Cari Pekerja",d:"Ketik keahlian atau pilih kategori dan kecamatan. Bandingkan data yang tercantum di profil.",icon:Search},{n:"2",t:"Buka Kontak",d:"Beli paket kredit dengan pembayaran aman via QRIS & transfer bank, lalu buka kontak dengan satu kredit.",icon:Wallet},{n:"3",t:"Hubungi via WhatsApp",d:"Gunakan nomor yang terbuka untuk menanyakan jadwal dan menyepakati tarif.",icon:MessageCircle}].map(s=>(
              <li key={s.n} className="how-row"><span className="how-icon"><s.icon size={20} aria-hidden="true"/></span><span className="how-copy"><span className="how-title">{s.n}. {s.t}</span><span className="how-desc">{s.d}</span></span></li>
            ))}
          </ol>
        </section>

        {/* Rincian data profil */}
        <section className="mx-auto w-full px-4 sm:px-6 py-12">
          <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-6 sm:p-8">
              <p className="text-xs font-bold tracking-widest text-[var(--primary-2)]">SEBELUM MENGHUBUNGI</p>
              <h3 className="mt-2 font-display text-2xl font-bold leading-tight">Bandingkan informasi profil lebih dulu.</h3>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[var(--muted)]">Setiap profil menampilkan data yang tersedia dari pekerja. Gunakan tarif dan lokasi untuk menentukan siapa yang ingin Anda hubungi.</p>
              <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-5 border-t border-[var(--line)] pt-5 sm:grid-cols-4">
                <div><dt className="text-xs font-semibold text-[var(--muted)]">Kategori</dt><dd className="mt-1 font-bold">Jenis jasa</dd></div>
                <div><dt className="text-xs font-semibold text-[var(--muted)]">Kecamatan</dt><dd className="mt-1 font-bold">Lokasi profil</dd></div>
                <div><dt className="text-xs font-semibold text-[var(--muted)]">Tarif</dt><dd className="mt-1 font-bold">Per hari</dd></div>
                <div><dt className="text-xs font-semibold text-[var(--muted)]">Kontak</dt><dd className="mt-1 font-bold">WhatsApp</dd></div>
              </dl>
          </div>
        </section>
      </>)}
      </main>

      <footer className="site-footer bg-[var(--surface)]">
        <div className="mx-auto flex w-full flex-wrap items-center justify-between gap-4 px-4 py-6 sm:px-6 sm:py-7">
          <div className="flex items-center gap-3">
            <img src="/icon.svg" alt="" className="h-10 w-10" />
            <div>
              <p className="font-display text-lg font-bold leading-none">RewangOS</p>
              <p className="mt-1 text-xs text-[var(--muted)]">Direktori Tenaga Pocokan Lokal Solo Raya</p>
            </div>
          </div>
          <nav aria-label="Dokumen legal" className="flex flex-wrap gap-x-4 gap-y-2 text-xs">
            <a href={LEGAL_PATHS.terms} className="underline">Syarat Pencari Pekerja</a>
            <a href={LEGAL_PATHS.worker} className="underline">Ketentuan Worker</a>
            <a href={LEGAL_PATHS.privacy} className="underline">Kebijakan Privasi</a>
          </nav>
          <p className="text-xs text-[var(--muted)]">© 2026 RewangOS</p>
        </div>
      </footer>

      {/* NAVIGASI BAWAH — selalu tampil di semua lebar, ala aplikasi HP (Beranda / Pekerja / Kredit / Akun) */}
      <nav className="bottom-nav" aria-label="Navigasi utama">
        <a href="/" className="bottom-nav-item"><Home size={20} aria-hidden="true"/><span>Beranda</span></a>
        <a href="#daftar" className="bottom-nav-item"><LayoutGrid size={20} aria-hidden="true"/><span>Pekerja</span></a>
        {userRole !== "worker" && <button type="button" className="bottom-nav-item" onClick={()=>setShowPackages(true)}><CreditCard size={20} aria-hidden="true"/><span>Kredit</span></button>}
        {user ? <button type="button" className="bottom-nav-item" onClick={()=>setShowAccountMenu(true)}><UserRound size={20} aria-hidden="true"/><span>Akun</span></button> : <button type="button" className="bottom-nav-item" onClick={()=>setShowAuth(true)}><UserRound size={20} aria-hidden="true"/><span>Masuk</span></button>}
      </nav>

      {/* Checkout kredit */}
      {showPackages && userRole !== "worker" && (
        <ModalDialog label="Pilih paket kredit" className="app-dialog--package" onClose={closeCheckout}>
          <div className="p-5 sm:p-6">
            <div className="flex justify-between gap-3">
              <div>
                <h3 className="font-display text-2xl font-bold">Pilih Paket Kredit</h3>
                <p className="text-sm text-[var(--muted)]">Saldo Anda: <b className="text-[var(--ink)]">{credits}</b> kredit.</p>
              </div>
              <button autoFocus onClick={closeCheckout} aria-label="Tutup" className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-[var(--surface-2)]"><X size={18}/></button>
            </div>
            <div className="mt-5 grid gap-3">
              {packages.map(p=>(
                <button key={p.id} type="button" aria-pressed={chosenPkg?.id===p.id} onClick={()=>setChosenPkg(p)} className={`package-pick ${chosenPkg?.id===p.id?"package-pick--active":""}`}>
                  <span className="min-w-0 flex-1"><span className="block font-bold">{p.nama_paket}</span><span className="mt-0.5 block text-xs text-[var(--muted)]">{p.jumlah_kredit} nomor WhatsApp{p.label ? ` • ${p.label}` : ""} • {formatIDR(p.harga_per_kontak)} per kontak</span>{chosenPkg?.id===p.id && <span className="mt-1 flex items-center gap-1 text-xs font-bold text-[var(--primary)]"><Check size={14}/> Dipilih</span>}</span>
                  <span className="shrink-0 font-display text-xl font-bold">{formatIDR(p.harga)}</span>
                </button>
              ))}
            </div>
            {chosenPkg && <div className="cart-summary"><div className="cart-summary-row"><span>Paket</span><b>{chosenPkg.nama_paket} • {chosenPkg.jumlah_kredit} nomor WhatsApp</b></div><div className="cart-summary-row cart-summary-total"><span>Total</span><b>{formatIDR(chosenPkg.harga)}</b></div></div>}
            <p className="mt-4 text-sm text-[var(--muted)]">Satu kredit membuka satu kontak. Kredit tidak kedaluwarsa selama akun aktif. Garansi masalah kontak berlaku 24 jam sejak dibuka.</p>
            {buyerReady && <fieldset className="mt-4 space-y-2 text-sm">
              <legend className="font-semibold">Sebelum membayar</legend>
              <label className="flex items-start gap-2"><input type="checkbox" className="mt-1" checked={acceptedTerms} onChange={event=>setAcceptedTerms(event.target.checked)}/><span>Saya menyetujui <a href={LEGAL_PATHS.terms} target="_blank" rel="noopener noreferrer" className="underline">Syarat Layanan Pencari Pekerja</a> versi {LEGAL_VERSION}.</span></label>
              <label className="flex items-start gap-2"><input type="checkbox" className="mt-1" checked={readPrivacy} onChange={event=>setReadPrivacy(event.target.checked)}/><span>Saya telah membaca <a href={LEGAL_PATHS.privacy} target="_blank" rel="noopener noreferrer" className="underline">Kebijakan Privasi</a> versi {LEGAL_VERSION}.</span></label>
            </fieldset>}
            <button disabled={saving || !chosenPkg || (buyerReady && (!acceptedTerms || !readPrivacy))} onClick={handleBuy} className="mt-5 min-h-11 w-full rounded-full bg-[linear-gradient(110deg,#1279B8,#0A5C90)] px-4 py-3 font-bold text-white hover:brightness-110 disabled:opacity-60">
              {saving ? "Menyiapkan checkout…" : !chosenPkg ? "Paket belum tersedia" : !user ? "Masuk untuk lanjut" : !buyerReady ? "Lengkapi profil" : "Beli kredit"}
            </button>
            <p className="mt-2 text-center text-xs text-[var(--muted)]">Kredit masuk setelah pembayaran Midtrans terverifikasi. Kesepakatan kerja dibuat langsung dengan Worker di luar aplikasi.</p>
          </div>
        </ModalDialog>
      )}

      {showAuth && (
        <ModalDialog label="Masuk dengan email" onClose={()=>setShowAuth(false)}>
          <form onSubmit={event=>{event.preventDefault();void handleSignIn();}} className="p-5 sm:p-6">
            <img src="/logo.svg" alt="RewangOS — Cari Pekerja, Lebih Mudah." className="mx-auto mb-4 block h-auto w-64" />
            <div className="flex items-start justify-between gap-3"><div><h3 className="font-display text-2xl font-bold">Masuk ke RewangOS</h3><p className="mt-1 text-sm text-[var(--muted)]">Kami kirim tautan OTP tanpa password ke email Anda.</p></div><button type="button" autoFocus onClick={()=>setShowAuth(false)} aria-label="Tutup" className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-[var(--surface-2)]"><X size={18}/></button></div>
            <div className="mt-5"><RoleChoicePicker value={authRoleChoice} onChange={setAuthRoleChoice} /></div>
            <label className="mt-4 block text-sm font-semibold">Email<input required type="email" autoComplete="email" value={authEmail} onChange={event=>setAuthEmail(event.target.value)} className="mt-1 w-full rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 py-3" placeholder="nama@email.com"/></label>
            <button disabled={saving} className="mt-4 min-h-11 w-full rounded-lg bg-[var(--primary)] px-4 py-3 font-bold text-white disabled:opacity-60">{saving?"Mengirim…":"Kirim tautan masuk"}</button>
            <div className="auth-divider" aria-hidden="true"><span>atau</span></div>
            <button type="button" className="google-signin" disabled={saving} onClick={()=>void handleGoogleSignIn()}><GoogleMark /> {saving?"Menghubungkan…":"Masuk dengan Google"}</button>
            {authMessage && <p role="status" className="mt-3 text-sm text-[var(--muted)]">{authMessage}</p>}
          </form>
        </ModalDialog>
      )}

      {showProfile && user && userRole !== "worker" && (
        <ModalDialog label="Lengkapi profil pembeli" onClose={closeProfile}>
          <form onSubmit={event=>{event.preventDefault();void handleSaveProfile();}} className="p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3"><div><h3 className="font-display text-2xl font-bold">Lengkapi profil pembeli</h3><p className="mt-1 text-sm text-[var(--muted)]">Nama dan WhatsApp dipakai untuk detail order dan bantuan pembayaran.</p></div><button type="button" autoFocus onClick={closeProfile} aria-label="Tutup" className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-[var(--surface-2)]"><X size={18}/></button></div>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <label className="text-sm font-semibold">Nama<input required value={buyerProfile.nama} onChange={event=>setBuyerProfile({...buyerProfile,nama:event.target.value})} className="mt-1 w-full rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 py-3" autoComplete="name"/></label>
              <label className="text-sm font-semibold">Nomor WhatsApp<input required type="tel" value={buyerProfile.no_wa} onChange={event=>setBuyerProfile({...buyerProfile,no_wa:event.target.value})} className="mt-1 w-full rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 py-3" autoComplete="tel" placeholder="08…"/></label>
              <label className="text-sm font-semibold">Kecamatan<input value={buyerProfile.kecamatan} onChange={event=>setBuyerProfile({...buyerProfile,kecamatan:event.target.value})} className="mt-1 w-full rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 py-3"/></label>
              <label className="text-sm font-semibold">Jenis pembeli<select value={buyerProfile.tipe_buyer} onChange={event=>setBuyerProfile({...buyerProfile,tipe_buyer:event.target.value})} className="mt-1 w-full rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 py-3"><option value="perorangan">Perorangan</option><option value="usaha">Usaha</option><option value="eo">EO</option><option value="kontraktor">Kontraktor</option></select></label>
            </div>
            <button disabled={saving} className="mt-5 min-h-11 w-full rounded-lg bg-[var(--primary)] px-4 py-3 font-bold text-white disabled:opacity-60">{saving?"Menyimpan…":"Simpan profil"}</button>
          </form>
        </ModalDialog>
      )}

      {showReport && selected && unlockedContacts[selected.id] && (
        <ModalDialog label="Klaim garansi kontak" onClose={()=>setShowReport(false)}>
          <form onSubmit={event=>{event.preventDefault();void submitReport();}} className="p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3"><div><h3 className="font-display text-2xl font-bold">Laporkan masalah kontak</h3><p className="mt-1 text-sm text-[var(--muted)]">Klaim tersedia selama 24 jam setelah kontak dibuka.</p></div><button type="button" autoFocus onClick={()=>setShowReport(false)} aria-label="Tutup" className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-[var(--surface-2)]"><X size={18}/></button></div>
            <label className="mt-5 block text-sm font-semibold">Alasan<select value={reportReason} onChange={event=>setReportReason(event.target.value)} className="mt-1 w-full rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 py-3"><option value="nomor_tidak_aktif">Nomor tidak aktif</option><option value="pekerja_menolak">Pekerja menolak</option><option value="nomor_salah">Nomor salah</option></select></label>
            <label className="mt-3 block text-sm font-semibold">Bukti chat (opsional)<textarea value={reportEvidence} onChange={event=>setReportEvidence(event.target.value)} rows={3} maxLength={2000} className="mt-1 w-full rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 py-3" placeholder="Catatan singkat atau tautan bukti"/></label>
            <button disabled={saving || unlockedContacts[selected.id].status==="reported"} className="mt-4 min-h-11 w-full rounded-lg bg-[var(--primary)] px-4 py-3 font-bold text-white disabled:opacity-60">{unlockedContacts[selected.id].status==="reported"?"Klaim sedang ditinjau":saving?"Mengirim…":"Kirim klaim"}</button>
          </form>
        </ModalDialog>
      )}

      {showAdminReports && user?.isAdmin && (
        <ModalDialog label="Review klaim garansi" onClose={()=>setShowAdminReports(false)}>
          <div className="max-h-[85vh] overflow-y-auto p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3"><div><h3 className="font-display text-2xl font-bold">Klaim garansi</h3><p className="mt-1 text-sm text-[var(--muted)]">Keputusan refund dicatat sekali di ledger kredit.</p></div><button autoFocus onClick={()=>setShowAdminReports(false)} aria-label="Tutup" className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-[var(--surface-2)]"><X size={18}/></button></div>
            <div className="mt-5 space-y-3">{adminReports.filter(report=>report.status==="pending").length===0 ? <p className="rounded-lg bg-[var(--surface-2)] p-4 text-sm text-[var(--muted)]">Tidak ada klaim yang menunggu.</p> : adminReports.filter(report=>report.status==="pending").map(report=>(
              <article key={report.id} className="rounded-xl border border-[var(--line)] p-4"><p className="font-bold">{report.alasan.replaceAll("_"," ")}</p><p className="mt-1 break-all text-xs text-[var(--muted)]">Pembeli {report.buyer_id} • Kontak {report.unlocked_id}</p>{report.bukti_chat && <p className="mt-2 whitespace-pre-wrap text-sm">{report.bukti_chat}</p>}<p className="mt-2 text-xs text-[var(--muted)]">{new Date(report.created_at).toLocaleString("id-ID")}</p><div className="mt-3 grid grid-cols-2 gap-2"><button disabled={saving} onClick={()=>void resolveReport(report.id,true)} className="rounded-lg bg-[var(--primary)] px-3 py-2.5 text-sm font-bold text-white disabled:opacity-60">Setujui + refund</button><button disabled={saving} onClick={()=>void resolveReport(report.id,false)} className="rounded-lg border border-[var(--line)] px-3 py-2.5 text-sm font-bold disabled:opacity-60">Tolak</button></div></article>
            ))}</div>
          </div>
        </ModalDialog>
      )}

      {showPurchases && user && (
        <ModalDialog label="Riwayat order kredit" onClose={()=>setShowPurchases(false)}>
          <div className="max-h-[85vh] overflow-y-auto p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3"><div><h3 className="font-display text-2xl font-bold">Order kredit</h3><p className="mt-1 text-sm text-[var(--muted)]">Saldo saat ini: {credits} kredit.</p></div><button autoFocus onClick={()=>setShowPurchases(false)} aria-label="Tutup" className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-[var(--surface-2)]"><X size={18}/></button></div>
            <div className="mt-5 space-y-3">{purchases.length===0 ? <p className="rounded-lg bg-[var(--surface-2)] p-4 text-sm text-[var(--muted)]">Belum ada order.</p> : purchases.map(purchase=>(
              <article key={purchase.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--line)] p-4"><div><p className="font-bold">{purchase.jumlah_kredit_dibeli} kredit • {formatIDR(purchase.harga_total)}</p><p className="mt-1 text-xs text-[var(--muted)]" title={purchase.order_id}>{purchase.order_id.length > 8 ? `…${purchase.order_id.slice(-8)}` : purchase.order_id} • {new Date(purchase.created_at).toLocaleString("id-ID")}</p><p className={`mt-1 text-xs font-bold ${purchase.status==="paid"?"text-[var(--ok-text)]":purchase.status==="pending"?"text-[var(--warn-text)]":"text-[var(--muted)]"}`}>{purchase.status==="paid"?"Lunas":purchase.status==="pending"?"Menunggu pembayaran":purchase.status==="expired"?"Kedaluwarsa":"Gagal"}</p></div>{purchase.status==="pending" && purchase.snap_token && <button onClick={()=>resumePayment(purchase)} className="rounded-lg bg-[var(--primary)] px-3 py-2 text-sm font-bold text-white">Lanjut bayar</button>}</article>
            ))}</div>
          </div>
        </ModalDialog>
      )}

      {/* MENU AKUN */}
      {showAccountMenu && (
        <ModalDialog label="Menu akun" onClose={()=>setShowAccountMenu(false)}>
          <div className="p-5 sm:p-6">
            <div className="flex items-center gap-3">
              <span className="home-avatar" aria-hidden="true">{displayInitials || "R"}</span>
              <div className="min-w-0"><p className="font-bold">{displayName || "Akun"}</p><p className="truncate text-sm text-[var(--muted)]">{user?.email ?? ""}</p></div>
            </div>
            <div className="account-menu mt-5">
              {userRole !== "worker" && <a href="/akun" className="account-menu-row">Akun buyer</a>}
              {(userRole === "worker" || userRole === "admin" || !user) && <a href="/pekerja" className="account-menu-row">Ruang worker</a>}
              {user?.isAdmin && <><a href="/admin" className="account-menu-row">Admin</a><a href="/admin/input-pekerja" className="account-menu-row">Input pekerja</a></>}
              {userRole !== "buyer" && <a href="/daftar-pekerja" className="account-menu-row">Daftar jadi pekerja</a>}
              {user && userRole !== "worker" && <button type="button" onClick={()=>{setShowAccountMenu(false); setShowPurchases(true);}} className="account-menu-row">Order kredit</button>}
              {user?.isAdmin && <button type="button" onClick={()=>{setShowAccountMenu(false); setShowAdminReports(true); void loadAdminReports();}} className="account-menu-row">Laporan klaim</button>}
              {userRole !== "worker" && <button type="button" onClick={()=>{setShowAccountMenu(false); openCredit();}} className="account-menu-row">Beli kredit</button>}
              <button type="button" onClick={()=>void supabase?.auth.signOut()} className="account-menu-row">Keluar</button>
            </div>
          </div>
        </ModalDialog>
      )}

      {/* DETAIL PEKERJA */}
      {selected && !profileSlug && (
        <ModalDialog label={`Detail ${selected.name}`} className="detail-dialog" onClose={()=>setSelected(null)}>
          {renderDetailContent()}
        </ModalDialog>
      )}

      {/* TOAST */}
      {toast && <div role="status" aria-live="polite" className="fixed left-1/2 -translate-x-1/2 bottom-5 z-[60] w-[calc(100%-32px)] max-w-md bg-[var(--dark-toast)] text-white rounded-2xl px-4 py-3 shadow-2xl flex gap-2 items-start"><Check className="text-[var(--on-dark-sky)] shrink-0 mt-0.5" size={18}/><p className="text-sm leading-snug flex-1">{toast}</p><button onClick={()=>setToast("")} aria-label="Tutup notifikasi" className="shrink-0"><X size={16}/></button></div>}
      {lastUnlockedName && <span className="sr-only">Kontak {lastUnlockedName} terbuka</span>}
      {user && !roleLoading && userRole === null && (
        <div style={{ position: "fixed", inset: 0, zIndex: 70, overflowY: "auto", background: "var(--bg, #F1F2F5)" }}>
          <RolePicker userEmail={user.email} onClaimed={() => void refreshRole()} />
        </div>
      )}
    </div>
  );
}
