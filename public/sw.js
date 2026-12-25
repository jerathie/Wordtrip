// Wordtrip service worker: works offline, never touches the statistics API.
const CACHE = "wordtrip-v3";
const SHELL = ["/", "/manifest.webmanifest", "/fonts/cabin.woff2", "/icons/icon-192.png", "/icons/icon-512.png", "/icons/apple-touch-icon.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET" || url.pathname.startsWith("/api/")) return;
  if (url.origin === location.origin) {
    // the app itself: newest version when online; saved copy when offline or when the network needs more than 1.5 seconds
    const key = req.mode === "navigate" ? "/" : req;
    const net = fetch(req).then((res) => {
      if (res.ok) { const copy = res.clone(); e.waitUntil(caches.open(CACHE).then((c) => c.put(key, copy))); }
      return res;
    });
    const saved = () => caches.match(key).then((r) => r || (req.mode === "navigate" ? caches.match("/") : undefined));
    const slow = new Promise((ok) => setTimeout(ok, 1500)).then(saved).then((r) => r || net);
    e.respondWith(Promise.race([net, slow]).catch(() => saved().then((r) => r || Response.error())));
    e.waitUntil(net.catch(() => {}));
    return;
  }
});
