// RewangOS service worker — konservatif.
// - Aset statis same-origin (JS/CSS/gambar/font): cache-first.
// - Navigasi/HTML: network-first; fallback ke cache hanya bila offline.
// - API/Supabase/Midtrans: network-only, TIDAK PERNAH di-cache.
// - Deploy baru tidak tertahan cache lama: cache berversi, cache lama dihapus saat activate.

const CACHE_NAME = "rewangos-v2";
const STATIC_RE = /\.(?:js|mjs|css|png|jpg|jpeg|gif|webp|avif|svg|ico|woff|woff2|ttf|otf)$/i;

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  // Cross-origin (Supabase/Midtrans/dll): network-only, jangan sentuh cache.
  if (url.origin !== self.location.origin) return;
  // API same-origin (bila ada): network-only.
  if (url.pathname.startsWith("/api/")) return;

  // Navigasi / HTML: network-first, fallback ke cache hanya bila offline.
  if (request.mode === "navigate" || (request.headers.get("accept") || "").includes("text/html")) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok) {
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(request, response.clone()).catch(() => {});
              cache.put("/index.html", response.clone()).catch(() => {});
            }).catch(() => {});
          }
          return response;
        })
        .catch(async () => {
          const cached = (await caches.match(request)) || (await caches.match("/index.html"));
          if (cached) return cached;
          return Response.error();
        })
    );
    return;
  }

  // Aset statis same-origin: cache-first.
  if (STATIC_RE.test(url.pathname)) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request).then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy)).catch(() => {});
          }
          return response;
        });
      })
    );
  }
  // Selain itu (mis. manifest, ikon): biarkan network apa adanya.
});
