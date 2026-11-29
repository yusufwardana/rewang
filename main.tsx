import React, { type ComponentType } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";

const root = createRoot(document.getElementById("root")!);
const pages = new Map<string, Promise<ComponentType>>();
let navigationId = 0;

function routeKey(pathname: string) {
  return pathname.replace(/\/+$/, "") || "/";
}

function isAppRoute(pathname: string) {
  const path = routeKey(pathname);
  return ["/", "/direktori", "/masuk", "/akun", "/pekerja", "/admin", "/admin/input-pekerja", "/daftar-pekerja"].includes(path) || path.startsWith("/legal/") || path.startsWith("/profil/");
}

function loadPage(pathname: string): Promise<ComponentType> {
  const path = routeKey(pathname);
  const cached = pages.get(path);
  if (cached) return cached;
  const page = path === "/admin/input-pekerja"
    ? import("./AdminWorkerInput").then(module => module.default)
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
  if (path === "/pekerja") return "Dashboard Pekerja | RewangOS";
  if (path === "/admin") return "Admin | RewangOS";
  if (path === "/admin/input-pekerja") return "Input Pekerja | RewangOS";
  if (path === "/daftar-pekerja") return "Daftar Pekerja | RewangOS";
  if (path.startsWith("/legal/")) return "Ketentuan | RewangOS";
  if (path.startsWith("/profil/")) return "Profil Pekerja | RewangOS";
  return "RewangOS: Direktori Tenaga Pocokan";
}

async function navigate(url: URL, push: boolean) {
  const id = ++navigationId;
  try {
    const Page = await loadPage(url.pathname);
    if (id !== navigationId) return;
    if (push) history.pushState(null, "", url);
    root.render(<React.StrictMode><Page key={url.pathname + url.search} /></React.StrictMode>);
    document.title = titleFor(url.pathname);
    window.scrollTo({ top: 0, behavior: "instant" });
  } catch {
    if (id !== navigationId) return;
    if (push) location.assign(url.href);
    else root.render(<main className="mx-auto max-w-xl p-6"><h1 className="text-xl font-bold">Halaman belum bisa dimuat</h1><p>Periksa koneksi, lalu coba lagi.</p><button className="mt-4 underline" onClick={() => location.reload()}>Muat ulang</button></main>);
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
void navigate(new URL(location.href), false);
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
