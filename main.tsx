import React, { useLayoutEffect, useRef, type ComponentType, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";

const rootElement = document.getElementById("root")!;
const root = createRoot(rootElement);
const pages = new Map<string, Promise<ComponentType>>();
let navigationId = 0;

function RouteCommit({ id, moveFocus, children }: { id: number; moveFocus: boolean; children: ReactNode }) {
  const focusedNavigation = useRef(0);

  useLayoutEffect(() => {
    if (id !== navigationId || focusedNavigation.current === id) return;
    window.scrollTo({ top: 0, behavior: "instant" });
    if (!moveFocus) { focusedNavigation.current = id; return; }

    const focusDestination = () => {
      if (id !== navigationId) return false;
      const target = rootElement.querySelector<HTMLElement>("main h1, [role=main] h1")
        ?? rootElement.querySelector<HTMLElement>("main, [role=main]")
        ?? rootElement.querySelector<HTMLElement>("h1");
      if (!target) return false;
      if (!target.hasAttribute("tabindex")) target.tabIndex = -1;
      target.focus({ preventScroll: true });
      focusedNavigation.current = id;
      return true;
    };

    if (focusDestination()) return;

    // Some account routes first commit a loading panel without a heading/main.
    // Wait for its destination markup; stop if the user starts interacting.
    const stopWaiting = () => {
      observer.disconnect();
      document.removeEventListener("pointerdown", cancelPendingFocus);
      document.removeEventListener("keydown", cancelPendingFocus);
      document.removeEventListener("focusin", cancelPendingFocus);
    };
    const cancelPendingFocus = () => {
      focusedNavigation.current = id;
      stopWaiting();
    };
    const observer = new MutationObserver(() => {
      if (id !== navigationId || focusDestination()) stopWaiting();
    });
    observer.observe(rootElement, { childList: true, subtree: true });
    document.addEventListener("pointerdown", cancelPendingFocus);
    document.addEventListener("keydown", cancelPendingFocus);
    document.addEventListener("focusin", cancelPendingFocus);
    return stopWaiting;
  }, [id, moveFocus]);

  return <>{children}</>;
}

function routeKey(pathname: string) {
  return pathname.replace(/\/+$/, "") || "/";
}

function isAppRoute(pathname: string) {
  const path = routeKey(pathname);
  return ["/", "/direktori", "/masuk", "/akun", "/menu-akun", "/beli-kredit", "/pekerja", "/admin", "/admin/dashboard", "/admin/input-pekerja", "/daftar-pekerja"].includes(path) || path.startsWith("/legal/") || path.startsWith("/profil/");
}

function loadPage(pathname: string): Promise<ComponentType> {
  const path = routeKey(pathname);
  const cached = pages.get(path);
  if (cached) return cached;
  const page = path === "/admin/input-pekerja"
    ? import("./AdminWorkerInput").then(module => module.default)
    : path === "/admin/dashboard"
      ? import("./AdminCoachPro").then(module => module.default)
      : path === "/daftar-pekerja"
      ? import("./WorkerRegistration").then(module => module.default)
      : path === "/masuk"
      ? import("./LoginPage").then(module => module.default)
      : path.startsWith("/legal/")
      ? import("./LegalPage").then(module => module.default)
      : ["/akun", "/pekerja", "/admin"].includes(path)
        ? import("./RoleDashboards").then(module => path === "/akun" ? module.BuyerDashboard : path === "/pekerja" ? module.WorkerDashboard : module.AdminDashboard)
        : Promise.resolve(App);
  pages.set(path, page);
  void page.catch(() => pages.delete(path));
  return page;
}

function titleFor(pathname: string) {
  const path = routeKey(pathname);
  if (path === "/direktori") return "Direktori Pekerja | RewangOS";
  if (path === "/masuk") return "Masuk | RewangOS";
  if (path === "/akun") return "Akun | RewangOS";
  if (path === "/menu-akun") return "Menu Akun | RewangOS";
  if (path === "/beli-kredit") return "Beli Kredit | RewangOS";
  if (path === "/pekerja") return "Dashboard Pekerja | RewangOS";
  if (path === "/admin") return "Admin | RewangOS";
  if (path === "/admin/dashboard") return "Dashboard Admin | RewangOS";
  if (path === "/admin/input-pekerja") return "Input Pekerja | RewangOS";
  if (path === "/daftar-pekerja") return "Daftar Pekerja | RewangOS";
  if (path.startsWith("/legal/")) return "Ketentuan | RewangOS";
  if (path.startsWith("/profil/")) return "Profil Pekerja | RewangOS";
  return "RewangOS: Direktori Tenaga Pocokan";
}

// Overlay animasi loading (Lottie) saat pindah halaman: muncul hanya bila
// halaman tujuan butuh waktu (>150 mdtk, biasanya unduh chunk JS pertama
// kali), supaya navigasi cepat tidak berkedip. Disembunyikan saat halaman
// baru tampil atau bila navigasi gagal/tergantikan navigasi yang lebih baru.
let pageLoadingTimer: number | undefined;
let pageLoadingOverlay: HTMLDivElement | null = null;
function showPageLoading() {
  if (pageLoadingOverlay) return;
  const overlay = document.createElement("div");
  overlay.className = "page-loading";
  overlay.setAttribute("role", "status");
  overlay.setAttribute("aria-label", "Memuat halaman");
  overlay.innerHTML = '<dotlottie-player src="/loading.json" autoplay loop style="width:96px;height:96px" aria-hidden="true"></dotlottie-player><p>Memuat…</p>';
  document.body.appendChild(overlay);
  pageLoadingOverlay = overlay;
}
function hidePageLoading() {
  window.clearTimeout(pageLoadingTimer);
  pageLoadingOverlay?.remove();
  pageLoadingOverlay = null;
}
function armPageLoading() {
  window.clearTimeout(pageLoadingTimer);
  pageLoadingTimer = window.setTimeout(showPageLoading, 150);
}

async function navigate(url: URL, push: boolean, moveFocus = true) {
  const id = ++navigationId;
  armPageLoading();
  try {
    const Page = await loadPage(url.pathname);
    if (id !== navigationId) return;
    if (push) history.pushState(null, "", url);
    document.title = titleFor(url.pathname);
    root.render(<React.StrictMode><RouteCommit id={id} moveFocus={moveFocus}><Page key={url.pathname + url.search} /></RouteCommit></React.StrictMode>);
  } catch {
    if (id !== navigationId) return;
    if (push) location.assign(url.href);
    else root.render(<React.StrictMode><RouteCommit id={id} moveFocus={moveFocus}><main className="mx-auto max-w-xl p-6"><h1 className="text-xl font-bold">Halaman belum bisa dimuat</h1><p>Periksa koneksi, lalu coba lagi.</p><button className="mt-4 underline" onClick={() => location.reload()}>Muat ulang</button></main></RouteCommit></React.StrictMode>);
  } finally {
    if (id === navigationId) hidePageLoading();
  }
}

function internalLink(event: Event) {
  const target = event.target;
  const anchor = target instanceof Element ? target.closest<HTMLAnchorElement>("a[href]") : null;
  if (!anchor || anchor.hasAttribute("download") || (anchor.target && anchor.target !== "_self")) return null;
  const url = new URL(anchor.href);
  if (url.origin !== location.origin || url.hash || !isAppRoute(url.pathname)) return null;
  return url;
}

for (const eventName of ["pointerover", "focusin"]) {
  document.addEventListener(eventName, event => {
    const url = internalLink(event);
    if (url) void loadPage(url.pathname).catch(() => {});
  });
}

document.addEventListener("click", event => {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const url = internalLink(event);
  if (!url) return;
  event.preventDefault();
  void navigate(url, true);
});
window.addEventListener("popstate", () => { void navigate(new URL(location.href), false); });
// Preserve the browser's focus on the initial page load.
void navigate(new URL(location.href), false, false);
// PWA: daftarkan service worker setelah load; kegagalan registrasi tidak boleh merusak aplikasi.
if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
  window.addEventListener("load", () => {
    try {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    } catch {
      // Abaikan: aplikasi tetap jalan normal tanpa service worker.
    }
  });
}
