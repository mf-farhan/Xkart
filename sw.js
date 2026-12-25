const CACHE = "xkart-v2";
const SHELL = ["./", "./index.html", "./farmpay-qr.jpg", "./icon-192.png", "./icon-512.png", "./manifest.json",
  "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.1/dist/umd/supabase.js"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL).catch(() => {})).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

// Stale-while-revalidate: the page opens at once from the cache, and the newest copy is fetched in the background
function swr(req){
  return caches.open(CACHE).then(c => c.match(req).then(hit => {
    const net = fetch(req).then(r => { if (r && r.ok) c.put(req, r.clone()); return r; }).catch(() => hit);
    return hit || net;
  }));
}

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  // The database, the admin and the staff pages are never cached
  if (url.pathname.includes("/api/") || url.pathname.includes("admin") || url.pathname.includes("staff")) return;
  if (url.hostname.includes("supabase.co")) return;
  // Pages and the store's scripts and images: open from cache first
  const isPage = req.mode === "navigate" || url.pathname.endsWith(".html") || url.pathname === "/";
  const isStatic = url.origin === location.origin && /\.(png|jpg|jpeg|webp|json|js|css)$/.test(url.pathname);
  const isCdn = url.hostname === "cdn.jsdelivr.net";
  if (isPage || isStatic || isCdn) e.respondWith(swr(req));
});
