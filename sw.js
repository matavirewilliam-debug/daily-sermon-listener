// Keeps the app working without internet. Change VERSION whenever any file below changes.
const VERSION = "2027-01-01-1";
const FILES = ["./", "index.html", "app.js", "store.js", "style.css", "sermons.json", "bible.json", "manifest.webmanifest",
  "fonts/jost-latin-wght-normal.woff2", "fonts/jost-latin-ext-wght-normal.woff2", "icons/icon-192.png", "icons/icon-512.png"];
const NAME = "sermons-" + VERSION;
self.addEventListener("install", e => e.waitUntil(caches.open(NAME).then(c => c.addAll(FILES.map(f => new Request(f, { cache: "reload" }))))));
self.addEventListener("activate", e => e.waitUntil(caches.keys()
  .then(k => Promise.all(k.filter(n => n.startsWith("sermons-") && n !== NAME).map(n => caches.delete(n))))
  .then(() => self.clients.claim())));
self.addEventListener("message", e => { if (e.data === "update") self.skipWaiting(); });
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  e.respondWith(caches.open(NAME).then(async c =>
    (await c.match(e.request.mode === "navigate" ? "index.html" : e.request, { ignoreSearch: true })) || fetch(e.request)));
});
