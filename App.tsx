import React, { useEffect, useMemo, useRef, useState } from "react";
import { Search, BadgeCheck, Phone, Plus, Home, X, Check, Wallet, Users, MessageCircle, ShieldAlert, Briefcase, ChefHat, Sparkles, Baby, Car, Hammer, Shirt, Leaf, GraduationCap, HeartHandshake, SlidersHorizontal, ArrowUpRight, LayoutGrid, CreditCard, UserRound, Bell, Download, MapPin, ChevronRight } from "lucide-react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "./lib/supabase";
import { LEGAL_PATHS, LEGAL_VERSION } from "./lib/legal";
import { claimRole, clearStoredRoleChoice, getStoredRoleChoice, useUserRole, type UserRole } from "./lib/roles";
import { RolePicker } from "./components/RolePicker";
import { formatIDR, formatReviewAvg, mapWorker, nearestWorkers, profileUrl, workerPhoto } from "./lib/worker-display";
import type { DetectedArea, ReviewSummary, Worker, WorkerRow } from "./lib/worker-display";
import { emptyWilayah, loadWilayah, type WilayahData } from "./lib/wilayah";
import { serviceScheduleLines } from "./lib/service-schedule";
import { DirectoryPage } from "./components/DirectoryPage";

function dismissProfileThisSession() {
  try { sessionStorage.setItem("rewang-profile-dismissed", "1"); } catch { /* penyimpanan tidak tersedia */ }
}

type CreditPackage = { id: string; nama_paket: string; jumlah_kredit: number; harga: number; harga_per_kontak: number; label: string | null };
type UnlockedContact = { id: string; worker_id: number; no_wa_terbuka: string; garansi_sampai: string; status: "active" | "reported" | "refunded"; sudah_chat: boolean };
type BuyerProfile = { nama: string; no_wa: string; kecamatan: string; tipe_buyer: string };
type BuyerReport = { id: string; buyer_id: string; unlocked_id: string; alasan: string; bukti_chat: string | null; status: string; created_at: string };
type RealReview = { id: string; worker_id: number; author_name: string; author_area: string | null; review_text: string; stars: number; created_at: string; buyer_id: string | null };
type PurchaseSummary = { id: string; order_id: string; jumlah_kredit_dibeli: number; harga_total: number; status: "pending" | "paid" | "failed" | "expired"; snap_token: string | null; created_at: string };

// Profil publik per slug: /profil/<slug>. main.tsx me-remount App tiap navigasi
// (key = pathname+search), jadi slug dibaca dari location saat mount.
function profileSlugFromPath(pathname: string): string | null {
  const match = pathname.match(/^\/profil\/([a-z0-9]+(?:-[a-z0-9]+)*)\/?$/);
  return match ? match[1] : null;
}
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
  if (n.includes("taman") || n.includes("kebun") || n.includes("tanam")) return Leaf;
  if (n.includes("tukang") || n.includes("bangun") || n.includes("renov") || n.includes("las")) return Hammer;
  if (n.includes("masak") || n.includes("rewang") || n.includes("hajatan") || n.includes("catering") || n.includes("dapur")) return ChefHat;
  if (n.includes("art") || n.includes("bersih") || n.includes("cuci") || n.includes("setrika")) return Sparkles;
  if (n.includes("baby") || n.includes("anak") || n.includes("asuh") || n.includes("balita")) return Baby;
  if (n.includes("sopir") || n.includes("supir") || n.includes("antar") || n.includes("ojek")) return Car;
  if (n.includes("jahit") || n.includes("laundry") || n.includes("pakaian")) return Shirt;
  if (n.includes("les") || n.includes("guru") || n.includes("ajar")) return GraduationCap;
  if (n.includes("jaga") || n.includes("perawat") || n.includes("lansia") || n.includes("sehat")) return HeartHandshake;
  return Briefcase;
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

function ActionError({ id, message }: { id: string; message: string }) {
  return message ? <p id={id} role="alert" className="mt-3 rounded-lg bg-[var(--danger-soft-bg)] px-3 py-2 text-sm font-semibold text-[var(--danger-soft-text)]">{message}</p> : null;
}

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

type NominatimReverseResult = {
  address?: Record<string, string | undefined>;
};

export default function App(){
  const profileSlug = profileSlugFromPath(window.location.pathname);
  const isDirectory = window.location.pathname.replace(/\/+$/, "") === "/direktori";
  const isAccountMenuPage = window.location.pathname.replace(/\/+$/, "") === "/menu-akun";
  const isPackagesPage = window.location.pathname.replace(/\/+$/, "") === "/beli-kredit";
  const isHomePage = window.location.pathname.replace(/\/+$/, "") === "";
  const [workers,setWorkers]=useState<Worker[]>([]);
  const [search,setSearch]=useState("");
  const [detailTab,setDetailTab]=useState<"tentang"|"review">("tentang");
  const [credits,setCredits]=useState(0);
  const [packages,setPackages]=useState<CreditPackage[]>([]);
  const [unlockedContacts,setUnlockedContacts]=useState<Record<string,UnlockedContact>>({});
  const [reviewSummaries,setReviewSummaries]=useState<Record<string,ReviewSummary>>({});
  const [detailReviews,setDetailReviews]=useState<RealReview[]>([]);
  const [detailPortfolio,setDetailPortfolio]=useState<{id:number; photo_url:string}[]>([]);
  const [reviewStars,setReviewStars]=useState(0);
  const [reviewComment,setReviewComment]=useState("");
  const [reviewSaving,setReviewSaving]=useState(false);
  const [reviewError,setReviewError]=useState("");
  const [user,setUser]=useState<{id:string;email:string;isAdmin:boolean}|null>(null);
  const [sessionUser,setSessionUser]=useState<User|null>(null);
  const { role: userRole, loading: roleLoading, refresh: refreshRole } = useUserRole(sessionUser);
  const [buyerProfile,setBuyerProfile]=useState<BuyerProfile>({nama:"",no_wa:"",kecamatan:"",tipe_buyer:"perorangan"});
  const [loading,setLoading]=useState(true);
  const [saving,setSaving]=useState(false);
  const [apiNote,setApiNote]=useState("");
  const [directoryRevision,setDirectoryRevision]=useState(0);
  const [checkoutError,setCheckoutError]=useState("");
  const [profileSaveError,setProfileSaveError]=useState("");
  const [reportError,setReportError]=useState("");
  const [contactError,setContactError]=useState("");
  const [adminReportError,setAdminReportError]=useState("");
  const [selected,setSelected]=useState<Worker|null>(null);
  const [profileStatus,setProfileStatus]=useState<"loading"|"ready"|"missing">("loading");

  const [chosenPkg,setChosenPkg]=useState<CreditPackage|null>(null);
  const [toast,setToast]=useState("");
  const [lastUnlockedName,setLastUnlockedName]=useState("");
  const [showProfile,setShowProfile]=useState(false);
  const [showReport,setShowReport]=useState(false);
  const [reportReason,setReportReason]=useState("nomor_tidak_aktif");
  const [reportEvidence,setReportEvidence]=useState("");
  const [showAdminReports,setShowAdminReports]=useState(false);
  const [adminReports,setAdminReports]=useState<BuyerReport[]>([]);
  const [purchases,setPurchases]=useState<PurchaseSummary[]>([]);
  const [showPurchases,setShowPurchases]=useState(false);
  const [installPrompt,setInstallPrompt]=useState<BeforeInstallPromptEvent|null>(null);
  const [showInstallHelp,setShowInstallHelp]=useState(false);
  const [isInstalled,setIsInstalled]=useState(false);
  const [detectedLocation,setDetectedLocation]=useState("");
  const [detectedArea,setDetectedArea]=useState<DetectedArea|null>(null);
  const [locationLoading,setLocationLoading]=useState(false);
  const [locationError,setLocationError]=useState("");
  const locationCacheRef=useRef<{key:string; label:string; area:DetectedArea; savedAt:number}|null>(null);
  // Wilayah (tabel public.wilayah) untuk memetakan kecamatan pekerja ke
  // kabupatennya — view workers_directory hanya menyimpan kecamatan.
  // Dipakai urutan "Terdekat": kabupaten sama = tingkat 1.
  const [wilayah,setWilayah]=useState<WilayahData>(emptyWilayah);
  useEffect(()=>{
    const standalone = window.matchMedia("(display-mode: standalone)").matches || (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    if (standalone) setIsInstalled(true);
    const onBeforeInstall = (e: Event) => { e.preventDefault(); setInstallPrompt(e as BeforeInstallPromptEvent); };
    const onInstalled = () => { setIsInstalled(true); setInstallPrompt(null); setShowInstallHelp(false); };
    const params = new URLSearchParams(window.location.search);
    if (params.get("install") === "1") {
      params.delete("install");
      const next = params.toString();
      window.history.replaceState(null, "", window.location.pathname + (next ? `?${next}` : ""));
      setShowInstallHelp(true);
    }
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);
    return () => { window.removeEventListener("beforeinstallprompt", onBeforeInstall); window.removeEventListener("appinstalled", onInstalled); };
  },[]);
  async function handleInstallClick(){
    if (installPrompt) {
      const evt = installPrompt;
      setInstallPrompt(null);
      try { await evt.prompt(); await evt.userChoice; } catch { /* abaikan: prompt install gagal dibuka */ }
    } else {
      setShowInstallHelp(true);
    }
  }
  async function detectLocation(){
    if(locationLoading) return;
    if(!navigator.geolocation){
      setLocationError("Peramban ini tidak mendukung deteksi lokasi.");
      return;
    }
    setLocationError("");
    setLocationLoading(true);
    try {
      const position = await new Promise<GeolocationPosition>((resolve,reject)=>navigator.geolocation.getCurrentPosition(resolve,reject,{enableHighAccuracy:false,timeout:12000,maximumAge:300000}));
      const {latitude,longitude}=position.coords;
      // Coarse in-memory cache (about 1 km); coordinates are never persisted.
      const cacheKey=`${latitude.toFixed(2)},${longitude.toFixed(2)}`;
      const cached=locationCacheRef.current;
      if(cached?.key===cacheKey && Date.now()-cached.savedAt<10*60*1000){
        setDetectedLocation(cached.label);
        setDetectedArea(cached.area);
        return;
      }
      const params=new URLSearchParams({format:"jsonv2",addressdetails:"1",zoom:"10", "accept-language":"id"});
      params.set("lat",String(latitude));
      params.set("lon",String(longitude));
      const response=await fetch(`https://nominatim.openstreetmap.org/reverse?${params.toString()}`,{headers:{Accept:"application/json"}});
      if(!response.ok) throw new Error("Layanan pencarian lokasi sedang tidak tersedia.");
      const result=await response.json() as NominatimReverseResult;
      const address=result.address ?? {};
      const subdistrict=address.city_district || address.suburb || address.municipality || "";
      const city=address.city || address.town || address.county || address.state_district || "";
      const label=subdistrict && city && !city.toLocaleLowerCase("id-ID").includes(subdistrict.toLocaleLowerCase("id-ID"))
        ? `${subdistrict}, ${city}`
        : subdistrict || city || address.village || address.state || "Area tidak dikenali";
      if(label==="Area tidak dikenali") throw new Error("Nama area belum ditemukan. Coba lagi di lokasi dengan sinyal lebih baik.");
      // Area terstruktur untuk rekomendasi "Terdekat": kecamatan + kabupaten
      // apa adanya dari Nominatim (normalisasi saat membandingkan, di
      // lib/worker-display). Label lama dipertahankan bila deteksi gagal.
      const area: DetectedArea = { kecamatan: subdistrict, kabupaten: city };
      locationCacheRef.current={key:cacheKey,label,area,savedAt:Date.now()};
      setDetectedLocation(label);
      setDetectedArea(area);
    } catch (error) {
      // Label lokasi lama dipertahankan; beri tahu pengguna kenapa gagal.
      if(error instanceof GeolocationPositionError){
        setLocationError(error.code===error.PERMISSION_DENIED
          ? "Izin lokasi ditolak. Aktifkan izin lokasi di pengaturan peramban, lalu coba lagi."
          : error.code===error.TIMEOUT
            ? "Deteksi lokasi kehabisan waktu. Coba lagi."
            : "Lokasi tidak dapat ditemukan. Coba lagi.");
      } else if(error instanceof Error && error.message){
        setLocationError(error.message);
      } else {
        setLocationError("Deteksi lokasi gagal. Coba lagi.");
      }
    } finally {
      setLocationLoading(false);
    }
  }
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

  // Foto hasil pekerjaan (maksimal 5, dipasang worker dari dashboard):
  // dibaca publik hanya bila worker tampil di direktori (kebijakan RLS
  // worker_portfolio_photos). Sebelum migrasi diterapkan, query gagal dan
  // galeri disembunyikan.
  async function loadDetailPortfolio(workerId:string){
    if(!supabase){ setDetailPortfolio([]); return; }
    try{
      const {data,error}=await supabase.from("worker_portfolio_photos").select("id, photo_url").eq("worker_id",Number(workerId)).order("created_at",{ascending:true});
      if(error || !data){ setDetailPortfolio([]); return; }
      setDetailPortfolio(data as {id:number; photo_url:string}[]);
    }catch{ setDetailPortfolio([]); }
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
    setAdminReportError("");
    try{
      const {data,error}=await supabase.from("buyer_reports").select("id,buyer_id,unlocked_id,alasan,bukti_chat,status,created_at").order("created_at",{ascending:false});
      if(error) throw error;
      setAdminReports((data ?? []) as BuyerReport[]);
    }catch{ setAdminReportError("Daftar laporan belum bisa dimuat. Coba buka kembali daftar laporan."); }
  }

  useEffect(()=>{
    let alive=true;
    setLoading(true);
    setApiNote("");
    (async()=>{
      try{
        if(!supabase){
          if(alive) setApiNote("Data pekerja belum bisa dimuat. Coba lagi sebentar.");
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
            try{ await refreshBuyerData(sessionUser.id); }catch{
              if(alive) setToast("Data akun belum bisa dimuat. Daftar pekerja tetap bisa dilihat.");
            }
          }
          setApiNote("");
          void loadReviewSummaries();
        }
      }catch{
        if(alive) setApiNote("Data pekerja belum bisa dimuat. Periksa koneksi dan coba lagi.");
      }
      finally{ if(alive) setLoading(false); }
    })();
    return ()=>{ alive=false; };
  },[directoryRevision]);

  // Wilayah dimuat sekali untuk rekomendasi "Terdekat" (peta kecamatan →
  // kabupaten). Gagal dimuat berarti tingkat kabupaten tidak bekerja, tapi
  // tingkat kecamatan tetap jalan — jadi kegagalan disini diam-diam saja.
  useEffect(()=>{
    let alive=true;
    (async()=>{
      try{
        const data=await loadWilayah(supabase);
        if(alive) setWilayah(data);
      }catch{ /* abaikan: rekomendasi tetap jalan per kecamatan */ }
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
              window.location.href="/pekerja";
              return;
            }
            await refreshBuyerData(sessionUser.id);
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
    window.location.replace("/beli-kredit");
  },[]);

  // Paket terpilih dari tautan (?paket=<id>) saat halaman /beli-kredit dibuka.
  useEffect(()=>{
    if(!isPackagesPage) return;
    const id=new URLSearchParams(window.location.search).get("paket");
    if(!id) return;
    const picked=packages.find(pkg=>pkg.id===id);
    if(picked) setChosenPkg(picked);
  },[packages]);


  // Pekerja populer: diurutkan dari jumlah kontak yang dibuka (sinyal asli dari
  // kolom contact_opens di workers_directory), bukan rating/total_job seed.
  // Angka contact_opens TIDAK ditampilkan ke user — hanya urutannya yang berubah.
  // Seri: tersedia dulu, lalu nama.
  const recommended = useMemo(()=>{
    const available = workers.filter(w=>w.available);
    const pool = available.length ? available : workers;
    return [...pool].sort((a,b)=> b.contactOpens - a.contactOpens || (a.available === b.available ? 0 : a.available ? -1 : 1) || a.name.localeCompare(b.name, "id")).slice(0,5);
  },[workers]);

  // Kabupaten pekerja dari peta kecamatan → kabupaten (first-seen, sama
  // seperti DirectoryPage). Dipakai urutan "Terdekat" tingkat kabupaten.
  const kabupatenOf = (kecamatan: string) => wilayah.districts[kecamatan] ?? "Solo Raya";

  // Pekerja terdekat dari lokasi saat ini: kecamatan sama dulu, lalu
  // kabupaten sama, lalu rating. Hanya yang benar-benar dekat (maks 4);
  // [] bila lokasi belum terdeteksi atau tidak ada pekerja di area itu.
  const nearest = useMemo(()=>{
    if(!detectedArea) return [];
    const available = workers.filter(w=>w.available);
    const pool = available.length ? available : workers;
    return nearestWorkers(pool, detectedArea, kabupatenOf, reviewSummaries, 4);
  },[workers, detectedArea, wilayah, reviewSummaries]);

  // Kategori beranda diurutkan dari jumlah profil nyata.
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
    setCheckoutError("");
    setAcceptedTerms(false);
    setReadPrivacy(false);
  }

  function closeProfile(){
    dismissProfileThisSession();
    setProfileSaveError("");
    setShowProfile(false);
  }

  function openCredit(){
    setCheckoutError("");
    setProfileSaveError("");
    if(userRole==="worker"){ setToast("Akun pekerja tidak memakai kredit. Buka Ruang worker untuk mengelola profil."); return; }
    if(!user){ goLogin("/beli-kredit"); return; }
    if(!buyerProfile.nama.trim() || !buyerProfile.no_wa.trim()){ setShowProfile(true); return; }
    goPackages();
  }


  async function handleBuy(){
    if(saving || !chosenPkg) return;
    if(!user){ goLogin("/beli-kredit"); return; }
    if(!buyerProfile.nama.trim() || !buyerProfile.no_wa.trim()){
      setShowProfile(true); return;
    }
    setCheckoutError("");
    if(!acceptedTerms || !readPrivacy){ setCheckoutError("Baca syarat layanan dan kebijakan privasi sebelum melanjutkan."); return; }
    if(!supabase){ setCheckoutError("Pembayaran belum bisa dimulai. Coba lagi sebentar."); return; }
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
      setCheckoutError("Checkout belum bisa dimulai. Coba lagi atau hubungi admin.");
    } finally{ setSaving(false); }
  }

  async function handleUnlock(w:Worker){
    if(saving || unlockedContacts[w.id]) return;
    setContactError("");
    if(userRole==="worker"){ setContactError("Akun pekerja tidak bisa membuka kontak. Masuk sebagai pencari pekerja untuk membuka kontak."); return; }
    if(!user){ goLogin(); return; }
    if(credits<=0){ if(!profileSlug) setSelected(null); goPackages(); return; }
    if(!supabase){ setContactError("Kontak belum bisa dibuka. Coba lagi sebentar."); return; }
    setSaving(true);
    try{
      const {error}=await supabase.rpc("unlock_worker_contact",{p_worker_id:Number(w.id)});
      if(error) throw error;
      try{ await refreshBuyerData(user.id); }catch{
        setContactError("Kontak sudah dibuka, tetapi datanya belum termuat. Muat ulang halaman sebelum mencoba lagi.");
        return;
      }
      setLastUnlockedName(w.name);
      setToast(`Kontak ${w.name} terbuka. 1 kredit digunakan.`);
    }catch(e:unknown){ console.error("Kontak gagal dibuka:", e); setContactError("Kontak belum bisa dibuka. Coba lagi atau hubungi admin."); }
    finally{ setSaving(false); }
  }


  async function handleSaveProfile(){
    if(saving || !user) return;
    setProfileSaveError("");
    if(!supabase){ setProfileSaveError("Profil belum bisa disimpan. Coba lagi sebentar."); return; }
    setSaving(true);
    try{
      const {error}=await supabase.from("buyers").update({
        nama:buyerProfile.nama.trim(), no_wa:buyerProfile.no_wa.trim(),
        kecamatan:buyerProfile.kecamatan.trim() || null, tipe_buyer:buyerProfile.tipe_buyer,
      }).eq("id",user.id);
      if(error) throw error;
      dismissProfileThisSession(); setShowProfile(false); setCheckoutError(""); goPackages();
    }catch(error:unknown){
      console.error("Gagal menyimpan profil pembeli:", error);
      setProfileSaveError("Profil belum bisa disimpan. Isian Anda tetap tersimpan di formulir. Coba lagi.");
    }finally{ setSaving(false); }
  }

  async function submitReport(){
    if(saving || !user || !selected) return;
    const contact=unlockedContacts[selected.id];
    if(!contact) return;
    setReportError("");
    if(!supabase){ setReportError("Laporan belum bisa dikirim. Coba lagi sebentar."); return; }
    setSaving(true);
    try{
      const {error}=await supabase.rpc("submit_buyer_report",{
        p_unlocked_id:contact.id,p_alasan:reportReason,p_bukti_chat:reportEvidence.trim() || null,
      });
      if(error) throw error;
      setShowReport(false); setReportEvidence("");
      setToast("Klaim garansi dikirim untuk ditinjau.");
      try{ await refreshBuyerData(user.id); }catch{ setContactError("Laporan sudah dikirim, tetapi status kontak belum bisa dimuat ulang. Muat ulang halaman untuk memeriksanya."); }
    }catch(error:unknown){
      console.error("Gagal mengirim klaim garansi:", error);
      setReportError("Laporan belum bisa dikirim. Catatan Anda tetap tersimpan di formulir. Coba lagi.");
    }finally{ setSaving(false); }
  }

  async function resolveReport(reportId:string,approved:boolean){
    if(saving || !supabase || !user?.isAdmin) return;
    setAdminReportError("");
    setSaving(true);
    try{
      const {error}=await supabase.rpc("resolve_buyer_report",{p_report_id:reportId,p_approved:approved});
      if(error) throw error;
      await loadAdminReports();
    }catch{ setAdminReportError("Keputusan klaim belum bisa disimpan. Periksa status klaim sebelum mencoba lagi."); }
    finally{ setSaving(false); }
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

  // Login pindah ke halaman sendiri (/masuk): semua pemicu login di App
  // mengarah ke sana dengan ?next= halaman saat ini, supaya setelah sesi
  // terbentuk pengguna kembali ke tempat semula.
  function loginUrl(next?: string){
    const here = next ?? window.location.pathname + window.location.search;
    return `/masuk?next=${encodeURIComponent(here)}`;
  }
  function goLogin(next?: string){ window.location.href = loginUrl(next); }

  // Keluar lalu kembali ke beranda.
  async function signOutToHome() {
    try { await supabase?.auth.signOut(); } finally { window.location.replace("/"); }
  }

  // Navigasi SPA ke /direktori (tanpa reload penuh): main.tsx menangani
  // popstate dan me-render ulang App dengan pathname baru.
  // Navigasi SPA ke /beli-kredit (tanpa reload penuh): main.tsx menangani
  // popstate dan me-render ulang App dengan pathname baru.
  function goPackages(pkgId?: string){
    const suffix = pkgId ? `?paket=${encodeURIComponent(pkgId)}` : "";
    window.history.pushState(null, "", `/beli-kredit${suffix}`);
    window.dispatchEvent(new PopStateEvent("popstate"));
  }
  function goDirectory(q: string){
    const params = new URLSearchParams();
    const query = q.trim();
    if(query) params.set("q", query);
    const suffix = params.toString();
    window.history.pushState(null, "", suffix ? `/direktori?${suffix}` : "/direktori");
    window.dispatchEvent(new PopStateEvent("popstate"));
  }
  function openDetail(w:Worker){ setContactError(""); setReportError(""); setDetailTab("tentang"); setSelected(w); setDetailReviews([]); setDetailPortfolio([]); setReviewStars(0); setReviewComment(""); setReviewError(""); setReviewSaving(false); void loadDetailReviews(w.id); void loadDetailPortfolio(w.id); }

  // Isi detail pekerja — dipakai ulang oleh modal (beranda) dan halaman profil
  // (/profil/<slug>). Di halaman profil tombol tutup menjadi tautan ke beranda.
  function renderDetailContent(){
    if(!selected) return null;
    const DetailHeading = profileSlug ? "h1" : "h3";
    return (
      <>
            <div className="detail-hero">
              <div className="detail-hero-top">
                {workerPhoto(selected) ? <img src={workerPhoto(selected)!} alt="" className="detail-hero-photo" /> : <div className="detail-hero-fallback"><span className="detail-hero-initials">{selected.initials}</span></div>}
                <div className="min-w-0 flex-1"><DetailHeading className="font-display text-2xl font-bold leading-tight">{selected.name}{selected.verified ? <span title="Terverifikasi" className="ml-1 inline-block align-middle"><BadgeCheck size={20} /></span> : null}</DetailHeading><p className="mt-1 text-sm font-bold">{selected.category} • {selected.district}</p><p className="mt-1 text-lg font-bold">{formatIDR(selected.rate)} <span className="text-sm font-semibold opacity-80">/hari</span></p><span className={`detail-hero-status ${selected.available ? "detail-hero-status--on" : ""}`}>{selected.available ? "Tersedia" : "Sibuk"}</span></div>
              </div>
              {profileSlug ? (
                <a href="/" aria-label="Kembali ke beranda" className="detail-close"><X size={18}/></a>
              ) : (
                <button autoFocus onClick={()=>setSelected(null)} aria-label="Tutup detail" className="detail-close"><X size={18}/></button>
              )}
              <div className="detail-hero-stats">
                <div className="detail-hero-stat"><span className="detail-hero-stat-icon" aria-hidden="true">★</span><div><strong>{reviewSummaries[selected.id]?.count ? formatReviewAvg(reviewSummaries[selected.id].avg) : "—"}</strong><span>{reviewSummaries[selected.id]?.count ? `${reviewSummaries[selected.id].count} ulasan` : "Belum ada ulasan"}</span></div></div>
                <div className="detail-hero-stat"><span className="detail-hero-stat-icon" aria-hidden="true"><Phone size={18}/></span><div><strong>{selected.contactOpens}</strong><span>kontak dibuka</span></div></div>
              </div>
            </div>
            <div className="detail-body space-y-5">
              <section aria-label="Akses cepat">
                <h4 className="detail-section-title">Akses cepat</h4>
                <div className="detail-quick-grid">
                  {unlockedContacts[selected.id] ? (
                    <a href={waLink(selected,unlockedContacts[selected.id].no_wa_terbuka)} target="_blank" rel="noopener noreferrer" onClick={()=>markChat(unlockedContacts[selected.id])} className="detail-quick-card"><span className="detail-quick-icon" aria-hidden="true"><MessageCircle size={20}/></span><span><strong>Chat WhatsApp</strong><span>Nomor sudah terbuka</span></span><ChevronRight size={18} className="detail-quick-chevron"/></a>
                  ) : (
                    <button type="button" disabled={saving} onClick={()=>handleUnlock(selected)} className="detail-quick-card disabled:opacity-60"><span className="detail-quick-icon" aria-hidden="true"><Phone size={20}/></span><span><strong>Buka kontak</strong><span>1 kredit untuk membuka nomor WA</span></span><ChevronRight size={18} className="detail-quick-chevron"/></button>
                  )}
                  <button type="button" onClick={()=>{ setDetailTab("review"); document.getElementById("detail-tabs")?.scrollIntoView({behavior:"smooth", block:"start"}); }} className="detail-quick-card"><span className="detail-quick-icon" aria-hidden="true">★</span><span><strong>Ulasan</strong><span>{reviewSummaries[selected.id]?.count ? `Lihat ${reviewSummaries[selected.id].count} ulasan & tulis ulasan Anda` : "Jadilah yang pertama memberi ulasan"}</span></span><ChevronRight size={18} className="detail-quick-chevron"/></button>
                </div>
              </section>
              <section aria-label="Informasi pekerja">
                <h4 className="detail-section-title">Informasi</h4>
                <dl className="detail-info">
                  <div className="detail-info-row"><dt>Layanan</dt><dd>{selected.category}</dd></div>
                  <div className="detail-info-row"><dt>Tarif / hari</dt><dd>{formatIDR(selected.rate)}</dd></div>
                  <div className="detail-info-row"><dt>Wilayah</dt><dd>{selected.district}</dd></div>
                </dl>
              </section>
              <section className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4" aria-labelledby="worker-service-hours-title">
                <h4 id="worker-service-hours-title" className="font-bold">Jam layanan (WIB)</h4>
                {selected.serviceSchedule ? <ul className="mt-2 grid gap-1 text-sm sm:grid-cols-2">{serviceScheduleLines(selected.serviceSchedule).map(line => <li key={line}>{line}</li>)}</ul> : <p className="mt-1 text-sm text-[var(--muted)]">Jadwal layanan belum diatur.</p>}
                <p className="mt-2 text-xs text-[var(--muted)]">Jam ini merupakan informasi dari pekerja, bukan konfirmasi jadwal atau booking.</p>
              </section>
              <div id="detail-tabs" className="segmented-tabs" role="group" aria-label="Informasi pekerja">
                <button type="button" aria-pressed={detailTab==="tentang"} onClick={()=>setDetailTab("tentang")} className={`segmented-tab ${detailTab==="tentang" ? "segmented-tab--active" : ""}`}>Tentang</button>
                <button type="button" aria-pressed={detailTab==="review"} onClick={()=>setDetailTab("review")} className={`segmented-tab ${detailTab==="review" ? "segmented-tab--active" : ""}`}>Review{detailReviews.length ? ` (${detailReviews.length})` : ""}</button>
              </div>
              {detailTab==="tentang" ? (<>
                {(selected.desc || selected.skills?.length) && <div><h4 className="font-bold flex items-center gap-2"><Users size={17}/> Tentang</h4>{selected.desc && <p className="text-sm text-[var(--muted)] leading-relaxed mt-1">{selected.desc}</p>}<div className="flex flex-wrap gap-2 mt-3">{selected.skills?.map(s=><span key={s} className="bg-[var(--surface-2)] border border-[var(--line)] px-3 py-1 rounded-full text-xs font-semibold">{s}</span>)}</div></div>}
                {detailPortfolio.length ? <div><h4 className="font-bold">Hasil pekerjaan</h4><div className="detail-portfolio-grid">{detailPortfolio.map(photo => <a key={photo.id} href={photo.photo_url} target="_blank" rel="noopener noreferrer" className="detail-portfolio-item" aria-label="Lihat foto hasil pekerjaan ukuran penuh"><img src={photo.photo_url} alt="" loading="lazy" /></a>)}</div></div> : null}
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
                    <p className="text-sm text-[var(--muted)]">{!user ? <span><a href={loginUrl()} className="underline">Login sebagai user</a> untuk memberi ulasan.</span> : userRole !== "buyer" ? "Hanya user yang membuka kontak worker ini bisa memberi ulasan." : "Buka kontak worker ini untuk memberi ulasan."}</p>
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
                {unlockedContacts[selected.id] ? <><div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm"><Phone size={16}/><b>{unlockedContacts[selected.id].no_wa_terbuka}</b></div><a href={waLink(selected,unlockedContacts[selected.id].no_wa_terbuka)} target="_blank" rel="noopener noreferrer" onClick={()=>markChat(unlockedContacts[selected.id])} className="wa-button mt-3 flex items-center justify-center gap-2 w-full font-bold py-3 rounded-full"><MessageCircle size={17}/> Chat WhatsApp Sekarang</a>{unlockedContacts[selected.id].status === "active" && Date.now() <= Date.parse(unlockedContacts[selected.id].garansi_sampai) && <button onClick={()=>{setReportError(""); setShowReport(true);}} className="mt-2 flex min-h-10 w-full items-center justify-center gap-2 rounded-lg border border-[var(--line)] px-3 text-sm font-bold"><ShieldAlert size={16}/> Laporkan masalah kontak</button>}</> : <><div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm"><Phone size={16}/><b>Kontak terkunci</b><span className="text-xs text-[var(--muted)]">• 1 kredit untuk membuka</span></div><button disabled={saving} onClick={()=>handleUnlock(selected)} className="cta-gradient mt-3 disabled:opacity-60">{credits>0?`Buka kontak, 1 kredit. Sisa: ${credits}`:"Beli kredit untuk membuka"}</button></>}
                <ActionError id="contact-error" message={contactError} />
                {lastUnlockedName === selected.name && unlockedContacts[selected.id] && <p role="status" className="mt-2 text-sm font-semibold text-[var(--ok-text)]">Kontak terbuka. Satu kredit digunakan.</p>}
                <p className="text-xs text-[var(--muted)] mt-2 text-center">Kontak dan riwayat kredit tersimpan pada akun Anda.</p>
          </div>      </>
    );
  }
  return (
    <div data-safe-area-inset-root style={{paddingTop:"var(--safe-area-inset-top, 0px)", minHeight:"100vh"}} className="rewang-page overflow-x-clip">
      <a href="#main-content" className="skip-link">Lewati ke konten utama</a>
      <main id="main-content" tabIndex={-1}>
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
        ) : isDirectory ? (
          <DirectoryPage workers={workers} reviewSummaries={reviewSummaries} unlocked={unlocked} loading={loading} apiNote={apiNote} detectedArea={detectedArea} />
        ) : isAccountMenuPage ? (
          <section className="account-page mx-auto w-full px-4 pt-5 sm:px-6" aria-label="Menu akun">
            <a href="/" className="profile-back">← Beranda</a>
            <div className="account-page-profile">
              <span className="home-avatar" aria-hidden="true">{displayInitials || "R"}</span>
              <div className="min-w-0"><h1 className="font-display text-xl font-bold">{displayName || "Akun"}</h1><p className="truncate text-sm text-[var(--muted)]">{user?.email ?? ""}</p></div>
            </div>
            <nav className="account-menu account-page-menu" aria-label="Pilihan akun">
              {userRole !== "worker" && <a href="/akun" className="account-menu-row">Akun buyer</a>}
              {(userRole === "worker" || userRole === "admin" || !user) && <a href="/pekerja" className="account-menu-row">Ruang worker</a>}
              {user?.isAdmin && <><a href="/admin" className="account-menu-row">Admin</a><a href="/admin/input-pekerja" className="account-menu-row">Input pekerja</a></>}
              {userRole !== "buyer" && <a href="/daftar-pekerja" className="account-menu-row">Daftar jadi pekerja</a>}
              {user && userRole !== "worker" && <button type="button" onClick={()=>setShowPurchases(true)} className="account-menu-row">Order kredit</button>}
              {user?.isAdmin && <button type="button" onClick={()=>{setShowAdminReports(true); void loadAdminReports();}} className="account-menu-row">Laporan klaim</button>}
              {userRole !== "worker" && <button type="button" onClick={openCredit} className="account-menu-row">Beli kredit</button>}
              <button type="button" onClick={() => void signOutToHome()} className="account-menu-row">Keluar</button>
            </nav>
          </section>
        ) : isPackagesPage ? (
          <section className="account-page mx-auto w-full px-4 pt-5 sm:px-6" aria-label="Beli kredit">
            <a href="/" className="profile-back">← Beranda</a>
            {userRole === "worker" ? (
              <div className="profile-state">
                <h1 className="font-display text-2xl font-bold">Beli kredit</h1>
                <p className="mt-2 text-sm text-[var(--muted)]">Akun pekerja tidak memakai kredit. Buka Ruang worker untuk mengelola profil.</p>
                <a href="/pekerja" className="profile-back-btn">Ke Ruang worker</a>
              </div>
            ) : (
              <>
                <h1 className="font-display text-2xl font-bold">Pilih Paket Kredit</h1>
                <p className="mt-1 text-sm text-[var(--muted)]">Saldo Anda: <b className="text-[var(--ink)]">{credits}</b> kredit.</p>
                <div className="mt-5 grid gap-3">
                  {packages.map(p=>(
                    <button key={p.id} type="button" aria-pressed={chosenPkg?.id===p.id} onClick={()=>setChosenPkg(p)} className={`package-pick ${chosenPkg?.id===p.id?"package-pick--active":""}`}>
                      <span className="min-w-0 flex-1"><span className="block font-bold">{p.nama_paket}</span><span className="mt-0.5 block text-xs text-[var(--muted)]">{p.jumlah_kredit} nomor WhatsApp{p.label ? ` • ${p.label}` : ""} • {formatIDR(p.harga_per_kontak)} per kontak</span>{chosenPkg?.id===p.id && <span className="mt-1 flex items-center gap-1 text-xs font-bold text-[var(--primary)]"><Check size={14}/> Dipilih</span>}</span>
                      <span className="shrink-0 font-display text-xl font-bold">{formatIDR(p.harga)}</span>
                    </button>
                  ))}
                </div>
                {chosenPkg && <div className="cart-summary"><div className="cart-summary-package"><strong>{chosenPkg.nama_paket}</strong><span>{chosenPkg.jumlah_kredit} nomor WhatsApp</span></div><div className="cart-summary-row cart-summary-total"><span>Total</span><b>{formatIDR(chosenPkg.harga)}</b></div></div>}
                <p className="mt-4 text-sm text-[var(--muted)]">Satu kredit membuka satu kontak. Kredit tidak kedaluwarsa selama akun aktif. Garansi masalah kontak berlaku 24 jam sejak dibuka.</p>
                {buyerReady && <fieldset className="mt-4 space-y-2 text-sm">
                  <legend className="font-semibold">Sebelum membayar</legend>
                  <label className="flex items-start gap-2"><input type="checkbox" className="mt-1" checked={acceptedTerms} onChange={event=>setAcceptedTerms(event.target.checked)}/><span>Saya menyetujui <a href={LEGAL_PATHS.terms} target="_blank" rel="noopener noreferrer" className="underline">Syarat Layanan Pencari Pekerja</a> versi {LEGAL_VERSION}.</span></label>
                  <label className="flex items-start gap-2"><input type="checkbox" className="mt-1" checked={readPrivacy} onChange={event=>setReadPrivacy(event.target.checked)}/><span>Saya telah membaca <a href={LEGAL_PATHS.privacy} target="_blank" rel="noopener noreferrer" className="underline">Kebijakan Privasi</a> versi {LEGAL_VERSION}.</span></label>
                </fieldset>}
                <ActionError id="checkout-error" message={checkoutError} />
                <button aria-describedby={checkoutError ? "checkout-error" : undefined} disabled={saving || !chosenPkg || (buyerReady && (!acceptedTerms || !readPrivacy))} onClick={handleBuy} className="mt-5 min-h-11 w-full rounded-full bg-[linear-gradient(110deg,#1279B8,#0A5C90)] px-4 py-3 font-bold text-white hover:brightness-110 disabled:opacity-60">
                  {saving ? "Menyiapkan checkout…" : !chosenPkg ? "Paket belum tersedia" : !user ? "Masuk untuk lanjut" : !buyerReady ? "Lengkapi profil" : "Beli kredit"}
                </button>
                <p className="mt-2 text-center text-xs text-[var(--muted)]">Kredit masuk setelah pembayaran Midtrans terverifikasi. Kesepakatan kerja dibuat langsung dengan Worker di luar aplikasi.</p>
              </>
            )}
          </section>
        ) : (<>
        <section className="home-top mx-auto w-full" aria-label="Beranda">
          <div className="home-hero">
            <div className="home-location-row">
              <button type="button" className="home-location-copy" onClick={()=>void detectLocation()} disabled={locationLoading} aria-label={detectedLocation ? `Lokasi terdeteksi: ${detectedLocation}. Ketuk untuk deteksi ulang.` : "Deteksi lokasi otomatis"}>
                <MapPin size={21} aria-hidden="true" />
                <span><small>{locationLoading ? "Mendeteksi lokasi" : detectedLocation ? "Lokasi terdeteksi" : "Lokasi Anda"}</small><strong>{locationLoading ? "Mohon tunggu…" : detectedLocation || "Deteksi otomatis"}</strong></span>
              </button>
            {user ? (
              <a href="/menu-akun" className="home-avatar" aria-label="Buka menu akun">{displayInitials || "R"}</a>
            ) : (
              <a href="/masuk" className="home-avatar home-avatar--login">Masuk</a>
            )}
              <button type="button" className="home-bell" onClick={()=>{ if(user) setShowPurchases(true); else goLogin(); }} aria-label="Order kredit"><Bell size={20} aria-hidden="true"/></button>
            </div>
            {locationError && <p role="alert" className="home-location-error">{locationError}</p>}
            <h1 className="sr-only">Tenaga pocokan di Solo Raya</h1>
            <label htmlFor="worker-search" className="sr-only">Cari pekerja atau layanan</label>
            <form role="search" aria-label="Pencarian pekerja" className="home-search" onSubmit={event=>{event.preventDefault(); goDirectory(search);}}>
              <Search className="shrink-0 text-[var(--muted)]" size={20} aria-hidden="true"/>
              <input id="worker-search" type="search" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Nama atau jenis layanan"/>
              <button type="button" aria-label="Buka filter" onClick={()=>goDirectory(search)} className="search-filter-btn"><SlidersHorizontal size={18} aria-hidden="true"/></button>
            </form>
          </div>
          {!loading && !apiNote && packages.length > 0 && <div className="promo-banner" role="group" aria-label="Promo paket kredit">
            <div className="promo-banner-copy">
              <p className="promo-banner-kicker">Paket Hemat</p>
              <p className="promo-banner-title">{hematPkg && satuanPkg ? `${formatIDR(hematPkg.harga_per_kontak)} / kontak` : "Lebih hemat per kontak"}</p>
              <p className="promo-banner-sub">{hematPkg && satuanPkg ? <>vs Satuan {formatIDR(satuanPkg.harga_per_kontak)} / Kontak<br />{workers.filter(w=>w.available).length} pekerja tersedia</> : `${workers.filter(w=>w.available).length} pekerja tersedia`}</p>
              <button type="button" className="promo-banner-cta" onClick={()=>{ if(hematPkg) setChosenPkg(hematPkg); openCredit(); }}>Lihat Paket Hemat</button>
            </div>
            <img src="/category-promo-hajatan.jpg" alt="" width={640} height={427} className="promo-banner-photo" fetchPriority="high"/>
          </div>}
          {loading ? (
            <div className="mt-5 min-h-[28rem] rounded-2xl bg-[var(--surface)] p-5" aria-busy="true">
              <p role="status" className="font-semibold">Memuat data pekerja…</p>
              <div aria-hidden="true" className="mt-4 grid grid-cols-2 gap-3">{[1,2,3,4].map(n=><div key={n} className="h-40 rounded-2xl bg-[var(--surface-2)]"/>)}</div>
            </div>
          ) : apiNote ? (
            <div className="mt-5 rounded-2xl bg-[var(--surface)] p-5">
              <p role="alert" className="text-sm text-[var(--danger-text)]">{apiNote}</p>
              <button type="button" onClick={()=>setDirectoryRevision(n=>n+1)} className="mt-3 min-h-11 rounded-full bg-[var(--primary)] px-4 py-2 font-bold text-white">Muat ulang pekerja</button>
            </div>
          ) : workers.length === 0 ? (
            <p role="status" className="mt-5 rounded-2xl bg-[var(--surface)] p-5 text-sm text-[var(--muted)]">Belum ada profil pekerja yang ditampilkan. Coba kembali nanti.</p>
          ) : null}
          {!loading && !apiNote && categoryTiles.length > 0 && (
            <section className="home-categories" aria-labelledby="home-categories-title">
              <div className="home-section-heading">
                <h2 id="home-categories-title" className="font-display">Kategori Layanan</h2>
                <a href="/direktori">Lihat semua <ChevronRight size={16} aria-hidden="true"/></a>
              </div>
              <div className="cat-circles">
              {categoryTiles.slice(0,4).map(t=>{
                const CatIcon = categoryIcon(t.name);
                return (
                  <a key={t.name} href={`/direktori?kategori=${encodeURIComponent(t.name)}`} className="category-row">
                    <span className="category-row-icon"><CatIcon size={21} aria-hidden="true"/></span>
                    <span className="category-row-name">{t.name}</span>
                    <ChevronRight className="category-row-chevron" size={17} aria-hidden="true"/>
                  </a>
                );
              })}
              </div>
            </section>
          )}
          {!loading && !apiNote && detectedArea && nearest.length > 0 && (
            <section className="popular-home mt-6" aria-labelledby="nearest-home-title">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <h2 id="nearest-home-title" className="font-display text-xl font-bold">Terdekat dari kamu</h2>
                <a href="/direktori?sort=terdekat" className="inline-flex min-h-11 items-center gap-1 text-sm font-bold text-[var(--primary-2)]">Lihat semua <ChevronRight size={16} aria-hidden="true"/></a>
              </div>
              <p className="mt-1 text-sm text-[var(--muted)]">di sekitar {detectedLocation}</p>
              <div className="popular-grid mt-3">
                {nearest.map(w=>{
                  const photo = workerPhoto(w);
                  return (
                    <a key={w.id} href={profileUrl(w)} className="popular-card">
                      <div className="popular-card-photo">{photo ? <img src={photo} alt="" loading="lazy" className="h-full w-full object-cover" /> : <span className="popular-card-initials">{w.initials}</span>}</div>
                      <div className="popular-card-body">
                        <h3 className="popular-card-name">{w.name}</h3>
                        <p className="popular-card-meta">{w.category} • {w.district}</p>
                        {reviewSummaries[w.id]?.count ? <p className="popular-card-rating"><span className="text-[var(--gold-strong)]">★ {formatReviewAvg(reviewSummaries[w.id].avg)}</span> <span className="text-[var(--muted)]">({reviewSummaries[w.id].count} ulasan)</span></p> : null}
                        <p className="popular-card-rate">{formatIDR(w.rate)}<span>/hari</span></p>
                      </div>
                    </a>
                  );
                })}
              </div>
            </section>
          )}
          {!loading && !apiNote && detectedArea && nearest.length === 0 && (
            <p role="status" className="mt-6 rounded-2xl bg-[var(--surface)] p-5 text-sm text-[var(--muted)]">Belum ada pekerja di sekitar {detectedLocation}.</p>
          )}
          {!loading && !apiNote && recommended.length > 0 && (
            <section className="popular-home mt-6" aria-labelledby="popular-home-title">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <h2 id="popular-home-title" className="font-display text-xl font-bold">Pekerja populer</h2>
                <a href="/direktori" className="inline-flex min-h-11 items-center gap-1 text-sm font-bold text-[var(--primary-2)]">Lihat semua <ChevronRight size={16} aria-hidden="true"/></a>
              </div>
              <div className="popular-grid mt-3">
                {recommended.slice(0,4).map(w=>{
                  const photo = workerPhoto(w);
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
              <a href="/direktori" className="cta-gradient mt-4 flex min-h-11 w-full items-center justify-center gap-2 rounded-full px-4 py-3 font-bold">Lihat semua pekerja <ArrowUpRight size={16} aria-hidden="true"/></a>
            </section>
          )}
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
              <button key={p.id} type="button" onClick={()=>goPackages(p.id)} className={`package-row ${featured ? "featured-card" : ""}`}>
                <span className="package-row-copy"><span className={`package-row-name ${featured ? "text-white" : ""}`}>{p.nama_paket}</span><span className={`package-row-desc ${featured ? "featured-muted" : "text-[var(--muted)]"}`}>{p.jumlah_kredit} nomor WhatsApp{p.label ? ` • ${p.label}` : ""}</span><span className={`package-row-per ${featured ? "text-white" : "text-[#1F7A4D]"}`}>{formatIDR(p.harga_per_kontak)} per kontak</span></span>
                <span className="package-row-price"><span className={`font-display text-xl font-bold ${featured ? "text-white" : ""}`}>{formatIDR(p.harga)}</span><span className="package-row-add"><Plus size={18} aria-hidden="true"/></span></span>
              </button>
              );
            })}
          </div>
          </div>
        </section>}

        {/* CARA KERJA */}
        <section className="mx-auto w-full px-4 sm:px-6 pt-4 sm:pt-12">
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
            <img src="/icon.svg" alt="" width={40} height={40} loading="lazy" className="h-10 w-10" />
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
          {!isInstalled && (
            <button type="button" onClick={()=>void handleInstallClick()} className="inline-flex items-center gap-1.5 rounded-full border border-[var(--primary)] px-3 py-1.5 text-xs font-bold text-[var(--primary)]">
              <Download size={14} aria-hidden="true" />Install aplikasi
            </button>
          )}
          <p className="text-xs text-[var(--muted)]">© 2026 RewangOS</p>
        </div>
      </footer>

      {showInstallHelp && (
        <ModalDialog label="Install aplikasi RewangOS" onClose={()=>setShowInstallHelp(false)}>
          <div className="p-5 sm:p-6">
            <h3 className="font-display text-xl font-bold">Install aplikasi RewangOS</h3>
            <p className="mt-2 text-sm text-[var(--muted)]">Pasang RewangOS di HP atau komputer supaya bisa dibuka seperti aplikasi, tanpa lewat browser.</p>
            {installPrompt && (
              <button type="button" onClick={()=>void handleInstallClick()} className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-lg bg-[var(--primary)] px-5 py-3 font-bold text-white">
                <Download size={16} aria-hidden="true" />Install sekarang
              </button>
            )}
            <ul className="mt-4 space-y-3 text-sm">
              <li><strong>iPhone (Safari):</strong> ketuk tombol Bagikan, lalu pilih “Tambah ke Layar Utama”.</li>
              <li><strong>Android (Chrome):</strong> ketuk menu ⋮, lalu pilih “Install aplikasi” atau “Tambahkan ke layar utama”.</li>
              <li><strong>Komputer (Chrome/Edge):</strong> klik ikon install di ujung address bar, atau buka menu ⋮ lalu “Install RewangOS”.</li>
            </ul>
            <button type="button" onClick={()=>setShowInstallHelp(false)} className="mt-5 min-h-11 w-full rounded-lg bg-[var(--primary)] px-4 py-3 font-bold text-white">Tutup</button>
          </div>
        </ModalDialog>
      )}

      {/* NAVIGASI BAWAH — selalu tampil di semua lebar, ala aplikasi HP (Beranda / Pekerja / Kredit / Akun) */}
      <nav className="bottom-nav" aria-label="Navigasi utama">
        <a href="/" aria-current={isHomePage ? "page" : undefined} className={`bottom-nav-item${isHomePage ? " bottom-nav-item--active" : ""}`}><Home size={20} aria-hidden="true"/><span>Beranda</span></a>
        <a href="/direktori" aria-current={isDirectory ? "page" : undefined} className={`bottom-nav-item${isDirectory ? " bottom-nav-item--active" : ""}`}><LayoutGrid size={20} aria-hidden="true"/><span>Pekerja</span></a>
        {userRole !== "worker" && <a href="/beli-kredit" aria-current={isPackagesPage ? "page" : undefined} className={`bottom-nav-item${isPackagesPage ? " bottom-nav-item--active" : ""}`}><CreditCard size={20} aria-hidden="true"/><span>Kredit</span></a>}
        {user ? <a href="/menu-akun" aria-current={isAccountMenuPage ? "page" : undefined} className={`bottom-nav-item${isAccountMenuPage ? " bottom-nav-item--active" : ""}`}><UserRound size={20} aria-hidden="true"/><span>Akun</span></a> : <a href="/masuk" className="bottom-nav-item"><UserRound size={20} aria-hidden="true"/><span>Masuk</span></a>}
      </nav>

      {showProfile && user && userRole !== "worker" && (
        <ModalDialog label="Lengkapi profil pembeli" onClose={closeProfile}>
          <form onSubmit={event=>{event.preventDefault();void handleSaveProfile();}} className="p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3"><div><h3 className="font-display text-2xl font-bold">Lengkapi profil pembeli</h3><p className="mt-1 text-sm text-[var(--muted)]">Nama dan WhatsApp dipakai untuk detail order dan bantuan pembayaran.</p></div><button type="button" autoFocus onClick={closeProfile} aria-label="Tutup" className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-[var(--surface-2)]"><X size={18}/></button></div>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <label className="text-sm font-semibold">Nama<input required value={buyerProfile.nama} onChange={event=>setBuyerProfile({...buyerProfile,nama:event.target.value})} className="mt-1 w-full rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 py-3" autoComplete="name"/></label>
              <label className="text-sm font-semibold">Nomor WhatsApp<input required type="tel" value={buyerProfile.no_wa} onChange={event=>setBuyerProfile({...buyerProfile,no_wa:event.target.value})} className="mt-1 w-full rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 py-3" autoComplete="tel" placeholder="08…"/></label>
              <label className="text-sm font-semibold">Kecamatan<input value={buyerProfile.kecamatan} onChange={event=>setBuyerProfile({...buyerProfile,kecamatan:event.target.value})} className="mt-1 w-full rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 py-3"/></label>
              <label className="text-sm font-semibold">Jenis pembeli<select value={buyerProfile.tipe_buyer} onChange={event=>setBuyerProfile({...buyerProfile,tipe_buyer:event.target.value})} className="mt-1 w-full rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 py-3"><option value="perorangan">Perorangan</option><option value="usaha">Usaha</option><option value="eo">EO</option><option value="kontraktor">Kontraktor</option></select></label>
            </div>
            <ActionError id="profile-save-error" message={profileSaveError} />
            <button aria-describedby={profileSaveError ? "profile-save-error" : undefined} disabled={saving} className="mt-5 min-h-11 w-full rounded-lg bg-[var(--primary)] px-4 py-3 font-bold text-white disabled:opacity-60">{saving?"Menyimpan…":"Simpan profil"}</button>
          </form>
        </ModalDialog>
      )}

      {showReport && selected && unlockedContacts[selected.id] && (
        <ModalDialog label="Klaim garansi kontak" onClose={()=>setShowReport(false)}>
          <form onSubmit={event=>{event.preventDefault();void submitReport();}} className="p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3"><div><h3 className="font-display text-2xl font-bold">Laporkan masalah kontak</h3><p className="mt-1 text-sm text-[var(--muted)]">Klaim tersedia selama 24 jam setelah kontak dibuka.</p></div><button type="button" autoFocus onClick={()=>setShowReport(false)} aria-label="Tutup" className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-[var(--surface-2)]"><X size={18}/></button></div>
            <label className="mt-5 block text-sm font-semibold">Alasan<select value={reportReason} onChange={event=>setReportReason(event.target.value)} className="mt-1 w-full rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 py-3"><option value="nomor_tidak_aktif">Nomor tidak aktif</option><option value="pekerja_menolak">Pekerja menolak</option><option value="nomor_salah">Nomor salah</option></select></label>
            <label className="mt-3 block text-sm font-semibold">Bukti chat (opsional)<textarea value={reportEvidence} onChange={event=>setReportEvidence(event.target.value)} rows={3} maxLength={2000} className="mt-1 w-full rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 py-3" placeholder="Catatan singkat atau tautan bukti"/></label>
            <ActionError id="report-error" message={reportError} />
            <button aria-describedby={reportError ? "report-error" : undefined} disabled={saving || unlockedContacts[selected.id].status==="reported"} className="mt-4 min-h-11 w-full rounded-lg bg-[var(--primary)] px-4 py-3 font-bold text-white disabled:opacity-60">{unlockedContacts[selected.id].status==="reported"?"Klaim sedang ditinjau":saving?"Mengirim…":"Kirim klaim"}</button>
          </form>
        </ModalDialog>
      )}

      {showAdminReports && user?.isAdmin && (
        <ModalDialog label="Review klaim garansi" onClose={()=>setShowAdminReports(false)}>
          <div className="max-h-[85vh] overflow-y-auto p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3"><div><h3 className="font-display text-2xl font-bold">Klaim garansi</h3><p className="mt-1 text-sm text-[var(--muted)]">Keputusan refund dicatat sekali di ledger kredit.</p></div><button autoFocus onClick={()=>setShowAdminReports(false)} aria-label="Tutup" className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-[var(--surface-2)]"><X size={18}/></button></div>
            <ActionError id="admin-report-error" message={adminReportError} />
            <div className="mt-5 space-y-3">{adminReports.filter(report=>report.status==="pending").length===0 ? <p className="rounded-lg bg-[var(--surface-2)] p-4 text-sm text-[var(--muted)]">Tidak ada klaim yang menunggu.</p> : adminReports.filter(report=>report.status==="pending").map(report=>(
              <article key={report.id} className="rounded-xl border border-[var(--line)] p-4"><p className="font-bold">{report.alasan.replaceAll("_"," ")}</p><p className="mt-1 break-all text-xs text-[var(--muted)]">Pembeli {report.buyer_id} • Kontak {report.unlocked_id}</p>{report.bukti_chat && <p className="mt-2 whitespace-pre-wrap text-sm">{report.bukti_chat}</p>}<p className="mt-2 text-xs text-[var(--muted)]">{new Date(report.created_at).toLocaleString("id-ID")}</p><div className="mt-3 grid grid-cols-2 gap-2"><button disabled={saving} onClick={()=>void resolveReport(report.id,true)} className="rounded-lg bg-[var(--primary)] px-3 py-2.5 text-sm font-bold text-white disabled:opacity-60">Setujui + refund</button><button disabled={saving} onClick={()=>void resolveReport(report.id,false)} className="rounded-lg border border-[var(--line)] px-3 py-2.5 text-sm font-bold disabled:opacity-60">Tolak</button></div></article>
            ))}</div>
          </div>
        </ModalDialog>
      )}

      {showPurchases && user && (
        <ModalDialog label="Riwayat order kredit" onClose={()=>setShowPurchases(false)}>
          <div className="max-h-[85vh] overflow-y-auto p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3"><div><h3 className="font-display text-2xl font-bold">Order kredit</h3><p className="mt-1 text-sm text-[var(--muted)]">Saldo saat ini: {credits} kredit.</p></div><button autoFocus onClick={()=>setShowPurchases(false)} aria-label="Tutup" className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-[var(--surface-2)]"><X size={18}/></button></div>
            <div className="mt-5 space-y-3">{purchases.length===0 ? <p className="rounded-lg bg-[var(--surface-2)] p-4 text-sm text-[var(--muted)]">Belum ada order.</p> : purchases.map(purchase=>(
              <article key={purchase.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--line)] p-4"><div><p className="font-bold">{purchase.jumlah_kredit_dibeli} kredit • {formatIDR(purchase.harga_total)}</p><p className="mt-1 text-xs text-[var(--muted)]" title={purchase.order_id}>{purchase.order_id.length > 8 ? `…${purchase.order_id.slice(-8)}` : purchase.order_id} • {new Date(purchase.created_at).toLocaleString("id-ID")}</p><p className={`mt-1 text-xs font-bold ${purchase.status==="paid"?"text-[var(--ok-text)]":purchase.status==="pending"?"text-[var(--warn-text)]":"text-[var(--muted)]"}`}>{purchase.status==="paid"?"Lunas":purchase.status==="pending"?"Menunggu pembayaran":purchase.status==="expired"?"Kedaluwarsa":"Gagal"}</p></div>{purchase.status==="pending" && purchase.snap_token && <button onClick={()=>resumePayment(purchase)} className="rounded-lg bg-[var(--primary)] px-3 py-2 text-sm font-bold text-white">Lanjut bayar</button>}</article>
            ))}</div>
          </div>
        </ModalDialog>
      )}

      {/* MENU AKUN */}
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
